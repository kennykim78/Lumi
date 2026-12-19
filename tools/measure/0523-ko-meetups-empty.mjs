// Job 129: reverse the two-sentence meetupsEmpty copy before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeExportHintCopy } from './0524-ko-export-hint.mjs';

export const meetupsEmptyHash = source => createHash('sha256').update(source).digest('hex');
export const meetupsEmptyRows = JSON.parse(readFileSync(new URL('./fixtures/0523-ko-meetups-empty.json', import.meta.url), 'utf8'));

export function beforeMeetupsEmptyCopy(file, source, { ifCurrent = false } = {}) {
  source = beforeExportHintCopy(file, source, { ifCurrent: true });
  const row = meetupsEmptyRows[file];
  if (!row) return source;
  // The older copy ledgers compare parsed JSON: put the previous sentence back in the object too.
  if (typeof source !== 'string') {
    const [next, old] = row.reverse[0].map(line => JSON.parse('{' + line.trim().replace(/,$/, '') + '}').meetupsEmpty);
    if (source?.personDetail?.meetupsEmpty !== next) return source;
    const copy = structuredClone(source);
    copy.personDetail.meetupsEmpty = old;
    return copy;
  }
  const digest = meetupsEmptyHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0523 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0523 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(meetupsEmptyHash(before), row.beforeSha256, '0523 restored file: ' + file);
  return before;
}
