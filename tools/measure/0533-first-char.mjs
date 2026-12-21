// Job 150: reverse the shared firstChar helper at 7 name-initial sites before older source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeFriendGroupTalk } from './0540-friend-group-talk.mjs';

export const firstCharHash = source => createHash('sha256').update(source).digest('hex');
export const firstCharRows = JSON.parse(readFileSync(new URL('./fixtures/0533-first-char.json', import.meta.url), 'utf8'));

export function beforeFirstChar(file, source, { ifCurrent = false } = {}) {
  // The group chat entry is newer than this layer; reverse it first. JSON values pass through.
  if (typeof source === 'string') source = beforeFriendGroupTalk(file, source, { ifCurrent: true });
  const row = firstCharRows[file];
  if (!row || typeof source !== 'string') return source;
  const digest = firstCharHash(source);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => source.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0533 registered file: ' + file);
  let before = source;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0533 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(firstCharHash(before), row.beforeSha256, '0533 restored file: ' + file);
  return before;
}
