---
name: mistlib-examples
description: Add MistLib peer-to-peer messaging to a browser app, a Unity project or a Python script by starting from the samples and wrappers in tik-choco-lab/mistlib-examples. Use when the user mentions MistLib, mistlib-examples, @tik-choco/mistlib-web, MistNode, MistEngine, MistClient or mistlib-unity, or wants Unity, browser or Python peers to exchange messages. Covers choosing the Unity package, pinning one engine version on every peer, matching discovery settings, and checking the first message exchange and repeated Unity Play Mode sessions as separate steps.
---

# MistLib from the mistlib-examples samples

> **Candidate checkout:** the source pins target engine `0.8.0-beta.8`; the install commands using beta.7 below refer to the previous verified baseline. For beta.8 testing, use the exact CI engine candidate; do not assume it is published or mix it with beta.7.


MistLib connects browsers, Unity and Python apps peer to peer. Peers find each other through
Nostr relays, so there is no signaling or game server to run. This skill covers the samples and
wrappers of [mistlib-examples](https://github.com/tik-choco-lab/mistlib-examples), which target
**engine 0.8.0-beta.7**. The facts below come from [COMPATIBILITY.md](../../COMPATIBILITY.md) and
the [README](../../README.md). When they disagree with this skill or with what you remember,
follow those files and tell the user which file you used.

## Rule 1: one engine version on every peer

Only the same engine version on every peer is supported; mixed versions are not, even if a
pair happens to connect. Have every peer print it before you
debug anything else: `getVersion()` (Web), `MistEngine.I.GetVersion()` (Unity),
`get_version()` (Python).

| Runtime | Install exactly |
| --- | --- |
| Browser, npm | `npm i @tik-choco/mistlib@0.8.0-beta.7` plus the Web wrapper packed from `wrappers/web` at commit `ae26ca0` (`npm pack`, then install the `.tgz`), as in [references/web.md](references/web.md). The wrapper for this engine is not on npm yet; 0.3.1-beta.8 is a release candidate |
| Browser, no build step | Import map to `https://cdn.jsdelivr.net/npm/@tik-choco/mistlib@0.8.0-beta.7/mistlib_wasm.js`, as in `examples/web/tutorial/index.html` |
| Unity | This repository's `wrappers/unity` with `just fetch 0.8.0-beta.7` (see [references/unity.md](references/unity.md)) |
| Python | This repository's `wrappers/python` with `just fetch 0.8.0-beta.7` |

`npm i @tik-choco/mistlib-web` without a version installs `0.3.0` (`latest`), which needs engine
0.7.1 and does not meet the browser demos.

## Rule 2: pick the Unity package before writing code

| The user's Unity app talks to | Use | C# API | Engine |
| --- | --- | --- | --- |
| Browsers, the hosted demos, Python, or other Unity apps. **Recommended** | `wrappers/unity` in mistlib-examples, installed with **Install package from disk** | `MistLib.MistEngine` | 0.8.0-beta.7 |
| Only Unity or native peers on engine 0.7.1, with the engine bundled in a Git URL install | [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) `0.7.1` | `TikChoco.MistLib.MistClient`, `MistRuntimeHost` | 0.7.1 |

- Both packages are named `com.tik-choco.mistlib`. Read `Packages/manifest.json` first and keep
  only one. Their APIs are not interchangeable: code for `MistEngine` does not compile against
  `MistClient`, and the reverse is also true.
- mistlib-unity 0.7.1 does not meet the browser tutorial or demos (0.8.0-beta.7).
- Unity 6 (6000.0) or later on Windows x86_64, Linux x86_64 or macOS on Apple silicon.
- MistNet is an earlier Unity-only library, not a MistLib wrapper. Do not use it for new work.

## Rule 3: both peers need the same discovery settings

Same room, same `inviteSalt` and `inviteCode`, and a Nostr relay both can reach.

- The browser uses the engine's public relay list. Unity and Python default to a local relay at
  `ws://127.0.0.1:7777`. To meet a browser, give them `"relays": []`, which selects the same
  public list.
- `nostr_auto` uses a reachable local relay and then skips the public relays. Stop any local
  relay when the other side uses public relays.
- Restrictive NAT, corporate or mobile networks may need a TURN server in `iceServers`. MistLib
  ships none.

## Rule 4: lifecycle

- Send to a peer only after `PeerConnected` for it.
- Use a new node id for each session: `crypto.randomUUID()` in the browser, an empty **Custom
  Node Id** in Unity, a new `MistNode` id in Python. Engine 0.8.0-beta.6 and earlier delayed
  the first messages by about 8 seconds after joining again under the same node id; 0.8.0-beta.7 does not.
- Leave rooms when the app or Play Mode ends (`leaveAllRooms()`, `LeaveAllRooms()`,
  `leave_all_rooms()`). A peer that closes without leaving is reported gone after 10–15 seconds.

## Start from a sample

| Goal | Copy from | Then read |
| --- | --- | --- |
| Smallest browser exchange | `examples/web/tutorial/index.html` | [references/web.md](references/web.md) |
| Browser game with invite links | `examples/web/game/index.html`, `examples/web/p2p-multiplayer.html` | [Web wrapper README](../../wrappers/web/README.md) |
| Unity to browser | `TutorialChat` in the README section [Exchange messages between Unity and a browser](../../README.md#exchange-messages-between-unity-and-a-browser) | [references/unity.md](references/unity.md) |
| Python peer | `examples/python/cli_client.py` | [Python examples](../../examples/python/README.md) |

Change the sample in small steps and keep it working: first the exchange as shipped, then the
user's room, invite values and message format.

## Verify, and report what was not run

- **Browser:** open the page in two tabs (or two devices) and complete one message round trip.
  In a copy of this repository, `just check` runs the wrapper unit tests.
- **Unity:** run the two checks in [references/unity.md](references/unity.md) and report them
  separately: (1) first exchange between a clean Unity project and a browser, (2) repeated Play
  Mode sessions in one Editor. Passing one says nothing about the other.
- If you cannot run Unity or a browser yourself, say that the check was not run, give the user the
  steps, and ask for the Console and browser output. Never describe an unrun check as passed.

## What has not been verified

As of the date in COMPATIBILITY.md, neither Unity package has been run inside a Unity Editor or
player. Play Mode behavior was replayed through the native library. Windows and macOS players,
Safari and Firefox, phones, two real networks, NAT traversal and TURN were not covered. Tell the
user when a result they rely on falls in this list.
