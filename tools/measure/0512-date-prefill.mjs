// Job 65b: reverse the date-lens birth prefill before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeResumeFields } from './0513-resume-fields.mjs';

export const datePrefillHash = source => createHash('sha256').update(source).digest('hex');
export const datePrefillRows = JSON.parse(readFileSync(new URL('./fixtures/0512-date-prefill.json', import.meta.url), 'utf8'));

export function beforeDatePrefill(file, source, { ifCurrent = false } = {}) {
  source = beforeResumeFields(file, source, { ifCurrent: true });
  const row = datePrefillRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = datePrefillHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0512 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0512 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(datePrefillHash(before), row.beforeSha256, '0512 restored file: ' + file);
  return before;
}
