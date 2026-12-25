# Unity wrapper

日本語版: [README.ja.md](README.ja.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

The `MistLib` package calls the native mistlib engine through P/Invoke.
Place the platform library in `MistLib/Runtime/Plugins/` (see the repository setup).
Requires mistlib native **0.8.0-beta.10**. Run `just fetch 0.8.0-beta.10` at the repository
root to install the Linux x86_64, Windows x86_64 and macOS aarch64 plugins.

This is the recommended Unity package for new projects and the one that meets the browser
tutorial and demos. [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity)
(`TikChoco.MistLib.MistClient`, engine 0.7.1 bundled) is a separate package with a different C#
API; both are named `com.tik-choco.mistlib`, so install only one per project. See
[Which Unity package to use](../../COMPATIBILITY.md#which-unity-package-to-use). To check an
integration, run the first exchange with a browser and repeated Play Mode sessions as two
separate steps ([root README](../../README.md#exchange-messages-between-unity-and-a-browser),
[automated checks](../../scripts/unity-check/README.md)).

Engine 0.8.0-beta.10 is available on [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
and [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10). See the
[root README](../../README.md) for setup and the unified event table. This wrapper targets engine 0.8.0-beta.10 exactly.

```csharp
Debug.Log(MistEngine.I.GetVersion());   // Loaded engine version
Debug.Log(MistEngine.I.GetBuildInfo()); // Build details as a JSON string
```

Both metadata methods query the required buffer size before reading UTF-8 data.

`MistEngine.SendMessage(targetNodeId, data, method, room)` uses
`MistEngine.DeliveryMethod`:

| Enum member | Code | Guarantee |
| --- | --- | --- |
| `ReliableOrdered` | 0 | Fully reliable, ordered |
| `UnreliableOrdered` | 1 | May drop messages, ordered |
| `Unreliable` | 2 | May drop or reorder messages (default) |
| `ReliableUnordered` | 3 | Fully reliable, unordered |

Code 3 is available in mistlib 0.8.0-beta.10. When the peer lacks the capability,
the engine falls back to the reliable ordered channel.

```csharp
MistEngine.I.SendMessage("peer-id", data, MistEngine.DeliveryMethod.ReliableUnordered);
```

JSON configuration passes through to the engine, including `storageTransfer`.
MistLib 0.8.0-beta.10 supplies CP50 defaults when it is omitted.

## Play Mode sessions

The Unity Editor keeps the native engine loaded until the Editor quits, and engine
has no shutdown function. Each Play Mode session therefore initializes the same engine again.
Engine 0.8.0-beta.7 and later can unregister a callback by registering `NULL`, but this wrapper does not
use that yet. Replaying that call order against the native
engine (`just play-mode-check` at the repository root) showed that a later session joins and
reconnects with a new node id. This has not been tested in a Unity Editor yet; see
[COMPATIBILITY.md](../../COMPATIBILITY.md).

- When Play Mode ends, `MistEngine` leaves every room. If a join was still starting, the
  engine answers it about a second after leaving, so `MistEngine` waits up to 5 seconds for
  that answer. Otherwise the answer could reach the scripts that a domain reload has just
  unloaded.
- Static state is reset at the start of each session, so the wrapper also works with
  **Enter Play Mode Settings** set to skip the domain reload.
- Do not let scripts recompile while in Play Mode: the reload would unload the callbacks
  while rooms are still joined. Set **Preferences > General > Script Changes While Playing**
  to **Recompile After Finished Playing** or **Stop Playing And Recompile**.
- If initialization fails (for example the config JSON is invalid), `MistEngine` logs why,
  does not join a room, and `IsInitialized` stays `false`.

## Leaving rooms

```csharp
MistEngine.I.LeaveRoom("my-room"); // Leave only this room
MistEngine.I.LeaveAllRooms();     // Leave every room
```

`LeaveAllRooms()` requires mistlib native 0.8.0-beta.10 and is also used during
engine destruction. `LeaveRoom(id)` binds native `leave_room_id`; `LeaveAllRooms()`
binds `leave_all_rooms`. The wrapper never calls the native `leave_room` symbol,
whose signature will change in 0.8. The old no-argument `LeaveRoom()` is an
`[Obsolete]` alias forwarding to `LeaveAllRooms()`.

Engine 0.8.0-beta.6 and earlier delayed the first messages by about 8 seconds after joining
again under the **same node id**. Engine 0.8.0-beta.7 and later deliver them at once (measured with the
native engine and the browser, not in Unity; see [COMPATIBILITY.md](../../COMPATIBILITY.md)).
Leaving **Custom Node Id** empty, so that each session gets a new id, is still recommended.

## Events

Cast the `type` argument of `OnEvent` / `OnRoomEvent` to `MistLibMessageType`.
The enum now covers all application events 0–12 with canonical names, including
`PeerConnected`, `PeerDisconnected`, `RoomJoined`, `RoomJoinFailed`, and `RoomLeft`.
Use `OnRoomEvent` for room ids; room lifecycle events have empty senders.
`MistSyncManager` deserializes transforms only on `Raw` (0).

## Changelog

- **Unreleased** (package version still 0.2.0): targets engine 0.8.0-beta.10 exactly. Play Mode
  sessions leave every room when they end, wait for a join that was still starting, and reset
  static state at the start of each session.
- **0.2.0** (breaking): Target engine 0.7.1 exactly; replace the misleading
  callback enum members with the canonical table, correct `Neighbors` to 4, and
  handle room lifecycle/connection-loss notifications on the main thread. Expose
  `GetVersion()` and `GetBuildInfo()`.
