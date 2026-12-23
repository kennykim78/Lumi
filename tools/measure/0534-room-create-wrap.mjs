// Job 160: reverse the long-name wrap styles on the party start screen before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeNewHome } from './0546-new-home.mjs';

export const roomCreateWrapHash = source => createHash('sha256').update(source).digest('hex');
export const roomCreateWrapRows = JSON.parse(readFileSync(new URL('./fixtures/0534-room-create-wrap.json', import.meta.url), 'utf8'));

export function beforeRoomCreateWrap(file, source, { ifCurrent = false } = {}) {
  source = beforeNewHome(file, source); // base.css does not reach the 0542 head from here
  const row = roomCreateWrapRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = roomCreateWrapHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0534 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0534 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(roomCreateWrapHash(before), row.beforeSha256, '0534 restored file: ' + file);
  return before;
}
