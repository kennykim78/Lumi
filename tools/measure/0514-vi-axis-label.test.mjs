import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axisLabelRows, axisLabelHash, beforeViAxisLabel } from './0514-vi-axis-label.mjs';

test('0514 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(axisLabelRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViAxisLabel(file, current);
    assert.equal(axisLabelHash(old), row.beforeSha256, file);
    assert.equal(beforeViAxisLabel(file, old), old);
    assert.throws(() => beforeViAxisLabel(file, current + ' '), /0514 registered/);
  }
  assert.equal(beforeViAxisLabel('engine/board.js', 'untouched'), 'untouched');
});
