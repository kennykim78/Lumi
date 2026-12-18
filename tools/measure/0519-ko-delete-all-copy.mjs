// Job 116: reverse the plain-sentence delete-all dialog copy before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeReplayArrow } from './0520-history-replay-arrow.mjs';

export const deleteAllCopyHash = source => createHash('sha256').update(source).digest('hex');
export const deleteAllCopyRows = JSON.parse(readFileSync(new URL('./fixtures/0519-ko-delete-all-copy.json', import.meta.url), 'utf8'));

export function beforeDeleteAllCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeReplayArrow(file, source, { ifCurrent: true });
  const row = deleteAllCopyRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentence back in the object too.
  if (typeof source !== 'string') {
    const [next, old] = row.reverse[0].map(line => JSON.parse('{' + line.trim().replace(/,$/, '') + '}').deleteConfirm);
    if (source?.settings?.deleteConfirm !== next) return source;
    const copy = structuredClone(source);
    copy.settings.deleteConfirm = old;
    return copy;
  }
  const digest = deleteAllCopyHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0519 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0519 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(deleteAllCopyHash(before), row.beforeSha256, '0519 restored file: ' + file);
  return before;
}
