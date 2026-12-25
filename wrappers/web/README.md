# @tik-choco/mistlib-web

Thin browser wrapper around the [mistlib engine](https://github.com/tik-choco-lab/mistlib).

Engine 0.8.0-beta.10 is available on [GitHub Releases](https://github.com/tik-choco-lab/mistlib/releases/tag/v0.8.0-beta.10)
and [npm](https://www.npmjs.com/package/@tik-choco/mistlib/v/0.8.0-beta.10). See the
[root README](../../README.md) for setup and the unified event table. This wrapper targets engine 0.8.0-beta.10 exactly.

日本語版: [README.ja.md](README.ja.md) · 简体中文: [README.zh-CN.md](README.zh-CN.md)

The Web wrapper for engine 0.8.0-beta.10 is not on npm yet. Install the engine from npm and
this wrapper from this repository. Run these in your app's directory:

```sh
git clone https://github.com/tik-choco-lab/mistlib-examples.git
git -C mistlib-examples checkout develop
npm pack ./mistlib-examples/wrappers/web
npm i @tik-choco/mistlib@0.8.0-beta.10 ./tik-choco-mistlib-web-0.3.1-beta.8.tgz
```

The `checkout` selects the branch that holds the release candidate; the default branch (`main`)
still packs 0.3.1-beta.7. `npm pack` prints the tarball name; it must be `tik-choco-mistlib-web-0.3.1-beta.8.tgz`. This is the
install that [COMPATIBILITY.md](../../COMPATIBILITY.md#what-has-been-verified) checked.

Use MistLib 0.8.0-beta.10 on every peer. MISTL 0.4.0-beta.3 builds engine 0.8.0-beta.7,
so do not expect it to connect to this version.

0.3.1-beta.8 is a release candidate: it reaches npm only after a maintainer approves the staged
release, and this README will switch to an npm install then. Do not install
`@tik-choco/mistlib-web@beta` for now. That tag is 0.3.1-beta.7, which requires engine
0.8.0-beta.6. `npm view @tik-choco/mistlib-web@beta version peerDependencies` shows what is published.

Use in a browser application:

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

Choose invite values unique to your application and share them with its peers.
The default `nostr_auto` (alias `nostrAuto`) tries configured loopback relays first;
if one opens, it skips remote relays and the relay list fetch, otherwise it falls back
to the remaining relays; a loopback relay in the fetched list is likewise tried before
the listed remote relays. `nostr` connects to all relays. Peers that cannot reach the
same local relay will not discover peers using only remote relays, so mixed configurations
can partition discovery. The Web default relay list is empty.
The wrapper imports the engine by package name (`@tik-choco/mistlib`), so your
bundler or browser import map must resolve it. The engine requires version 0.8.0-beta.10.
Wrapper versions are independent from engine versions.

Both metadata functions initialize WASM without starting a node and return strings;
`getBuildInfo()` returns JSON. If the loaded engine lacks these exports, update to
`@tik-choco/mistlib 0.8.0-beta.10`. For a local import map, rerun `just fetch 0.8.0-beta.10` or
`just sync` at the repository root, then reload the page.

## Delivery methods

`node.sendMessage(toId, payload, delivery, roomId)` accepts these constants:

| Export | Code | Guarantee |
| --- | --- | --- |
| `DELIVERY_RELIABLE` | 0 | Fully reliable, ordered |
| `DELIVERY_UNRELIABLE_ORDERED` | 1 | May drop messages, ordered |
| `DELIVERY_UNRELIABLE` | 2 | May drop or reorder messages (default) |
| `DELIVERY_RELIABLE_UNORDERED` | 3 | Fully reliable, unordered |

The `DeliveryMethod` TypeScript type covers codes 0–3. Code 3 falls back to the
reliable ordered channel when the peer lacks support.

```js
import { DELIVERY_RELIABLE_UNORDERED } from '@tik-choco/mistlib-web';
node.sendMessage('peer-id', 'hello', DELIVERY_RELIABLE_UNORDERED);
```

Options pass through to the engine, including `storageTransfer`. MistLib 0.8.0-beta.10
supplies CP50 defaults when it is omitted.

Run `node --test wrappers/web/tests/*.test.mjs` from the repository root to test
with a mock engine; no WASM binary is needed.

## Leaving rooms

```js
node.leaveRoom('my-room'); // Leave only this room
node.leaveAllRooms();     // Leave every room and release the engine
```

`leaveAllRooms()` calls the WASM `leave_all_rooms()` export and requires mistlib
0.8.0-beta.10. `leaveRoom(id)` calls WASM `leave_room(id)`.
The no-argument `leaveRoom()` and `leaveRoomId(id)` aliases are deprecated and
warn; use `leaveAllRooms()` and `leaveRoom(id)` respectively.

`await node.leaveRoomAsync(id)` waits for signaling and transport cleanup.

To join again, create a new `MistNode` with a new node id (for example
`crypto.randomUUID()`), as the demos do. Engine 0.8.0-beta.6 and earlier delayed the first
messages by about 8 seconds after joining again with the same id; 0.8.0-beta.7 and later deliver them at once
([measurements](https://github.com/tik-choco-lab/mistlib-examples/blob/main/COMPATIBILITY.md#loopback-evaluation-first-connection-messages-and-reconnection)).

## Media audience and storage

`node.setLocalTrackAudience(trackId, nodeIds)` limits a registered track to the
listed peers. Pass `null`/`undefined` for all peers or `[]` for nobody.
`node.setLocalTrackEncoding(trackId, { maxBitrateBps, maxFramerate, degradationPreference })`
(mistlib 0.8.0-beta.10) caps the track's RTP senders in every joined room, including peers that
connect later. Omitted limits are cleared; an omitted `degradationPreference`
(`maintain-framerate` / `maintain-resolution` / `balanced`) is left unchanged.
`await setLogLevel('debug')` configures engine logging before the first node init.

Storage exports follow the engine's async API: `storage_add`, `storage_get`,
`storage_add_at`, `storage_pin`, `storage_unpin`, `storage_is_pinned`,
`storage_add_pinned`, `storage_kv_set`, `storage_kv_get`, and `storage_kv_delete`.
Pinning keeps roots out of eviction; KV data is local to the browser origin.

`storage_add_owned` / `storage_add_pinned_owned` (mistlib 0.8.0-beta.10) avoid
copying large payloads: they transfer the `Uint8Array`'s entire backing
`ArrayBuffer`, detaching it and every other view of it before returning, and
reject shared, detached or non-transferable buffers instead of copying. Pass a
buffer you no longer need, e.g. `await storage_add_owned('clip', bytes)`; do not
pass a view into a buffer you still use. Native (Python/Unity) has no owned variant.

## Events

Import the `EVENT_*` constants for `node.onEvent((type, fromId, payload, roomId) => ...)`.
`payload` is a `Uint8Array`; decode JSON only for JSON events. Peer/AOI entry and
exit payloads are the fixed strings `joined`, `entered`, or `left`. New Web events
are `EVENT_NODE_POSITION_UPDATED` (7) and `EVENT_ALL_CONNECTIONS_LOST` (9).
Room joined/join failed/left now use 10/11/12; media remains 100/101 through
`onMediaEvent`. `joinRoom()` starts a join; wait for `EVENT_ROOM_JOINED` or use
`await node.joinRoomAsync(id)` before reporting readiness.

## Changelog

- For releases after 0.3.0, see the repository [CHANGELOG.md](https://github.com/tik-choco-lab/mistlib-examples/blob/main/CHANGELOG.md).
- **0.3.0** (breaking): Target engine 0.7.1 exactly; adopt unified event codes,
  add position/connection-loss events and literal TypeScript values. Peer/AOI
  callbacks now carry the engine's native-compatible fixed strings. Add
  `getBuildInfo()`, stale-engine diagnostics, track audience control, async room
  leave and log level configuration.
