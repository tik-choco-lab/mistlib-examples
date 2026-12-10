// Pure logic for the loopback evaluation: argument parsing, statistics, redaction
// and the Markdown summary. No npm, browser or network dependencies.

// The first peer starts each exchange: web-native has the page initiate, native-web the native peer.
export const PAIRS = ['native-native', 'web-native', 'native-web', 'web-web'];
export const SCENARIOS = ['rejoin', 'rejoin-new-id', 'restart', 'restart-same-id', 'relay-outage'];

export function parseArgs(argv) {
    const options = { pairs: PAIRS, scenarios: SCENARIOS, trials: 20, verifyPublished: false, keepMdns: false };
    const list = (value, allowed, flag) => {
        const items = String(value ?? '').split(',').filter(Boolean);
        const unknown = items.filter(item => !allowed.includes(item));
        if (!items.length || unknown.length) {
            throw new Error(`${flag} expects a comma-separated subset of ${allowed.join(',')}`);
        }
        return items;
    };
    for (let i = 0; i < argv.length; i += 1) {
        const flag = argv[i];
        if (flag === '--pairs') options.pairs = list(argv[++i], PAIRS, flag);
        else if (flag === '--scenarios') options.scenarios = list(argv[++i], SCENARIOS, flag);
        else if (flag === '--trials') {
            options.trials = Number(argv[++i]);
            if (!Number.isInteger(options.trials) || options.trials < 1) throw new Error('--trials expects a positive integer');
        } else if (flag === '--verify-published') options.verifyPublished = true;
        else if (flag === '--keep-mdns') options.keepMdns = true;
        else throw new Error(`unknown argument: ${flag}`);
    }
    return options;
}

const finite = values => values.filter(value => typeof value === 'number' && Number.isFinite(value)).sort((a, b) => a - b);

export function median(values) {
    const sorted = finite(values);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Nearest-rank percentile. */
export function percentile(values, p) {
    const sorted = finite(values);
    if (!sorted.length) return null;
    return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)];
}

export function describe(values) {
    const sorted = finite(values);
    return { n: sorted.length, median: median(sorted), p95: percentile(sorted, 95), max: sorted.at(-1) ?? null };
}

export function summarize(records) {
    const groups = new Map();
    for (const record of records) {
        const key = `${record.pair}\u0000${record.scenario}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(record);
    }
    return [...groups.values()].map(group => {
        const successes = group.filter(record => !record.error).length;
        const firstConnects = group.filter(record => record.firstConnectOk).length;
        return {
            pair: group[0].pair,
            scenario: group[0].scenario,
            trials: group.length,
            successes,
            successRate: successes / group.length,
            firstConnects,
            firstConnectSec: describe(group.map(record => record.firstConnectSec)),
            reconnectConnectedSec: describe(group.map(record => record.reconnectConnectedSec)),
            reconnectSec: describe(group.map(record => record.reconnectSec)),
            peerDisconnectedSec: describe(group.map(record => record.peerDisconnectedSec)),
            rttMs: describe(group.flatMap(record => record.rttMs ?? [])),
        };
    });
}

/** Removes IP addresses and the given identifiers from free-form error text. */
export function redact(text, identifiers = []) {
    // Addresses first, so that an identifier inside an mDNS name cannot split it.
    let out = String(text)
        .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '<ip>')
        .replace(/\b(?:[0-9a-f]{1,4}:){3,7}[0-9a-f]{1,4}\b/gi, '<ip>')
        .replace(/\b[0-9a-f-]{8,}\.local\b/gi, '<host>');
    for (const id of identifiers.filter(Boolean)) out = out.split(id).join('<id>');
    return out;
}

/** STUN/TURN or relay URLs in a config dump that do not point at this host. */
export function externalUrls(configJson) {
    const urls = String(configJson).match(/(?:stuns?|turns?|wss?|https?):[^"\\\s,\]}]+/g) ?? [];
    return urls.filter(url => !/^(?:stuns?|turns?|wss?|https?):(?:\/\/)?(?:127\.0\.0\.1|localhost|\[::1\])(?=[:/?]|$)/.test(url));
}

const number = (value, digits) => (value === null ? '–' : value.toFixed(digits));
const triple = (stats, digits) => `${number(stats.median, digits)} / ${number(stats.p95, digits)} / ${number(stats.max, digits)}`;

export function renderMarkdown({ versions, summary, notRun, options }) {
    return [
        '# MistLib loopback device evaluation',
        '',
        'Condition `L0-loopback`: both peers and the Nostr relay run on one host. These are not real-network results.',
        '',
        `Trials per pair and scenario: ${options.trials}. Chromium mDNS ICE candidates: ${options.keepMdns ? 'enabled (browser default)' : 'disabled by launch flag'}.`,
        '',
        '## Versions',
        '',
        '```json',
        JSON.stringify(versions, null, 2),
        '```',
        '',
        '## Results',
        '',
        'A trial succeeds when the first connection, five messages and the scenario all succeed.',
        '"first connect" counts trials whose first connection and first echo succeeded within 30 s.',
        '"PEER_CONNECTED again" is when both sides report the peer again; "reconnect" also waits for a',
        'message round trip. "departure seen" is how long the remaining peer takes to report',
        'PEER_DISCONNECTED (capped at 30 s; not measured for relay-outage). Times are median / p95 / max.',
        '',
        '| pair | scenario | trials | success rate | first connect | first connect (s) | PEER_CONNECTED again (s) | reconnect (s) | departure seen (s) | message RTT (ms) |',
        '| --- | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- |',
        ...summary.map(row => `| ${row.pair} | ${row.scenario} | ${row.trials} | ${row.successes}/${row.trials} (${(row.successRate * 100).toFixed(1)}%) | ${row.firstConnects}/${row.trials} | ${triple(row.firstConnectSec, 2)} | ${triple(row.reconnectConnectedSec, 2)} | ${triple(row.reconnectSec, 2)} | ${triple(row.peerDisconnectedSec, 2)} | ${triple(row.rttMs, 1)} |`),
        '',
        '## Not run',
        '',
        ...notRun.map(item => `- ${item}`),
        '',
    ].join('\n');
}
