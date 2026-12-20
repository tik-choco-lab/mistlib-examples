# mistlib-examples

> **候选版本：** 此分支的源码固定使用引擎 `0.8.0-beta.8`。以下发布链接和测量记录对应此前的 beta.7 基线。参见[候选版本说明](COMPATIBILITY.md#engine-beta8-release-candidate)。

在这里试用 **[MistLib](https://github.com/tik-choco-lab/mistlib)**。MistLib 让浏览器、Unity 和 Python 应用以点对点方式互联，
收发消息、共享存储和媒体。节点通过公共 Nostr 中继发现彼此，因此无需运行信令服务器或游戏服务器。

本仓库包含客户端封装（Web / Unity / Python）和可运行的示例。引擎本体（Rust 核心及其原生和 WebAssembly 构建产物）位于
[mistlib](https://github.com/tik-choco-lab/mistlib)。

English: [README.md](README.md) · 日本語版: [README.ja.md](README.ja.md)

如果译文与英文原文有出入，以 README.md 为准。

## 从这里开始

| 我想要… | 从这里开始 |
| --- | --- |
| 无需安装，看到两个节点互相通信 | [五分钟教程](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/)：两个标签页或设备互相收发文本消息 |
| 玩多人演示 | [共享棋盘游戏](https://tik-choco-lab.github.io/mistlib-examples/examples/web/game/)：通过房间链接邀请朋友。[全部浏览器演示](https://tik-choco-lab.github.io/mistlib-examples/)还包括 3D、媒体和连接优化 |
| 集成到 Web 应用或游戏 | [P2P 多人游戏指南](https://tik-choco-lab.github.io/mistlib-examples/examples/web/p2p-multiplayer.html)，然后阅读 [Web 封装](wrappers/web/README.zh-CN.md)（`@tik-choco/mistlib-web`） |
| 使用 Unity | [在 Unity 和浏览器之间收发消息](#在-unity-和浏览器之间收发消息)，其中也说明了[该用哪个 Unity 包](#该用哪个-unity-包) |
| 让 AI 编程智能体接入 MistLib | [`mistlib-examples` 智能体技能](#ai-编程智能体) |
| 使用 Python | [Python 示例](examples/python/README.zh-CN.md) |
| 直接调用引擎或查阅 API | [mistlib README](https://github.com/tik-choco-lab/mistlib/blob/main/README.zh.md) |

要用本仓库的副本运行同样的演示，请参阅[开发者本地运行指南](#开发者本地运行指南)。
请让所有节点使用相同的引擎版本；混用不同版本不在支持范围内。可以一起使用的软件包版本和已验证的范围见 [COMPATIBILITY.md](COMPATIBILITY.md)（英文）。

已验证的范围：在一台 Linux 电脑上（环回中继，无 STUN/TURN），已发布的引擎 0.8.0-beta.7 和本仓库的 Web 封装
在原生与浏览器（Chromium）的各种组合中，100 次试验全部完成了首次连接和消息往返，首次往返时间（中位数）为 0.28–1.05 秒
（[环回评估](COMPATIBILITY.md#loopback-evaluation-first-connection-messages-and-reconnection)，英文）。
无论使用新的还是相同的节点 ID，重新加入都能在 1 秒内重新连接（引擎 0.8.0-beta.6 中，用相同的节点 ID 重新加入会使消息延迟约 8 秒）。两台设备、真实网络、Unity Editor、Windows 和 macOS、
Firefox/Safari 以及手机[尚未评估](COMPATIBILITY.md#not-verified-yet)（英文）。

如果你之前使用 MistNet：MistNet 是早期仅支持 Unity 的库。MistLib 是它的后继，支持浏览器、原生应用和 Unity，新项目请从这里开始。

## 目录结构

| 路径 | 内容 |
| --- | --- |
| `wrappers/python/` | Python 封装（`mist` 包，通过 ctypes 调用原生库） |
| `wrappers/web/` | Web 封装（加载 WebAssembly 构建产物的 ES 模块） |
| `wrappers/unity/` | Unity 包（`com.tik-choco.mistlib`，通过 P/Invoke 调用） |
| `examples/python/` | CLI / GUI 客户端和 gRPC 日志收集示例 |
| `examples/web/` | 浏览器演示（3D 元宇宙、媒体、优化） |

## 开发者本地运行指南

只需要本仓库的副本、Python 3、较新的桌面或移动浏览器以及网络连接。演示从 CDN 加载 MistLib WebAssembly，
3D 元宇宙和优化演示还会从外部加载 Three.js 和 3D 模型，因此不需要 `just`、`unzip`、`curl`、GitHub CLI 或 `just fetch`。
使用默认配置运行演示时，可以跳过[安装](#安装)。

### 在同一台电脑的两个标签页中收发消息

1. 在仓库根目录运行 `python3 -m http.server 8000 --bind localhost`。
2. 在第一个标签页中打开[文本消息教程](examples/web/tutorial/)（`http://localhost:8000/examples/web/tutorial/`）。
   点击**房间链接**（Room link），在第二个标签页中打开同一房间。
3. 两个标签页都显示“已连接！”（Connected!）后，在第一个标签页的**消息**（Message）栏中输入文字，再点击**发送**（Send）。
   第二个标签页收到消息后，在该标签页输入回复并点击**发送**。
4. 两个标签页各自发送并收到一条消息后，都会显示“消息往返完成！发送和接收都成功了。”（Round trip complete! You sent and received a message.）。

### 在两台设备上收发消息

教程需要安全上下文。请在每台设备上用各自的仓库副本启动服务器，并使用该设备自己的 `localhost`。
局域网地址上的普通 HTTP 连接无法提供安全上下文。在第一台设备上用**复制**（Copy）分享**房间链接**（Room link），再在第二台设备上打开，
保留 `#` 后面的部分，然后按上述步骤发送和回复消息。

更多演示见 [MistLib 演示首页](examples/web/demos.zh-CN.html)。

### 在 Unity 和浏览器之间收发消息

#### 该用哪个 Unity 包

| Unity 应用的通信对象 | 使用 |
| --- | --- |
| 浏览器、本仓库的演示、Python 或其他 Unity 应用。**新项目推荐** | 本仓库的 Unity 封装（`wrappers/unity`，C# API 为 `MistLib.MistEngine`，引擎 0.8.0-beta.7）。下面的步骤使用它 |
| 仅限引擎 0.7.1 的 Unity 或原生节点，并希望通过 Git URL 安装且内置引擎 | [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) 0.7.1（C# API 为 `TikChoco.MistLib.MistClient` 和 `MistRuntimeHost`）。它无法与浏览器教程连接 |

两个包都名为 `com.tik-choco.mistlib`，但 C# API 不同，因此每个项目只安装其中一个。
详情见 [COMPATIBILITY.md](COMPATIBILITY.md#which-unity-package-to-use)（英文）。

#### 与浏览器教程的首次收发

Unity 和 Python 默认使用本地中继 `ws://127.0.0.1:7777`，而浏览器使用引擎的公共中继列表，
因此两端必须使用相同的中继才能发现对方。请按下表让两端使用相同的引擎版本、中继、邀请盐值、邀请码和房间。

| 设置 | 浏览器（文本教程） | Unity |
| --- | --- | --- |
| 引擎 | `0.8.0-beta.7`（CDN） | `0.8.0-beta.7`（`just fetch 0.8.0-beta.7`） |
| 中继 | 引擎的公共中继列表 | `"relays": []`（同一列表） |
| 邀请盐值 | `mistlib-text-tutorial` | `mistlib-text-tutorial` |
| 邀请码 | 房间链接中 `#` 后面的部分 | 相同的值 |
| 房间 | `text-chat` | `text-chat` |

1. **浏览器：** 在一台设备上打开[文本教程](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/)，
   点击**复制**（Copy）。复制的链接中 `#` 后面的文字就是邀请码。
2. **Unity（Unity 6 或更高版本，另一台设备）：** 在本仓库的副本中运行 `just fetch 0.8.0-beta.7`。
   在 **Package Manager** 中选择 **Install package from disk**，然后选择 `wrappers/unity/MistLib/package.json`。
3. 为一个空 GameObject 添加 **Mist Engine** 组件。将 **Room Id** 设为 `text-chat`，
   把以下内容粘贴到 **Config Json**，并将 `PASTE-CODE-HERE` 替换为邀请码：

   ```json
   {"signaling":{"mode":"nostr_auto","nostr":{"relays":[],"discoveryKind":25049,"messageKind":25050,"ttlSeconds":600,"maxClockSkewSeconds":300,"inviteSalt":"mistlib-text-tutorial","inviteCode":"PASTE-CODE-HERE"}}}
   ```

4. 在同一个 GameObject 上添加以下脚本。它会记录已连接的对等节点，并回复收到的每条消息：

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

5. 进入 Play 模式。Console 会显示 `MistLib 0.8.0-beta.7 initialized` 和 `Joined room: text-chat`，
   发现浏览器后显示 `Connected to <peer-id>`。浏览器显示“已连接！”（Connected!）。
6. 从浏览器发送一条消息。Unity 记录 `Received: …` 并回复，浏览器显示
   “消息往返完成！发送和接收都成功了。”（Round trip complete! You sent and received a message.）

如果中途停止，请确认停在哪个阶段：

- **引擎或房间：** Console 显示 `the engine rejected the signaling configuration` 或 `Room join failed` 时，
  请确认 **Config Json** 是有效的 JSON，且邀请码不为空。
- **中继：** Unity 必须使用 `"relays": []`，而不是本地中继。如果任一设备运行着本地 Nostr 中继，请将其停止；
  `nostr_auto` 连上本地中继后只使用它，不会连接公共中继。
- **发现：** 如果 30 秒内没有对等节点连接，请确认邀请盐值、邀请码和房间完全一致，且两端都加载引擎 `0.8.0-beta.7`。
  公司网络或移动网络可能需要 TURN 中继。

#### 反复进入 Play Mode

请与首次收发分开确认：Editor 会一直加载原生引擎，因此每次进入 Play Mode 都会重新初始化同一个引擎。
将 **Custom Node Id** 留空，并把 **Preferences > General > Script Changes While Playing** 设为
**Recompile After Finished Playing**。保持浏览器标签页打开，进入并退出 Play Mode 五次，每次发送一条消息。
每次会话都应连接并完成往返，且退出 Play Mode 后 Console 中没有错误。
使用引擎 0.8.0-beta.6 时，一直打开的标签页常常从第三次左右的会话开始不再响应。引擎 0.8.0-beta.7 已修复此问题；
在不使用 Unity 的重现中，一个标签页响应了 15 次会话中的全部 15 次（[Known issues](COMPATIBILITY.md#known-issues)，英文）。
如果仍有会话无法连接，请刷新标签页后再次进入 Play Mode。

[`scripts/unity-check`](scripts/unity-check/README.md)（英文）使用 Unity 的 Test Runner 和无头浏览器节点，从命令行运行这两项检查。
`just unity-project` 根据本 README 中的代码创建一个全新的 Unity 项目，`just unity-browser-peer` 负责浏览器一侧。
其中的 Unity 测试尚未在 Unity Editor 中运行过。

### 在 3D 演示中确认另一台设备收到你的操作

1. 按上述步骤在两台设备上启动本地服务器。
2. 在两台设备上打开 **3D metaverse**（`http://localhost:8000/examples/web/index.html`），等待 **Connection** 显示 `Room ready`。
3. 在接收端，**Connection** 变为 `Connected`，**Network** 显示 `Nearby nodes: 1` 或更多，并出现第二只狐狸。
4. 在发送端按住 **Hold to move forward** 或按 <kbd>W</kbd>，接收端的第二只狐狸会同步行走。

如果 30 秒后仍为 `Room ready` 且 **Network** 一直是 `Nearby nodes: 0`，请确认两台设备都已联网，且网络没有阻止 WebRTC；
公司网络或移动网络可能需要 TURN 中继。公开演示房间中也可能出现其他访问者。

## 安装

每个封装都需要预先构建的引擎二进制文件。这些文件由 [mistlib](https://github.com/tik-choco-lab/mistlib) 发布，本仓库不包含这些文件。

- **Web**：WebAssembly 构建产物以 [`@tik-choco/mistlib`](https://www.npmjs.com/package/@tik-choco/mistlib) 的名称发布到 npm。
- **Python / Unity**：[每个发行版](https://github.com/tik-choco-lab/mistlib/releases/latest)都提供原生库，文件名为 `mistlib-native-<platform>-<version>.zip`。

所有封装均要求使用 **MistLib 0.8.0-beta.7**。原生和 WASM 构建产物随 [v0.8.0-beta.7 发行版](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.7)提供，引擎已在 npm 上以 `@tik-choco/mistlib@0.8.0-beta.7` 的名称发布。

前提条件

- 安装 [`just`](https://github.com/casey/just#installation) 以运行下列命令。未安装 `just` 时，可直接运行各条注释中给出的脚本。
- 安装 `unzip`。
- 无需 GitHub 账号即可用 `curl` 下载公开发行版。也可使用已登录的 GitHub CLI（`gh`）。

```sh
just fetch 0.8.0-beta.7        # 或 ./scripts/sync-mistlib.sh --release 0.8.0-beta.7
```

这会将 WASM 和 Linux x86_64、Windows x86_64、macOS aarch64 的原生库安装到下表所列的路径。若要从引擎源码构建，请运行：

```sh
cp .env.example .env   # 配置源仓库和分支
just sync              # 或 ./scripts/sync-mistlib.sh
```

Web 演示通过各页面的 import map 从 CDN 加载引擎，无需本地构建。要使用本地构建产物，请让 import map 指向 `../../mistlib-wasm/pkg/mistlib_wasm.js`。其他封装从磁盘读取构建产物，这些文件均不受 Git 跟踪。

| 目标路径 | 引用方 |
| --- | --- |
| `target/release/libmistlib.so` | `wrappers/python/mist/core.py` |
| `mistlib-wasm/pkg/` | `wrappers/web/index.js` |
| `wrappers/unity/MistLib/Runtime/Plugins/` | Unity 原生插件 |

有关可用设置，请参阅 `.env.example`。如果 `MISTLIB_DEV_PATH` 指向已有的本地检出目录，脚本会保留该目录的状态，不执行 fetch 或 checkout。
将其留空时，脚本会将仓库克隆到 `.mistlib-dev/` 并自行管理。

## 命令

本仓库使用 [just](https://github.com/casey/just)。运行 `just` 可列出可用任务。

| 命令 | 说明 |
| --- | --- |
| `just fetch 0.8.0-beta.7` | 下载发行版构建产物并放到指定路径（无需编译 Rust） |
| `just sync` | 构建引擎并将产物放到指定路径 |
| `just sync-fast` | 跳过构建，仅复制已有产物 |
| `just serve` | 为 Web 示例启动 HTTP 服务器 |
| `just deps` | 安装 Python 示例的依赖 |
| `just gui` / `just cli` / `just bot` | 运行 Python 示例 |
| `just log-server` | 启动 gRPC 日志收集服务器 |
| `just proto` | 根据 `log.proto` 重新生成 Python 存根 |
| `just check` | 检查 Python / JavaScript 语法和引擎 API 一致性，运行封装的单元测试和发布脚本的测试，并检查智能体技能与指南是否一致 |
| `just check-published` | 检查指南中的版本和 npm dist-tag 是否与 npm 及 GitHub Releases 一致（需要联网；CI 每天也会运行） |
| `just candidate-check <dir>` | 在单独的目录树中，将未发布的 Web 候选版本与未发布的引擎归档配套检查（[说明](scripts/candidate/README.md)） |
| `just play-mode-check` | 用原生引擎重现 Unity 反复进入 Play Mode 的调用顺序并进行检查（需要联网） |
| `just peer-eval` | 仅在本机内测量原生与浏览器节点之间的首次连接、消息往返和重新连接（[详情](scripts/peer-eval/README.md)，英文） |
| `just unity-project <dir>` / `just unity-browser-peer` | 创建全新的 Unity 项目，并运行两项 Unity 检查的浏览器一侧（[详情](scripts/unity-check/README.md)，英文） |
| `just unity-check-selftest` | 仅在本机内，用代替 Unity 的原生节点测试 Unity 检查的浏览器一侧 |
| `just publish status\|beta\|stable [--push]` | 查看或准备 Web 封装的发布 |
| `just clean` | 删除下载的构建产物 |

**连接两台电脑**

在两台电脑上按上文步骤下载引擎，然后在仓库根目录运行以下命令：

```sh
python3 -m venv .venv && source .venv/bin/activate
just deps
```

在第一台电脑上运行 `just cli --remote-relays --id pc-1 --room demo-room`。在第二台电脑上运行相同命令，将节点 ID 改为 `--id pc-2`。

首次连接到对端时，每个客户端都会显示 `Connected to <peer-id>`。如果 30 秒后仍未连接，请检查以下三点。

- 两端使用相同的房间和邀请码。
- 两端都添加了 `--remote-relays`，以使用公共中继列表。
- 在企业网络或移动网络上，如果无法直连，可能需要 TURN 中继。

### 发布 Web 封装

运行 `just publish status` 可查看版本、npm dist-tag 和发布检查项。
在工作区干净的 `develop` 分支上，`just publish beta` 会开始下一个次版本的 beta 周期，或递增当前 beta 版本号。`just publish beta patch` / `major` 可选择不同的初始版本递增方式。
`just publish stable` 会结束 beta 周期。加上 `--unity` 可从 Unity 包自身的当前版本出发，按相同的发布渠道和递增方式更新其版本。
使用 `--dry-run` 可运行所有检查和测试并打印发布计划，同时不做任何修改。

发布要求工作树和暂存区干净，`develop` 已与现有的 `origin/develop` 引用同步，各处固定的引擎版本一致，待发布的 npm 版本尚未发布，且 `just check`、Web 和 Python 测试全部通过。发布前请自行获取远程引用，发布命令不会执行 fetch。发布稳定版封装还要求固定到稳定版引擎。

该命令会更新包版本、安装示例及仓库的变更日志，然后提交这些更新。`--push` 会推送 `develop`，然后在可以快进时更新 `main`，否则会停止并给出合并说明。省略 `--push` 时，命令会打印推送命令。
**Publish web wrapper** Actions 工作流通过 npm OIDC 可信发布提交版本。维护者必须在 npmjs.com 的 Staged Packages 页面上或通过 `npm stage approve` 使用双因素认证批准暂存的版本。

Beta 版使用 `beta` dist-tag，稳定版使用 `latest`。批准后，可用 `npm i @tik-choco/mistlib-web@beta` 安装 beta 版。

如果已更新发布版本，请合并到 `main`，或从 `main` 手动运行 **Publish web wrapper** 工作流。
工作流会检查引擎版本和 Web 测试，然后提交待批准的软件包。

## AI 编程智能体

[`mistlib-examples` 智能体技能](skills/mistlib-examples/SKILL.md)（英文）告诉编程智能体该用哪个包和版本、从哪个示例开始，
以及如何分两步检查 Unity 集成（[Unity 步骤](skills/mistlib-examples/references/unity.md)、[浏览器步骤](skills/mistlib-examples/references/web.md)）。
其内容遵循 COMPATIBILITY.md 和本 README，两者不一致时 `just check` 会失败。
请将 `skills/mistlib-examples` 目录复制到智能体读取的技能目录，例如 Claude Code 的 `.claude/skills/`。
修改本仓库本身的智能体请阅读 [AGENTS.md](AGENTS.md)。

## 信令

信令使用 Nostr。只有双方的 `inviteSalt`（邀请盐值）和 `inviteCode`（邀请码）都一致，对等节点才能发现彼此。各封装均未提供这两个参数的默认值，请为你的应用选择专用的值。以下示例使用 nostr_auto（自动选择 Nostr 中继）模式：

```js
new MistNode(id, { signaling: { mode: "nostr_auto", nostr: {
  inviteSalt: "my-app", inviteCode: "a-shared-secret",
} } });
```

各封装的中继设置不同。Python 和 Unity 指向 `ws://127.0.0.1:7777` 上的本地中继，Web 封装则将 `relays` 留空，由引擎在启动时获取中继列表。要使用自己的中继，请显式设置该字段。

默认模式 `nostr_auto`（也可写作 `nostrAuto`）会优先尝试已配置的环回中继。如果能连上其中一个，引擎就不会连接任何远程中继，也不会获取中继列表。如果都连不上，引擎会尝试其余中继。获取到的列表中若也有环回中继（默认列表包含 `ws://localhost:7447`），同样会优先于列表中的远程中继尝试连接。`nostr` 模式会连接所有中继。
无法访问同一本地中继的节点无法发现仅使用远程中继的节点，因此混用这些配置可能导致节点发现被分割成彼此不可见的组。`websocket` 的行为保持不变。

## 交付方式

| 代码 | 方式 | 交付保证 |
| --- | --- | --- |
| 0 | ReliableOrdered | 可靠有序，保证消息送达且顺序不变 |
| 1 | UnreliableOrdered | 消息可能丢失，送达的消息保持顺序 |
| 2 | Unreliable | 消息可能丢失或乱序（默认） |
| 3 | ReliableUnordered | 保证消息送达，不保证顺序 |

所要求的引擎版本支持代码 3。如果对端不支持该方式，引擎会使用可靠有序通道。

Python 和 Web 导出 `DELIVERY_RELIABLE`（0）、`DELIVERY_UNRELIABLE_ORDERED`（1）、`DELIVERY_UNRELIABLE`（2）和 `DELIVERY_RELIABLE_UNORDERED`（3）。
Unity 通过 `MistEngine.DeliveryMethod` 提供上表所列的方式名称。

MistLib 0.8.0-beta.7 还提供了 `storageTransfer` 的 CP50 默认值。封装直接传递配置，无需设置这些默认值。扁平 FFI JSON 配置中的键为 `storageTransfer`（完整的引擎配置使用 `storage.transfer`）。

## 原生传输（引擎 0.8）

从引擎 0.8 开始，如果两个原生对等节点（Python、Unity 或其他任何原生宿主）都运行 0.8，它们会通过 ICE+QUIC 建立连接，并使用 BBRv3 拥塞控制，取代 WebRTC。上层和封装 API 保持不变。
如果任一端是浏览器，或是版本低于 0.8 的原生节点，则继续使用 WebRTC。
如果网络路径阻断 QUIC，双方会在几秒内回退到 WebRTC。
设置 `"webrtcIceQuic": false` 可让所有节点继续使用 WebRTC。
仅原生端支持的 `webrtcSctpCongestion`（默认值为 `"reno"`，也可设为 `"bbr3"`）可为整个进程选择 WebRTC DataChannel 的拥塞控制算法。
原生端的 `get_stats` 会报告每个节点的 `link`（`iceQuic` 或 `webrtc`）。

## 引擎版本

Python 的 `mist` 和 `MistNode` 均提供 `get_version()` / `get_build_info()`。
Web 提供异步方法 `getVersion()` / `getBuildInfo()`。Unity 提供 `MistEngine.I.GetVersion()` / `GetBuildInfo()`。
构建信息为 JSON 字符串。这些接口报告的是已加载的引擎信息，与封装包的版本无关。

如果 Web 报告缺少版本导出项，请将 `@tik-choco/mistlib` 更新到 0.8.0-beta.7。
如果使用本地 import map，请重新运行 `just fetch 0.8.0-beta.7` 或 `just sync`，再重新加载页面。旧的 `mistlib-wasm/pkg` 目录中可能仍是 7 月的 0.1.0 构建产物。

## 事件代码

原生端和 Web 的应用回调使用相同的代码。Python 和 Web 导出 `EVENT_<NAME>` 常量。Unity 通过 `MistLibMessageType` 提供 PascalCase 命名的成员。除非另有说明，载荷均为 UTF-8 字节序列。

| 代码 | 名称 | 发送方 / 载荷 |
| --- | --- | --- |
| 0 | RAW | 对等节点 / 应用数据字节 |
| 1 | OVERLAY | 对等节点 / 覆盖网络数据字节 |
| 2 | PEER_CONNECTED | 对等节点 / `joined` |
| 3 | PEER_DISCONNECTED | 对等节点 / `left` |
| 4 | NEIGHBORS | `rust` / JSON 节点数组 |
| 5 | AOI_ENTERED | 节点 / `entered` |
| 6 | AOI_LEFT | 节点 / `left` |
| 7 | NODE_POSITION_UPDATED | 节点 / JSON `{x,y,z}`，对 AOI 内的节点每个 tick 报告一次 |
| 8 | AOI_NODES | `rust` / JSON 节点数组 |
| 9 | ALL_CONNECTIONS_LOST | 自身 / `{"reason":"allConnectionsLost","connectedCount":0}` |
| 10 | ROOM_JOINED | 发送方为空 / 空字节序列 |
| 11 | ROOM_JOIN_FAILED | 发送方为空 / 原因字符串 |
| 12 | ROOM_LEFT | 发送方为空 / 空字节序列 |

Web 媒体回调单独定义为 `MEDIA_EVENT_TRACK_ADDED = 100` 和 `MEDIA_EVENT_TRACK_REMOVED = 101`，它们不属于原生应用回调。
当会话中已观测到的连接数从非零降到零时，`ALL_CONNECTIONS_LOST` 会触发一次。重新连接后可以再次触发。房间起初为空或显式离开房间时不会触发该事件。触发该事件时，节点仍处于已加入房间的状态。

Web 端对等节点和 AOI 进出事件的载荷均为固定字符串，与原生端一致。
在 Web 上使用 `TextDecoder` 解码字节，在 Python 中使用 `.decode('utf-8')`。请勿将这些字符串解析为 JSON。
原生 v2 回调和 Web 回调的第四个参数会传递房间 ID。房间事件的发送方为空，因此需要该 ID 来识别房间。
Python 示例只加入一个房间。Unity 通过 `OnRoomEvent` 转发房间 ID。

迁移时，Python 移除了 `EVENT_JOIN` / `EVENT_LEAVE`，改用 `EVENT_PEER_CONNECTED` / `EVENT_PEER_DISCONNECTED`，且不保留别名。
Unity 保留公开枚举的类型名称，并将容易引起误解的成员名改为标准回调名称（`Location` 改为 `Raw`，`Message` 改为 `Overlay`）。
未使用的 `Heartbeat`、`RequestNodeList` 和 `NodeList` 成员已移除，它们并非引擎回调。
现有的离开房间方法别名仍标记为弃用，因为重命名这些方法对事件代码迁移没有帮助。

运行 `node scripts/check-engine-api.mjs --source` 可验证事件值、公开导出项、声明和固定版本，无需下载引擎。
`node scripts/check-engine-api.mjs 0.8.0-beta.7` 还会使用构建产物检查已发布引擎的导出项和枚举，请在发布后运行。
自动化流程仅使用 `scripts/engine-api.json` 中指定的版本，不使用 npm 的 latest 标签。

有关封装版本的变更，请参阅 [CHANGELOG.md](CHANGELOG.md)。

## 离开房间

Python 使用 `node.leave_room(id)` / `node.leave_all_rooms()`，Web 使用 `node.leaveRoom(id)` / `node.leaveAllRooms()`，Unity 使用 `MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()`。
每组中，第一个操作用于离开指定房间，第二个用于离开所有房间。
所有封装都要求使用 mistlib 0.8.0-beta.7。不带参数的离开房间调用已弃用。

## 许可证

[Apache License 2.0](LICENSE)
