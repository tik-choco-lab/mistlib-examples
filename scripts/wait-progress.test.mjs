// Checks how the 5-minute tutorial tells "no peer found" from "found, but not connected".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createWaitProgress, waitHintDelays } from '../examples/web/shared/wait-progress.js';

test('nobody found: waits, then says so', () => {
  const progress = createWaitProgress();
  assert.equal(progress.update([], 1000), 'waiting');
  assert.equal(progress.update([], 30_999), 'waiting');
  assert.equal(progress.update([], 31_000), 'notFound');
});

test('found but never connected: stays that way between attempts', () => {
  const progress = createWaitProgress();
  progress.update([], 0);
  assert.equal(progress.update(['a'], 2000), 'connecting');
  assert.equal(progress.update([], 17_000), 'connecting');
  assert.equal(progress.update(['a'], 22_000), 'notConnected');
  assert.equal(progress.update([], 40_000), 'notConnected');
});

test('a peer found late still gets time to connect, and one that left is forgotten', () => {
  const progress = createWaitProgress();
  progress.update([], 0);
  assert.equal(progress.update([], 50_000), 'notFound');
  assert.equal(progress.update(['a'], 51_000), 'connecting');
  assert.equal(progress.update([], 111_000), 'notFound');
});

test('after a connection ends, retries to that peer do not count as a new peer', () => {
  const progress = createWaitProgress();
  progress.update(['a'], 0);
  progress.connected('a');
  assert.equal(progress.update(['a'], 100_000), 'waiting');
  assert.equal(progress.update(['a'], 130_000), 'notFound');
  assert.equal(progress.update(['a', 'b'], 131_000), 'connecting');
});

test('waitHint shortens the hints and ignores unusable values', () => {
  const delays = query => waitHintDelays(new URLSearchParams(query));
  assert.deepEqual(delays('waitHint=2'), { notFoundMs: 2000, connectMs: 2000 });
  assert.deepEqual(delays('waitHint=25'), { notFoundMs: 25_000, connectMs: 20_000 });
  for (const query of ['', 'waitHint=0', 'waitHint=-1', 'waitHint=30', 'waitHint=x']) assert.deepEqual(delays(query), {});
});

test('the tutorial has every waiting message in all three languages', () => {
  const html = fs.readFileSync(new URL('../examples/web/tutorial/index.html', import.meta.url), 'utf8');
  for (const key of ['waiting', 'notFound', 'connecting', 'notConnected']) {
    assert.equal(html.match(new RegExp(`^    ${key}: '`, 'gm'))?.length, 3, key);
  }
});
