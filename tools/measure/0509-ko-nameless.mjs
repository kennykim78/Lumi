// Job 54: reverse the Korean word for a nameless report partner before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeKoNamelessMore } from './0510-ko-nameless-more.mjs';

export const namelessHash = source => createHash('sha256').update(source).digest('hex');
export const namelessRows = JSON.parse(readFileSync(new URL('./fixtures/0509-ko-nameless.json', import.meta.url), 'utf8'));

export function beforeKoNameless(file, source, { ifCurrent = false } = {}) {
  source = beforeKoNamelessMore(file, source, { ifCurrent: true });
  const row = namelessRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = namelessHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0509 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0509 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(namelessHash(before), row.beforeSha256, '0509 restored file: ' + file);
  return before;
}
