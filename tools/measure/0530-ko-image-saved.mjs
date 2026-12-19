// Job 137: reverse the two-sentence copy of the ko image-saved toast before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeSummonLineCopy } from './0531-summon-line.mjs';

export const koImageSavedHash = source => createHash('sha256').update(source).digest('hex');
export const koImageSavedRows = JSON.parse(readFileSync(new URL('./fixtures/0530-ko-image-saved.json', import.meta.url), 'utf8'));

export function beforeKoImageSavedCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeSummonLineCopy(file, source, { ifCurrent: true });
  const row = koImageSavedRows[file];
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
  const digest = koImageSavedHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0530 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0530 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(koImageSavedHash(before), row.beforeSha256, '0530 restored file: ' + file);
  return before;
}
