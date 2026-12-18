import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pairWrapRows, pairWrapHash, beforePairWrap } from './0518-history-pair-wrap.mjs';

test('0518 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(pairWrapRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforePairWrap(file, current);
    assert.equal(pairWrapHash(old), row.beforeSha256, file);
    assert.equal(beforePairWrap(file, old), old);
    assert.throws(() => beforePairWrap(file, current + ' '), /0518 registered/);
  }
  assert.equal(beforePairWrap('engine/board.js', 'untouched'), 'untouched');
});
