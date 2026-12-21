// F1/F2/F3 and G1/G2. Exact reversible source layer; no engine or earlier seed changes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeVietnameseTalk } from './0541-vietnamese-talk.mjs';

export const friendGroupTalkHash = source => createHash('sha256').update(source).digest('hex');
export const friendGroupTalkRows = JSON.parse(readFileSync(new URL('./fixtures/0540-friend-group-talk.json', import.meta.url), 'utf8'));
export const FRIEND_GROUP_TALK_ADDED = Object.freeze({ 'i18n/ko.json': ['v2friendtalk', 'v2grouptalk'], 'i18n/vi.json': ['v2friendtalk', 'v2grouptalk'] });

export function beforeFriendGroupTalk(file, source, { ifCurrent = false } = {}) {
  source = beforeVietnameseTalk(file, source, { ifCurrent: true });
  const row = friendGroupTalkRows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    const keys = FRIEND_GROUP_TALK_ADDED[file];
    if (!keys || !keys.some(key => source?.[key] !== undefined)) return source;
    const copy = structuredClone(source); for (const key of keys) delete copy[key]; return copy;
  }
  const text = source.replaceAll('\r\n', '\n'), digest = friendGroupTalkHash(text);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent) {
    let probe = text;
    for (const [next, old] of row.reverse) {
      if (probe.split(next).length !== 2) return source;
      probe = probe.replace(next, () => old);
    }
  }
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0540 registered file: ' + file);
  let before = text;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0540 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(friendGroupTalkHash(before), row.beforeSha256, '0540 restored file: ' + file);
  return before;
}
