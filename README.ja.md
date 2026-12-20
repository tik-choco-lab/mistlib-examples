# mistlib-examples

> **リリース候補:** このブランチの設定はエンジン `0.8.0-beta.8` を指定します。以下の公開済みインストール先や測定記録は従来の beta.7 のものです。[候補版の範囲](COMPATIBILITY.md#engine-beta8-release-candidate)を参照してください。

**[MistLib](https://github.com/tik-choco-lab/mistlib)** を試すためのリポジトリです。MistLib は、ブラウザ、
Unity、Python のアプリを P2P でつなぎ、メッセージ、共有ストレージ、メディアをやり取りします。
ピアは公開 Nostr リレーで互いを見つけるため、シグナリングサーバーやゲームサーバーを運用する必要はありません。

このリポジトリには、クライアントラッパー (Web / Unity / Python) と実行できるサンプルがあります。
エンジン本体 (Rust コア、ネイティブ / WebAssembly ビルド) は
[mistlib](https://github.com/tik-choco-lab/mistlib) で管理しています。

English: [README.md](README.md) · 中文版: [README.zh-CN.md](README.zh-CN.md)

訳と英語の原文が食い違う場合は README.md を正とします。

## はじめに

| やりたいこと | 始める場所 |
| --- | --- |
| インストールなしで 2 つのピアの通信を見る | [5 分チュートリアル](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/): 2 つのタブまたは端末でテキストを送受信します |
| マルチプレイヤーのデモで遊ぶ | [共有ボードゲーム](https://tik-choco-lab.github.io/mistlib-examples/examples/web/game/): ルームリンクで友達を招待します。[ブラウザデモ一覧](https://tik-choco-lab.github.io/mistlib-examples/)には 3D、メディア、接続最適化もあります |
| Web アプリやゲームに組み込む | [P2P マルチプレイヤーゲームの手引き](https://tik-choco-lab.github.io/mistlib-examples/examples/web/p2p-multiplayer.html)、次に [Web ラッパー](wrappers/web/README.ja.md) (`@tik-choco/mistlib-web`) |
| Unity で使う | [Unity とブラウザでメッセージをやり取りする](#unity-とブラウザでメッセージをやり取りする)。[使う Unity パッケージの選び方](#使う-unity-パッケージの選び方)もここにあります |
| AI コーディングエージェントに MistLib を組み込ませる | [`mistlib-examples` エージェントスキル](#ai-コーディングエージェント) |
| Python で使う | [Python のサンプル](examples/python/README.ja.md) |
| エンジンを直接呼ぶ、API を読む | [mistlib の README](https://github.com/tik-choco-lab/mistlib/blob/main/README.ja.md) |

同じデモをこのリポジトリのコピーで動かすには、[開発者向けのローカル起動](#開発者向けのローカル起動)を参照してください。
すべてのピアで同じエンジンバージョンを使ってください。異なるバージョンの混在はサポート対象外です。組み合わせて使えるパッケージのバージョンと確認済みの範囲は
[COMPATIBILITY.md](COMPATIBILITY.md)（英語）にまとめています。

確認済みの範囲: 1 台の Linux PC（ループバックのリレー、STUN/TURN なし）で、リリース版のエンジン 0.8.0-beta.7 と
このリポジトリの Web ラッパーは、ネイティブとブラウザ（Chromium）の組み合わせで 100 回中 100 回、初回接続とメッセージの往復に成功し、
最初の往復までの時間（中央値）は 0.28～1.05 秒でした
（[ループバック評価](COMPATIBILITY.md#loopback-evaluation-first-connection-messages-and-reconnection)、英語）。
新しいノード ID でも同じノード ID でも、参加し直すと 1 秒未満で再接続しました（エンジン 0.8.0-beta.6 では、
同じノード ID で参加し直すとメッセージが約 8 秒遅れました）。2 台の端末、実際のネットワーク、Unity Editor、Windows と macOS、
Firefox / Safari、スマートフォンは[まだ評価していません](COMPATIBILITY.md#not-verified-yet)（英語）。

MistNet から来た方へ: MistNet は Unity 専用の旧ライブラリです。MistLib はブラウザ、ネイティブアプリ、Unity に対応した後継なので、
新しいプロジェクトはこちらから始めてください。

## 構成

| パス | 内容 |
| --- | --- |
| `wrappers/python/` | Python ラッパー (`mist` パッケージ、ctypes 経由でネイティブライブラリを呼び出し) |
| `wrappers/web/` | Web ラッパー (WebAssembly ビルドを読み込む ES モジュール) |
| `wrappers/unity/` | Unity パッケージ (`com.tik-choco.mistlib`、P/Invoke 経由) |
| `examples/python/` | CLI / GUI クライアントと、gRPC ログ収集のサンプル |
| `examples/web/` | ブラウザ向けデモ (3D メタバース、メディア、最適化デモ) |

## 開発者向けのローカル起動

必要なのは、このリポジトリのコピー、Python 3、最新のデスクトップまたはモバイルのブラウザ、
インターネット接続だけです。デモは CDN から MistLib の WebAssembly を読み込み、
3D メタバースと最適化のデモは Three.js と 3D モデルも外部から読み込みます。
そのため `just`、`unzip`、`curl`、GitHub CLI、`just fetch` は不要です。
既定の設定でデモを実行する場合は、[セットアップ](#セットアップ)を省略できます。

### 同じ PC の 2 つのタブでメッセージをやり取りする

1. リポジトリのルートで `python3 -m http.server 8000 --bind localhost` を実行します。
2. 1 つ目のタブで [テキストメッセージのチュートリアル](examples/web/tutorial/)（`http://localhost:8000/examples/web/tutorial/`）を開きます。
   **ルームリンク**を選ぶと、同じルームが 2 つ目のタブで開きます。
3. 両方のタブに「接続しました！」と表示されたら、1 つ目のタブの**メッセージ**欄に入力して**送信**を押します。
   2 つ目のタブにメッセージが届いたら、そこで返信を入力して**送信**を押します。
4. 両方のタブで送信と受信ができると、それぞれに「メッセージが往復しました！送信と受信ができました。」と表示されます。

### 2 台の端末でメッセージをやり取りする

チュートリアルにはセキュアコンテキストが必要です。各端末にリポジトリのコピーを用意してサーバーを起動し、
それぞれの `localhost` を使います。LAN 内のアドレスを使った通常の HTTP 接続では動作しません。
1 台目で**コピー**を使って**ルームリンク**を共有し、`#` 以降も含めて 2 台目で開きます。上の手順と同様に送信と返信を試します。

ほかのデモは [MistLib デモ一覧](examples/web/demos.ja.html)から開けます。

### Unity とブラウザでメッセージをやり取りする

#### 使う Unity パッケージの選び方

| Unity アプリの通信相手 | 使うもの |
| --- | --- |
| ブラウザ、このリポジトリのデモ、Python、ほかの Unity アプリ。**新しいプロジェクトにはこちらを推奨** | このリポジトリの Unity ラッパー（`wrappers/unity`、C# API は `MistLib.MistEngine`、エンジン 0.8.0-beta.7）。以下の手順はこれを使います |
| エンジン 0.7.1 の Unity またはネイティブのピアだけで、エンジン同梱の Git URL インストールを使いたい | [mistlib-unity](https://github.com/tik-choco-lab/mistlib-unity) 0.7.1（C# API は `TikChoco.MistLib.MistClient` と `MistRuntimeHost`）。ブラウザのチュートリアルとは接続できません |

どちらのパッケージも名前は `com.tik-choco.mistlib` で、C# API が異なります。1 つのプロジェクトには片方だけを入れてください。
詳しくは [COMPATIBILITY.md](COMPATIBILITY.md#which-unity-package-to-use)（英語）を参照してください。

#### ブラウザのチュートリアルとの初回のやり取り

Unity と Python は既定でローカルのリレー `ws://127.0.0.1:7777` を使い、ブラウザはエンジンの公開リレー一覧を使います。
そのため、両側で同じリレーを使わないと相手を発見できません。次のとおり、エンジンのバージョン、リレー、
招待ソルト、招待コード、ルームを両側でそろえます。

| 設定 | ブラウザ（テキストチュートリアル） | Unity |
| --- | --- | --- |
| エンジン | `0.8.0-beta.7`（CDN） | `0.8.0-beta.7`（`just fetch 0.8.0-beta.7`） |
| リレー | エンジンの公開リレー一覧 | `"relays": []`（同じ一覧） |
| 招待ソルト | `mistlib-text-tutorial` | `mistlib-text-tutorial` |
| 招待コード | ルームリンクの `#` 以降 | 同じ値 |
| ルーム | `text-chat` | `text-chat` |

1. **ブラウザ:** 1 台目の端末で[テキストチュートリアル](https://tik-choco-lab.github.io/mistlib-examples/examples/web/tutorial/)を開き、
   **コピー**を押します。コピーしたリンクの `#` 以降が招待コードです。
2. **Unity（Unity 6 以降、別の端末）:** このリポジトリのコピーで `just fetch 0.8.0-beta.7` を実行します。
   **Package Manager** で **Install package from disk** を選び、`wrappers/unity/MistLib/package.json` を選択します。
3. 空の GameObject に **Mist Engine** コンポーネントを追加します。**Room Id** を `text-chat` にし、
   **Config Json** に次の内容を貼り付けて、`PASTE-CODE-HERE` を招待コードに置き換えます。

   ```json
   {"signaling":{"mode":"nostr_auto","nostr":{"relays":[],"discoveryKind":25049,"messageKind":25050,"ttlSeconds":600,"maxClockSkewSeconds":300,"inviteSalt":"mistlib-text-tutorial","inviteCode":"PASTE-CODE-HERE"}}}
   ```

4. 同じ GameObject に次のスクリプトを追加します。接続した相手をログに出し、届いたメッセージに返信します。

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

5. 再生します。Console に `MistLib 0.8.0-beta.7 initialized`、`Joined room: text-chat` が表示され、
   ブラウザを発見すると `Connected to <ピア ID>` が表示されます。ブラウザには「接続しました！」と表示されます。
6. ブラウザからメッセージを送信します。Unity が `Received: …` をログに出して返信し、ブラウザに
   「メッセージが往復しました！送信と受信ができました。」と表示されます。

途中で止まった場合は、止まった段階を確認します。

- **エンジンまたはルーム:** Console に `the engine rejected the signaling configuration` または
  `Room join failed` が出る場合は、**Config Json** が正しい JSON か、招待コードが空でないかを確認します。
- **リレー:** Unity ではローカルのリレーではなく `"relays": []` を使います。どちらかの端末でローカルの Nostr リレーが
  動いている場合は止めてください。`nostr_auto` は接続できたローカルのリレーだけを使い、公開リレーに接続しません。
- **ピア発見:** 30 秒たっても接続しない場合は、招待ソルト、招待コード、ルームが完全に一致しているか、
  両側でエンジン `0.8.0-beta.7` を読み込んでいるかを確認します。社内ネットワークやモバイル回線では TURN リレーが必要になることがあります。

#### Play Mode の繰り返し

初回のやり取りとは分けて確認します。Editor はネイティブエンジンを読み込んだままにするため、Play Mode に入るたびに
同じエンジンを初期化し直します。**Custom Node Id** は空のままにし、**Preferences > General > Script Changes While Playing** を
**Recompile After Finished Playing** にします。ブラウザのタブを開いたまま、Play Mode の開始と終了を 5 回繰り返し、
毎回メッセージを 1 通送ります。どのセッションも接続して往復が完了し、Play Mode の終了後に Console にエラーが出なければ合格です。
エンジン 0.8.0-beta.6 では、開いたままのタブが 3 回目前後のセッションから応答しなくなることがよくありました。
エンジン 0.8.0-beta.7 ではこれが直り、Unity を使わない再現では 1 つのタブが 15 回中 15 回のセッションに応答しました
（[Known issues](COMPATIBILITY.md#known-issues)、英語）。それでも接続しないセッションがあれば、タブを再読み込みしてから
もう一度 Play Mode に入ってください。

[`scripts/unity-check`](scripts/unity-check/README.md)（英語）は、Unity の Test Runner とヘッドレスのブラウザピアで
両方の確認をコマンドラインから実行します。`just unity-project` はこの README のコードからまっさらな Unity プロジェクトを作り、
`just unity-browser-peer` はブラウザ側を受け持ちます。Unity 側のテストはまだ Unity Editor で実行していません。

### 3D デモで別の端末に操作が届くことを確認する

1. 上の手順に従って、両方の端末でローカルサーバーを起動します。
2. 両方の端末で **3D metaverse**（`http://localhost:8000/examples/web/index.html`）を開き、
   **Connection** が `Room ready` になるまで待ちます。
3. 受信側の端末では **Connection** が `Connected` に、**Network** が `Nearby nodes: 1` 以上に変わり、
   2 匹目のキツネが表示されます。
4. 送信側の端末で **Hold to move forward** を押し続けるか <kbd>W</kbd> を押すと、
   受信側の 2 匹目のキツネが同じように歩きます。

30 秒たっても `Room ready` のままで **Network** が `Nearby nodes: 0` の場合は、
両方の端末がオンラインか、ネットワークが WebRTC を遮断していないかを確認してください。
社内ネットワークやモバイル回線では TURN リレーが必要になることがあります。
公開デモのルームには、ほかの訪問者が表示されることもあります。

## セットアップ

各ラッパーはビルド済みのエンジンバイナリを必要とします。これらはこのリポジトリには含まれず、
[mistlib](https://github.com/tik-choco-lab/mistlib) 側で公開されています。

- **Web** — WebAssembly ビルドは npm の
  [`@tik-choco/mistlib`](https://www.npmjs.com/package/@tik-choco/mistlib)。
- **Python / Unity** — ネイティブライブラリは
  [各リリース](https://github.com/tik-choco-lab/mistlib/releases/latest) の
  `mistlib-native-<platform>-<version>.zip`。

すべてのラッパーは **MistLib 0.8.0-beta.7 のみ**を対象にします。ネイティブと WASM の成果物は
[v0.8.0-beta.7 リリース](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.7) に添付されており、
エンジンは npm で `@tik-choco/mistlib@0.8.0-beta.7` として公開されています。

前提条件

- 以下のレシピを実行するには [`just`](https://github.com/casey/just#installation) が必要です。
  `just` がない場合は、各コマンドのコメントに記載されたスクリプトを実行してください。
- `unzip` をインストールしてください。
- GitHub アカウントなしで公開リリースを取得するには `curl` が必要です。ログイン済みの GitHub CLI (`gh`) も使えますが、任意です。

```sh
just fetch 0.8.0-beta.7        # または ./scripts/sync-mistlib.sh --release 0.8.0-beta.7
```

WASM と Linux x86_64 / Windows x86_64 / macOS aarch64 のネイティブライブラリを
下表のパスへ配置します。エンジンのソースからビルドする場合は次を使います。

```sh
cp .env.example .env   # 取得元とブランチを設定
just sync              # または ./scripts/sync-mistlib.sh
```

web のデモは各ページの import map 経由で CDN からエンジンを読むため、ローカルビルドは
不要です（使いたい場合は import map を `../../mistlib-wasm/pkg/mistlib_wasm.js` に向けて
ください）。他のラッパーはディスク上の成果物を読みます (いずれも git 管理外)。

| 配置先 | 参照元 |
| --- | --- |
| `target/release/libmistlib.so` | `wrappers/python/mist/core.py` |
| `mistlib-wasm/pkg/` | `wrappers/web/index.js` |
| `wrappers/unity/MistLib/Runtime/Plugins/` | Unity のネイティブプラグイン |

設定項目は `.env.example` を参照してください。`MISTLIB_DEV_PATH` に既存のローカル
チェックアウトを指定した場合、スクリプトはそのチェックアウトを一切変更しません
(fetch も checkout も行いません)。空にすると `.mistlib-dev/` に clone して
スクリプト側で管理します。

## コマンド

[just](https://github.com/casey/just) を使います。`just` で一覧を表示できます。

| コマンド | 内容 |
| --- | --- |
| `just fetch 0.8.0-beta.7` | リリース成果物を取得して配置 (Rust ビルド不要) |
| `just sync` | エンジンをビルドして成果物を配置 |
| `just sync-fast` | ビルドを省略してコピーのみ |
| `just serve` | Web サンプル用の HTTP サーバーを起動 |
| `just deps` | Python サンプルの依存関係をインストール |
| `just gui` / `just cli` / `just bot` | Python サンプルを起動 |
| `just log-server` | gRPC ログ収集サーバーを起動 |
| `just proto` | `log.proto` から Python スタブを再生成 |
| `just check` | Python / JavaScript の構文、エンジン API の整合性、ラッパーの単体テスト、リリーススクリプトのテスト、エージェントスキルとガイドの一致 |
| `just check-published` | ガイドに書いたバージョンと npm の dist-tag が npm と GitHub リリースに一致するか確かめる（インターネット接続が必要。CI でも毎日実行） |
| `just candidate-check <dir>` | 未公開の Web 候補を、未公開のエンジンの配布物と組にして、別のツリーで検査する（[手順](scripts/candidate/README.md)） |
| `just play-mode-check` | Unity の Play Mode の繰り返しをネイティブエンジンで再現して確かめる（インターネット接続が必要） |
| `just peer-eval` | ネイティブとブラウザのピア間の初回接続・メッセージ往復・再接続を、この PC の中だけで測る（[詳細](scripts/peer-eval/README.md)、英語） |
| `just unity-project <dir>` / `just unity-browser-peer` | まっさらな Unity プロジェクトを作り、Unity の 2 つの確認のブラウザ側を実行する（[詳細](scripts/unity-check/README.md)、英語） |
| `just unity-check-selftest` | Unity の確認のブラウザ側を、Unity の代わりのネイティブピアに対してこの PC の中だけで試す |
| `just publish status\|beta\|stable [--push]` | Web ラッパーのリリース状況の確認・準備 |
| `just clean` | 取得した成果物を削除 |

**2 台の PC を接続する**

両方の PC で上記の手順でエンジンを取得し、リポジトリのルートで次を実行します。

```sh
python3 -m venv .venv && source .venv/bin/activate
just deps
```

1 台目で `just cli --remote-relays --id pc-1 --room demo-room` を実行します。2 台目では同じコマンドで `--id pc-2` を指定します。

最初の相手に接続すると、各クライアントに `Connected to <peer-id>` と表示されます。30 秒たっても接続できない場合は、次の 3 点を確認してください。

- 両方のクライアントでルームと招待コードが一致しているか。
- 公開リレー一覧を使うために、両方に `--remote-relays` を付けているか。
- 社内網やモバイル回線で直接接続できない場合は、TURN リレーが必要なことがあります。

### Web ラッパーのリリース

`just publish status` でバージョン、npm dist-tags、リリースガードを確認できます。
クリーンな `develop` で `just publish beta` を実行すると、次の minor の beta を
開始するか、既存の beta 番号を増やします。開始時の bump は `just publish beta patch` /
`major` でも指定できます。`just publish stable` は beta サイクルを完了します。
`--unity` を付けると、Unity パッケージも自身の現在のバージョンから同じチャネル・bump で
更新します。`--dry-run` は全ガードとテストを実行して計画を表示し、変更しません。

作業ツリーと index がクリーンで、`develop` が既存の `origin/develop` より遅れていないこと、
エンジン pin の一致、対象バージョンが npm に未公開であること、`just check`・Web・Python の
テスト成功を確認します。自動 fetch は行わないため、必要な場合は事前に fetch してください。
stable の公開には stable エンジンの pin が必要です。

コマンドはパッケージバージョン、インストール例、リポジトリの変更履歴を更新してコミットします。
`--push` で `develop`、続いて fast-forward 可能な場合のみ `main` に push します。
不可能な場合はマージ手順を表示して停止します。`--push` なしでは push コマンドを表示します。
**Publish web wrapper** Actions が npm OIDC trusted publishing でステージングし、
メンテナーが npmjs.com の Staged Packages または `npm stage approve` で 2FA 承認すると公開されます。

beta は `beta`、stable は `latest` dist-tag を使います。
承認後の beta は `npm i @tik-choco/mistlib-web@beta` でインストールできます。

バージョン更新済みのリリースは、`main` にマージするか、`main` から **Publish web wrapper** を手動実行してください。
ワークフローはエンジンのバージョン指定と Web テストを確認してから、承認待ちのパッケージを提出します。

## AI コーディングエージェント

[`mistlib-examples` エージェントスキル](skills/mistlib-examples/SKILL.md)（英語）は、使うパッケージとバージョン、
出発点にするサンプル、Unity 組み込みを 2 段階に分けて確認する方法をコーディングエージェントに伝えます
（[Unity の手順](skills/mistlib-examples/references/unity.md)、[ブラウザの手順](skills/mistlib-examples/references/web.md)）。
内容は COMPATIBILITY.md とこの README に従っており、食い違うと `just check` が失敗します。
`skills/mistlib-examples` ディレクトリを、エージェントが読むスキルのディレクトリ（Claude Code なら `.claude/skills/`）にコピーしてください。
このリポジトリ自体を変更するエージェントは [AGENTS.md](AGENTS.md) を読んでください。

## シグナリング

シグナリングは Nostr です。`inviteSalt` と `inviteCode` の両方が一致するピア同士だけが
互いを見つけられるため、ラッパーは既定値を持ちません。アプリごとに固有の値を設定してください。

```js
new MistNode(id, { signaling: { mode: "nostr_auto", nostr: {
  inviteSalt: "my-app", inviteCode: "a-shared-secret",
} } });
```

リレーはラッパーごとに異なります。Python と Unity は `ws://127.0.0.1:7777` のローカルリレーを
参照し、web ラッパーは `relays` を空にしてエンジンが起動時にリレー一覧を取得します。任意の
リレーを使う場合は設定で明示してください。

既定の `nostr_auto`（別名 `nostrAuto`）は、設定されたループバックリレーを先に試します。
1 つでも接続できればリモートリレーへの接続やリレー一覧の取得は行わず、接続できなければ
残りのリレーにフォールバックします。取得したリレー一覧（既定の一覧は `ws://localhost:7447` を含む）
のループバックリレーも、一覧のリモートリレーより先に試します。`nostr` はすべてのリレーに接続します。同じローカル
リレーに接続できないピアはリモートリレーのみを使うピアと出会えず、混在した設定では探索が
分断されます。`websocket` は変更ありません。

## 配送方式

| コード | 方式 | 保証 |
| --- | --- | --- |
| 0 | ReliableOrdered | 完全な信頼性、順序保証あり |
| 1 | UnreliableOrdered | 欠落の可能性あり、順序保証あり |
| 2 | Unreliable | 欠落・順序入れ替わりの可能性あり（既定） |
| 3 | ReliableUnordered | 完全な信頼性、順序保証なし |

コード 3 は mistlib 0.8.0-beta.7 で利用できます。相手が未対応の場合、エンジンは
信頼性と順序を保証するチャネルへフォールバックします。コード 0〜2 は変更ありません。

Python と Web は `DELIVERY_RELIABLE` (0)、`DELIVERY_UNRELIABLE_ORDERED` (1)、
`DELIVERY_UNRELIABLE` (2)、`DELIVERY_RELIABLE_UNORDERED` (3) を公開します。
Unity は上表の方式名を `MistEngine.DeliveryMethod` で公開します。

mistlib 0.8.0-beta.7 は `storageTransfer` の CP50 既定値も提供します。ラッパーは設定を
そのまま渡すため、既定値の指定は不要です。flat FFI JSON のキーは `storageTransfer`
です（エンジンの完全な設定では `storage.transfer`）。

## native の通信方式（エンジン 0.8）

エンジン 0.8 から、両方が 0.8 の native どうし（Python、Unity などの native ホスト）は、
WebRTC の代わりに ICE+QUIC（輻輳制御は BBRv3）で接続します。上位層とラッパーの API は
変わりません。browser を含む組と、0.8 より古い native との組は WebRTC のままです。
QUIC を通さない経路では、数秒で WebRTC に切り替わります。すべての peer を WebRTC に
するには `"webrtcIceQuic": false` を設定します。native 専用の `webrtcSctpCongestion`
（既定 `"reno"`、`"bbr3"` も可）は、プロセス全体の WebRTC DataChannel の輻輳制御を選びます。
native の `get_stats` は、各 node の `link`（`iceQuic` または `webrtc`）を返します。

## エンジンのバージョン

Python は `mist` と `MistNode` の `get_version()` / `get_build_info()`、
Web は非同期の `getVersion()` / `getBuildInfo()`、Unity は
`MistEngine.I.GetVersion()` / `GetBuildInfo()` を公開します。ビルド情報は JSON 文字列です。
ラッパーのパッケージバージョンとは別に、読み込まれたエンジンを確認できます。

Web でバージョンの export が見つからない場合は `@tik-choco/mistlib` を 0.8.0-beta.7に
更新してください。ローカルの import map を使う場合は `just fetch 0.8.0-beta.7` または
`just sync` を再実行してページを再読み込みしてください。古い `mistlib-wasm/pkg` には
7 月の 0.1.0 ビルドが残っていることがあります。

## イベントコード

native / Web のアプリケーションイベントは共通です。Python / Web は `EVENT_<NAME>`、
Unity は `MistLibMessageType` の PascalCase メンバーを使います。

| コード | 名前 | 送信元 / ペイロード |
| --- | --- | --- |
| 0 | RAW | ピア / アプリケーションのバイト列 |
| 1 | OVERLAY | ピア / overlay バイト列 |
| 2 | PEER_CONNECTED | ピア / UTF-8 `joined` |
| 3 | PEER_DISCONNECTED | ピア / UTF-8 `left` |
| 4 | NEIGHBORS | `rust` / ノード一覧 JSON |
| 5 | AOI_ENTERED | ノード / UTF-8 `entered` |
| 6 | AOI_LEFT | ノード / UTF-8 `left` |
| 7 | NODE_POSITION_UPDATED | ノード / 座標 JSON `{x,y,z}`（AOI 内、毎 tick） |
| 8 | AOI_NODES | `rust` / AOI 内ノード一覧 JSON |
| 9 | ALL_CONNECTIONS_LOST | 自ノード / `{"reason":"allConnectionsLost","connectedCount":0}` |
| 10 | ROOM_JOINED | 空 ID / 空バイト列 |
| 11 | ROOM_JOIN_FAILED | 空 ID / UTF-8 の理由文字列 |
| 12 | ROOM_LEFT | 空 ID / 空バイト列 |

Web 専用の media callback は別 API で、100 (`MEDIA_EVENT_TRACK_ADDED`) / 101
(`MEDIA_EVENT_TRACK_REMOVED`) は変更ありません。native の通常 callback には届きません。
コード 9 は接続数 >0 から 0 への遷移で一度通知し、再接続で再び有効になります。
初期空室や明示的な退出では通知せず、ルームへの参加状態は維持します。

Web の peer / AOI 入退域ペイロードは native と同じ固定文字列です。`TextDecoder` や
Python の `.decode('utf-8')` で読み、JSON として扱わないでください。
ルームイベントの送信元は空なので、複数ルームでは native v2 callback の room id、
Web callback の第 4 引数、Unity の `OnRoomEvent` で識別します。

Python の `EVENT_JOIN` / `EVENT_LEAVE` は `EVENT_PEER_CONNECTED` /
`EVENT_PEER_DISCONNECTED` に改名し、alias は残しません。Unity の enum 型名は維持し、
`Location` / `Message` は `Raw` / `Overlay` に改名しました。エンジンイベントではない
未使用の `Heartbeat` / `RequestNodeList` / `NodeList` は削除しました。
ルーム退出メソッドの非推奨 alias は、この変更に不要な破壊を避けるため維持します。

`node scripts/check-engine-api.mjs --source` でバイナリ取得なしの検証ができます。
公開後に `node scripts/check-engine-api.mjs 0.8.0-beta.7` で配布エンジンの export と enum を検証します。
自動更新も `scripts/engine-api.json` の指定バージョンだけを使います。
変更履歴は [CHANGELOG.md](CHANGELOG.md) を参照してください。

## ルームからの退出

Python は `node.leave_room(id)` / `node.leave_all_rooms()`、Web は
`node.leaveRoom(id)` / `node.leaveAllRooms()`、Unity は
`MistEngine.I.LeaveRoom(id)` / `MistEngine.I.LeaveAllRooms()` を使います。
前者は指定ルームのみ、後者は全ルームを退出します。
すべてのラッパーには mistlib 0.8.0-beta.7 が必要です。
引数なしのルーム退出呼び出しは非推奨です。

## ライセンス

[Apache License 2.0](LICENSE)
