import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { meetupsEmptyRows, meetupsEmptyHash, beforeMeetupsEmptyCopy } from './0523-ko-meetups-empty.mjs';

test('0523 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(meetupsEmptyRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeMeetupsEmptyCopy(file, current);
    assert.equal(meetupsEmptyHash(old), row.beforeSha256, file);
    assert.equal(beforeMeetupsEmptyCopy(file, old), old);
    assert.throws(() => beforeMeetupsEmptyCopy(file, current + ' '), /0523 registered/);
    assert.deepEqual(beforeMeetupsEmptyCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeMeetupsEmptyCopy('engine/board.js', 'untouched'), 'untouched');
});
