// Job 60: reverse the vi nameless-person sentences before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeDatePrefill } from './0512-date-prefill.mjs';

export const viNamelessHash = source => createHash('sha256').update(source).digest('hex');
export const viNamelessRows = JSON.parse(readFileSync(new URL('./fixtures/0511-vi-nameless.json', import.meta.url), 'utf8'));

export function beforeViNameless(file, source, { ifCurrent = false } = {}) {
  source = beforeDatePrefill(file, source, { ifCurrent: true });
  const row = viNamelessRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = viNamelessHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0511 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0511 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(viNamelessHash(before), row.beforeSha256, '0511 restored file: ' + file);
  return before;
}
