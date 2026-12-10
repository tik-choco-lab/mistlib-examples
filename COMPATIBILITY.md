# Compatibility and verified scope

Peers connect only when they load the **same MistLib engine version**. Before you
connect two apps, check that both sides use a row from the same column below.
Each app can report the engine it loaded: `getVersion()` (Web),
`MistEngine.I.GetVersion()` (Unity) and `get_version()` (Python).

Last checked: 2026-12-10.

## Which versions work together

| Package | Works with the demos in this repository (engine 0.8.0-beta.6) | Older release line (engine 0.7.x) |
| --- | --- | --- |
| Browser demos and tutorial ([GitHub Pages](https://tik-choco-lab.github.io/mistlib-examples/)) | Load `@tik-choco/mistlib@0.8.0-beta.6` from jsDelivr | — |
| `@tik-choco/mistlib` (npm, engine WASM) | `0.8.0-beta.6` (`beta` tag) | `0.7.3` (`latest` tag) |
| `@tik-choco/mistlib-web` (npm, Web wrapper) | `0.3.1-beta.7` (`beta` tag), which requires engine 0.8.0-beta.6 | `0.3.0` (`latest` tag), which requires engine 0.7.1 |
| Native engine ([mistlib releases](https://github.com/tik-choco-lab/mistlib/releases)) | `v0.8.0-beta.6` (`just fetch 0.8.0-beta.6`) | `v0.7.3` |
| Unity wrapper in this repository (`wrappers/unity`, `MistLib.MistEngine`) | Engine 0.8.0-beta.6 from `just fetch` | — |
| [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) (`TikChoco.MistLib.MistClient`) | — | Bundles engine 0.7.1 |
| Python wrapper (`wrappers/python`) | Engine 0.8.0-beta.6 from `just fetch` | — |

Things that commonly stop the first connection:

- `npm i @tik-choco/mistlib-web` without a version installs `0.3.0` (`latest`), which
  needs engine 0.7.1 and does not meet the browser demos. Install the pinned pair:
  `npm i @tik-choco/mistlib@0.8.0-beta.6 @tik-choco/mistlib-web@0.3.1-beta.7`.
- The mistlib-unity package (engine 0.7.1) does not meet the browser tutorial
  (engine 0.8.0-beta.6). To connect Unity to the browser demos, use the Unity wrapper in
  this repository. Both Unity packages are named `com.tik-choco.mistlib`; install only one.
  A native spot check in mistlib-unity saw 0.7.1 and 0.8.0-beta.6 peers connect, but mixed
  versions are not supported and that check did not include a browser.
- Unity and Python default to a local relay (`ws://127.0.0.1:7777`), while the browser
  uses public relays. See [Exchange messages between Unity and a browser](README.md#exchange-messages-between-unity-and-a-browser).

## Which Unity package to use

| | Unity wrapper in this repository (**recommended**) | [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) |
| --- | --- | --- |
| Use it when | Unity talks to browsers, the demos here, Python, or native `v0.8.0-beta.6`. The default for new Unity work | Every peer is Unity or native on engine 0.7.1, and you want a Git URL install with the engine bundled |
| C# API | `MistLib.MistEngine` | `TikChoco.MistLib.MistClient`, `MistRuntimeHost` |
| Package version / engine | `0.2.0` / 0.8.0-beta.6 from `just fetch 0.8.0-beta.6` | `0.7.1` / 0.7.1, bundled |
| Install | Clone this repository, run `just fetch 0.8.0-beta.6`, then **Install package from disk** with `wrappers/unity/MistLib/package.json` | UPM Git URL, tag `v0.7.1` |
| Meets the browser tutorial | Yes | No |
| Checked in a Unity Editor | No | No |

The two APIs are not interchangeable: code written for `MistEngine` does not compile against
`MistClient`, and the reverse is also true. Check a Unity integration in two separate steps,
the first message exchange with a browser and repeated Play Mode sessions in one Editor, as
described in [Exchange messages between Unity and a browser](README.md#exchange-messages-between-unity-and-a-browser).
The [`mistlib-examples` agent skill](skills/mistlib-examples/SKILL.md) follows this table, and
`just check` fails when the skill's versions, links or Unity configuration disagree with this
file or the README.

## Platforms

| Package | Platforms |
| --- | --- |
| Browser demos | Current desktop and mobile browsers in a secure context (`https://` or `localhost`) |
| Native engine 0.8.0-beta.6 | Linux x86_64, Windows x86_64, macOS on Apple silicon |
| Unity wrapper | Unity 6 (6000.0) or newer, on the native engine platforms above |
| Python wrapper | Python 3 on the native engine platforms above |

## What has been verified

Checked on 2026-12-10 with engine 0.8.0-beta.6 on Linux x86_64.

| Check | Result | How |
| --- | --- | --- |
| Engine artifacts of v0.8.0-beta.6 download for Linux, Windows, macOS and WASM | Pass | `just fetch 0.8.0-beta.6` |
| The published npm engine 0.8.0-beta.6 provides every export the Web wrapper uses | Pass | `node scripts/check-engine-api.mjs 0.8.0-beta.6` |
| jsDelivr serves the engine files the browser demos load | Pass | HTTP 200 for `mistlib_wasm.js` and `mistlib_wasm_bg.wasm` |
| Wrapper and script unit tests (Python, Web) | Pass | `just check` |
| Two native peers find each other through the public relays and connect | Pass | `just play-mode-check` |
| Repeated Unity Play Mode sessions, replayed natively: the same loaded engine initialized again with a new node id joins and reconnects | Pass, 3 of 3 sessions | `just play-mode-check` |
| Callbacks after leaving a connected room | None within 5 s after `leave_all_rooms()` returns | `just play-mode-check` |
| Callbacks after leaving while a join is still starting | One late `RoomJoinFailed` ("join cancelled by leave"), about 1 s after `leave_all_rooms()` returns. The Unity wrapper now waits for it when Play Mode ends | `just play-mode-check` |
| The browser side of the two Unity checks against a native stand-in for Unity, on a loopback relay: first exchange (1 session), then 5 repeated sessions in one process with a new browser peer per session | Pass, 4 of 4 runs | `just unity-check-selftest` |
| Agent skill versions, links, Unity configuration and quoted log lines match COMPATIBILITY.md, the READMEs and the code | Pass | `just check` (`scripts/check-skills.mjs`) |
| The published [5-minute tutorial](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/) (GitHub Pages, engine 0.8.0-beta.6 from jsDelivr): a second page opens the **Room link**, both pages reach `Connected!`, and a message and a reply give `Round trip complete!` through the public relays | Pass, 3 of 3 runs, round trip 1.8–3.1 s after the first page opened | Two headless Chromium pages (Playwright 1.65.2) on one Linux computer, not a repository recipe |

`just play-mode-check` calls the native library in the same order as repeated Play Mode
sessions in one Unity Editor. It needs internet access for the public relays.
`just unity-check-selftest` replaces Unity with the Python wrapper, so it runs no C#; see
[scripts/unity-check](scripts/unity-check/README.md).

## Loopback evaluation: first connection, messages and reconnection

Measured on 2026-12-10 with `just peer-eval` ([how it works](scripts/peer-eval/README.md)).
Both peers and a Nostr relay ran on one Linux computer (`127.0.0.1`) with STUN/TURN
switched off, so no public relay or STUN server was contacted. A system-call trace of a
shorter run found no data sent to any address outside the computer. These numbers describe the libraries on one
computer, not real networks.

| SDK | Version used |
| --- | --- |
| Native engine | `libmistlib.so` v0.8.0-beta.6 from `just fetch` (commit `fdf974c`, sha256 `e697373b…a7fd197`), called through the Python wrapper in this repository (Python 3.14.4) |
| Web engine | `@tik-choco/mistlib` 0.8.0-beta.6 (commit `fdf974c`); `mistlib_wasm.js`, `mistlib_wasm_bg.wasm` and the worker snippets are identical to the files jsDelivr serves |
| Web wrapper | `@tik-choco/mistlib-web` 0.3.1-beta.7; `index.js`, `options.js`, `index.d.ts` and `package.json` are identical to the npm release |
| Browser | Chromium 159.0.8154.6 (Playwright 1.65.2, headless) |
| Unity wrapper | Not run (no Unity Editor on the test computer) |

Each pair ran 100 trials: 20 for each of the five scenarios. Every trial started new peers in a new room. "Web" is a
Chromium page and "native" is a Python process; the first peer of the pair starts each message exchange.

| Pair | First connection (both report `PeerConnected`, then a message round trip within 30 s) | Time to first round trip, median / p95 / max | Message RTT after connecting |
| --- | --- | --- | --- |
| native → native | 100 / 100 | 0.52 / 0.89 / 0.93 s | 0.2 ms median |
| web → native | 100 / 100 | 0.75 / 1.15 / 1.23 s | 0.2 ms median |
| native → web | 100 / 100 | 0.72 / 1.12 / 1.23 s | 0.2 ms median |
| web → web | 100 / 100 | 0.76 / 1.15 / 1.25 s | 0.2 ms median |

In all 400 trials, five more messages sent one at a time were each echoed back intact (RTT 0.2–0.3 ms median per pair). Reconnection,
20 trials per pair and scenario (median / max over all four pairs, until a message round trip succeeds):

| Scenario | Succeeded | Reconnect time | Notes |
| --- | --- | --- | --- |
| Leave, then join the same room again with a **new node id** in the same process or page | 80 / 80 | 0.02–0.30 s / 0.40 s | The remaining peer reports `PeerDisconnected` at once |
| App restart (process killed or page closed) with a **new node id** | 80 / 80 | 0.36–0.59 s / 0.95 s | The remaining peer reports the old peer gone 7.5–13 s (median) after it stopped |
| Relay down for 5 s while connected | 80 / 80 | — | Every message during the outage arrived (400 / 400). A new peer joined 3.0–3.4 s (max 4.1 s) after the relay returned |
| Leave, then join again with the **same node id** | 80 / 80 | 8.0–8.3 s / 10.2 s | `PeerConnected` arrives within 0.3 s, but messages from the remaining peer are held for about 8 s. See [Known issues](#known-issues) |
| App restart with the **same node id** | 80 / 80 | 8.3–10.1 s / 27.4 s | Same delay; in web → web, `PeerConnected` itself took up to 19.4 s |

Every trial reconnected within the 30-second limit, but the two same-node-id cases are slow.

## Known issues

**Joining again under the same node id delays messages by about 8 seconds (engine
0.8.0-beta.6).** A peer that leaves and joins again with the same node id, or restarts
with a fixed node id, sees `PeerConnected` right away. However, the remaining peers keep
numbering their messages to it from where they stopped, while the returning peer expects
to start again from 1. It holds those messages until an 8-second gap timeout. This affects
every SDK: Web `leaveAllRooms()` then `joinRoom()` on the same `MistNode`, Python
`leave_all_rooms()` then `join_room()`, Unity `LeaveAllRooms()` then `JoinRoom()`, a fixed
Unity **Custom Node Id**, and `just cli --id` with the same id after a restart.

Use a new node id each time:

- Web: after `leaveAllRooms()`, create a new `MistNode(crypto.randomUUID(), options)` and
  call `init()` and `joinRoom()` on it. The demos in this repository already do this.
- Python: after `leave_all_rooms()`, create a new `MistNode` with a new id.
- Unity: leave **Custom Node Id** empty so that each Play Mode session and each app launch
  gets a new id. `MistEngine` keeps its id for the whole session, so there is no tested
  way yet to rejoin within one session without the delay.

The engine's development branch resets the counters on rejoin. In a local build of
mistlib `main` (commit `158e5aa`, not released), leaving and joining again with the same
id reconnected in 0.02 s (median of 20). After a restart with the same id, however,
`PeerConnected` took 11 s (median of 20), because the remaining peer kept the dead
connection until it timed out. Keep using new node ids until a release fixes both cases.

**A peer that stays in a room stops answering new node ids after a few have come and gone
(engine 0.8.0-beta.6).** Each peer answers discovery from at most two new identities at a time,
and identities that left keep those slots for several minutes. Measured on 2026-12-10 on a
loopback relay: a browser peer that stayed in the room answered the first two or three Unity
sessions replayed by `fake_unity.py`, then a later session got no answer within 40–60 s (in 3 of
3 runs). A long-lived native peer behaved the same with new processes (the fourth newcomer waited
more than 150 s). This hits repeated Play Mode sessions against one open browser tab. Reload the
tab (or restart the other peer) and enter Play Mode again. According to the engine's
development notes, an unreleased change frees a slot when its connection ends; it was not
tested here.

## Not verified yet

- The Unity wrapper inside a Unity Editor. Its C# changes were reviewed but not compiled
  here, and the Play Mode results above come from the native replay, not from Unity. The
  Unity tests in `scripts/unity-check` (first exchange and repeated Play Mode) have not been
  compiled or run either.
- Unity players and the native engine on Windows and macOS.
- A Unity or Python peer connecting to the browser tutorial through the public relays. On
  the loopback relay, Python and browser peers connected in both directions.
- The browser demo pages other than the 5-minute tutorial. The tutorial check above ran both
  pages on one computer, so it says nothing about two devices or other browsers.
- Firefox, Safari and other WebKit browsers, and phones.
- Real networks: two devices on one LAN, devices behind different home routers, mobile
  data or CGNAT, and blocked UDP. MistLib ships no TURN server, so connections through
  strict NATs or firewalls may fail.
- The mistlib-unity package (engine 0.7.1), and whether engine 0.7.1 and 0.7.3 peers connect to each other.
