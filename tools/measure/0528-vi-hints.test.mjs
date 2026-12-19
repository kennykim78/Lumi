import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viHintsRows, viHintsHash, beforeViHintsCopy } from './0528-vi-hints.mjs';

test('0528 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(viHintsRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViHintsCopy(file, current);
    assert.equal(viHintsHash(old), row.beforeSha256, file);
    assert.equal(beforeViHintsCopy(file, old), old);
    assert.throws(() => beforeViHintsCopy(file, current + ' '), /0528 registered/);
    assert.deepEqual(beforeViHintsCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeViHintsCopy('engine/board.js', 'untouched'), 'untouched');
});
