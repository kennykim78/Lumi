// Ranked job 5: restore the previous Korean UI copy for older copy/source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const plainUiHash = source => createHash('sha256').update(source).digest('hex');
export const plainUiRows = JSON.parse(readFileSync(new URL('./fixtures/0537-plain-ui-copy.json', import.meta.url), 'utf8'));
const at = (root, path) => path.split('.').reduce((value, key) => value?.[key], root);

export function beforePlainUiCopy(file, source, { ifCurrent = false } = {}) {
  const row = plainUiRows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    const copy = structuredClone(source);
    for (const [path, next, old] of row.keys) {
      const value = at(copy, path);
      if (ifCurrent && value !== next) continue;
      assert.ok(value === next || value === old, '0537 registered copy: ' + path);
      const parts = path.split('.');
      const key = parts.pop();
      at(copy, parts.join('.'))[key] = old;
    }
    return copy;
  }
  const digest = plainUiHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0537 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0537 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(plainUiHash(before), row.beforeSha256, '0537 restored file: ' + file);
  return before;
}
