// Jobs 33-37: reverse only the registered display edits before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViPartnerSentences } from './0507-vi-partner-sentences.mjs';

export const reportDisplayHash = source => createHash('sha256').update(source).digest('hex');
export const reportDisplay = JSON.parse(readFileSync(new URL('./fixtures/0506-vi-report-display.json', import.meta.url), 'utf8'));

export function beforeViReportDisplay(file, source, { ifCurrent = false } = {}) {
  source = beforeViPartnerSentences(file, source, { ifCurrent: true });
  const row = reportDisplay.files[file];
  if (!row) return source;
  // Older version layers may already have rolled back unrelated packs. Reverse
  // only our two registered version fields in that mixed-version manifest.
  if (ifCurrent && file === 'content/vi/_versions.json' && typeof source === 'string') {
    for (const { path, old, next } of row.leaves) {
      const from = `  "${path[0]}": ${next},`;
      if (!source.includes(from)) continue;
      assert.equal(source.split(from).length, 2, '0506 registered version: ' + path[0]);
      source = source.replace(from, `  "${path[0]}": ${old},`);
    }
    return source;
  }
  if (typeof source !== 'string') {
    const copy = structuredClone(source);
    for (const { path, old, next, added } of row.leaves || []) {
      const parent = path.slice(0, -1).reduce((v, k) => v?.[k], copy);
      const key = path.at(-1);
      if (!parent || (added && parent[key] === undefined)) continue;
      if (!added && JSON.stringify(parent[key]) === JSON.stringify(old)) continue;
      if (ifCurrent && JSON.stringify(parent[key]) !== JSON.stringify(next)) continue;
      assert.deepEqual(parent[key], next, '0506 registered copy: ' + file);
      if (added) delete parent[key];
      else parent[key] = structuredClone(old);
    }
    return copy;
  }
  const digest = reportDisplayHash(source);
  if (digest === row.beforeSha256 || (ifCurrent && digest !== row.afterSha256)) return source;
  assert.equal(digest, row.afterSha256, '0506 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0506 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  assert.equal(reportDisplayHash(before), row.beforeSha256, '0506 restored file: ' + file);
  return before;
}
