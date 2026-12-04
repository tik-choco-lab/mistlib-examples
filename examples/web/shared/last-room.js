// Remembers the shared board room this browser last joined.
// The room code is kept only in this browser's localStorage.
const KEY = 'mistlib-examples:shared-board:last-room';
const CODE = /^[A-Za-z0-9_-]{1,64}$/;

function storageOf(storage) {
  try { return storage ?? globalThis.localStorage ?? null; } catch { return null; }
}

export function saveLastRoom(code, storage) {
  if (!CODE.test(code)) return false;
  try { storageOf(storage)?.setItem(KEY, code); return true; } catch { return false; }
}

export function lastRoomCode(storage) {
  let code = null;
  try { code = storageOf(storage)?.getItem(KEY) ?? null; } catch {}
  return code && CODE.test(code) ? code : null;
}

// Shows `element` (hidden by default) and points its link at the last room.
export function showLastRoomLink(element, storage) {
  const code = lastRoomCode(storage);
  const link = element?.querySelector('a');
  if (!code || !link) return false;
  link.href = `${link.getAttribute('href').split('#')[0]}#${code}`;
  element.hidden = false;
  return true;
}
