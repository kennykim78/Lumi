// Job 117: reverse the grouped arrow and score in the replay row before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeEmptyRankCopy } from './0521-ko-empty-rank-copy.mjs';

export const replayArrowHash = source => createHash('sha256').update(source).digest('hex');
export const replayArrowRows = JSON.parse(readFileSync(new URL('./fixtures/0520-history-replay-arrow.json', import.meta.url), 'utf8'));

export function beforeReplayArrow(file, source, { ifCurrent = false } = {}) {
  source = beforeEmptyRankCopy(file, source, { ifCurrent: true });
  const row = replayArrowRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = replayArrowHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0520 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0520 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(replayArrowHash(before), row.beforeSha256, '0520 restored file: ' + file);
  return before;
}
