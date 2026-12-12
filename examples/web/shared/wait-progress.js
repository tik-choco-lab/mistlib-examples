// Tells apart the two reasons a page keeps waiting for its first connection:
// no other peer has been found, or one was found but no direct connection opens.
// The engine lists a peer in getStats().nodes from the moment it starts
// connecting to it, about every 20 seconds while attempts keep failing.

// A normal connection opens within a few seconds of finding the peer. An attempt
// that does not is given up after about 15 seconds.
const CONNECT_HINT_MS = 20_000;
const NOT_FOUND_HINT_MS = 30_000;
// Longer than the gap between two attempts, so the state does not flicker.
const FORGET_MS = 60_000;

/** ?waitHint=<seconds> shortens both hints for testing, as on the shared board. */
export function waitHintDelays(params) {
  const seconds = Number(params.get('waitHint'));
  if (!(seconds > 0 && seconds < 30)) return {};
  return { notFoundMs: seconds * 1000, connectMs: Math.min(seconds * 1000, CONNECT_HINT_MS) };
}

export function createWaitProgress({ notFoundMs = NOT_FOUND_HINT_MS, connectMs = CONNECT_HINT_MS } = {}) {
  const connectedBefore = new Set();
  let waitingSince, foundAt, lastSeen;
  return {
    /** Call when a peer connects. Starts over the next time the page waits. */
    connected(peer) {
      // The engine keeps retrying a peer that left; that is not a new visitor.
      connectedBefore.add(peer);
      waitingSince = foundAt = lastSeen = undefined;
    },
    /**
     * Call about once a second while no peer is connected.
     * @param {string[]} ids Peers in getStats().nodes.
     * @returns {'waiting' | 'notFound' | 'connecting' | 'notConnected'}
     */
    update(ids, now = performance.now()) {
      waitingSince ??= now;
      if (ids.some(id => !connectedBefore.has(id))) {
        foundAt ??= now;
        lastSeen = now;
      } else if (foundAt !== undefined && now - lastSeen >= FORGET_MS) {
        foundAt = lastSeen = undefined;
      }
      if (foundAt !== undefined) return now - foundAt >= connectMs ? 'notConnected' : 'connecting';
      return now - waitingSince >= notFoundMs ? 'notFound' : 'waiting';
    },
  };
}
