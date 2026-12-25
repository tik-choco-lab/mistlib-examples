# Web examples

mistlib の Web ラッパーを使ったブラウザ向けサンプルです。

エンジン 0.8.0-beta.10 は [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
と [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10) で公開されています。
セットアップは [ルート README のセットアップ](../../README.ja.md#セットアップ) を、共通イベント表は [ルート README](../../README.ja.md) を参照してください。
これらのクライアントはエンジン 0.8.0-beta.10 専用です。

English: [README.md](README.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

- `index.html`: 3D メタバースデモ。初回アクセス時に Web Crypto API で ECDSA 鍵ペアを生成し
  LocalStorage に保存するため、アカウントなしで参加できます (公開鍵のハッシュがノード ID)。
  移動した座標は周辺ノードへ同期され、他の参加者は青いカプセルとして表示されます。
  描画は Three.js で、glTF アバター (既定は Fox モデル) を読み込みます。
- `media.html`: media API による音声・映像・画面共有。システム音声の共有や共有画面の切り替えを含みます。
- `optimization_demo.html`: DNVE3 の接続最適化の可視化。

## ブラウザデモのクイックスタート

リポジトリのルートで `python3 -m http.server 8000 --bind localhost` を実行します。
ブラウザで [MistLib デモ一覧](demos.ja.html)（`http://localhost:8000/examples/web/demos.ja.html`）を開くと、デモを選んで最初の操作を確認できます。

## 実行

import map はエンジン 0.8.0-beta.10 を指定しています。各デモは起動時にバージョンを
ブラウザのコンソール (media は画面のログ) へ表示します。ローカルビルドを使う場合は
`just fetch 0.8.0-beta.10` を実行し、import map を
`../../mistlib-wasm/pkg/mistlib_wasm.js` に向けてください。バージョンの export が
見つからない場合は古いローカル成果物を更新してください。

## 操作

- `W / A / S / D`: 移動・旋回
- マウスドラッグ: カメラの回転
- マウスホイール: ズーム

## ルームからの退出

Python は `node.leave_room(id)` / `node.leave_all_rooms()`、Web は
`node.leaveRoom(id)` / `node.leaveAllRooms()`、Unity は
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()` を使います。
前者は指定ルームのみ、後者は全ルームを退出します。
すべてのラッパーには mistlib 0.8.0-beta.10 が必要です。
引数なしのルーム退出呼び出しは非推奨です。
