// Browser peer with the same commands as native_peer.py, using only the public
// Web wrapper API.
import * as mist from '/wrappers/web/index.js';

const decoder = new TextDecoder();
const waiting = new Map(); // message text -> resolver for its echo
let node = null;

const names = {
    [mist.EVENT_PEER_CONNECTED]: 'connected',
    [mist.EVENT_PEER_DISCONNECTED]: 'disconnected',
    [mist.EVENT_ROOM_JOINED]: 'joined',
    [mist.EVENT_ROOM_JOIN_FAILED]: 'join_failed',
    [mist.EVENT_ROOM_LEFT]: 'left',
};

function onEvent(type, from, payload) {
    if (type === mist.EVENT_RAW) {
        const message = decoder.decode(payload);
        const body = message.slice(5);
        if (message.startsWith('ping:')) {
            // Deferred so that the engine is not re-entered from its own callback.
            queueMicrotask(() => node.sendMessage(from, `echo:${body}`, mist.DELIVERY_RELIABLE));
        } else if (message.startsWith('echo:')) {
            waiting.get(body)?.(from);
        }
    } else if (names[type]) {
        window.emit({ event: names[type], peer: from });
    }
}

const commands = {
    async versions() {
        return { engine: await mist.getVersion(), buildInfo: await mist.getBuildInfo() };
    },
    async init({ nodeId, config }) {
        node = new mist.MistNode(nodeId, config);
        await node.init();
        node.onEvent(onEvent);
        return { config: JSON.stringify(node.getConfig()) };
    },
    join({ room }) { node.joinRoom(room); return {}; },
    leave() { node.leaveAllRooms(); return {}; },
    stats() { return JSON.stringify(node.getStats()); },
    ping({ to, body, timeoutMs }) {
        return new Promise(resolve => {
            const sent = performance.now();
            const finish = result => { clearTimeout(timer); waiting.delete(body); resolve(result); };
            const timer = setTimeout(finish, timeoutMs, null);
            waiting.set(body, from => { if (from === to) finish({ rttMs: performance.now() - sent }); });
            node.sendMessage(to, `ping:${body}`, mist.DELIVERY_RELIABLE);
        });
    },
};

window.command = request => commands[request.cmd](request);
