// Job 109: reverse the vi report-failed line before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeReplayWrap } from './0517-history-replay-wrap.mjs';

export const reportPlaceholderHash = source => createHash('sha256').update(source).digest('hex');
export const reportPlaceholderRows = JSON.parse(readFileSync(new URL('./fixtures/0516-vi-report-placeholder.json', import.meta.url), 'utf8'));

export function beforeViReportPlaceholder(file, source, { ifCurrent = false } = {}) {
  source = beforeReplayWrap(file, source, { ifCurrent: true });
  const row = reportPlaceholderRows[file];
  if (!row) return source;
  // Older copy layers also pass the parsed dictionary.
  if (typeof source !== 'string') {
    if (source?.report?.placeholder !== row.leaf.next) return source;
    const copy = structuredClone(source);
    copy.report.placeholder = row.leaf.old;
    return copy;
  }
  const digest = reportPlaceholderHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0516 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0516 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(reportPlaceholderHash(before), row.beforeSha256, '0516 restored file: ' + file);
  return before;
}
