// Loopback-only evaluation of first connection, message round trip and
// reconnection. Run with `just peer-eval [--pairs ..] [--scenarios ..] [--trials N]`.
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PAIRS, SCENARIOS, externalUrls, parseArgs, redact, renderMarkdown, summarize } from './lib.mjs';
import { startRelay } from './relay.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const TIMEOUT_MS = 30_000;
const now = () => performance.now();
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const seconds = from => (now() - from) / 1000;

function withTimeout(promise, what, ms = TIMEOUT_MS) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`timeout: ${what}`)), ms); }),
    ]).finally(() => clearTimeout(timer));
}

/** Event log shared by both peer kinds. */
class Peer {
    constructor() {
        this.id = `eval-${randomUUID()}`;
        this.log = [];
        this.waiters = new Set();
    }

    push(message) {
        const entry = { ...message, at: now() };
        this.log.push(entry);
        for (const waiter of this.waiters) waiter(entry);
    }

    /** First matching event at or after `since`, or null on timeout. */
    event(name, peerId, since, ms = TIMEOUT_MS) {
        const matches = e => e.at >= since && e.event === name && (!peerId || e.peer === peerId);
        const found = this.log.find(matches);
        if (found) return Promise.resolve(found);
        return new Promise(resolve => {
            const done = value => { clearTimeout(timer); this.waiters.delete(waiter); resolve(value); };
            const waiter = e => { if (matches(e)) done(e); };
            const timer = setTimeout(done, ms, null);
            this.waiters.add(waiter);
        });
    }

    ping(to, timeoutMs) {
        return this.call('ping', { to: to.id, body: randomUUID(), timeoutMs }, timeoutMs + 5000);
    }

    async start(config, room) {
        const { config: effective } = await this.call('init', { nodeId: this.id, config });
        const external = externalUrls(effective);
        if (external.length) throw new IsolationError(`effective config has non-loopback URLs: ${external.join(' ')}`);
        await this.call('join', { room });
    }
}

class IsolationError extends Error {}

class NativePeer extends Peer {
    static async open() {
        const peer = new NativePeer();
        peer.pending = new Map();
        peer.next = 0;
        peer.child = spawn('python3', ['-I', path.join(HERE, 'native_peer.py')], { stdio: ['pipe', 'pipe', 'pipe'] });
        peer.stderr = '';
        peer.child.stderr.on('data', data => { peer.stderr = (peer.stderr + data).slice(-2000); });
        peer.child.stdin.on('error', () => {});
        const fail = error => { for (const p of peer.pending.values()) p.reject(error); peer.pending.clear(); };
        peer.child.on('error', fail);
        peer.child.on('exit', (code, signal) => fail(new Error(`native peer exited (${code ?? signal}) ${peer.stderr}`)));
        createInterface({ input: peer.child.stdout }).on('line', line => {
            if (!line.startsWith('@@')) return;
            const message = JSON.parse(line.slice(2));
            if (message.event) return peer.push(message);
            const pending = peer.pending.get(message.id);
            peer.pending.delete(message.id);
            if (message.error) pending?.reject(new Error(message.error));
            else pending?.resolve(message.result);
        });
        return peer;
    }

    call(cmd, args = {}, ms = TIMEOUT_MS) {
        const id = ++this.next;
        const reply = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
        this.child.stdin.write(`${JSON.stringify({ ...args, cmd, id })}\n`);
        return withTimeout(reply, `native ${cmd}`, ms);
    }

    async kill() {
        if (this.child.exitCode !== null || this.child.signalCode !== null) return;
        const exited = new Promise(resolve => this.child.once('exit', resolve));
        this.child.kill('SIGKILL');
        await exited;
    }

    close() { return this.kill(); }
}

class WebPeer extends Peer {
    static async open(browser, origin) {
        const peer = new WebPeer();
        peer.context = await browser.newContext();
        await peer.context.route('**/*', route =>
            route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
        peer.page = await peer.context.newPage();
        peer.errors = [];
        peer.page.on('pageerror', error => peer.errors.push(error.message));
        await peer.page.exposeFunction('emit', message => peer.push(message));
        await peer.page.goto(`${origin}/`);
        await peer.page.waitForFunction(() => typeof window.command === 'function', null, { timeout: TIMEOUT_MS });
        return peer;
    }

    call(cmd, args = {}, ms = TIMEOUT_MS) {
        return withTimeout(this.page.evaluate(request => window.command(request), { ...args, cmd }), `web ${cmd}`, ms);
    }

    kill() { return this.context.close(); }

    close() { return this.context.close().catch(() => {}); }
}

async function startPageServer() {
    const types = { '.js': 'text/javascript', '.wasm': 'application/wasm', '.html': 'text/html' };
    const server = createServer((request, response) => {
        const url = new URL(request.url, 'http://localhost').pathname;
        const own = { '/': 'page.html', '/page.js': 'page.js' }[url];
        const file = own ? path.join(HERE, own) : path.join(ROOT, path.normalize(url));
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

function examplesCommit() {
    try {
        const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
        return `${git(['rev-parse', '--short', 'HEAD'])}${git(['status', '--porcelain']) ? ' (with local changes)' : ''}`;
    } catch {
        return null;
    }
}

const sha256 = data => createHash('sha256').update(data).digest('hex');

async function verifyPublished(version) {
    const base = `https://cdn.jsdelivr.net/npm/@tik-choco/mistlib@${version}/`;
    const pkg = path.join(ROOT, 'mistlib-wasm/pkg');
    const snippets = (await readdir(path.join(pkg, 'snippets'), { recursive: true }))
        .filter(name => name.endsWith('.js')).map(name => `snippets/${name.split(path.sep).join('/')}`);
    const result = {};
    for (const file of ['mistlib_wasm.js', 'mistlib_wasm_bg.wasm', ...snippets]) {
        const response = await fetch(base + file, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!response.ok) throw new Error(`--verify-published: HTTP ${response.status} for ${file}`);
        const published = sha256(Buffer.from(await response.arrayBuffer()));
        result[file] = published === sha256(await readFile(path.join(pkg, file))) ? 'match' : `MISMATCH (published ${published})`;
    }
    return result;
}

async function collectVersions(env, options) {
    const native = await NativePeer.open();
    const web = await WebPeer.open(env.browser, env.origin);
    try {
        const nativeVersions = await native.call('versions');
        const wasm = await web.call('versions');
        const wrapper = JSON.parse(await readFile(path.join(ROOT, 'wrappers/web/package.json'), 'utf8'));
        const versions = {
            native: { ...nativeVersions, library: process.env.MISTLIB_PATH ? 'MISTLIB_PATH override' : 'target/release' },
            wasm,
            webWrapper: wrapper.version,
            // The Python wrapper has no version of its own; it is the one in this checkout.
            examples: examplesCommit(),
            browser: `chromium ${env.browser.version()}`,
            os: `${os.type()} ${os.release()} ${os.arch()}`,
            node: process.version,
            sha256: {
                'libmistlib.so': sha256(await readFile(process.env.MISTLIB_PATH || path.join(ROOT, 'target/release/libmistlib.so'))),
                'mistlib_wasm_bg.wasm': sha256(await readFile(path.join(ROOT, 'mistlib-wasm/pkg/mistlib_wasm_bg.wasm'))),
            },
        };
        if (options.verifyPublished) versions.published = await verifyPublished(wasm.engine);
        return versions;
    } finally {
        await Promise.all([native.close(), web.close()]);
    }
}

/** Retries the echo until it arrives or the 30 s budget from `since` is spent. */
async function echo(from, to, since) {
    let attempts = 0;
    while (now() - since < TIMEOUT_MS) {
        attempts += 1;
        const reply = await from.ping(to, Math.max(1, Math.min(1000, TIMEOUT_MS - (now() - since))));
        if (reply) return { sec: seconds(since), attempts };
    }
    return null;
}

/** Waits until both sides have seen PEER_CONNECTED for each other and an echo returns. */
async function connect(a, b, since) {
    const events = await Promise.all([a.event('connected', b.id, since), b.event('connected', a.id, since)]);
    const connectedSec = events.every(Boolean) ? (Math.max(...events.map(e => e.at)) - since) / 1000 : null;
    const reply = await echo(a, b, since);
    return {
        connectedSec,
        sideSawConnected: events.map(Boolean),
        echoSec: reply?.sec ?? null,
        echoAttempts: reply?.attempts ?? null,
    };
}

const requireConnected = (result, phase) => {
    if (result.connectedSec === null || result.echoSec === null) {
        throw new Error(`${phase}: PEER_CONNECTED seen by [initiator,responder]=${JSON.stringify(result.sideSawConnected)}, echo ${result.echoSec === null ? 'failed' : 'ok'}`);
    }
};

const joinedSec = async (peer, since) => {
    const e = await peer.event('joined', null, since, 1000);
    return e ? (e.at - since) / 1000 : null;
};

const scenarios = {
    async rejoin({ a, b, room, record }) {
        const leaveAt = now();
        await b.call('leave');
        await sleep(1000);
        const since = now();
        await b.call('join', { room });
        const result = await connect(a, b, since);
        record.rejoin = result;
        const disconnected = a.log.find(e => e.at >= leaveAt && e.event === 'disconnected' && e.peer === b.id);
        record.peerDisconnectedSec = disconnected ? (disconnected.at - leaveAt) / 1000 : null;
        record.reconnectConnectedSec = result.connectedSec;
        requireConnected(result, 'rejoin');
        record.reconnectSec = Math.max(result.connectedSec, result.echoSec);
    },

    // Same as rejoin, but the app re-initializes with a new node id in the same
    // process/page before joining again (the workaround needed up to engine 0.8.0-beta.6).
    async 'rejoin-new-id'({ a, b, room, record, config }) {
        const leaveAt = now();
        const oldId = b.id;
        await b.call('leave');
        await sleep(1000);
        b.id = `eval-${randomUUID()}`;
        const since = now();
        await b.start(config, room);
        const result = await connect(a, b, since);
        record.rejoin = result;
        const disconnected = a.log.find(e => e.at >= leaveAt && e.event === 'disconnected' && e.peer === oldId);
        record.peerDisconnectedSec = disconnected ? (disconnected.at - leaveAt) / 1000 : null;
        record.reconnectConnectedSec = result.connectedSec;
        requireConnected(result, 'rejoin with new node id');
        record.reconnectSec = Math.max(result.connectedSec, result.echoSec);
    },

    async restart({ a, b, room, record, open, config, peers }) {
        const killedAt = now();
        await b.kill();
        const disconnected = a.event('disconnected', b.id, killedAt);
        const next = await open();
        peers.push(next);
        const since = now();
        await next.start(config, room);
        const result = await connect(a, next, since);
        record.restart = result;
        record.reconnectConnectedSec = result.connectedSec;
        const seen = await disconnected;
        record.peerDisconnectedSec = seen ? (seen.at - killedAt) / 1000 : null;
        requireConnected(result, 'restart');
        record.reconnectSec = Math.max(result.connectedSec, result.echoSec);
        record.killToReconnectSec = (since - killedAt) / 1000 + record.reconnectSec;
    },

    // An app that keeps a fixed node id (Unity `_customNodeId`, `just cli --id`)
    // restarts and joins again under the same id.
    async 'restart-same-id'({ a, b, room, record, open, config, peers }) {
        const killedAt = now();
        await b.kill();
        const next = await open();
        next.id = b.id;
        peers.push(next);
        const since = now();
        await next.start(config, room);
        const result = await connect(a, next, since);
        record.restart = result;
        record.reconnectConnectedSec = result.connectedSec;
        requireConnected(result, 'restart with the same node id');
        record.reconnectSec = Math.max(result.connectedSec, result.echoSec);
        record.killToReconnectSec = (since - killedAt) / 1000 + record.reconnectSec;
    },

    async 'relay-outage'({ a, b, room, record, open, config, peers, relay }) {
        relay.outage();
        try {
            record.outage = { sent: 0, echoed: 0 };
            for (let i = 0; i < 5; i += 1) {
                record.outage.sent += 1;
                if (await a.ping(b, 900)) record.outage.echoed += 1;
                await sleep(1000);
            }
        } finally {
            relay.restore();
        }
        const third = await open();
        peers.push(third);
        const since = now();
        await third.start(config, room);
        const result = await connect(a, third, since);
        record.thirdPeer = result;
        record.reconnectConnectedSec = result.connectedSec;
        if (record.outage.echoed !== record.outage.sent) throw new Error(`relay outage: ${record.outage.echoed}/${record.outage.sent} echoes`);
        requireConnected(result, 'third peer after relay restore');
        // Here reconnectSec is the time for a new peer to join after the relay returns.
        record.reconnectSec = Math.max(result.connectedSec, result.echoSec);
    },
};

async function runTrial(env, pair, scenario, record) {
    const kinds = pair.split('-');
    const openKind = kind => (kind === 'web' ? WebPeer.open(env.browser, env.origin) : NativePeer.open());
    const room = `eval-${randomUUID()}`;
    const config = {
        signaling: {
            mode: 'nostr_auto',
            nostr: {
                relays: [env.relay.url], discoveryKind: 25049, messageKind: 25050, ttlSeconds: 600,
                maxClockSkewSeconds: 300, inviteSalt: 'mistlib-peer-eval', inviteCode: randomUUID(),
            },
        },
        // The engine defaults point at public servers: no STUN/TURN, and the
        // unused WebSocket signaling URL is pointed at the loopback relay.
        iceServers: [],
        signalingUrl: env.relay.url,
    };
    const peers = [];
    try {
        for (const kind of kinds) peers.push(await openKind(kind));
        const [a, b] = peers;
        const since = now();
        await Promise.all([a.start(config, room), b.start(config, room)]);
        const first = await connect(a, b, since);
        record.firstConnectSec = first.connectedSec;
        record.rttSuccessSec = first.echoSec;
        record.echoAttempts = first.echoAttempts;
        record.roomJoinedSec = [await joinedSec(a, since), await joinedSec(b, since)];
        requireConnected(first, 'first connection');
        record.firstConnectOk = true;

        // Plain messages: one send each, no retry. Each echo is matched on its unique
        // body, and sequential sends keep them in order.
        for (let i = 0; i < 5; i += 1) {
            const reply = await a.ping(b, 5000);
            if (!reply) throw new Error(`message ${i + 1}/5: no matching echo within 5 s`);
            record.rttMs.push(reply.rttMs);
        }
        await scenarios[scenario]({ a, b, room, record, config, peers, relay: env.relay, open: () => openKind(kinds[1]) });
    } catch (error) {
        const pageErrors = peers.flatMap(peer => peer.errors ?? []);
        record.error = redact([error.message, ...pageErrors].join(' | '), [env.relay.url, room, ...peers.map(peer => peer.id)]);
        if (error instanceof IsolationError) throw error;
    } finally {
        env.relay.restore();
        await Promise.all(peers.map(peer => peer.close()));
    }
}

async function main() {
    const options = parseArgs(process.argv.slice(2));
    const resultsDir = path.join(HERE, 'results');
    await mkdir(resultsDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const jsonl = path.join(resultsDir, `${stamp}.jsonl`);

    const env = {};
    const records = [];
    try {
        env.relay = await startRelay();
        env.server = await startPageServer();
        env.origin = env.server.origin;
        env.browser = await chromium.launch({
            args: [
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
                // Without this, host candidates are .local names resolved by LAN multicast.
                ...(options.keepMdns ? [] : ['--disable-features=WebRtcHideLocalIpsWithMdns']),
            ],
        });
        const versions = await collectVersions(env, options);
        console.log(JSON.stringify(versions, null, 2));
        const version = `mistlib native ${versions.native.engine} / wasm ${versions.wasm.engine} / web ${versions.webWrapper}`;

        for (const pair of options.pairs) {
            for (const scenario of options.scenarios) {
                for (let trial = 1; trial <= options.trials; trial += 1) {
                    const record = {
                        condition: 'L0-loopback', pair, scenario, trial, timestamp: new Date().toISOString(), version,
                        // No TURN server is configured, so a connection can only be direct.
                        path: 'direct', firstConnectOk: false, firstConnectSec: null, reconnectConnectedSec: null, peerDisconnectedSec: null, rttSuccessSec: null, reconnectSec: null, rttMs: [], error: null,
                    };
                    await runTrial(env, pair, scenario, record);
                    records.push(record);
                    await appendFile(jsonl, `${JSON.stringify(record)}\n`);
                    console.log(`${pair} ${scenario} ${trial}/${options.trials}: ${record.error ?? 'ok'}`);
                }
            }
        }

        const notRun = [
            'Firefox', 'WebKit', 'Unity Editor', 'Unity player', 'Windows', 'macOS', 'Mobile devices',
            'Real network conditions C1–C4 (NAT, separate networks, TURN)',
            ...PAIRS.filter(p => !options.pairs.includes(p)).map(p => `Pair ${p}`),
            ...SCENARIOS.filter(s => !options.scenarios.includes(s)).map(s => `Scenario ${s}`),
        ];
        const markdown = renderMarkdown({ versions, summary: summarize(records), notRun, options });
        await writeFile(path.join(resultsDir, `${stamp}.md`), markdown);
        console.log(`\n${markdown}\nResults: ${jsonl}`);
        if (records.some(record => record.error)) process.exitCode = 1;
    } finally {
        await env.browser?.close();
        env.server?.close();
        await env.relay?.close();
    }
}

await main();
