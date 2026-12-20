# mistlib-examples

> **Release candidate:** source pins on this branch target engine `0.8.0-beta.8`. The published installation links and measurements below describe the previous beta.7 baseline. See [candidate scope](COMPATIBILITY.md#engine-beta8-release-candidate).

Try **[MistLib](https://github.com/tik-choco-lab/mistlib)** here. MistLib connects browsers,
Unity and Python apps peer to peer for messaging, shared storage and media. Peers find each
other through public Nostr relays, so there is no signaling or game server to run.

This repository holds the client wrappers (Web / Unity / Python) and runnable samples.
The engine itself (the Rust core and its native / WebAssembly builds) lives in
[mistlib](https://github.com/tik-choco-lab/mistlib).

日本語版: [README.ja.md](README.ja.md) · 中文版: [README.zh-CN.md](README.zh-CN.md)

## Start here

| I want to… | Start with |
| --- | --- |
| See two peers talk, with nothing to install | [5-minute tutorial](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/): two tabs or devices exchange text messages |
| Play a multiplayer demo | [Shared board game](https://tik-choco-lab.github.io/mistlib-examples/examples/web/game/): invite friends with a room link. [All browser demos](https://tik-choco-lab.github.io/mistlib-examples/) also cover 3D, media and connection optimization |
| Add MistLib to a web app or game | [P2P multiplayer game guide](https://tik-choco-lab.github.io/mistlib-examples/examples/web/p2p-multiplayer.html), then the [Web wrapper](wrappers/web/README.md) (`@tik-choco/mistlib-web`) |
| Use Unity | [Exchange messages between Unity and a browser](#exchange-messages-between-unity-and-a-browser), which also says [which Unity package to use](#which-unity-package-to-use) |
| Let an AI coding agent add MistLib | The [`mistlib-examples` agent skill](#ai-coding-agents) |
| Use Python | [Python examples](examples/python/README.md) |
| Call the engine directly or read its API | [mistlib README](https://github.com/tik-choco-lab/mistlib#readme) |

To run the same demos from a copy of this repository, see
[Run the demos locally](#for-developers-run-the-demos-locally).
Use the same engine version on every peer; mixed versions are not supported. [COMPATIBILITY.md](COMPATIBILITY.md)
lists which package versions work together and what has been verified.

What has been verified: on one Linux computer (loopback relay, no STUN/TURN), the released engine 0.8.0-beta.7
and the Web wrapper in this repository made the first connection and a message round trip in 100 of 100 trials across native
and browser (Chromium) pairs, with the first round trip in 0.28–1.05 s (median;
[loopback evaluation](COMPATIBILITY.md#loopback-evaluation-first-connection-messages-and-reconnection)). Joining
again, with a new or the same node id, reconnected in under a second; engine 0.8.0-beta.6 delayed messages by
about 8 s after joining again with the same node id. Two devices, real networks, the Unity Editor, Windows
and macOS, Firefox/Safari and phones [have not been evaluated yet](COMPATIBILITY.md#not-verified-yet).

Coming from MistNet? MistNet is the earlier Unity-only library. MistLib is its successor
for browsers, native apps and Unity, so start new projects here.

## Layout

| Path | Contents |
| --- | --- |
| `wrappers/python/` | Python wrapper (the `mist` package, calling the native library through ctypes) |
| `wrappers/web/` | Web wrapper (an ES module that loads the WebAssembly build) |
| `wrappers/unity/` | Unity package (`com.tik-choco.mistlib`, via P/Invoke) |
| `examples/python/` | CLI / GUI clients and a gRPC log collection sample |
| `examples/web/` | Browser demos (3D metaverse, media, optimization) |

## For developers: run the demos locally

You need only a copy of this repository, Python 3, a current desktop or mobile
browser, and internet access. The demos load MistLib WebAssembly from a CDN, and
the 3D metaverse and optimization demos also load Three.js and a 3D model remotely,
so `just`, `unzip`, `curl`, the GitHub CLI and `just fetch` are not needed. Skip
[Setup](#setup) when running the demos with these defaults.

### Exchange messages in two tabs on one computer

1. From the repository root, run `python3 -m http.server 8000 --bind localhost`.
2. In the first tab, open the [text-message tutorial](examples/web/tutorial/) at
   `http://localhost:8000/examples/web/tutorial/`. Select **Room link** to open the room in a second tab.
3. When both tabs show `Connected!`, type a **Message** in the first tab and click **Send**.
   When the message arrives in the second tab, type a reply there and click **Send**.
4. Both tabs show `Round trip complete! You sent and received a message.` once each
   has sent and received a message.

### Exchange messages on two devices

The tutorial needs a secure context. Run the server from a copy of the repository on
each device and use each device’s own `localhost`. A plain HTTP LAN address does
not provide a secure context. Use **Copy** on the first device to share the
**Room link**. Open it on the second device, including the part after `#`, then
send and reply as above.

See the [MistLib demo list](examples/web/demos.html) for more demos.

### Exchange messages between Unity and a browser

#### Which Unity package to use

| Your Unity app talks to | Use |
| --- | --- |
| Browsers, the demos here, Python, or other Unity apps. **Recommended for new projects** | The Unity wrapper in this repository (`wrappers/unity`, C# API `MistLib.MistEngine`, engine 0.8.0-beta.7). The steps below use it |
| Only Unity or native peers on engine 0.7.1, with the engine bundled in a Git URL install | [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) 0.7.1 (C# API `TikChoco.MistLib.MistClient` and `MistRuntimeHost`). It does not meet the browser tutorial |

Both packages are named `com.tik-choco.mistlib` and have different C# APIs, so install only one
per project. [COMPATIBILITY.md](COMPATIBILITY.md#which-unity-package-to-use) has the details.

#### First exchange with the browser tutorial

Unity and Python default to a local relay on `ws://127.0.0.1:7777`, while the browser
uses the engine's public relay list, so the two sides do not meet unless both use the
same relays. Give both sides the same engine version, relays, invite salt, invite code
and room as below.

| Setting | Browser (text tutorial) | Unity |
| --- | --- | --- |
| Engine | `0.8.0-beta.7` (CDN) | `0.8.0-beta.7` (`just fetch 0.8.0-beta.7`) |
| Relays | engine's public relay list | `"relays": []` (the same list) |
| Invite salt | `mistlib-text-tutorial` | `mistlib-text-tutorial` |
| Invite code | the part of the room link after `#` | the same value |
| Room | `text-chat` | `text-chat` |

1. **Browser:** open the [text tutorial](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/)
   on one device and select **Copy**. The invite code is the text after `#` in the copied link.
2. **Unity (Unity 6 or later, on another device):** from a copy of this repository, run
   `just fetch 0.8.0-beta.7`. In **Package Manager**, choose **Install package from disk**
   and select `wrappers/unity/MistLib/package.json`.
3. Add an empty GameObject with the **Mist Engine** component. Set **Room Id** to
   `text-chat` and paste this into **Config Json**, replacing `PASTE-CODE-HERE` with the invite code:

   ```json
   {"signaling":{"mode":"nostr_auto","nostr":{"relays":[],"discoveryKind":25049,"messageKind":25050,"ttlSeconds":600,"maxClockSkewSeconds":300,"inviteSalt":"mistlib-text-tutorial","inviteCode":"PASTE-CODE-HERE"}}}
   ```

4. Add this script to the same GameObject. It logs the connected peer and replies to each message:

   ```csharp
   using System.Text;
   using MistLib;
   using UnityEngine;

   public class TutorialChat : MonoBehaviour
   {
       private const string Room = "text-chat";

       private void Start() => MistEngine.I.OnRoomEvent += OnRoomEvent;

       private void OnDestroy()
       {
           if (MistEngine.I != null) MistEngine.I.OnRoomEvent -= OnRoomEvent;
       }

       private void OnRoomEvent(uint type, string from, byte[] data, string room)
       {
           switch ((MistLibMessageType)type)
           {
               case MistLibMessageType.PeerConnected:
                   Debug.Log($"Connected to {from}");
                   break;
               case MistLibMessageType.Raw:
                   var text = Encoding.UTF8.GetString(data);
                   Debug.Log($"Received: {text}");
                   MistEngine.I.SendMessage(from, Encoding.UTF8.GetBytes($"Unity got: {text}"),
                       MistEngine.DeliveryMethod.ReliableOrdered, Room);
                   break;
           }
       }
   }
   ```

5. Enter Play mode. The Console shows `MistLib 0.8.0-beta.7 initialized`, `Joined room: text-chat`
   and, once the browser is found, `Connected to <peer-id>`. The browser shows `Connected!`.
6. Send a message from the browser. Unity logs `Received: …` and replies, and the browser shows
   `Round trip complete! You sent and received a message.`

If it stops partway, check the step where it stopped:

- **Engine or room:** the Console shows `the engine rejected the signaling configuration` or
  `Room join failed`. Check that **Config Json** is valid JSON and that the invite code is not empty.
- **Relays:** Unity must use `"relays": []`, not the local relay. If either device runs a local
  Nostr relay, stop it; `nostr_auto` uses only a reachable local relay and then skips public relays.
- **Discovery:** if no peer connects within 30 seconds, check that the invite salt, invite code
  and room match exactly and that both sides load engine `0.8.0-beta.7`. Corporate or mobile
  networks may need a TURN relay.

#### Repeated Play Mode sessions

Check this separately from the first exchange: the Editor keeps the native engine loaded, so
each Play Mode session initializes it again. Leave **Custom Node Id** empty, set
**Preferences > General > Script Changes While Playing** to **Recompile After Finished Playing**,
keep the browser tab open, and enter and exit Play Mode five times, sending one message in each
session. Every session should connect and complete the round trip, with no errors in the Console
after Play Mode ends. With engine 0.8.0-beta.6 a browser tab that stayed open often stopped answering
from about the third session. Engine 0.8.0-beta.7 fixes this; in a replay without Unity, one tab
answered 15 of 15 sessions ([Known issues](COMPATIBILITY.md#known-issues)). If a later session
still does not connect, reload the tab and enter Play Mode again.

[`scripts/unity-check`](scripts/unity-check/README.md) runs both checks from the command line
with Unity's Test Runner and a headless browser peer: `just unity-project` creates a clean Unity
project from this README's code, and `just unity-browser-peer` is the browser side. Its Unity
tests have not been run in a Unity Editor yet.

### See another device receive your moves in the 3D demo

1. Run the local server on both devices as described above.
2. On both devices open **3D metaverse** (`http://localhost:8000/examples/web/index.html`)
   and wait until **Connection** shows `Room ready`.
3. On the receiving device, **Connection** changes to `Connected`, **Network** shows
   `Nearby nodes: 1` or more, and a second fox appears.
4. On the sending device, hold **Hold to move forward** or press <kbd>W</kbd>. The second
   fox on the receiving device walks in step.

If the status stays at `Room ready` and **Network** keeps `Nearby nodes: 0` after
30 seconds, check that both devices are online and that the network does not block
WebRTC; corporate or mobile networks may need a TURN relay. Other visitors to the
public demo room can also appear.

## Setup

Every wrapper needs a prebuilt engine binary. Those binaries are not part of this repository —
they are published by [mistlib](https://github.com/tik-choco-lab/mistlib):

- **Web** — the WebAssembly build is on npm as
  [`@tik-choco/mistlib`](https://www.npmjs.com/package/@tik-choco/mistlib).
- **Python / Unity** — the native library ships in
  [each release](https://github.com/tik-choco-lab/mistlib/releases/latest) as
  `mistlib-native-<platform>-<version>.zip`.

All wrappers target **MistLib 0.8.0-beta.7 exactly**. The native and WASM artifacts are attached
to the [v0.8.0-beta.7 release](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.7),
and the engine is published on npm as `@tik-choco/mistlib@0.8.0-beta.7`.

Prerequisites:

- [`just`](https://github.com/casey/just#installation) to run the recipes below. Without it, run
  the script shown in each comment instead.
- `unzip`.
- `curl` for public downloads without a GitHub account. An already signed-in GitHub CLI (`gh`) is optional.

```sh
just fetch 0.8.0-beta.7        # or ./scripts/sync-mistlib.sh --release 0.8.0-beta.7
```

This installs WASM and the Linux x86_64, Windows x86_64 and macOS aarch64 native
libraries at the paths below. To build from engine sources instead:

```sh
cp .env.example .env   # configure the source repository and branch
just sync              # or ./scripts/sync-mistlib.sh
```

The web demos load the engine from a CDN through each page's import map, so they need no
local build; point that map at `../../mistlib-wasm/pkg/mistlib_wasm.js` to use one. The other
wrappers read the artifacts from disk (all untracked).

| Destination | Referenced by |
| --- | --- |
| `target/release/libmistlib.so` | `wrappers/python/mist/core.py` |
| `mistlib-wasm/pkg/` | `wrappers/web/index.js` |
| `wrappers/unity/MistLib/Runtime/Plugins/` | Unity native plugins |

See `.env.example` for the available settings. If `MISTLIB_DEV_PATH` points at an existing
local checkout, the script leaves that checkout untouched — it neither fetches nor checks out.
Leave it empty to have the script clone into `.mistlib-dev/` and manage it itself.

## Commands

We use [just](https://github.com/casey/just). Run `just` to list the recipes.

| Command | Description |
| --- | --- |
| `just fetch 0.8.0-beta.7` | Download and place the release artifacts (no Rust build needed) |
| `just sync` | Build the engine and place the artifacts |
| `just sync-fast` | Skip the build and only copy existing artifacts |
| `just serve` | Start an HTTP server for the web samples |
| `just deps` | Install the Python sample dependencies |
| `just gui` / `just cli` / `just bot` | Run the Python samples |
| `just log-server` | Start the gRPC log collection server |
| `just proto` | Regenerate the Python stubs from `log.proto` |
| `just check` | Check Python / JavaScript syntax, engine API consistency, wrapper unit tests, release-script tests, and that the agent skills match the guides |
| `just check-published` | Check that the versions and npm dist-tags in the guides match npm and GitHub Releases (needs internet access; also runs daily in CI) |
| `just candidate-check <dir>` | Check the unpublished Web candidate together with unpublished engine archives, in a separate tree ([details](scripts/candidate/README.md)) |
| `just play-mode-check` | Replay repeated Unity Play Mode sessions against the native engine (needs internet access) |
| `just peer-eval` | Measure first connection, message round trips and reconnection between native and browser peers on this computer only ([details](scripts/peer-eval/README.md)) |
| `just unity-project <dir>` / `just unity-browser-peer` | Create a clean Unity project and run the browser side of the two Unity checks ([details](scripts/unity-check/README.md)) |
| `just unity-check-selftest` | Test the browser side of the Unity checks against a native stand-in for Unity, on this computer only |
| `just publish status\|beta\|stable [--push]` | Inspect or prepare a Web wrapper release |
| `just clean` | Remove the fetched artifacts |

**Connecting two PCs**

On each PC, fetch the engine as shown above, then run the following from the repository root:

```sh
python3 -m venv .venv && source .venv/bin/activate
just deps
```

On the first PC run `just cli --remote-relays --id pc-1 --room demo-room`. On the second use the same command with `--id pc-2`.

Each client prints `Connected to <peer-id>` when its first peer connects. If no peer connects within 30 seconds, check the following.

- Both clients use the same room and invite code.
- Both clients pass `--remote-relays` to use the public relay list.
- Corporate or mobile networks may require a TURN relay if a direct connection fails.

### Releasing the Web wrapper

Run `just publish status` to inspect versions, npm dist-tags and release guards.
On a clean `develop`, `just publish beta` starts the next minor beta or increments
the current beta; `just publish beta patch` / `major` chooses a different initial
bump. `just publish stable` finishes a beta cycle. Add `--unity` to version the
Unity package from its own current version using the same channel and bump.
Use `--dry-run` to run every guard and test and print the plan without changes.

Releases require a clean tree and index, `develop` up to date with the existing
`origin/develop` ref, matching engine pins, an unpublished npm version, and passing
`just check`, Web and Python tests. Fetch remote refs yourself before releasing;
the command never fetches. A stable wrapper also requires a stable engine pin.

The command updates package versions, the install example and the repository
changelog, then commits. `--push` pushes `develop`, then fast-forwards `main` only
when possible; otherwise it stops with merge instructions. Without `--push`, it
prints the push commands. The **Publish web wrapper** Actions workflow submits
the release through npm OIDC trusted publishing; a maintainer must approve the
staged version with 2FA on npmjs.com (Staged Packages) or `npm stage approve`.
Beta releases use the `beta` dist-tag; stable releases use `latest`.
After approval, install a beta with `npm i @tik-choco/mistlib-web@beta`.

If a release already includes its version bump, merge it to `main` to run
**Publish web wrapper**, or run that workflow manually from `main`. It checks
the engine pins and Web tests before staging the package for approval.

## AI coding agents

The [`mistlib-examples` agent skill](skills/mistlib-examples/SKILL.md) tells a coding agent which
package and version to use, which sample to start from, and how to check a Unity integration in
two separate steps ([Unity steps](skills/mistlib-examples/references/unity.md),
[browser steps](skills/mistlib-examples/references/web.md)). It follows COMPATIBILITY.md and this
README; `just check` fails when they disagree. Copy the `skills/mistlib-examples` directory into
the skills directory your agent reads, such as `.claude/skills/` for Claude Code.
Agents that change this repository itself should read [AGENTS.md](AGENTS.md).

## Signaling

Signaling is Nostr. Peers find each other only if their `inviteSalt` and `inviteCode` both
match, so the wrappers ship no defaults for them — pick values unique to your application:

```js
new MistNode(id, { signaling: { mode: "nostr_auto", nostr: {
  inviteSalt: "my-app", inviteCode: "a-shared-secret",
} } });
```

Relays differ per wrapper: Python and Unity point at a local relay on `ws://127.0.0.1:7777`,
while the web wrapper leaves `relays` empty and lets the engine fetch a relay list at startup.
Set it explicitly to use your own.

The default mode `nostr_auto` (also spelled `nostrAuto`) first tries configured loopback
relays. If one opens, it contacts no remote relays and does not fetch the relay list;
otherwise it falls back to the remaining relays. A loopback relay in the fetched list
(the default list includes `ws://localhost:7447`) is likewise tried before the listed
remote relays. Mode `nostr` connects to all relays.
Peers unable to reach the same local relay will not meet peers using only remote relays,
so mixed configurations can partition discovery. `websocket` is unchanged.

## Delivery methods

| Code | Method | Guarantee |
| --- | --- | --- |
| 0 | ReliableOrdered | Fully reliable, ordered |
| 1 | UnreliableOrdered | May drop messages, ordered |
| 2 | Unreliable | May drop or reorder messages (default) |
| 3 | ReliableUnordered | Fully reliable, unordered |

Code 3 is available in the required engine. When a peer lacks the capability,
the engine uses its reliable ordered channel.

Python and Web export `DELIVERY_RELIABLE` (0), `DELIVERY_UNRELIABLE_ORDERED` (1),
`DELIVERY_UNRELIABLE` (2), and `DELIVERY_RELIABLE_UNORDERED` (3). Unity exposes
`MistEngine.DeliveryMethod` with the method names above.

MistLib 0.8.0-beta.7 also supplies the `storageTransfer` CP50 defaults; wrappers
pass configuration through without needing to set them. The flat FFI JSON key is
`storageTransfer` (the full engine configuration uses `storage.transfer`).

## Native transport (engine 0.8)

From engine 0.8, two native peers (Python, Unity, or any native host) that both
run 0.8 connect over ICE+QUIC with BBRv3 congestion control instead of WebRTC;
the upper layers and the wrapper APIs are unchanged. Pairs that include a
browser, or a native peer older than 0.8, stay on WebRTC. When a path blocks
QUIC, the pair falls back to WebRTC within a few seconds. Set
`"webrtcIceQuic": false` to keep every peer on WebRTC. The native-only key
`webrtcSctpCongestion` (`"reno"` default, `"bbr3"`) selects the WebRTC
DataChannel congestion control for the whole process. Native `get_stats` reports
each node's `link` (`iceQuic` or `webrtc`).

## Engine version

Python exposes `get_version()` / `get_build_info()` both on `mist` and `MistNode`.
Web exposes async `getVersion()` / `getBuildInfo()`; Unity exposes
`MistEngine.I.GetVersion()` / `GetBuildInfo()`. Build information is a JSON string.
These report the loaded engine, independently of the wrapper package version.

If Web reports a missing version export, update `@tik-choco/mistlib` to 0.8.0-beta.7.
For a local import map, rerun `just fetch 0.8.0-beta.7` or `just sync` and reload the page;
older `mistlib-wasm/pkg` directories can still contain the July 0.1.0 build.

## Event codes

Application callbacks use the same codes on native and Web. Python and Web export
`EVENT_<NAME>` constants; Unity exposes the PascalCase members of
`MistLibMessageType`. Payloads are UTF-8 bytes unless noted.

| Code | Name | Sender / payload |
| --- | --- | --- |
| 0 | RAW | Peer / application bytes |
| 1 | OVERLAY | Peer / overlay bytes |
| 2 | PEER_CONNECTED | Peer / `joined` |
| 3 | PEER_DISCONNECTED | Peer / `left` |
| 4 | NEIGHBORS | `rust` / JSON node array |
| 5 | AOI_ENTERED | Node / `entered` |
| 6 | AOI_LEFT | Node / `left` |
| 7 | NODE_POSITION_UPDATED | Node / JSON `{x,y,z}`, each tick for nodes in AOI |
| 8 | AOI_NODES | `rust` / JSON node array |
| 9 | ALL_CONNECTIONS_LOST | Self / `{"reason":"allConnectionsLost","connectedCount":0}` |
| 10 | ROOM_JOINED | Empty sender / empty bytes |
| 11 | ROOM_JOIN_FAILED | Empty sender / reason string |
| 12 | ROOM_LEFT | Empty sender / empty bytes |

Web media callbacks remain separate: `MEDIA_EVENT_TRACK_ADDED = 100` and
`MEDIA_EVENT_TRACK_REMOVED = 101`. These are not native application callbacks.
`ALL_CONNECTIONS_LOST` fires once when a session goes from observed connections to
zero; reconnecting arms it again. An initially empty room or explicit leave does
not trigger it, and the room remains joined.

Web peer and AOI entry/exit payloads are fixed strings, matching native. Decode
bytes with `TextDecoder` on Web or `.decode('utf-8')` in Python; do not parse those
strings as JSON. Native v2 callbacks and Web's fourth callback argument carry the
room id, which is essential for room events because their sender is empty.
The Python sample joins one room; Unity forwards room ids through `OnRoomEvent`.

Migration removes Python `EVENT_JOIN` / `EVENT_LEAVE` in favor of
`EVENT_PEER_CONNECTED` / `EVENT_PEER_DISCONNECTED`, with no aliases. Unity keeps
the public enum type name and replaces its misleading members with canonical
callback names (`Location` becomes `Raw`, `Message` becomes `Overlay`). The unused
`Heartbeat`, `RequestNodeList`, and `NodeList` members are removed; they were not
engine callbacks. Existing room-leave aliases remain deprecated because renaming
those methods provides no event-code migration benefit.

Run `node scripts/check-engine-api.mjs --source` to validate event values, public
exports, declarations and pins without downloading an engine. The artifact-backed
`node scripts/check-engine-api.mjs 0.8.0-beta.7` additionally checks published engine
exports and enums; run it after release. Automation only uses the version in
`scripts/engine-api.json`, never npm's latest tag.

See [CHANGELOG.md](CHANGELOG.md) for the wrapper version changes.

## Leaving rooms

Use `node.leave_room(id)` / `node.leave_all_rooms()` in Python,
`node.leaveRoom(id)` / `node.leaveAllRooms()` on the Web, or
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()` in Unity.
The first operation leaves one room; the second leaves all rooms.
All wrappers require mistlib 0.8.0-beta.7. No-argument room-leave calls are deprecated.

## License

[Apache License 2.0](LICENSE)
