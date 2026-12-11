// The browser side of the Unity checks: a headless Chromium peer that waits for each
// new Unity session, sends a text and expects "Unity got: <text>" back.
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { externalUrls } from '../peer-eval/lib.mjs';
import { HERE, ROOM, ROOT, buildConfig, readReadme } from './lib.mjs';

const PEER_EVAL = path.join(ROOT, 'scripts/peer-eval');
const REPLY_MS = 30_000;

function options() {
    const { values } = parseArgs({
        options: {
            relay: { type: 'string', default: 'local' },
            sessions: { type: 'string', default: '1' },
            timeout: { type: 'string', default: '300' },
            project: { type: 'string' },
            'config-out': { type: 'string' },
            'fresh-browser': { type: 'boolean', default: false },
        },
    });
    const sessions = Number(values.sessions);
    const timeout = Number(values.timeout);
    if (!['local', 'public'].includes(values.relay)) throw new Error('--relay expects local or public');
    if (!Number.isInteger(sessions) || sessions < 1) throw new Error('--sessions expects a positive integer');
    if (!(timeout > 0)) throw new Error('--timeout expects seconds');
    const configOut = values['config-out']
        ?? (values.project ? path.join(values.project, 'MistLibCheck/config.json') : null);
    return { relay: values.relay, sessions, timeout, configOut, fresh: values['fresh-browser'] };
}

/** Serves peer-eval's page, the Web wrapper and the local WASM build on loopback. */
async function startPageServer() {
    const types = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.html': 'text/html' };
    const server = createServer((request, response) => {
        const url = new URL(request.url, 'http://localhost').pathname;
        const own = { '/': 'page.html', '/page.js': 'page.js' }[url];
        const file = own ? path.join(PEER_EVAL, own) : path.join(ROOT, path.normalize(url));
        const allowed = own || ['wrappers/web', 'mistlib-wasm/pkg'].some(dir => file.startsWith(path.join(ROOT, dir) + path.sep));
        if (!allowed) return response.writeHead(404).end();
        const stream = createReadStream(file);
        stream.on('error', () => response.writeHead(404).end());
        stream.once('open', () => {
            response.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
            stream.pipe(response);
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return { origin: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } };
}

async function main() {
    const { relay: mode, sessions, timeout, configOut, fresh } = options();
    const local = mode === 'local';
    const started = performance.now();
    const deadline = started + timeout * 1000;
    const seconds = from => Number(((performance.now() - from) / 1000).toFixed(2));

    // Peer events from the page; `wake` re-checks the pending wait.
    const connected = new Set();
    const used = new Set();
    const replies = [];
    let wake = () => {};
    const waitFor = (find, until) => new Promise(resolve => {
        const finish = value => { clearTimeout(timer); wake = () => {}; resolve(value); };
        const timer = setTimeout(finish, Math.max(0, until - performance.now()), null);
        wake = () => { const value = find(); if (value) finish(value); };
        wake();
    });

    let relay, server, browser;
    const results = [];
    let engine = null;
    try {
        // A config left by an earlier run would send Unity to a relay that is gone.
        if (configOut) await rm(configOut, { force: true });
        if (local) relay = await (await import('../peer-eval/relay.mjs')).startRelay();
        else console.warn("WARNING: --relay public contacts the engine's default public Nostr relays and ICE servers.");
        const config = buildConfig(readReadme().configJson, { inviteCode: randomUUID(), relayUrl: relay?.url });

        const { chromium } = createRequire(path.join(PEER_EVAL, 'package.json'))('playwright');
        server = await startPageServer();
        browser = await chromium.launch({
            args: local ? [
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
                '--disable-features=WebRtcHideLocalIpsWithMdns',
            ] : [],
        });
        // One browser peer: a new page, node id and engine instance, joined to the room.
        let page = null;
        const openPeer = async () => {
            await page?.context().close();
            connected.clear();
            const context = await browser.newContext();
            page = await context.newPage();
            page.on('pageerror', error => console.error(`page error: ${error.message}`));
            await page.exposeFunction('emit', message => {
                if (message.event === 'connected') connected.add(message.peer);
                else if (message.event === 'disconnected') connected.delete(message.peer);
                else if (message.event === 'raw') replies.push(message);
                wake();
            });
            await page.goto(`${server.origin}/`);
            const init = await page.evaluate(async ({ nodeId, config }) => {
                const mist = await import('/wrappers/web/index.js');
                const node = new mist.MistNode(nodeId, config);
                await node.init();
                node.onEvent((type, from, payload) => {
                    if (type === mist.EVENT_PEER_CONNECTED) window.emit({ event: 'connected', peer: from });
                    else if (type === mist.EVENT_PEER_DISCONNECTED) window.emit({ event: 'disconnected', peer: from });
                    else if (type === mist.EVENT_RAW) window.emit({ event: 'raw', peer: from, text: new TextDecoder().decode(payload) });
                });
                window.checkNode = node;
                window.checkSend = (to, text, room) => node.sendMessage(to, text, mist.DELIVERY_RELIABLE, room);
                return { engine: await mist.getVersion(), config: JSON.stringify(node.getConfig()) };
            }, { nodeId: `unity-check-${randomUUID()}`, config });
            engine = init.engine;
            if (local && externalUrls(init.config).length) throw new Error('effective config has non-loopback URLs');
            await page.evaluate(room => window.checkNode.joinRoom(room), ROOM);
        };
        await openPeer();

        const json = JSON.stringify(config);
        if (configOut) {
            await mkdir(path.dirname(path.resolve(configOut)), { recursive: true });
            await writeFile(`${configOut}.tmp`, `${json}\n`);
            await rename(`${configOut}.tmp`, configOut);
        }
        console.log(`Unity Config Json:\n${json}`);
        console.log(`READY: waiting for ${sessions} session(s), ${timeout} s in total${configOut ? `; config written to ${configOut}` : ''}`);

        for (let session = 1; session <= sessions; session += 1) {
            // --fresh-browser: a new browser peer for each Unity session after the first, so
            // a discovery-responder limit like engine 0.8.0-beta.6's (COMPATIBILITY.md, Known
            // issues) cannot hide what happens on the Unity side.
            if (fresh && session > 1) await openPeer();
            const result = { session, ok: false, connectSec: null, replySec: null };
            results.push(result);
            const since = performance.now();
            const peer = await waitFor(() => [...connected].find(id => !used.has(id)), deadline);
            if (!peer) {
                result.error = 'no new peer before --timeout';
                console.log(`session ${session}: FAILED (${result.error})`);
                break;
            }
            used.add(peer);
            result.connectSec = seconds(since);
            const text = `hello ${session} ${randomUUID().slice(0, 8)}`;
            const sent = performance.now();
            await page.evaluate(([to, body, room]) => window.checkSend(to, body, room), [peer, text, ROOM]);
            const reply = await waitFor(() => replies.find(r => r.peer === peer && r.text === `Unity got: ${text}`),
                Math.min(deadline, sent + REPLY_MS));
            if (reply) {
                result.ok = true;
                result.replySec = seconds(sent);
                console.log(`session ${session}: ok (new peer after ${result.connectSec} s, reply after ${result.replySec} s)`);
            } else {
                result.error = 'no matching reply within 30 s (or before --timeout)';
                console.log(`session ${session}: FAILED (${result.error})`);
            }
        }
    } finally {
        await browser?.close();
        server?.close();
        await relay?.close();
    }

    const passed = results.filter(r => r.ok).length;
    const resultsDir = path.join(HERE, 'results');
    await mkdir(resultsDir, { recursive: true });
    const file = path.join(resultsDir, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
    const summary = { relay: mode, freshBrowser: fresh, webEngine: engine, sessions, passed, totalSec: seconds(started), results };
    await writeFile(file, `${JSON.stringify(summary, null, 2)}\n`);
    console.log(`${passed}/${sessions} session(s) passed; result: ${path.relative(ROOT, file)}`);
    if (passed !== sessions) process.exitCode = 1;
}

await main();
