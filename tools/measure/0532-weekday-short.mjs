// Job 144: reverse the short weekday labels of the person detail chart before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeFriendGroupTalk } from './0540-friend-group-talk.mjs';

export const weekdayShortHash = source => createHash('sha256').update(source).digest('hex');
export const weekdayShortRows = JSON.parse(readFileSync(new URL('./fixtures/0532-weekday-short.json', import.meta.url), 'utf8'));

export function beforeWeekdayShort(file, source, { ifCurrent = false } = {}) {
  if (typeof source === 'string') source = beforeFriendGroupTalk(file, source, { ifCurrent: true });
  const row = weekdayShortRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = weekdayShortHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0532 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0532 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(weekdayShortHash(before), row.beforeSha256, '0532 restored file: ' + file);
  return before;
}
