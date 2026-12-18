import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { namelessRows, namelessHash, beforeKoNameless } from './0509-ko-nameless.mjs';

test('0509 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(namelessRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeKoNameless(file, current);
    assert.equal(namelessHash(old), row.beforeSha256, file);
    assert.equal(beforeKoNameless(file, old), old);
    assert.throws(() => beforeKoNameless(file, current + ' '), /0509 registered/);
  }
  assert.equal(beforeKoNameless('engine/board.js', 'untouched'), 'untouched');
});
