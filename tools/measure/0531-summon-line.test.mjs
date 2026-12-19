import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { summonLineRows, summonLineHash, beforeSummonLineCopy } from './0531-summon-line.mjs';

test('0531 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(summonLineRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeSummonLineCopy(file, current);
    assert.equal(summonLineHash(old), row.beforeSha256, file);
    assert.equal(beforeSummonLineCopy(file, old), old);
    assert.throws(() => beforeSummonLineCopy(file, current + ' '), /0531 registered/);
    assert.deepEqual(beforeSummonLineCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeSummonLineCopy('engine/board.js', 'untouched'), 'untouched');
});
