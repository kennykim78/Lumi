import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roomCreateWrapRows, roomCreateWrapHash, beforeRoomCreateWrap } from './0534-room-create-wrap.mjs';

test('0534 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(roomCreateWrapRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeRoomCreateWrap(file, current);
    assert.equal(roomCreateWrapHash(old), row.beforeSha256, file);
    assert.equal(beforeRoomCreateWrap(file, old), old);
    assert.throws(() => beforeRoomCreateWrap(file, current + ' '), /0534 registered/);
  }
  assert.equal(beforeRoomCreateWrap('engine/board.js', 'untouched'), 'untouched');
});
