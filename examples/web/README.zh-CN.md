# Web 示例

使用 mistlib Web 封装库的浏览器示例。

引擎 0.8.0-beta.10 已在 [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
和 [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10) 上发布。
安装步骤见[根目录 README 的安装章节](../../README.zh-CN.md#安装)，通用事件表见[根目录 README](../../README.zh-CN.md)。这些客户端仅适用于引擎 0.8.0-beta.10。

English: [README.md](README.md) · 日本語版: [README.ja.md](README.ja.md)

- `index.html`：3D 元宇宙演示。首次访问时，浏览器会通过 Web Crypto API 生成 ECDSA 密钥对并将其存入
  LocalStorage，无需注册账号。公钥的哈希值用作节点 ID。移动状态会同步到附近的节点，附近的节点显示为蓝色胶囊体。
  演示使用 Three.js 渲染，并加载 glTF 虚拟形象（默认为 Fox 模型）。
- `media.html`：通过媒体 API 分享音频、视频和屏幕，支持共享系统音频和切换共享屏幕。
- `optimization_demo.html`：展示 DNVE3 连接优化过程。

## 浏览器演示快速入门

在仓库根目录运行 `python3 -m http.server 8000 --bind localhost`。
在浏览器中通过 `http://localhost:8000/examples/web/demos.zh-CN.html` 打开 [MistLib 演示首页](demos.zh-CN.html)，即可选择演示并查看第一步操作。

## 运行

导入映射将引擎固定为 0.8.0-beta.10。每个演示启动时都会在浏览器控制台（媒体演示则在页面日志中）
显示已加载的版本。如需使用本地构建，请运行 `just fetch 0.8.0-beta.10`，再将导入映射指向
`../../mistlib-wasm/pkg/mistlib_wasm.js`。如果缺少版本相关的导出，请更新旧的本地构建产物。

## 操作

- `W / A / S / D`：移动和转向
- 拖动鼠标：旋转摄像机
- 滚动鼠标滚轮：缩放

## 退出房间

Python 使用 `node.leave_room(id)` / `node.leave_all_rooms()`，Web 使用
`node.leaveRoom(id)` / `node.leaveAllRooms()`，Unity 使用
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()`。
每组的第一个方法退出指定房间，第二个方法退出所有房间。
所有封装库都需要 mistlib 0.8.0-beta.10。无参数的房间退出调用已弃用。
