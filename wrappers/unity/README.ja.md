# Unity ラッパー

English: [README.md](README.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

`MistLib` パッケージは P/Invoke 経由でネイティブの mistlib エンジンを呼び出します。
プラットフォーム用ライブラリを `MistLib/Runtime/Plugins/` に配置してください（リポジトリのセットアップ手順を参照）。
mistlib ネイティブ **0.8.0-beta.6** が必要です。リポジトリのルートで `just fetch 0.8.0-beta.6` を実行すると、
Linux x86_64、Windows x86_64、macOS aarch64 用のプラグインがインストールされます。

新しいプロジェクトに推奨する Unity パッケージで、ブラウザのチュートリアルやデモと接続できるのはこちらです。
[mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity)（`TikChoco.MistLib.MistClient`、エンジン 0.7.1 同梱）は
C# API が異なる別のパッケージです。どちらも名前が `com.tik-choco.mistlib` なので、1 つのプロジェクトには片方だけを入れてください。
[使う Unity パッケージの選び方](../../COMPATIBILITY.md#which-unity-package-to-use)（英語）を参照してください。
組み込みは、ブラウザとの初回のやり取りと Play Mode の繰り返しを別々に確認します
（[ルート README](../../README.ja.md#unity-とブラウザでメッセージをやり取りする)、[自動の確認](../../scripts/unity-check/README.md)（英語））。

エンジン 0.8.0-beta.6 は [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.6)
と [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.6) で公開されています。
セットアップは [ルート README のセットアップ](../../README.ja.md#セットアップ) を、共通イベント表は [ルート README](../../README.ja.md) を参照してください。
このラッパーはエンジン 0.8.0-beta.6 専用です。

```csharp
Debug.Log(MistEngine.I.GetVersion());   // Loaded engine version
Debug.Log(MistEngine.I.GetBuildInfo()); // Build details as a JSON string
```

どちらのメタデータメソッドも、UTF-8 データを読み取る前に必要なバッファサイズを問い合わせます。

`MistEngine.SendMessage(targetNodeId, data, method, room)` は
`MistEngine.DeliveryMethod` を使用します：

| 列挙メンバー | コード | 保証 |
| --- | --- | --- |
| `ReliableOrdered` | 0 | 完全な信頼性、順序保証 |
| `UnreliableOrdered` | 1 | 欠落の可能性あり、順序保証 |
| `Unreliable` | 2 | 欠落・順序入れ替わりの可能性あり（既定） |
| `ReliableUnordered` | 3 | 完全な信頼性、順序保証なし |

コード 3 は mistlib 0.8.0-beta.6 で利用できます。相手ピアがこの機能に対応していない場合、
エンジンは信頼性・順序保証ありのチャネルにフォールバックします。

```csharp
MistEngine.I.SendMessage("peer-id", data, MistEngine.DeliveryMethod.ReliableUnordered);
```

JSON 設定は `storageTransfer` を含めてそのままエンジンに渡されます。
省略した場合、MistLib 0.8.0-beta.6 は CP50 の既定値を補います。

## Play Mode の繰り返し

Unity Editor はネイティブエンジンを Editor の終了まで読み込んだままにします。エンジン 0.8.0-beta.6
には終了処理やコールバック登録解除の関数がないため、Play Mode のたびに同じエンジンをもう一度初期化します。
この呼び出し順をネイティブエンジンで再現した確認（リポジトリのルートで `just play-mode-check`）では、
2 回目以降のセッションも新しいノード ID で参加して再接続できました。Unity Editor 上ではまだ確かめていません。
[COMPATIBILITY.md](../../COMPATIBILITY.md)（英語）を参照してください。

- Play Mode を終えると、`MistEngine` はすべてのルームから退出します。参加処理の途中だった場合、エンジンは
  退出のおよそ 1 秒後にその結果を返すため、`MistEngine` は最大 5 秒それを待ちます。待たないと、ドメインの
  再読み込みで破棄されたスクリプトに結果が届くおそれがあります。
- 静的な状態はセッションの開始時に初期化されるので、**Enter Play Mode Settings** でドメインの再読み込みを
  省く設定でも使えます。
- Play Mode 中にスクリプトを再コンパイルしないでください。ルームに参加したままコールバックが破棄されます。
  **Preferences > General > Script Changes While Playing** を **Recompile After Finished Playing** または **Stop Playing And Recompile** にしてください。
- 初期化に失敗した場合（設定 JSON が不正なときなど）、`MistEngine` は理由をログに出し、ルームに参加せず、
  `IsInitialized` は `false` のままです。

## ルームからの退出

```csharp
MistEngine.I.LeaveRoom("my-room"); // Leave only this room
MistEngine.I.LeaveAllRooms();     // Leave every room
```

`LeaveAllRooms()` には mistlib ネイティブ 0.8.0-beta.6 が必要で、エンジン破棄時にも使用されます。
`LeaveRoom(id)` はネイティブの `leave_room_id` に、`LeaveAllRooms()` は
`leave_all_rooms` にバインドされます。ラッパーはネイティブの `leave_room` シンボルを呼び出しません
（このシグネチャは 0.8 で変更されます）。引数なしの旧 `LeaveRoom()` は
`LeaveAllRooms()` に転送する `[Obsolete]` エイリアスです。

エンジン 0.8.0-beta.6 では、**同じノード ID** でもう一度参加すると（同じセッションで `LeaveAllRooms()` の
あとに `JoinRoom()` を呼ぶ場合や、**Custom Node Id** を固定して再起動する場合）、`PeerConnected` はすぐに
届くものの、ルームに残っていた相手からの最初のメッセージが約 8 秒遅れます。**Custom Node Id** は空のままにし、
セッションごとに新しい ID を使ってください。[Known issues](../../COMPATIBILITY.md#known-issues)（英語）を参照してください。

## イベント

`OnEvent` / `OnRoomEvent` の `type` 引数を `MistLibMessageType` にキャストしてください。
この列挙型は、`PeerConnected`、`PeerDisconnected`、`RoomJoined`、`RoomJoinFailed`、`RoomLeft` を含む
アプリケーションイベント 0–12 すべてを正規名でカバーするようになりました。
ルーム ID が必要な場合は `OnRoomEvent` を使用してください。ルームのライフサイクルイベントの送信者は空です。
`MistSyncManager` は `Raw` (0) のときだけトランスフォームをデシリアライズします。

## 変更履歴

- **未リリース**（パッケージのバージョンは 0.2.0 のまま）: エンジン 0.8.0-beta.6 専用。Play Mode の終了時にすべてのルームから退出し、
  開始中だった参加の応答を待ち、各セッションの開始時に static な状態をリセットします。
- **0.2.0**（破壊的変更）: エンジン 0.7.1 専用に変更。誤解を招くコールバック列挙メンバーを正規の表に置き換え、
  `Neighbors` を 4 に修正し、ルームのライフサイクル通知と接続喪失通知をメインスレッドで処理するように変更。
  `GetVersion()` と `GetBuildInfo()` を公開。
