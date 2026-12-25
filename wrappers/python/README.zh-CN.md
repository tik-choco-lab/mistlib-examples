# Python 封装

通过 ctypes 在 Python 中调用 mistlib 动态库（`.dll` / `.so` / `.dylib`）。

引擎 0.8.0-beta.10 已在 [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
和 [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10) 上发布。
安装步骤见[根目录 README 的安装章节](../../README.zh-CN.md#安装)，通用事件表见[根目录 README](../../README.zh-CN.md)。此封装仅适用于引擎 0.8.0-beta.10。

English: [README.md](README.md) · 日本語版: [README.ja.md](README.ja.md)

- `mist/core.py` 包含 C FFI 定义和 `MistNode` 类。
- `mist/transform.py` 提供位置同步工具。

## 用法

将此目录添加到 `PYTHONPATH`，然后导入该包。

```python
import sys
sys.path.append("path/to/mistlib-examples/wrappers/python")
from mist import MistNode, get_version, get_build_info

print(get_version())                 # 已加载的引擎版本，例如 0.8.0-beta.10
print(get_build_info())              # JSON 格式的构建信息
```

可运行的代码见 [Python 示例](../../examples/python/README.zh-CN.md)。

需要 mistlib 原生库 **0.8.0-beta.10**。在仓库根目录运行 `just fetch 0.8.0-beta.10` 安装。
元数据通过原生的大小查询 API 获取，也可以在 `node.init()` 之前调用
`node.get_version()` / `node.get_build_info()` 获取。

如果原生引擎缺失或无法加载，封装会抛出 `MistLibNotFoundError`，其中包含库路径和安装说明。
请在仓库根目录运行 `just fetch 0.8.0-beta.10` 或
`./scripts/sync-mistlib.sh --release 0.8.0-beta.10`。两种方式都需要 `gh` 和 `unzip`。

存储方法包括 `storage_add(name, data)`、`storage_add_at(name, data, x, y, z)`
和 `storage_get(cid)`（返回 bytes 或 `None`）。

## 交付方式

`send_message(to_id, payload, delivery=DELIVERY_UNRELIABLE, room=None)` 接受以下交付方式。

| 常量（从 `mist` 导入） | 代码 | 保证 |
| --- | --- | --- |
| `DELIVERY_RELIABLE` | 0 | 完全可靠，有序 |
| `DELIVERY_UNRELIABLE_ORDERED` | 1 | 可能丢失消息，有序 |
| `DELIVERY_UNRELIABLE` | 2 | 可能丢失消息或乱序（默认） |
| `DELIVERY_RELIABLE_UNORDERED` | 3 | 完全可靠，无序 |

`DeliveryMethod` 是代码 0–3 的类型别名。对等节点不支持代码 3 时使用可靠有序通道。

```python
from mist import DELIVERY_RELIABLE_UNORDERED
node.send_message("peer-id", b"hello", delivery=DELIVERY_RELIABLE_UNORDERED)
```

配置字典会原样传给引擎，包括 `storageTransfer`。
省略此项时，MistLib 0.8.0-beta.10 会提供 CP50 默认值。

在仓库根目录运行 `python3 -m unittest discover -s wrappers/python/tests` 可测试封装，
无需原生二进制文件。

## 离开房间

```python
node.leave_room("my-room")  # 仅离开指定房间
node.leave_all_rooms()     # 离开所有房间并释放引擎
```

`leave_room(id)` 调用 0.8.0-beta.10 中用于退出单个房间的原生函数 `leave_room_id`。
`leave_all_rooms()` 调用同名原生函数。
不带参数的 `node.leave_room()` 和别名 `node.leave_room_id(id)` 会发出
`DeprecationWarning`，请分别改用 `leave_all_rooms()` 和 `leave_room(id)`。

## 事件和变更

仅以源码形式提供的 Python 包没有独立的版本号。迁移到引擎 0.7.1 时移除了
`EVENT_JOIN` / `EVENT_LEAVE`，请改为导入 `EVENT_PEER_CONNECTED` / `EVENT_PEER_DISCONNECTED`。
封装导出了所有 0–12 的应用事件，包括 `EVENT_NODE_POSITION_UPDATED`（7）、
`EVENT_ROOM_JOINED`（10）、`EVENT_ROOM_JOIN_FAILED`（11）和 `EVENT_ROOM_LEFT`（12）。

`register_callbacks(log_cb, event_cb)` 接受七个参数的原生 v2 回调
`(type, room_ptr, room_len, from_ptr, from_len, data_ptr, data_len)`。
房间事件的发送者为空，多房间客户端可通过房间 ID 识别事件所属的房间。
现有的五参数单房间回调仍可使用。请在回调返回前复制所需的字节。
对等节点和关注区域的进入及离开事件使用定长 UTF-8 字符串，JSON 事件需要单独解码。
