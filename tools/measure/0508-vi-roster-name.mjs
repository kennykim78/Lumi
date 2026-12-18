// Job 46: reverse the wrapping anonymous roster name before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeKoNameless } from './0509-ko-nameless.mjs';
import { beforeViAxisLabel } from './0514-vi-axis-label.mjs';

export const rosterNameHash = source => createHash('sha256').update(source).digest('hex');
export const rosterNameRows = JSON.parse(readFileSync(new URL('./fixtures/0508-vi-roster-name.json', import.meta.url), 'utf8'));

export function beforeViRosterName(file, source, { ifCurrent = false } = {}) {
  source = beforeViAxisLabel(file, source, { ifCurrent: true });
  source = beforeKoNameless(file, source, { ifCurrent: true });
  const row = rosterNameRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = rosterNameHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0508 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0508 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(rosterNameHash(before), row.beforeSha256, '0508 restored file: ' + file);
  return before;
}
