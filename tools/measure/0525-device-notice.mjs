// Job 131: reverse the two-sentence deviceNoticeBinding copy before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeThreeNoticesCopy } from './0526-three-notices.mjs';

export const deviceNoticeHash = source => createHash('sha256').update(source).digest('hex');
export const deviceNoticeRows = JSON.parse(readFileSync(new URL('./fixtures/0525-device-notice.json', import.meta.url), 'utf8'));

export function beforeDeviceNoticeCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeThreeNoticesCopy(file, source, { ifCurrent: true });
  const row = deviceNoticeRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentence back in the object too.
  if (typeof source !== 'string') {
    const [next, old] = row.reverse[0].map(line => JSON.parse('{' + line.trim().replace(/,$/, '') + '}').deviceNoticeBinding);
    if (source?.report?.deviceNoticeBinding !== next) return source;
    const copy = structuredClone(source);
    copy.report.deviceNoticeBinding = old;
    return copy;
  }
  const digest = deviceNoticeHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0525 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0525 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(deviceNoticeHash(before), row.beforeSha256, '0525 restored file: ' + file);
  return before;
}
