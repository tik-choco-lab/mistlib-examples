# Browser: from the tutorial to the user's app

> **Candidate checkout:** the source pins target engine `0.8.0-beta.8`; the install commands using beta.7 below refer to the previous verified baseline. For beta.8 testing, use the exact CI engine candidate; do not assume it is published or mix it with beta.7.


The smallest working browser peer is `examples/web/tutorial/index.html` in mistlib-examples.
It loads engine 0.8.0-beta.7 from jsDelivr through an import map and the Web wrapper from
`wrappers/web/index.js`. The [Web wrapper README](../../../wrappers/web/README.md) is the
reference for the API; follow it when it differs from this page.

## Install

With a bundler, install the engine from npm and the Web wrapper from mistlib-examples, then
import the wrapper by package name. The wrapper for engine 0.8.0-beta.7 is not on npm yet
(0.3.1-beta.8 is a release candidate), so do not install `@tik-choco/mistlib-web` from npm. Keep
the `checkout`: the default branch (`main`) still packs 0.3.1-beta.7.

```sh
git clone https://github.com/tik-choco-lab/mistlib-examples.git
git -C mistlib-examples checkout ae26ca0
npm pack ./mistlib-examples/wrappers/web
npm i @tik-choco/mistlib@0.8.0-beta.7 ./tik-choco-mistlib-web-0.3.1-beta.8.tgz
```

Without a build step, copy the tutorial's import map and change the wrapper import from
`../../../wrappers/web/index.js` to a copy of `wrappers/web/index.js` and `options.js` that
the page can reach.

Pages need a secure context: `https://` or `localhost`. A plain HTTP LAN address does not work.

## Minimal peer

These are the tutorial's calls, in its order:

1. `new MistNode(crypto.randomUUID(), { signaling: { mode: 'nostr_auto', nostr: { inviteSalt, inviteCode } } })`.
   Choose an `inviteSalt` unique to the app. Share the `inviteCode` with the peers, for example
   in the URL after `#` as the tutorial does.
2. `node.onEvent((type, peer, bytes) => …)` before joining. Track peers on `EVENT_PEER_CONNECTED`,
   drop them on `EVENT_PEER_DISCONNECTED`, clear them on `EVENT_ALL_CONNECTIONS_LOST`, and read
   messages on `EVENT_RAW`.
3. `await node.init()`, then `await node.joinRoomAsync(room)`.
4. `node.sendMessage(peer, text, DELIVERY_RELIABLE, room)`, only to peers that reported
   `EVENT_PEER_CONNECTED`.

To rejoin after `leaveAllRooms()`, create a new `MistNode` with a new id and call `init()` and
`joinRoom()` on it.

## Check

1. Serve the page (`python3 -m http.server 8000 --bind localhost` from the repository root for
   the samples) and open it in two tabs with the same invite code.
2. Both tabs report the peer connected. Send from one tab and reply from the other.
3. Report the browser, the engine version from `getVersion()`, and whether the tabs ran on one
   computer or two devices.
