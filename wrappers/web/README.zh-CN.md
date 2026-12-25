# @tik-choco/mistlib-web

用于在浏览器中调用 [mistlib 引擎](https://github.com/tik-choco-lab/mistlib) 的轻量封装。

引擎 0.8.0-beta.10 已在 [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
和 [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10) 上发布。
安装步骤见[根目录 README 的安装章节](../../README.zh-CN.md#安装)，通用事件表见[根目录 README](../../README.zh-CN.md)。此封装仅适用于引擎 0.8.0-beta.10。

English: [README.md](README.md) · 日本語版: [README.ja.md](README.ja.md)

适用于引擎 0.8.0-beta.10 的 Web 封装版本是 0.3.1-beta.9。只有在维护者批准暂存的发布后，它才会发布到 npm，因此请先查看 npm 上的版本：

```sh
npm view @tik-choco/mistlib-web@beta version peerDependencies
```

如果显示 0.3.1-beta.9 和引擎 0.8.0-beta.10，请在应用目录中从 npm 安装两者：

```sh
npm i @tik-choco/mistlib@0.8.0-beta.10 @tik-choco/mistlib-web@beta
```

如果仍显示 0.3.1-beta.7（需要引擎 0.8.0-beta.6），则 0.3.1-beta.9 仍是候选版本。此时请不要安装 `beta` 标签，而应从本仓库安装此封装：

```sh
git clone https://github.com/tik-choco-lab/mistlib-examples.git
git -C mistlib-examples checkout develop
npm pack ./mistlib-examples/wrappers/web
npm i @tik-choco/mistlib@0.8.0-beta.10 ./tik-choco-mistlib-web-0.3.1-beta.9.tgz
```

`npm pack` 会输出压缩包的文件名，应为 `tik-choco-mistlib-web-0.3.1-beta.9.tgz`。
[COMPATIBILITY.md](../../COMPATIBILITY.md#what-has-been-verified) 验证的正是这一安装方式。

所有对等节点都应使用 MistLib 0.8.0-beta.10。MISTL 0.4.0-beta.3 使用引擎 0.8.0-beta.7 构建，
请不要期望它能与此版本连接。

在浏览器应用中使用：

```js
import { MistNode, getVersion, getBuildInfo } from '@tik-choco/mistlib-web';

console.log(await getVersion()); // Loaded engine version
console.log(JSON.parse(await getBuildInfo())); // Loaded engine build details
const node = new MistNode(crypto.randomUUID(), {
    signaling: {
        mode: 'nostr_auto',
        nostr: {
            inviteSalt: 'my-app',
            inviteCode: 'replace-with-your-shared-secret',
        },
    },
});
await node.init();
await node.joinRoomAsync('my-room');
```

请为应用选择专用的邀请参数，并与对等节点共享。
默认模式 `nostr_auto`（别名 `nostrAuto`）会先尝试已配置的环回中继。
如果有环回中继连接成功，就跳过远程中继和中继列表的获取，否则尝试其余中继。
如果获取的列表中也有环回中继，同样会优先于列表中的远程中继尝试。
`nostr` 会连接所有中继。无法访问同一本地中继的节点无法发现仅使用远程中继的节点，
因此混用这些配置可能导致节点发现被分隔。Web 版的默认中继列表为空。
封装按包名（`@tik-choco/mistlib`）导入引擎，因此打包工具或浏览器的导入映射必须能解析该包名。
引擎必须使用 0.8.0-beta.10。封装版本与引擎版本独立。

两个元数据函数都会初始化 WASM，无需启动节点，并返回字符串。`getBuildInfo()` 返回 JSON。
如果加载的引擎缺少这些导出，请更新至 `@tik-choco/mistlib 0.8.0-beta.10`。
使用本地导入映射时，请在仓库根目录重新运行 `just fetch 0.8.0-beta.10` 或 `just sync`，然后重新加载页面。

## 投递方式

`node.sendMessage(toId, payload, delivery, roomId)` 接受以下常量：

| 导出常量 | 代码 | 投递保证 |
| --- | --- | --- |
| `DELIVERY_RELIABLE` | 0 | 可靠、有序 |
| `DELIVERY_UNRELIABLE_ORDERED` | 1 | 可能丢失消息、保持顺序 |
| `DELIVERY_UNRELIABLE` | 2 | 可能丢失消息或乱序（默认） |
| `DELIVERY_RELIABLE_UNORDERED` | 3 | 可靠、不保证顺序 |

TypeScript 类型 `DeliveryMethod` 涵盖代码 0–3。如果对等节点不支持代码 3，则回退到可靠有序通道。

```js
import { DELIVERY_RELIABLE_UNORDERED } from '@tik-choco/mistlib-web';
node.sendMessage('peer-id', 'hello', DELIVERY_RELIABLE_UNORDERED);
```

包括 `storageTransfer` 在内的选项会直接传递给引擎。省略该选项时，MistLib 0.8.0-beta.10 会使用 CP50 默认值。

在仓库根目录运行 `node --test wrappers/web/tests/*.test.mjs` 可使用模拟引擎进行测试，无需 WASM 二进制文件。

## 退出房间

```js
node.leaveRoom('my-room'); // Leave only this room
node.leaveAllRooms();     // Leave every room and release the engine
```

`leaveAllRooms()` 调用 WASM 导出的 `leave_all_rooms()`，需要 mistlib 0.8.0-beta.10。
`leaveRoom(id)` 调用 WASM 的 `leave_room(id)`。
不带参数的 `leaveRoom()` 和 `leaveRoomId(id)` 已弃用，调用时会发出警告。
请分别使用 `leaveAllRooms()` 和 `leaveRoom(id)`。

`await node.leaveRoomAsync(id)` 会等待信令和传输资源清理完成。

再次加入时，请像演示那样用新的节点 ID（例如 `crypto.randomUUID()`）创建新的 `MistNode`。引擎 0.8.0-beta.6 及更早版本中，
用相同的 ID 再次加入会使最初几条消息延迟约 8 秒；0.8.0-beta.7 及更高版本会立即送达
（见[测量结果](https://github.com/tik-choco-lab/mistlib-examples/blob/main/COMPATIBILITY.md#loopback-evaluation-first-connection-messages-and-reconnection)，英文）。

## 媒体轨道接收方与存储

`node.setLocalTrackAudience(trackId, nodeIds)` 将已注册轨道的接收方限制为列表中的对等节点。
传入 `null` 或 `undefined` 可向所有节点发送，传入 `[]` 则不向任何节点发送。
`node.setLocalTrackEncoding(trackId, { maxBitrateBps, maxFramerate, degradationPreference })`
（mistlib 0.8.0-beta.10）为所有已加入房间中该轨道的 RTP 发送端设置上限，也适用于之后连接的对等节点。
省略某项上限会清除该限制。省略 `degradationPreference`
（`maintain-framerate` / `maintain-resolution` / `balanced`）会保留原设置。
可在首次初始化节点之前通过 `await setLogLevel('debug')` 设置引擎日志级别。

存储导出遵循引擎的异步 API，包括 `storage_add`、`storage_get`、`storage_add_at`、`storage_pin`、
`storage_unpin`、`storage_is_pinned`、`storage_add_pinned`、`storage_kv_set`、`storage_kv_get` 和 `storage_kv_delete`。
固定根对象可防止其被自动淘汰。键值数据仅保存在当前浏览器源下。

`storage_add_owned` / `storage_add_pinned_owned`（mistlib 0.8.0-beta.10）可避免复制体积较大的载荷。
它们会转移 `Uint8Array` 底层的整个 `ArrayBuffer`，并在返回前将其分离，使缓冲区及其所有视图都无法再使用。
共享、已分离或不可转移的缓冲区会被拒绝，不会转为复制。请传入不再需要的缓冲区，例如
`await storage_add_owned('clip', bytes)`，请勿传入仍在使用的缓冲区的视图。
原生封装（Python / Unity）没有 owned 版本。

## 事件

为 `node.onEvent((type, fromId, payload, roomId) => ...)` 导入 `EVENT_*` 常量。
`payload` 是 `Uint8Array`，仅对 JSON 事件按 JSON 解码。
对等节点和兴趣区域（AOI）的进入与离开事件使用固定字符串 `joined`、`entered` 或 `left` 作为载荷。
Web 版新增 `EVENT_NODE_POSITION_UPDATED`（7）和 `EVENT_ALL_CONNECTIONS_LOST`（9）。
加入房间成功、加入失败和退出的事件代码现分别为 10、11、12，媒体事件仍通过 `onMediaEvent` 接收，代码为 100、101。
`joinRoom()` 只会启动加入流程，请等待 `EVENT_ROOM_JOINED` 或使用 `await node.joinRoomAsync(id)` 后再报告就绪。

## 变更日志

- 0.3.0 之后的版本请参阅仓库的 [CHANGELOG.md](https://github.com/tik-choco-lab/mistlib-examples/blob/main/CHANGELOG.md)。
- **0.3.0**（破坏性变更）将目标引擎固定为 0.7.1，采用统一的事件代码，新增位置更新和连接丢失事件以及 TypeScript 字面量值。
  对等节点和 AOI 回调现在传递与原生版本兼容的引擎固定字符串。新增 `getBuildInfo()`、引擎版本过旧的诊断、
  轨道接收方控制、异步退出房间和日志级别配置。
