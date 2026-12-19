import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { threeNoticesRows, threeNoticesHash, beforeThreeNoticesCopy } from './0526-three-notices.mjs';

test('0526 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(threeNoticesRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeThreeNoticesCopy(file, current);
    assert.equal(threeNoticesHash(old), row.beforeSha256, file);
    assert.equal(beforeThreeNoticesCopy(file, old), old);
    assert.throws(() => beforeThreeNoticesCopy(file, current + ' '), /0526 registered/);
    assert.deepEqual(beforeThreeNoticesCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeThreeNoticesCopy('engine/board.js', 'untouched'), 'untouched');
});
