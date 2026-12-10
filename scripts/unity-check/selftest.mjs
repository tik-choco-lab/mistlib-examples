// Runs browser-peer.mjs (loopback relay) against fake_unity.py: one session, then five
// sessions in one process with a new browser peer per session (--fresh-browser). Without
// --fresh-browser, engine 0.8.0-beta.6 often leaves the third session unanswered
// (COMPATIBILITY.md, Known issues), which is an engine limit, not a harness failure.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { HERE } from './lib.mjs';

async function run(sessions, extra = []) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'mistlib-unity-check-'));
    const config = path.join(dir, 'config.json');
    const children = [];
    const start = (command, args, onData) => {
        const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'inherit'] });
        children.push(child);
        child.stdout.on('data', data => { process.stdout.write(data); onData?.(String(data)); });
        const exit = new Promise(resolve => {
            child.once('error', () => resolve(1));
            child.once('close', code => resolve(code ?? 1));
        });
        return { child, exit };
    };
    try {
        console.log(`--- sessions=${sessions} ${extra.join(' ')}`);
        let output = '';
        let ready;
        const isReady = new Promise(resolve => { ready = resolve; });
        const peer = start(process.execPath,
            [path.join(HERE, 'browser-peer.mjs'), '--sessions', String(sessions), '--timeout', '180', '--config-out', config, ...extra],
            data => { output += data; if (output.includes('READY:')) ready(true); });
        if (!await Promise.race([isReady, peer.exit.then(() => false)])) return false;
        const fake = start('python3', ['-I', path.join(HERE, 'fake_unity.py'),
            '--config', config, '--sessions', String(sessions), '--require-loopback']);
        const codes = await Promise.all([
            peer.exit,
            fake.exit.then(code => { if (code) peer.child.kill(); return code; }),
        ]);
        return codes.every(code => code === 0);
    } finally {
        for (const child of children) child.kill();
        await rm(dir, { recursive: true, force: true });
    }
}

for (const [sessions, extra] of [[1, []], [5, ['--fresh-browser']]]) {
    if (!await run(sessions, extra)) {
        console.error(`self-test FAILED at sessions=${sessions} ${extra.join(' ')}`);
        process.exit(1);
    }
}
console.log('self-test OK (native stand-in, not Unity)');
