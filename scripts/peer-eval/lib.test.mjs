import assert from 'node:assert/strict';
import test from 'node:test';
import { describe, externalUrls, median, parseArgs, percentile, redact, renderMarkdown, summarize } from './lib.mjs';

test('median and nearest-rank percentile ignore nulls', () => {
    assert.equal(median([3, null, 1, 2]), 2);
    assert.equal(median([4, 1, 3, 2]), 2.5);
    assert.equal(percentile(Array.from({ length: 20 }, (_, i) => i + 1), 95), 19);
    assert.deepEqual(describe([null]), { n: 0, median: null, p95: null, max: null });
});

test('summarize groups by pair and scenario', () => {
    const base = { pair: 'web-web', scenario: 'rejoin', firstConnectOk: true, firstConnectSec: 1, reconnectSec: 2, rttMs: [3, 5] };
    const [row] = summarize([base, { ...base, error: 'timeout', reconnectSec: null, rttMs: [] }]);
    assert.equal(row.trials, 2);
    assert.equal(row.successes, 1);
    assert.equal(row.successRate, 0.5);
    assert.equal(row.firstConnects, 2);
    assert.equal(row.reconnectSec.n, 1);
    assert.equal(row.rttMs.median, 4);
});

test('parseArgs validates selections', () => {
    assert.equal(parseArgs([]).trials, 20);
    assert.deepEqual(parseArgs(['--pairs', 'web-web', '--trials', '2']).pairs, ['web-web']);
    assert.throws(() => parseArgs(['--pairs', 'x']));
    assert.throws(() => parseArgs(['--trials', '0']));
    assert.throws(() => parseArgs(['--nope']));
});

test('redact removes addresses and identifiers', () => {
    assert.equal(redact('peer abc at 192.168.1.5 / abcd1234-ab.local', ['abc']), 'peer <id> at <ip> / <host>');
});

test('externalUrls reports only non-loopback endpoints', () => {
    const config = JSON.stringify({ relays: ['ws://127.0.0.1:1234'], iceServers: [{ urls: ['stun:stun.example.org:3478'] }] });
    assert.deepEqual(externalUrls(config), ['stun:stun.example.org:3478']);
    assert.deepEqual(externalUrls('{"relays":["ws://localhost:1"]}'), []);
    assert.equal(externalUrls('"ws://127.0.0.1.example.org"').length, 1);
});

test('renderMarkdown prints a dash for missing numbers', () => {
    const summary = summarize([{ pair: 'web-web', scenario: 'restart', error: 'x' }]);
    const text = renderMarkdown({ versions: {}, summary, notRun: ['Firefox'], options: { trials: 1 } });
    assert.match(text, /\| web-web \| restart \| 1 \| 0\/1 \(0\.0%\) \| 0\/1 \| – \/ – \/ – \|/);
    assert.match(text, /- Firefox/);
});
