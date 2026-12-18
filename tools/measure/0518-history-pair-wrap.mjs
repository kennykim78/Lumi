// Job 114: reverse the wrapping top-pairs row before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeDeleteAllCopy } from './0519-ko-delete-all-copy.mjs';

export const pairWrapHash = source => createHash('sha256').update(source).digest('hex');
export const pairWrapRows = JSON.parse(readFileSync(new URL('./fixtures/0518-history-pair-wrap.json', import.meta.url), 'utf8'));

export function beforePairWrap(file, source, { ifCurrent = false } = {}) {
  source = beforeDeleteAllCopy(file, source, { ifCurrent: true });
  const row = pairWrapRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = pairWrapHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0518 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0518 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(pairWrapHash(before), row.beforeSha256, '0518 restored file: ' + file);
  return before;
}
