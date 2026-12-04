// Checks the "Return to your last room" link on the demo choosers:
// the shared board saves the room code in localStorage only, and the
// choosers show a translated link to that room, or nothing when none is saved.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { saveLastRoom, lastRoomCode, showLastRoomLink } from '../examples/web/shared/last-room.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.join(root, 'examples/web');

function memoryStorage() {
  const items = new Map();
  return {
    getItem: key => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    clear: () => items.clear(),
    items,
  };
}

const brokenStorage = {
  getItem() { throw new Error('blocked'); },
  setItem() { throw new Error('blocked'); },
};

function fakeChooserEntry() {
  const link = { href: 'game/', getAttribute() { return this.href; } };
  return { hidden: true, link, querySelector: selector => (selector === 'a' ? link : null) };
}

test('a joined room is saved and read back from storage', () => {
  const storage = memoryStorage();
  const code = '3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c';
  assert.equal(lastRoomCode(storage), null);
  assert.equal(saveLastRoom(code, storage), true);
  assert.equal(lastRoomCode(storage), code);
  assert.equal(storage.items.size, 1);
});

test('room codes that could break the link are not saved or shown', () => {
  const storage = memoryStorage();
  for (const code of ['', 'a b', '"><script>', 'x'.repeat(65), 'room#2', 'javascript:alert(1)']) {
    assert.equal(saveLastRoom(code, storage), false, code);
  }
  assert.equal(storage.items.size, 0);
  storage.setItem('mistlib-examples:shared-board:last-room', '../evil');
  assert.equal(lastRoomCode(storage), null);
});

test('blocked storage never breaks the board or the chooser', () => {
  assert.equal(saveLastRoom('abc', brokenStorage), false);
  assert.equal(lastRoomCode(brokenStorage), null);
  const entry = fakeChooserEntry();
  assert.equal(showLastRoomLink(entry, brokenStorage), false);
  assert.equal(entry.hidden, true);
});

test('the chooser shows the link to the saved room, and hides it after storage is cleared', () => {
  const storage = memoryStorage();
  saveLastRoom('abc-123', storage);
  const entry = fakeChooserEntry();
  assert.equal(showLastRoomLink(entry, storage), true);
  assert.equal(entry.hidden, false);
  assert.equal(entry.link.href, 'game/#abc-123');

  entry.link.href = 'game/?lang=ja#old-room';
  assert.equal(showLastRoomLink(entry, storage), true);
  assert.equal(entry.link.href, 'game/?lang=ja#abc-123');

  storage.clear();
  const fresh = fakeChooserEntry();
  assert.equal(showLastRoomLink(fresh, storage), false);
  assert.equal(fresh.hidden, true);
});

test('each chooser has a hidden, translated return link wired to the saved room', () => {
  for (const [file, href, text] of [
    ['demos.html', 'game/', 'Return to your last room'],
    ['demos.ja.html', 'game/?lang=ja', '前回のルームに戻る'],
    ['demos.zh-CN.html', 'game/?lang=zh-CN', '返回上次的房间'],
  ]) {
    const html = fs.readFileSync(path.join(web, file), 'utf8');
    assert.ok(html.includes(`<p id="last-room" hidden><a href="${href}">${text}</a></p>`), file);
    assert.match(html, /import \{ showLastRoomLink \} from '\.\/shared\/last-room\.js';/, file);
    assert.match(html, /showLastRoomLink\(document\.getElementById\('last-room'\)\)/, file);
  }
});

test('the shared board saves the room only after joining it', () => {
  const html = fs.readFileSync(path.join(web, 'game/index.html'), 'utf8');
  const joined = html.indexOf('await node.joinRoomAsync(room);');
  const saved = html.indexOf("import('../shared/last-room.js').then(m => m.saveLastRoom(code))");
  assert.ok(joined > 0 && saved > joined);
});
