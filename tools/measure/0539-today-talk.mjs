// Today chat screen (slice 1 + KR flag on): restore the previous sources for older copy/source locks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeFriendGroupTalk } from './0540-friend-group-talk.mjs';

export const todayTalkHash = source => createHash('sha256').update(source).digest('hex');
export const todayTalkRows = JSON.parse(readFileSync(new URL('./fixtures/0539-today-talk.json', import.meta.url), 'utf8'));
/** Parsed JSON leaves this layer added; older ledgers compare whole objects. */
export const TALK_ADDED = Object.freeze({ 'i18n/ko.json': 'v2talk', 'i18n/vi.json': 'v2talk' });

export function beforeTodayTalk(file, source, { ifCurrent = false } = {}) {
  source = beforeFriendGroupTalk(file, source, { ifCurrent: true });
  const row = todayTalkRows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    const key = TALK_ADDED[file];
    if (!key || source?.[key] === undefined) return source;
    const copy = structuredClone(source);
    delete copy[key];
    return copy;
  }
  const text = source.replaceAll('\r\n', '\n');
  const digest = todayTalkHash(text);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent && !row.reverse.every(([next]) => text.split(next).length === 2)) return source;
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0539 registered file: ' + file);
  let before = text;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0539 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(todayTalkHash(before), row.beforeSha256, '0539 restored file: ' + file);
  return before;
}
