# Python 示例

在 Python 中使用 mistlib 的示例。

引擎 0.8.0-beta.6 已在 [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.6)
和 [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.6) 上发布。
安装步骤见[根目录 README 的安装章节](../../README.zh-CN.md#安装)，通用事件表见[根目录 README](../../README.zh-CN.md)。这些客户端仅适用于引擎 0.8.0-beta.6。

English: [README.md](README.md) · 日本語版: [README.ja.md](README.ja.md)

- `gui_client.py` 使用 Pygame 实时显示自己和机器人的二维位置。
- `cli_client.py` 在终端中更新位置。
- `log/` 包含 gRPC 日志收集服务器和发送端。

## 运行

安装依赖并放置引擎二进制文件（见[根目录 README 的安装章节](../../README.zh-CN.md#安装)）。

```sh
just fetch 0.8.0-beta.6
python3 -m venv .venv && source .venv/bin/activate
just deps
```

在仓库根目录运行示例。

```sh
python examples/python/gui_client.py --id my-node --room demo-room
```

也可使用 `just gui`、`just cli` 或 `just bot`（无图形界面）。

示例启动时会显示已加载的引擎版本，要求使用 MistLib 0.8.0-beta.6。

## CLI 信令

| CLI 选项 | 环境变量 | 用途 |
| --- | --- | --- |
| `--relay URL` | `MIST_RELAYS` | 替换中继列表。可重复指定该选项，或在环境变量中用逗号分隔多个 URL。 |
| `--remote-relays` | | 获取引擎的默认公共中继列表。此选项与 `--relay` 互斥。 |
| `--invite-salt SALT` | `MIST_INVITE_SALT` | 设置发现对等节点时使用的邀请盐值。 |
| `--invite-code CODE` | `MIST_INVITE_CODE` | 设置发现对等节点时使用的邀请码。 |

Python 演示使用 `nostr_auto`，先尝试连接 `ws://127.0.0.1:7777`，连接失败时使用公共中继列表。
默认邀请盐值和邀请码分别为 `mistlib-example-python` 和 `public-demo`。
命令行选项优先于环境变量。将 `MIST_RELAYS` 设为空字符串
会使用引擎的默认中继列表。旧版 `--signaling` 选项使用单独指定的信令端点。

为每个对等节点指定不同的节点 ID，并使用相同的中继、房间、邀请盐值和邀请码。
两台电脑连接时，请将示例 URL 换成两台电脑都能访问的中继地址，在每台电脑上执行以下命令，
并将第二台电脑的 `pc-1` 改为 `pc-2`。

```sh
just cli --id pc-1 --relay ws://relay.example:7777 --room demo-room --invite-code my-demo
```

运行以下命令可加入 Web 元宇宙演示。

```sh
just cli --remote-relays --room metaverse-lobby --invite-salt mistlib-example-metaverse --invite-code public-demo
```

## 选项

| 选项 | 用途 |
| --- | --- |
| `--id` | 节点 ID（省略时随机生成）。使用引擎 0.8.0-beta.6 时，以相同 ID 重新启动后，仍留在房间中的节点发来的最初几条消息会延迟约 8 秒（见 [Known issues](../../COMPATIBILITY.md#known-issues)） |
| `--room` | 要加入的房间 |
| `--headless` | 无图形界面运行（用于机器人） |
| `--min-speed`, `--max-speed` | 移动速度范围 |
| `--world-size` | 空间大小 |
| `--config` | 客户端配置文件（YAML/JSON）。YAML 需要 `PyYAML`。 |
| `--rust-config-path` | 在 `MistNode.init()` 之前通过 `set_config` 传给引擎的配置文件，键与 Rust 端的 `Config` 结构对应。 |

命令行参数优先于配置文件。

## 离开房间

Python 使用 `node.leave_room(id)` / `node.leave_all_rooms()`，
Web 使用 `node.leaveRoom(id)` / `node.leaveAllRooms()`，
Unity 使用 `MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()`。
每组的第一个方法用于离开指定房间，第二个用于离开所有房间。
所有封装均要求 mistlib 0.8.0-beta.6。不带参数的离开房间调用已弃用。
