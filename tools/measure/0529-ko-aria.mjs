// Job 135: reverse the two-sentence copy of two ko aria labels before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeKoImageSavedCopy } from './0530-ko-image-saved.mjs';

export const koAriaHash = source => createHash('sha256').update(source).digest('hex');
export const koAriaRows = JSON.parse(readFileSync(new URL('./fixtures/0529-ko-aria.json', import.meta.url), 'utf8'));

// The board DOM snapshot hashes carry the seat-map aria label: put the previous one back.
export function beforeKoAriaDOM(serialized) {
  return koAriaRows['i18n/ko.json'].keys.reduce((dom, [, next, old]) => dom.replaceAll(next, () => old), serialized);
}

export function beforeKoAriaCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeKoImageSavedCopy(file, source, { ifCurrent: true });
  const row = koAriaRows[file];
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
  const digest = koAriaHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0529 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0529 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(koAriaHash(before), row.beforeSha256, '0529 restored file: ' + file);
  return before;
}
