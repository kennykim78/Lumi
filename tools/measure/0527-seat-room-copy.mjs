// Job 133: reverse the two-sentence copy of the seat hint and the vi room notice before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViHintsCopy } from './0528-vi-hints.mjs';

export const seatRoomHash = source => createHash('sha256').update(source).digest('hex');
export const seatRoomRows = JSON.parse(readFileSync(new URL('./fixtures/0527-seat-room-copy.json', import.meta.url), 'utf8'));

export function beforeSeatRoomCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeViHintsCopy(file, source, { ifCurrent: true });
  const row = seatRoomRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentences back in the object too.
  if (typeof source !== 'string') {
    const at = (root, path) => path.split('.').reduce((o, k) => o?.[k], root);
    if (!row.keys.every(([path, next]) => at(source, path) === next)) return source;
    const copy = structuredClone(source);
    for (const [path, , old] of row.keys) {
      const parts = path.split('.');
      at(copy, parts.slice(0, -1).join('.'))[parts.at(-1)] = old;
    }
    return copy;
  }
  const digest = seatRoomHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0527 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0527 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(seatRoomHash(before), row.beforeSha256, '0527 restored file: ' + file);
  return before;
}
