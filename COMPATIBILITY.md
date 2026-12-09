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
- Unity and Python default to a local relay (`ws://127.0.0.1:7777`), while the browser
  uses public relays. See [Exchange messages between Unity and a browser](README.md#exchange-messages-between-unity-and-a-browser).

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

`just play-mode-check` calls the native library in the same order as repeated Play Mode
sessions in one Unity Editor. It needs internet access for the public relays.

## Not verified yet

- The Unity wrapper inside a Unity Editor. Its C# changes were reviewed but not compiled
  here, and the Play Mode results above come from the native replay, not from Unity.
- Unity players and the native engine on Windows and macOS.
- A Unity or Python peer connecting to the browser tutorial.
- The browser demos themselves. This check did not open a browser; it only confirmed that
  the engine files they load are published.
- The mistlib-unity package (engine 0.7.1), and whether engine 0.7.1 and 0.7.3 peers connect to each other.
