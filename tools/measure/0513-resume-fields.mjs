// Job 72: reverse the resumed couple form fields before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeCorruptReads } from './0535-corrupt-storage-reads.mjs';
import { beforeRoomCreateWrap } from './0534-room-create-wrap.mjs';
import { beforeFirstChar } from './0533-first-char.mjs';
import { beforeWeekdayShort } from './0532-weekday-short.mjs';

export const resumeFieldsHash = source => createHash('sha256').update(source).digest('hex');
export const resumeFieldsRows = JSON.parse(readFileSync(new URL('./fixtures/0513-resume-fields.json', import.meta.url), 'utf8'));

export function beforeResumeFields(file, source, { ifCurrent = false } = {}) {
  source = beforeCorruptReads(file, source, { ifCurrent: true });
  source = beforeRoomCreateWrap(file, source, { ifCurrent: true });
  source = beforeFirstChar(file, source, { ifCurrent: true });
  source = beforeWeekdayShort(file, source, { ifCurrent: true });
  const row = resumeFieldsRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = resumeFieldsHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0513 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0513 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(resumeFieldsHash(before), row.beforeSha256, '0513 restored file: ' + file);
  return before;
}
