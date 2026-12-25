# Web examples

Browser samples using the mistlib web wrapper.

Engine 0.8.0-beta.10 is available on [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
and [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10). See the
[root README](../../README.md) for setup and the unified event table. These clients target engine 0.8.0-beta.10 exactly.

日本語版: [README.ja.md](README.ja.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

- `index.html`: 3D metaverse demo. An ECDSA key pair is generated with the Web Crypto API on first
  visit and kept in LocalStorage, so no account is needed — the hash of the public key is the node
  ID. Movement is synced to nearby nodes, which are drawn as blue capsules. Uses Three.js and loads
  a glTF avatar (the Fox model by default).
- `media.html`: Audio, video and screen sharing through the media API, including system audio and
  switching the shared screen.
- `optimization_demo.html`: Visualization of DNVE3 connection optimization.

## Browser demo quickstart

From the repository root, run `python3 -m http.server 8000 --bind localhost`.
Open the [MistLib demo landing page](demos.html) at `http://localhost:8000/examples/web/demos.html`
to choose a demo and see its first action.

## Running

The import maps pin engine 0.8.0-beta.10. Each demo logs its loaded version at startup
(in the browser console, or the media demo log). To use a local build, run
`just fetch 0.8.0-beta.10` and point the import map at
`../../mistlib-wasm/pkg/mistlib_wasm.js`. Refresh old local artifacts if version
exports are missing.

## Controls

- `W / A / S / D`: Move and turn
- Mouse drag: Rotate the camera
- Mouse wheel: Zoom

## Leaving rooms

Use `node.leave_room(id)` / `node.leave_all_rooms()` in Python,
`node.leaveRoom(id)` / `node.leaveAllRooms()` on the Web, or
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()` in Unity.
The first operation leaves one room; the second leaves all rooms.
All wrappers require mistlib 0.8.0-beta.10. No-argument room-leave calls are deprecated.
