// Jobs 55, 58: reverse the other nameless-person sentences before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViNameless } from './0511-vi-nameless.mjs';

export const namelessMoreHash = source => createHash('sha256').update(source).digest('hex');
export const namelessMoreRows = JSON.parse(readFileSync(new URL('./fixtures/0510-ko-nameless-more.json', import.meta.url), 'utf8'));

export function beforeKoNamelessMore(file, source, { ifCurrent = false } = {}) {
  source = beforeViNameless(file, source, { ifCurrent: true });
  const row = namelessMoreRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = namelessMoreHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0510 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0510 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(namelessMoreHash(before), row.beforeSha256, '0510 restored file: ' + file);
  return before;
}
