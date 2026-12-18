import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viNamelessRows, viNamelessHash, beforeViNameless } from './0511-vi-nameless.mjs';

test('0511 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(viNamelessRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViNameless(file, current);
    assert.equal(viNamelessHash(old), row.beforeSha256, file);
    assert.equal(beforeViNameless(file, old), old);
    assert.throws(() => beforeViNameless(file, current + ' '), /0511 registered/);
  }
  assert.equal(beforeViNameless('engine/board.js', 'untouched'), 'untouched');
});
