import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstCharRows, firstCharHash, beforeFirstChar } from './0533-first-char.mjs';

test('0533 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(firstCharRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeFirstChar(file, current);
    assert.equal(firstCharHash(old), row.beforeSha256, file);
    assert.equal(beforeFirstChar(file, old), old);
    assert.throws(() => beforeFirstChar(file, current + ' '), /0533 registered/);
  }
  assert.equal(beforeFirstChar('engine/board.js', 'untouched'), 'untouched');
});
