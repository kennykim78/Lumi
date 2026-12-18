// Job 108: reverse the vi share-screen placeholder before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViReportPlaceholder } from './0516-vi-report-placeholder.mjs';

export const sharePlaceholderHash = source => createHash('sha256').update(source).digest('hex');
export const sharePlaceholderRows = JSON.parse(readFileSync(new URL('./fixtures/0515-vi-share-placeholder.json', import.meta.url), 'utf8'));

export function beforeViSharePlaceholder(file, source, { ifCurrent = false } = {}) {
  source = beforeViReportPlaceholder(file, source, { ifCurrent: true });
  const row = sharePlaceholderRows[file];
  if (!row) return source;
  // Older copy layers also pass the parsed dictionary.
  if (typeof source !== 'string') {
    if (source?.share?.placeholder !== row.leaf.next) return source;
    const copy = structuredClone(source);
    copy.share.placeholder = row.leaf.old;
    return copy;
  }
  const digest = sharePlaceholderHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0515 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0515 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(sharePlaceholderHash(before), row.beforeSha256, '0515 restored file: ' + file);
  return before;
}
