import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { friendGroupTalkHash, friendGroupTalkRows, FRIEND_GROUP_TALK_ADDED, beforeFriendGroupTalk } from './0540-friend-group-talk.mjs';
import { beforeGroupPair } from './0542-group-pair.mjs';
const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0540 restores all registered files exactly and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(friendGroupTalkRows)) {
    const source = read(file), previous = beforeFriendGroupTalk(file, source);
    assert.equal(friendGroupTalkHash(previous), row.beforeSha256, file);
    assert.equal(beforeFriendGroupTalk(file, previous), previous);
    assert.throws(() => beforeFriendGroupTalk(file, source + ' '), /0540 registered/);
  }
  assert.equal(beforeFriendGroupTalk('engine/score.js', 'untouched'), 'untouched');
});
test('0540 removes only its added i18n subtree without mutation', () => {
  for (const [file, keys] of Object.entries(FRIEND_GROUP_TALK_ADDED)) {
    const current = JSON.parse(read(file)), previous = beforeFriendGroupTalk(file, current);
    const older = beforeGroupPair(file, current); // the later layer also drops friend-talk words added after it
    assert.deepEqual({ ...previous, ...Object.fromEntries(keys.map(key => [key, older[key]])) }, older);
    assert.deepEqual(previous, JSON.parse(beforeFriendGroupTalk(file, read(file))));
  }
});
