# Loopback peer evaluation

`just peer-eval` measures first connection, message round trips and reconnection
between MistLib peers on one computer. Everything runs on this host: a small
Nostr relay on `127.0.0.1`, the native engine through the Python wrapper, and the
WebAssembly engine through the Web wrapper in Playwright's Chromium. STUN/TURN
servers are switched off (`iceServers: []`), so no public relay or STUN server is
contacted. Results describe the libraries, not real networks.

## Requirements

- Linux x86_64 (the native engine in `target/release`), Python 3, Node 22.
- `just fetch 0.8.0-beta.10` at the repository root (native engine and `mistlib-wasm/pkg`).
- The first run installs `playwright` and `ws` into `scripts/peer-eval/node_modules`.
  If Chromium for Playwright 1.65.2 is missing, run
  `node scripts/peer-eval/node_modules/playwright/cli.js install chromium` once.

## Usage

```bash
just peer-eval                                  # 20 trials of every pair and scenario
just peer-eval --pairs web-native --trials 5    # a subset
just peer-eval --scenarios rejoin,restart
just peer-eval --verify-published               # also compare the local WASM with jsDelivr (one download)
```

Pairs: `native-native`, `web-native` (the Chromium page starts each exchange),
`native-web` (the native peer starts) and `web-web` (two Chromium contexts).
Every trial uses a fresh room, invite code and peers, and then:

1. both peers initialize and join; **first connect** is the time until both report
   `PEER_CONNECTED`, and `rttSuccessSec` is the time until the first message comes
   back (the tc-docs P2P connectivity protocol, 30 s limit);
2. five more messages are sent one at a time and echoed (**message RTT**);
3. one scenario runs:

| Scenario | What happens to the second peer | Reconnect time is measured from |
| --- | --- | --- |
| `rejoin` | Leaves every room, waits 1 s, joins the same room again with the same engine and node id | the second join |
| `rejoin-new-id` | Leaves, waits 1 s, initializes again with a new node id in the same process or page, joins | the new initialization |
| `restart` | Process killed or browser context closed, then a new peer with a new node id joins | the new peer's start |
| `relay-outage` | Stays connected while the relay is down for 5 s (each message must still arrive), then a third peer joins after the relay returns | the third peer's start |

Each run writes `results/<time>.jsonl` (one line per trial, using the
`condition`, `rttSuccessSec`, `path`, `version` and `timestamp` fields of the
tc-docs protocol with `condition: "L0-loopback"`) and `results/<time>.md` (versions,
success rates, median / p95 / max times, and what was not run). Node ids, rooms and
addresses are not written to the results.

Set `PEER_EVAL_DEBUG=/tmp/peer-eval` to write each native peer's engine log to
`/tmp/peer-eval.<pid>` (add `RUST_LOG=debug` for more detail). These logs do contain
node ids and local addresses.
