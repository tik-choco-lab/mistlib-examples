# Compatibility and verified scope

Connecting peers that load the **same MistLib engine version** is the supported
configuration. Mixing engine versions is not supported, even where a particular pair has
been seen to connect; such observations are recorded per pair below and do not extend to
other pairs. Before you connect two apps, check that both sides use a row from the same
column below.
Each app can report the engine it loaded: `getVersion()` (Web),
`MistEngine.I.GetVersion()` (Unity) and `get_version()` (Python).

Last checked: 2026-12-25.

## Which versions work together

| Package | Works with the demos in this repository (engine 0.8.0-beta.10) | Older release line (engine 0.7.x) |
| --- | --- | --- |
| Browser demos and tutorial ([GitHub Pages](https://tik-choco-lab.github.io/mistlib-examples/)) | Load `@tik-choco/mistlib@0.8.0-beta.10` from jsDelivr | — |
| `@tik-choco/mistlib` (npm, engine WASM) | `0.8.0-beta.10` (`beta` tag) | `0.7.3` (`latest` tag) |
| `@tik-choco/mistlib-web` (npm, Web wrapper) | Not on npm yet. Install `wrappers/web` from this repository (see below); it becomes `0.3.1-beta.8`, a release candidate awaiting approval. npm has `0.3.1-beta.7` (`beta` tag), which requires engine 0.8.0-beta.6 and does not meet the demos | `0.3.0` (`latest` tag), which requires engine 0.7.1 |
| Native engine ([mistlib releases](https://github.com/tik-choco-lab/mistlib/releases)) | `v0.8.0-beta.10` (`just fetch 0.8.0-beta.10`) | `v0.7.3` |
| Unity wrapper in this repository (`wrappers/unity`, `MistLib.MistEngine`) | Engine 0.8.0-beta.10 from `just fetch` | — |
| [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) (`TikChoco.MistLib.MistClient`) | — | Bundles engine 0.7.1 |
| Python wrapper (`wrappers/python`) | Engine 0.8.0-beta.10 from `just fetch` | — |

Things that commonly stop the first connection:

- `npm i @tik-choco/mistlib-web` without a version installs `0.3.0` (`latest`), which
  needs engine 0.7.1 and does not meet the browser demos.
- The Web wrapper for engine 0.8.0-beta.10 is not on npm yet. `@tik-choco/mistlib-web@beta`
  (0.3.1-beta.7) requires engine 0.8.0-beta.6. Until the release candidate 0.3.1-beta.8 is
  approved and published, install the engine from npm and the wrapper from this repository:
  `git clone https://github.com/tik-choco-lab/mistlib-examples.git`,
  `git -C mistlib-examples checkout develop`, `npm pack ./mistlib-examples/wrappers/web`, then
  `npm i @tik-choco/mistlib@0.8.0-beta.10 ./tik-choco-mistlib-web-0.3.1-beta.8.tgz`. Check what npm
  has with `npm view @tik-choco/mistlib-web@beta version peerDependencies`. The checkout is
  needed because the default branch (`main`) still packs 0.3.1-beta.7. The demos load the
  wrapper from this repository, so they are not affected.
- The released MISTL 0.4.0-beta.3 builds engine 0.8.0-beta.7 (mistlib commit `8ec9705`), not
  0.8.0-beta.10. Connecting MISTL and these demos was not tested here.
- A page that was opened before the demos moved to 0.8.0-beta.10 keeps its older engine until it
  is reloaded. Reload every open tab. In a room with two or more peers on 0.8.0-beta.6 or
  earlier, the direct connections of a restarted 0.8.0-beta.10 peer may not come back
  ([measured in mistlib](https://github.com/tik-choco-lab/mistlib/blob/v0.8.0-beta.10/COMPATIBILITY.md#a-restarted-peer-in-a-room-with-older-versions)).
- The mistlib-unity package (engine 0.7.1) does not meet the browser tutorial
  (engine 0.8.0-beta.10). To connect Unity to the browser demos, use the Unity wrapper in
  this repository. Both Unity packages are named `com.tik-choco.mistlib`; install only one.
  A native spot check in mistlib-unity saw 0.7.1 and 0.8.0-beta.6 peers connect. That result
  covers only that pair, did not include a browser or engine 0.8.0-beta.10, and does not make
  mixed versions supported.
- Unity and Python default to a local relay (`ws://127.0.0.1:7777`), while the browser
  uses public relays. See [Exchange messages between Unity and a browser](README.md#exchange-messages-between-unity-and-a-browser).

## Which Unity package to use

| | Unity wrapper in this repository (**recommended**) | [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) |
| --- | --- | --- |
| Use it when | Unity talks to browsers, the demos here, Python, or native `v0.8.0-beta.10`. The default for new Unity work | Every peer is Unity or native on engine 0.7.1, and you want a Git URL install with the engine bundled |
| C# API | `MistLib.MistEngine` | `TikChoco.MistLib.MistClient`, `MistRuntimeHost` |
| Package version / engine | `0.2.0` / 0.8.0-beta.10 from `just fetch 0.8.0-beta.10` | `0.7.1` / 0.7.1, bundled |
| Install | Clone this repository, run `just fetch 0.8.0-beta.10`, then **Install package from disk** with `wrappers/unity/MistLib/package.json` | UPM Git URL, tag `v0.7.1` |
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
| Native engine 0.8.0-beta.10 | Linux x86_64, Windows x86_64, macOS on Apple silicon |
| Unity wrapper | Unity 6 (6000.0) or newer, on the native engine platforms above |
| Python wrapper | Python 3 on the native engine platforms above |

## What has been verified

Checked on 2026-12-25 with engine 0.8.0-beta.10 on Linux x86_64.

| Check | Result | How |
| --- | --- | --- |
| Engine artifacts of v0.8.0-beta.10 download for Linux, Windows, macOS and WASM | Pass | `just fetch 0.8.0-beta.10` |
| The published npm engine 0.8.0-beta.10 provides every export the Web wrapper uses | Pass, 45 of 45 exports | `node scripts/check-engine-api.mjs 0.8.0-beta.10` |
| jsDelivr serves the engine files the browser demos load | Pass. `mistlib_wasm.js`, `mistlib_wasm_bg.wasm` and `package.json` are identical to the release's WASM bundle | `curl` and `cmp` |
| Wrapper and script unit tests (Python, Web) | Pass | `just check` |
| The Web wrapper release candidate (0.3.1-beta.8) installs next to the npm engine 0.8.0-beta.10 in an empty project, and its files are the ones the evaluations load | Pass. `npm i @tik-choco/mistlib@0.8.0-beta.10 <packed tarball>` installed both; the 5 packed files are identical to `wrappers/web`, and the npm engine files are identical to the release's WASM bundle | `npm pack` in `wrappers/web`, `npm ls`, `cmp`, `diff` |
| The browser side of the two Unity checks against a native stand-in for Unity, on a loopback relay: first exchange (1 session), then 5 repeated sessions in one process with a new browser peer per session | Pass, 1 of 1 run (6 of 6 sessions) | `just unity-check-selftest` |
| The same, with **one** browser peer kept open for 5 repeated sessions (what a developer with one open tutorial tab sees; engine 0.8.0-beta.6 left the third session unanswered in 3 of 3 runs) | Pass, 3 of 3 runs (15 of 15 sessions) | `scripts/unity-check/selftest.mjs` changed to run `browser-peer.mjs` without `--fresh-browser` |
| Repeated Play Mode call order against the native engine, through the public relays | Pass, 3 of 3 sessions, 0 callbacks after `leave_all_rooms` returned. When it was called while the join was still starting, one `RoomJoinFailed` followed after 0.9 s, as before | `just play-mode-check` |
| The 5-minute tutorial served from this repository on `localhost`, engine from jsDelivr, through the public relays | Pass. Message round trip between two Chromium pages in 3 of 3 runs, and between Chromium and Firefox in 1 of 1 run | Playwright |
| Agent skill versions, links, Unity configuration and quoted log lines match COMPATIBILITY.md, the READMEs and the code | Pass | `just check` (`scripts/check-skills.mjs`) |

All peers ran on one computer. The tutorial on GitHub Pages still serves engine 0.8.0-beta.6 until
this change reaches `main`; it has not been opened there with 0.8.0-beta.10.

With the earlier engines, the first connection of the tutorial was checked on 2026-12-12 through the public relays,
after a report that two tabs in a cloud-hosted Chrome both kept waiting. All peers ran on one
Linux computer with one internet connection:

| Case | Result |
| --- | --- |
| Tutorial on GitHub Pages (engine 0.8.0-beta.6), two Chromium pages | Round trip in 3 of 3 runs |
| This repository on `localhost` (engine 0.8.0-beta.7), Chromium and Firefox | Round trip in 1 of 1 run |
| WebRTC without direct UDP (`--force-webrtc-ip-handling-policy=disable_non_proxied_udp`), both engines | Both pages keep waiting, as in the report. The peers find each other but no connection opens; the tutorial now says so |
| No relay reachable | The tutorial reports that it could not start the connection; it does not show the waiting message |

Blocked UDP reproduces the symptom, but the cause in the reported environment is not confirmed.

`just play-mode-check` calls the native library in the same order as repeated Play Mode
sessions in one Unity Editor. It needs internet access for the public relays.
`just unity-check-selftest` replaces Unity with the Python wrapper, so it runs no C#; see
[scripts/unity-check](scripts/unity-check/README.md).

## Loopback evaluation: first connection, messages and reconnection

Measured on 2026-12-25 with `just peer-eval --trials 5 --verify-published` ([how it works](scripts/peer-eval/README.md)).
Both peers and a Nostr relay ran on one Linux computer (`127.0.0.1`) with STUN/TURN
switched off, so no public relay or STUN server was contacted. These numbers describe the
libraries on one computer, not real networks.

| SDK | Version used |
| --- | --- |
| Native engine | `libmistlib.so` v0.8.0-beta.10 from `just fetch` (commit `44b4137`, sha256 `a3546b25…27ca4b41`), called through the Python wrapper in this repository (Python 3.14.4) |
| Web engine | `@tik-choco/mistlib` 0.8.0-beta.10 (commit `44b4137`, `mistlib_wasm_bg.wasm` sha256 `f5dc9e54…46aede7b`), identical to the files jsDelivr serves |
| Web wrapper | `wrappers/web` in this repository, targeting engine 0.8.0-beta.10 (release candidate 0.3.1-beta.8; not on npm yet) |
| Browser | Chromium 159.0.8154.6 (Playwright 1.65.2, headless) |
| Unity wrapper | Not run (no Unity Editor on the test computer) |

Each pair ran 25 trials: 5 for each of the five scenarios. Every trial started new peers in a new
room. "Web" is a Chromium page and "native" is a Python process; the first peer of the pair starts
each message exchange. All 100 trials passed: the first connection and a message round trip, five
more echoed messages, and the scenario. Other light checks ran on the computer at the same time, so
do not read small differences from earlier runs as changes in the engine.

| Pair | First connection | Time to first round trip, median / max | Message RTT after connecting |
| --- | --- | --- | --- |
| native → native | 25 / 25 | 0.51–0.70 / 0.91 s | 0.2 ms median |
| web → native | 25 / 25 | 0.65–0.85 / 1.15 s | 0.2 ms median |
| native → web | 25 / 25 | 0.55–0.85 / 1.23 s | 0.2 ms median |
| web → web | 25 / 25 | 0.75–1.05 / 1.26 s | 0.2–0.3 ms median |

Reconnection, 5 trials per pair and scenario (range of the four pairs' medians / max, until a
message round trip succeeds):

| Scenario | Succeeded | Reconnect time | Notes |
| --- | --- | --- | --- |
| Leave, then join again with the **same node id** | 20 / 20 | 0.02–0.29 s / 0.31 s | Engine 0.8.0-beta.6 took 8.0–8.3 s (median) because messages were held for about 8 s |
| Leave, then join the same room again with a **new node id** in the same process or page | 20 / 20 | 0.02–0.29 s / 0.31 s | The remaining peer reports `PeerDisconnected` within 0.05 s |
| App restart (process killed or page closed) with a **new node id** | 20 / 20 | 0.35–0.58 s / 0.93 s | The remaining peer reports the old peer gone 7.9–13.2 s (median) after it stopped |
| App restart with the **same node id** | 20 / 20 | 0.31–0.75 s / 18.31 s | One web → web trial took 18.31 s, the other 19 at most 0.85 s (see [Known issues](#known-issues)). Engine 0.8.0-beta.6 took 8.3–10.1 s (median) |
| Relay down for 5 s while connected | 20 / 20 | — | Every message during the outage arrived. A new peer joined 2.8–3.6 s (max 4.7 s) after the relay returned |

The previous runs with engine 0.8.0-beta.7 (2026-12-12, 100 trials) and 0.8.0-beta.6 (2026-12-10,
400 trials) also passed every trial; their numbers are in the git history of this file.

## Known issues

**A browser page that restarts with the same node id sometimes needs about 18 seconds to reconnect
to another browser page.** Repeating only that case on 2026-12-25 on the loopback relay, 4 of 48
restarts with engine 0.8.0-beta.10 and 6 of 48 with 0.8.0-beta.7 took 18.3–19.4 s; the others took at
most 1.5 s. All of them reconnected. It is not new in 0.8.0-beta.10, and the cause is not known. It
was not seen in the 5 trials of each other pair and scenario above. Use a new node id for each page
load, as the tutorial does.

**Fixed in engine 0.8.0-beta.7: joining again under the same node id delayed messages by about
8 seconds.** With 0.8.0-beta.6 and earlier, a peer that left and joined again with the same node
id, or restarted with a fixed node id, saw `PeerConnected` at once, but the remaining peers' first
`ReliableOrdered` messages were held for about 8 seconds. With 0.8.0-beta.7 they arrive at once
(table above). Every peer in the room needs 0.8.0-beta.7 or later; mixed versions were not tested.

**Fixed in engine 0.8.0-beta.7: a peer that stays in a room stopped answering new node ids after
a few had come and gone.** With 0.8.0-beta.6, identities that left kept a staying peer's two
discovery-responder slots for several minutes, so repeated Play Mode sessions against one open
browser tab often got no answer from about the third session. With 0.8.0-beta.7 and
0.8.0-beta.10, one browser peer answered 15 of 15 sessions replayed by `fake_unity.py` on a
loopback relay. Not checked in a Unity Editor.

**The Unity wrapper does not unregister its callbacks yet.** Engine 0.8.0-beta.7 and later
accept `NULL` in `register_*_callback` to unregister a callback, and guarantee that the previous callback is
not called after that returns. `MistEngine` still relies on leaving every room and waiting for
the late `RoomJoinFailed` when Play Mode ends (see the
[Unity wrapper README](wrappers/unity/README.md#play-mode-sessions)).

**Changed in engine 0.8.0-beta.10: a native join that fails because no relay can be reached is
retried in the background.** `RoomJoinFailed` is no longer the last word in Unity and Python:
`RoomJoined` can follow it later. In one loopback check, a peer started without
a relay joined 0.4 s after the relay came up, without another call. Leave the room to stop the
retries. In 10 of 10 trials on Linux, no callback arrived in the 6 seconds after `leave_all_rooms`
returned, for leaves between 0 and 12 seconds after the failure. In a browser the join still ends
with the failure, and the app has to join again.

## Not verified yet

- The Unity wrapper inside a Unity Editor. Its C# changes were reviewed but not compiled
  here, and the Play Mode results above come from the native replay, not from Unity. The
  Unity tests in `scripts/unity-check` (first exchange and repeated Play Mode) have not been
  compiled or run either.
- Unity players and the native engine on Windows and macOS.
- A Unity or Python peer connecting to the browser tutorial through the public relays. On
  the loopback relay, Python and browser peers connected in both directions.
- The browser demo pages other than the 5-minute tutorial with engine 0.8.0-beta.10, and the
  tutorial on GitHub Pages (checked only from `localhost`, both pages on one computer).
- Web wrapper 0.3.1-beta.8 installed from npm (not published yet). The packed tarball was
  installed locally instead (see above), and the guides give that procedure until the
  release is approved.
- Connecting to MISTL, and peers on different engine versions (for example 0.8.0-beta.7 and
  0.8.0-beta.10). Mixed versions are not supported.
- Firefox beyond the single tutorial runs above, Safari and other WebKit browsers, and phones.
- Real networks: two devices on one LAN, devices behind different home routers, mobile
  data or CGNAT, and blocked UDP. MistLib ships no TURN server, so connections through
  strict NATs or firewalls may fail.
- The mistlib-unity package (engine 0.7.1), and whether engine 0.7.1 and 0.7.3 peers connect to each other.
