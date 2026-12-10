# Unity 封装

English: [README.md](README.md) · 日本語版: [README.ja.md](README.ja.md)

`MistLib` 包通过 P/Invoke 调用原生 mistlib 引擎。
请将对应平台的库放到 `MistLib/Runtime/Plugins/`（参见仓库的安装步骤）。
需要 mistlib 原生库 **0.8.0-beta.6**。在仓库根目录运行 `just fetch 0.8.0-beta.6`，
即可安装 Linux x86_64、Windows x86_64 和 macOS aarch64 的插件。

这是新项目推荐使用的 Unity 包，也是能与浏览器教程和演示连接的包。
[mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity)（`TikChoco.MistLib.MistClient`，内置引擎 0.7.1）是 C# API 不同的另一个包。
两者都名为 `com.tik-choco.mistlib`，因此每个项目只安装其中一个。参见[该用哪个 Unity 包](../../COMPATIBILITY.md#which-unity-package-to-use)（英文）。
检查集成时，请把与浏览器的首次收发和反复进入 Play Mode 作为两个独立步骤
（[根目录 README](../../README.zh-CN.md#在-unity-和浏览器之间收发消息)、[自动检查](../../scripts/unity-check/README.md)（英文））。

引擎 0.8.0-beta.6 已在 [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.6)
和 [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.6) 上发布。
安装步骤见[根目录 README 的安装章节](../../README.zh-CN.md#安装)，通用事件表见[根目录 README](../../README.zh-CN.md)。此封装仅适用于引擎 0.8.0-beta.6。

```csharp
Debug.Log(MistEngine.I.GetVersion());   // Loaded engine version
Debug.Log(MistEngine.I.GetBuildInfo()); // Build details as a JSON string
```

两个元数据方法都会先查询所需的缓冲区大小，再读取 UTF-8 数据。

`MistEngine.SendMessage(targetNodeId, data, method, room)` 使用
`MistEngine.DeliveryMethod`：

| 枚举成员 | 代码 | 保证 |
| --- | --- | --- |
| `ReliableOrdered` | 0 | 完全可靠，有序 |
| `UnreliableOrdered` | 1 | 可能丢失消息，有序 |
| `Unreliable` | 2 | 可能丢失或乱序（默认） |
| `ReliableUnordered` | 3 | 完全可靠，无序 |

代码 3 在 mistlib 0.8.0-beta.6 中可用。当对端不支持该功能时，
引擎会回退到可靠有序通道。

```csharp
MistEngine.I.SendMessage("peer-id", data, MistEngine.DeliveryMethod.ReliableUnordered);
```

JSON 配置（包括 `storageTransfer`）会原样传给引擎。
省略时，MistLib 0.8.0-beta.6 会提供 CP50 默认值。

## 反复进入 Play Mode

Unity Editor 会一直加载原生引擎，直到 Editor 退出；而引擎 0.8.0-beta.6 没有关闭函数，也没有取消注册回调的函数。
因此每次进入 Play Mode 都会再次初始化同一个引擎。在仓库根目录运行 `just play-mode-check`，用原生引擎重现了这一调用顺序：
之后的会话可以使用新的节点 ID 加入房间并重新连接。尚未在 Unity Editor 中测试，详见 [COMPATIBILITY.md](../../COMPATIBILITY.md)（英文）。

- 退出 Play Mode 时，`MistEngine` 会离开所有房间。如果加入仍在进行中，引擎会在离开约 1 秒后返回结果，
  因此 `MistEngine` 最多等待 5 秒。否则结果可能送到刚被域重新加载卸载的脚本。
- 每次会话开始时都会重置静态状态，所以在 **Enter Play Mode Settings** 中跳过域重新加载时也可以使用。
- 不要在 Play Mode 中重新编译脚本：仍在房间中时，重新加载会卸载回调。请将
  **Preferences > General > Script Changes While Playing** 设为 **Recompile After Finished Playing** 或 **Stop Playing And Recompile**。
- 初始化失败时（例如配置 JSON 无效），`MistEngine` 会记录原因，不会加入房间，`IsInitialized` 保持为 `false`。

## 离开房间

```csharp
MistEngine.I.LeaveRoom("my-room"); // Leave only this room
MistEngine.I.LeaveAllRooms();     // Leave every room
```

`LeaveAllRooms()` 需要 mistlib 原生库 0.8.0-beta.6，并且在销毁引擎时也会被调用。
`LeaveRoom(id)` 绑定原生 `leave_room_id`；`LeaveAllRooms()` 绑定
`leave_all_rooms`。封装从不调用原生 `leave_room` 符号，
该符号的签名将在 0.8 中改变。旧的无参数 `LeaveRoom()` 是转发到
`LeaveAllRooms()` 的 `[Obsolete]` 别名。

使用引擎 0.8.0-beta.6 时，如果以**相同的节点 ID** 再次加入（在同一会话中先调用 `LeaveAllRooms()` 再调用
`JoinRoom()`，或固定 **Custom Node Id** 后重新启动），`PeerConnected` 会立即到达，但仍留在房间中的节点发来的
最初几条消息会延迟约 8 秒。请将 **Custom Node Id** 留空，让每次会话使用新的 ID。详见
[Known issues](../../COMPATIBILITY.md#known-issues)（英文）。

## 事件

请将 `OnEvent` / `OnRoomEvent` 的 `type` 参数转换为 `MistLibMessageType`。
该枚举现已使用规范名称覆盖全部应用事件 0–12，包括
`PeerConnected`、`PeerDisconnected`、`RoomJoined`、`RoomJoinFailed` 和 `RoomLeft`。
需要房间 ID 时请使用 `OnRoomEvent`；房间生命周期事件的发送者为空。
`MistSyncManager` 仅在 `Raw` (0) 时反序列化变换数据。

## 更新日志

- **未发布**（包版本仍为 0.2.0）：仅适用于引擎 0.8.0-beta.6。Play Mode 结束时离开所有房间，等待仍在进行中的加入请求的应答，
  并在每次会话开始时重置静态状态。
- **0.2.0**（破坏性变更）：仅适用于引擎 0.7.1；用规范表替换容易误解的回调枚举成员，
  将 `Neighbors` 修正为 4，并在主线程上处理房间生命周期和连接丢失通知。
  公开 `GetVersion()` 和 `GetBuildInfo()`。
