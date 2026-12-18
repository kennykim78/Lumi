// Job 113: reverse the wrapping "today again" comparison row before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforePairWrap } from './0518-history-pair-wrap.mjs';

export const replayWrapHash = source => createHash('sha256').update(source).digest('hex');
export const replayWrapRows = JSON.parse(readFileSync(new URL('./fixtures/0517-history-replay-wrap.json', import.meta.url), 'utf8'));

export function beforeReplayWrap(file, source, { ifCurrent = false } = {}) {
  source = beforePairWrap(file, source, { ifCurrent: true });
  const row = replayWrapRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = replayWrapHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0517 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0517 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(replayWrapHash(before), row.beforeSha256, '0517 restored file: ' + file);
  return before;
}
