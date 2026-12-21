import { beforePlainUiCopy } from './0537-plain-ui-copy.mjs';
import { beforePlainViUiCopy } from './0538-plain-vi-ui-copy.mjs';
import { beforeTodayTalk } from './0539-today-talk.mjs';
// Job 140: reverse the sentence copy of summon.line (ko, vi) before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const summonLineHash = source => createHash('sha256').update(source).digest('hex');
export const summonLineRows = JSON.parse(readFileSync(new URL('./fixtures/0531-summon-line.json', import.meta.url), 'utf8'));

export function beforeSummonLineCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeTodayTalk(file, source, { ifCurrent: true });
  source = beforePlainViUiCopy(file, source, { ifCurrent: true });
  source = beforePlainUiCopy(file, source, { ifCurrent: true });
  const row = summonLineRows[file];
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
  const digest = summonLineHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0531 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0531 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(summonLineHash(before), row.beforeSha256, '0531 restored file: ' + file);
  return before;
}
