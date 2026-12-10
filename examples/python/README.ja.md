# Python examples

mistlib を Python から使うサンプルです。

エンジン 0.8.0-beta.6 は [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.6)
と [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.6) で公開されています。
セットアップは [ルート README のセットアップ](../../README.ja.md#セットアップ) を、共通イベント表は [ルート README](../../README.ja.md) を参照してください。
これらのクライアントはエンジン 0.8.0-beta.6 専用です。

English: [README.md](README.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

- `gui_client.py`: Pygame による 2D 空間の可視化。自分とボットの位置をリアルタイムに表示します。
- `cli_client.py`: コンソールベースの位置更新。
- `log/`: gRPC のログ収集サーバーと送信クライアント。

## 実行

依存関係のインストールとエンジンバイナリの配置を行います ([ルート README のセットアップ](../../README.ja.md#セットアップ) を参照)。

```sh
just fetch 0.8.0-beta.6
python3 -m venv .venv && source .venv/bin/activate
just deps
```

リポジトリのルートから実行します。

```sh
python examples/python/gui_client.py --id my-node --room demo-room
```

`just` からも起動できます: `just gui`, `just cli`, `just bot` (headless)。

サンプルは起動時に読み込んだエンジンのバージョンを表示します。MistLib 0.8.0-beta.6 が必要です。

## CLI のシグナリング

| CLI オプション | 環境変数 | 内容 |
| --- | --- | --- |
| `--relay URL` | `MIST_RELAYS` | リレー一覧を置き換えます。複数の URL はフラグを繰り返すか、環境変数でカンマ区切りにします。 |
| `--remote-relays` | | エンジンの既定の公開リレー一覧を取得します。`--relay` とは同時に指定できません。 |
| `--invite-salt SALT` | `MIST_INVITE_SALT` | ピア検出用の招待ソルトを設定します。 |
| `--invite-code CODE` | `MIST_INVITE_CODE` | ピア検出用の招待コードを設定します。 |

Python デモは `nostr_auto` を使い、`ws://127.0.0.1:7777` に先に接続を試み、
つながらなければ公開リレー一覧を使います。招待ソルトと招待コードの既定値は
`mistlib-example-python` と `public-demo` です。CLI フラグは環境変数より優先されます。
`MIST_RELAYS` が空の場合は、エンジンの既定の公開リレー一覧を使います。
従来の `--signaling` は指定のシグナリングエンドポイントを使います。

各ピアには異なるノード ID を指定し、リレー、ルーム、招待ソルト、招待コードをそろえてください。
2 台の PC では、両方からアクセスできるリレー URL を指定し、各 PC で以下を実行します。
2 台目では `pc-1` を `pc-2` に変更してください。

```sh
just cli --id pc-1 --relay ws://relay.example:7777 --room demo-room --invite-code my-demo
```

Web のメタバースデモに参加するには次のコマンドを実行します。

```sh
just cli --remote-relays --room metaverse-lobby --invite-salt mistlib-example-metaverse --invite-code public-demo
```

## オプション

| オプション | 内容 |
| --- | --- |
| `--id` | ノード ID（省略時はランダム）。エンジン 0.8.0-beta.6 では、同じ ID で再起動すると、残っていた相手からの最初のメッセージが約 8 秒遅れます（[Known issues](../../COMPATIBILITY.md#known-issues)） |
| `--room` | 接続するルーム名 |
| `--headless` | GUI なしで実行 (ボット用) |
| `--min-speed`, `--max-speed` | 移動速度の範囲 |
| `--world-size` | 空間のサイズ |
| `--config` | クライアント側の設定ファイル (YAML/JSON)。YAML には `PyYAML` が必要 |
| `--rust-config-path` | `MistNode.init()` の前に `set_config` でエンジンへ渡す設定ファイル。キーは Rust 側の `Config` 構造に対応 |

CLI 引数は設定ファイルより優先されます。

## ルームからの退出

Python は `node.leave_room(id)` / `node.leave_all_rooms()`、Web は
`node.leaveRoom(id)` / `node.leaveAllRooms()`、Unity は
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()` を使います。
前者は指定ルームのみ、後者は全ルームを退出します。
すべてのラッパーには mistlib 0.8.0-beta.6 が必要です。
引数なしのルーム退出呼び出しは非推奨です。
