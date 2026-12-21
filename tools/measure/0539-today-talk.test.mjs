import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { todayTalkRows, todayTalkHash, TALK_ADDED, beforeTodayTalk } from './0539-today-talk.mjs';
import { beforeFriendGroupTalk } from './0540-friend-group-talk.mjs';

const read = file => beforeFriendGroupTalk(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'), { ifCurrent: true });

test('0539 restores every registered file to its exact earlier bytes', () => {
  for (const [file, row] of Object.entries(todayTalkRows)) {
    const current = read(file), old = beforeTodayTalk(file, current, { ifCurrent: true });
    assert.equal(todayTalkHash(old), row.beforeSha256, file);
    assert.equal(beforeTodayTalk(file, old), old, file);
  }
  assert.equal(beforeTodayTalk('web/app.js', 'untouched'), 'untouched');
});

test('0539 rejects an unregistered edit and removes only the added copy tree', () => {
  assert.throws(() => beforeTodayTalk('web/flags.js', read('web/flags.js') + ' '), /0539 registered/);
  for (const [file, key] of Object.entries(TALK_ADDED)) {
    const parsed = JSON.parse(read(file)), restored = beforeTodayTalk(file, parsed);
    assert.ok(parsed[key], 'input is not mutated');
    assert.deepEqual({ ...restored, [key]: parsed[key] }, parsed);
  }
});
