# Python examples

Samples using mistlib from Python.

Engine 0.8.0-beta.6 is available on [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.6)
and [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.6). See the
[root README](../../README.md) for setup and the unified event table. These clients target engine 0.8.0-beta.6 exactly.

日本語版: [README.ja.md](README.ja.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

- `gui_client.py`: 2D visualization of the space with Pygame. Shows your own position and the bots in real time.
- `cli_client.py`: Console-based position updates.
- `log/`: gRPC log collection server and sender.

## Running

Install the dependencies and place the engine binary (see the [root README](../../README.md)):

```sh
just fetch 0.8.0-beta.6
python3 -m venv .venv && source .venv/bin/activate
just deps
```

Then run a sample from the repository root:

```sh
python examples/python/gui_client.py --id my-node --room demo-room
```

Or via `just`: `just gui`, `just cli`, `just bot` (headless).

The samples print the loaded engine version at startup. MistLib 0.8.0-beta.6 is required.

## CLI signaling

| CLI option | Environment variable | Effect |
| --- | --- | --- |
| `--relay URL` | `MIST_RELAYS` | Replace the relay list. Repeat the flag for multiple URLs or separate URLs with commas in the environment variable. |
| `--remote-relays` | | Fetch the engine's default public relay list. Use this or `--relay`. |
| `--invite-salt SALT` | `MIST_INVITE_SALT` | Set the discovery invite salt. |
| `--invite-code CODE` | `MIST_INVITE_CODE` | Set the discovery invite code. |

The Python demos use `nostr_auto`, which tries `ws://127.0.0.1:7777` first
and falls back to the public relay list. The default invite salt and code are
`mistlib-example-python` and `public-demo`. CLI flags override environment
variables. An empty `MIST_RELAYS` selects the engine's default relay list.
The legacy `--signaling` option uses its own signaling endpoint.

Use distinct node IDs and share the same relay, room, invite salt, and invite
code across peers. For two PCs, use a relay URL reachable from both machines and
run this on each PC, changing `pc-1` to `pc-2` on the second:

```sh
just cli --id pc-1 --relay ws://relay.example:7777 --room demo-room --invite-code my-demo
```

To join the web metaverse demo, run:

```sh
just cli --remote-relays --room metaverse-lobby --invite-salt mistlib-example-metaverse --invite-code public-demo
```

## Options

| Option | Description |
| --- | --- |
| `--id` | Node ID (random when omitted). With engine 0.8.0-beta.6, restarting under the same ID delays the first messages from peers that stayed by about 8 s; see [Known issues](../../COMPATIBILITY.md#known-issues) |
| `--room` | Room to join |
| `--headless` | Run without a GUI (for bots) |
| `--min-speed`, `--max-speed` | Movement speed range |
| `--world-size` | Size of the space |
| `--config` | Client config file (YAML/JSON); `PyYAML` is required for YAML |
| `--rust-config-path` | Config file passed to the engine via `set_config` before `MistNode.init()`; its keys match the Rust-side `Config` struct |

CLI arguments take precedence over the config file.

## Leaving rooms

Use `node.leave_room(id)` / `node.leave_all_rooms()` in Python,
`node.leaveRoom(id)` / `node.leaveAllRooms()` on the Web, or
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()` in Unity.
The first operation leaves one room; the second leaves all rooms.
All wrappers require mistlib 0.8.0-beta.6. No-argument room-leave calls are deprecated.
