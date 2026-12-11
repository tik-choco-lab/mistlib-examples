# @tik-choco/mistlib-web

[mistlib エンジン](https://github.com/tik-choco-lab/mistlib) をブラウザから利用するための薄いラッパーです。

エンジン 0.8.0-beta.7 は [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.7)
と [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.7) で公開されています。
セットアップは [ルート README のセットアップ](../../README.ja.md#セットアップ) を、共通イベント表は [ルート README](../../README.ja.md) を参照してください。
このラッパーはエンジン 0.8.0-beta.7 専用です。

English: [README.md](README.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

エンジン 0.8.0-beta.7 用の Web ラッパーはまだ npm にありません。エンジンは npm から、このラッパーはこのリポジトリから
インストールします。アプリのディレクトリで次を実行してください。

```sh
git clone https://github.com/tik-choco-lab/mistlib-examples.git
git -C mistlib-examples checkout ae26ca0
npm pack ./mistlib-examples/wrappers/web
npm i @tik-choco/mistlib@0.8.0-beta.7 ./tik-choco-mistlib-web-0.3.1-beta.8.tgz
```

`checkout` でリリース候補を含むコミットを選びます。既定のブランチ（`main`）のままでは 0.3.1-beta.7 が作られます。
`npm pack` が表示するファイル名が `tik-choco-mistlib-web-0.3.1-beta.8.tgz` であることを確かめてください。
[COMPATIBILITY.md](../../COMPATIBILITY.md#what-has-been-verified) で確認したのはこの手順です。

すべてのピアで MistLib 0.8.0-beta.7 を使用してください。MISTL の `develop`（コミット `1ea8dbf`）はこのエンジンでビルドされます。
リリース済みの MISTL 0.4.0-beta.1 はそれより前のエンジンを使っています。

0.3.1-beta.8 はリリース候補です。メンテナーがステージ済みのリリースを承認してはじめて npm に公開され、そのときにこの README も
npm からのインストールに切り替えます。それまでは `@tik-choco/mistlib-web@beta` をインストールしないでください。このタグは
0.3.1-beta.7 で、エンジン 0.8.0-beta.6 が必要です。公開中の版は
`npm view @tik-choco/mistlib-web@beta version peerDependencies` で確認できます。

ブラウザアプリケーションでの使用例：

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

招待用の値はアプリケーション固有のものを選び、ピアと共有してください。
既定の `nostr_auto`（別名 `nostrAuto`）は、設定済みのループバックリレーを最初に試します。
接続できれば、リモートリレーへの接続とリレー一覧の取得を省略し、接続できなければ残りのリレーを試します。
取得した一覧でも、ループバックリレーをリモートリレーより先に試します。
`nostr` はすべてのリレーに接続します。同じローカルリレーに接続できないピアは、
リモートリレーだけを使うピアを発見できないため、設定が混在するとピアの探索が分断されることがあります。
Web 版の既定のリレー一覧は空です。
ラッパーはパッケージ名（`@tik-choco/mistlib`）でエンジンをインポートするため、
バンドラーまたはブラウザのインポートマップで名前を解決できる必要があります。
エンジンには 0.8.0-beta.7 が必要です。ラッパーとエンジンのバージョンは独立しています。

メタデータ取得関数はいずれもノードを起動せずに WASM を初期化し、文字列を返します。
`getBuildInfo()` の戻り値は JSON です。読み込んだエンジンにこれらのエクスポートがない場合は、
`@tik-choco/mistlib 0.8.0-beta.7` に更新してください。ローカルのインポートマップを使う場合は、
リポジトリのルートで `just fetch 0.8.0-beta.7` または `just sync` を再実行し、ページを再読み込みしてください。

## 配信方式

`node.sendMessage(toId, payload, delivery, roomId)` には以下の定数を指定できます。

| エクスポート | コード | 配信保証 |
| --- | --- | --- |
| `DELIVERY_RELIABLE` | 0 | 到達と順序を保証 |
| `DELIVERY_UNRELIABLE_ORDERED` | 1 | 欠落する場合あり、順序は保証 |
| `DELIVERY_UNRELIABLE` | 2 | 欠落や順序の入れ替わりが起こる場合あり（既定） |
| `DELIVERY_RELIABLE_UNORDERED` | 3 | 到達を保証、順序は保証しない |

TypeScript の `DeliveryMethod` 型はコード 0〜3 を含みます。ピアがコード 3 に対応していない場合は、
到達と順序を保証するチャネルに切り替わります。

```js
import { DELIVERY_RELIABLE_UNORDERED } from '@tik-choco/mistlib-web';
node.sendMessage('peer-id', 'hello', DELIVERY_RELIABLE_UNORDERED);
```

`storageTransfer` を含むオプションはそのままエンジンに渡されます。
省略した場合は MistLib 0.8.0-beta.7 が CP50 の既定値を適用します。

リポジトリのルートで `node --test wrappers/web/tests/*.test.mjs` を実行すると、
モックエンジンでテストできます。WASM バイナリは不要です。

## ルームからの退出

```js
node.leaveRoom('my-room'); // Leave only this room
node.leaveAllRooms();     // Leave every room and release the engine
```

`leaveAllRooms()` は WASM の `leave_all_rooms()` を呼び出します。mistlib 0.8.0-beta.7 が必要です。
`leaveRoom(id)` は WASM の `leave_room(id)` を呼び出します。
引数なしの `leaveRoom()` と `leaveRoomId(id)` は非推奨で、呼び出すと警告が出ます。
それぞれ `leaveAllRooms()` と `leaveRoom(id)` を使用してください。

`await node.leaveRoomAsync(id)` はシグナリングとトランスポートの後処理が完了するまで待機します。

もう一度参加するときは、デモと同じように、新しいノード ID（`crypto.randomUUID()` など）で新しい `MistNode` を作ってください。
エンジン 0.8.0-beta.6 までは同じ ID で再参加すると最初のメッセージが約 8 秒遅れましたが、0.8.0-beta.7 ではすぐに届きます
（[測定結果](https://github.com/tik-choco-lab/mistlib-examples/blob/main/COMPATIBILITY.md#loopback-evaluation-first-connection-messages-and-reconnection)、英語）。

## メディアトラックの配信先とストレージ

`node.setLocalTrackAudience(trackId, nodeIds)` は、登録済みのトラックの配信先を指定したピアに限定します。
全ピアに配信する場合は `null` または `undefined` を、配信しない場合は `[]` を渡します。
`node.setLocalTrackEncoding(trackId, { maxBitrateBps, maxFramerate, degradationPreference })`
（mistlib 0.8.0-beta.7）は、参加中のすべてのルームで、後から接続するピアも含め、
トラックの RTP 送信に上限を設定します。省略した上限は解除されます。
`degradationPreference`（`maintain-framerate` / `maintain-resolution` / `balanced`）を省略すると、既存の設定が維持されます。
最初のノードを初期化する前に `await setLogLevel('debug')` でエンジンのログレベルを設定できます。

ストレージのエクスポートはエンジンの非同期 API に準拠します。
`storage_add`、`storage_get`、`storage_add_at`、`storage_pin`、`storage_unpin`、`storage_is_pinned`、
`storage_add_pinned`、`storage_kv_set`、`storage_kv_get`、`storage_kv_delete`。
ピン留めしたルートは自動削除の対象外です。KV データはブラウザのオリジン内に保存されます。

`storage_add_owned` / `storage_add_pinned_owned`（mistlib 0.8.0-beta.7）は、大きなペイロードのコピーを回避します。
`Uint8Array` の基になる `ArrayBuffer` 全体を転送し、戻る前にバッファを切り離すため、そのすべてのビューが使えなくなります。
共有バッファ、切り離し済み、または転送できないバッファはコピーせず拒否します。
`await storage_add_owned('clip', bytes)` のように、使い終えたバッファを渡してください。
使用中のバッファを参照するビューは渡さないでください。ネイティブ版（Python / Unity）には owned 版はありません。

## イベント

`node.onEvent((type, fromId, payload, roomId) => ...)` では、`EVENT_*` 定数をインポートして使用します。
`payload` は `Uint8Array` です。JSON としてデコードするのは JSON イベントの場合だけです。
ピアや AOI への出入りのペイロードは、固定文字列 `joined`、`entered`、`left` のいずれかです。
Web 版の新しいイベントは `EVENT_NODE_POSITION_UPDATED`（7）と `EVENT_ALL_CONNECTIONS_LOST`（9）です。
ルームの参加成功、参加失敗、退出はそれぞれ 10、11、12 になりました。メディアイベントは引き続き `onMediaEvent` で 100、101 を受け取ります。
`joinRoom()` は参加処理を開始します。準備完了を通知する前に `EVENT_ROOM_JOINED` を待つか、
`await node.joinRoomAsync(id)` を使ってください。

## 変更履歴

- 0.3.0 より後のリリースについては、リポジトリの [CHANGELOG.md](https://github.com/tik-choco-lab/mistlib-examples/blob/main/CHANGELOG.md) を参照してください。
- **0.3.0**（破壊的変更）では、対象エンジンを 0.7.1 に固定し、共通イベントコードを採用しました。
  位置更新と接続喪失のイベント、および TypeScript のリテラル値を追加しました。ピアや AOI のコールバックは、
  ネイティブ版と互換性のあるエンジンの固定文字列を渡すようになりました。`getBuildInfo()`、古いエンジンの診断、
  トラックの配信先制御、非同期のルーム退出、ログレベル設定を追加しました。
