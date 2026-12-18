import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { datePrefillRows, datePrefillHash, beforeDatePrefill } from './0512-date-prefill.mjs';

test('0512 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(datePrefillRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeDatePrefill(file, current);
    assert.equal(datePrefillHash(old), row.beforeSha256, file);
    assert.equal(beforeDatePrefill(file, old), old);
    assert.throws(() => beforeDatePrefill(file, current + ' '), /0512 registered/);
  }
  assert.equal(beforeDatePrefill('engine/board.js', 'untouched'), 'untouched');
});
