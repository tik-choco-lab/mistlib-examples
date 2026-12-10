// Minimal Nostr relay bound to 127.0.0.1, with an on/off fault switch.
import { WebSocketServer, WebSocket } from 'ws';

export async function startRelay() {
    const server = new WebSocketServer({ host: '127.0.0.1', port: 0, maxPayload: 1024 * 1024 });
    await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
    const subscribers = new Map();
    const retained = new Map();
    let offline = false;
    const matches = (event, filters) => filters.some(filter =>
        (!filter.kinds || filter.kinds.includes(event.kind)) &&
        (!filter.authors || filter.authors.includes(event.pubkey)) &&
        (!filter.since || event.created_at >= filter.since) &&
        Object.entries(filter).filter(([key]) => key.startsWith('#')).every(([key, values]) =>
            event.tags.some(tag => tag[0] === key.slice(1) && values.includes(tag[1]))));
    const send = (socket, value) => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value)); };

    server.on('connection', socket => {
        if (offline) return socket.terminate();
        subscribers.set(socket, new Map());
        socket.on('close', () => subscribers.delete(socket));
        socket.on('error', () => {});
        socket.on('message', bytes => {
            let message;
            try { message = JSON.parse(bytes.toString()); } catch { return socket.close(1007); }
            if (!Array.isArray(message)) return socket.close(1007);
            if (message[0] === 'REQ') {
                const [, id, ...filters] = message;
                subscribers.get(socket)?.set(id, filters);
                for (const event of retained.values()) if (matches(event, filters)) send(socket, ['EVENT', id, event]);
                send(socket, ['EOSE', id]);
            } else if (message[0] === 'CLOSE') {
                subscribers.get(socket)?.delete(message[1]);
            } else if (message[0] === 'EVENT') {
                const event = message[1];
                send(socket, ['OK', event.id, true, '']);
                // Ephemeral kinds (20000-29999) are forwarded but not retained.
                if (event.kind < 20000 || event.kind >= 30000) {
                    retained.set(event.id, event);
                    if (retained.size > 256) retained.delete(retained.keys().next().value);
                }
                for (const [peer, subs] of subscribers) {
                    for (const [id, filters] of subs) if (matches(event, filters)) send(peer, ['EVENT', id, event]);
                }
            }
        });
    });

    return {
        url: `ws://127.0.0.1:${server.address().port}`,
        outage() { offline = true; for (const socket of server.clients) socket.terminate(); },
        restore() { offline = false; },
        async close() {
            for (const socket of server.clients) socket.terminate();
            await new Promise(resolve => server.close(resolve));
        },
    };
}
