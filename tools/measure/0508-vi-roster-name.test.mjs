import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rosterNameRows, rosterNameHash, beforeViRosterName } from './0508-vi-roster-name.mjs';

test('0508 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(rosterNameRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViRosterName(file, current);
    assert.equal(rosterNameHash(old), row.beforeSha256, file);
    assert.equal(beforeViRosterName(file, old), old);
    assert.throws(() => beforeViRosterName(file, current + ' '), /0508 registered/);
  }
  assert.equal(beforeViRosterName('engine/board.js', 'untouched'), 'untouched');
});
