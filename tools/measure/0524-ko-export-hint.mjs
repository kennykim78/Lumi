// Job 130: reverse the two-sentence exportHint copy before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeDeviceNoticeCopy } from './0525-device-notice.mjs';

export const exportHintHash = source => createHash('sha256').update(source).digest('hex');
export const exportHintRows = JSON.parse(readFileSync(new URL('./fixtures/0524-ko-export-hint.json', import.meta.url), 'utf8'));

export function beforeExportHintCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeDeviceNoticeCopy(file, source, { ifCurrent: true });
  const row = exportHintRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentence back in the object too.
  if (typeof source !== 'string') {
    const [next, old] = row.reverse[0].map(line => JSON.parse('{' + line.trim().replace(/,$/, '') + '}').exportHint);
    if (source?.settings?.exportHint !== next) return source;
    const copy = structuredClone(source);
    copy.settings.exportHint = old;
    return copy;
  }
  const digest = exportHintHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0524 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0524 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(exportHintHash(before), row.beforeSha256, '0524 restored file: ' + file);
  return before;
}
