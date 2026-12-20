// Job 80: reverse the vi date-lens axis label width before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeCorruptReads } from './0535-corrupt-storage-reads.mjs';
import { beforeRoomCreateWrap } from './0534-room-create-wrap.mjs';
import { beforeViSharePlaceholder } from './0515-vi-share-placeholder.mjs';

export const axisLabelHash = source => createHash('sha256').update(source).digest('hex');
export const axisLabelRows = JSON.parse(readFileSync(new URL('./fixtures/0514-vi-axis-label.json', import.meta.url), 'utf8'));

export function beforeViAxisLabel(file, source, { ifCurrent = false } = {}) {
  source = beforeCorruptReads(file, source, { ifCurrent: true });
  source = beforeRoomCreateWrap(file, source, { ifCurrent: true });
  source = beforeViSharePlaceholder(file, source, { ifCurrent: true });
  const row = axisLabelRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = axisLabelHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0514 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0514 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(axisLabelHash(before), row.beforeSha256, '0514 restored file: ' + file);
  return before;
}
