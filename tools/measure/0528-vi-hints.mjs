// Job 134: reverse the two-sentence copy of three vi hints before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeKoAriaCopy } from './0529-ko-aria.mjs';

export const viHintsHash = source => createHash('sha256').update(source).digest('hex');
export const viHintsRows = JSON.parse(readFileSync(new URL('./fixtures/0528-vi-hints.json', import.meta.url), 'utf8'));

export function beforeViHintsCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeKoAriaCopy(file, source, { ifCurrent: true });
  const row = viHintsRows[file];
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
  const digest = viHintsHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0528 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0528 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(viHintsHash(before), row.beforeSha256, '0528 restored file: ' + file);
  return before;
}
