// Jobs 28/31: registered display changes, reversed before the 0504 source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViReportDisplay } from './0506-vi-report-display.mjs';

export const displayHash = source => createHash('sha256').update(source).digest('hex');
export const displayRows = JSON.parse(readFileSync(new URL('./fixtures/0505-vi-chip-caption.json', import.meta.url), 'utf8'));

export function beforeViChipCaption(file, source, { ifCurrent = false } = {}) {
  source = beforeViReportDisplay(file, source, { ifCurrent: true });
  const row = displayRows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    const copy = structuredClone(source);
    for (const [path, text] of row.leaves || []) {
      const parent = path.slice(0, -1).reduce((value, key) => value?.[key], copy);
      const key = path.at(-1);
      if (parent?.[key] === undefined) continue;
      assert.equal(parent[key], text, '0505 registered copy: ' + file);
      delete parent[key];
    }
    return copy;
  }
  const text = source.replaceAll('\r\n', '\n');
  const digest = displayHash(text);
  if (digest === row.beforeSha256 || (ifCurrent && digest !== row.afterSha256)) return source;
  assert.equal(digest, row.afterSha256, '0505 registered file: ' + file);
  let before = text;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0505 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  assert.equal(displayHash(before), row.beforeSha256, '0505 restored file: ' + file);
  return before;
}
