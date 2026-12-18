import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emptyRankRows, emptyRankHash, beforeEmptyRankCopy } from './0521-ko-empty-rank-copy.mjs';

test('0521 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(emptyRankRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeEmptyRankCopy(file, current);
    assert.equal(emptyRankHash(old), row.beforeSha256, file);
    assert.equal(beforeEmptyRankCopy(file, old), old);
    assert.throws(() => beforeEmptyRankCopy(file, current + ' '), /0521 registered/);
    assert.deepEqual(beforeEmptyRankCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeEmptyRankCopy('engine/board.js', 'untouched'), 'untouched');
});
