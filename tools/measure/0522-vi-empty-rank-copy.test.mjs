import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viEmptyRankRows, viEmptyRankHash, beforeViEmptyRankCopy } from './0522-vi-empty-rank-copy.mjs';

test('0522 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(viEmptyRankRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViEmptyRankCopy(file, current);
    assert.equal(viEmptyRankHash(old), row.beforeSha256, file);
    assert.equal(beforeViEmptyRankCopy(file, old), old);
    assert.throws(() => beforeViEmptyRankCopy(file, current + ' '), /0522 registered/);
    assert.deepEqual(beforeViEmptyRankCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeViEmptyRankCopy('engine/board.js', 'untouched'), 'untouched');
});
