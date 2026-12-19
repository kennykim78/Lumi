import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seatRoomRows, seatRoomHash, beforeSeatRoomCopy } from './0527-seat-room-copy.mjs';

test('0527 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(seatRoomRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeSeatRoomCopy(file, current);
    assert.equal(seatRoomHash(old), row.beforeSha256, file);
    assert.equal(beforeSeatRoomCopy(file, old), old);
    assert.throws(() => beforeSeatRoomCopy(file, current + ' '), /0527 registered/);
    assert.deepEqual(beforeSeatRoomCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeSeatRoomCopy('engine/board.js', 'untouched'), 'untouched');
});
