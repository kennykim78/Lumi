// Job 171: reverse the defensive storage-read filter in web/history.js before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeMeetupDay } from './0547-meetup-day.mjs';

export const corruptReadsHash = source => createHash('sha256').update(source).digest('hex');
export const corruptReadsRows = JSON.parse(readFileSync(new URL('./fixtures/0535-corrupt-storage-reads.json', import.meta.url), 'utf8'));

export function beforeCorruptReads(file, source, { ifCurrent = false } = {}) {
  source = beforeMeetupDay(file, source); // 0547 (newer layer) is reversed first.
  const row = corruptReadsRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = corruptReadsHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0535 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0535 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(corruptReadsHash(before), row.beforeSha256, '0535 restored file: ' + file);
  return before;
}
