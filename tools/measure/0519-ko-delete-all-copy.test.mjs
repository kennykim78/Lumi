import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deleteAllCopyRows, deleteAllCopyHash, beforeDeleteAllCopy } from './0519-ko-delete-all-copy.mjs';

test('0519 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(deleteAllCopyRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeDeleteAllCopy(file, current);
    assert.equal(deleteAllCopyHash(old), row.beforeSha256, file);
    assert.equal(beforeDeleteAllCopy(file, old), old);
    assert.throws(() => beforeDeleteAllCopy(file, current + ' '), /0519 registered/);
  }
  assert.equal(beforeDeleteAllCopy('engine/board.js', 'untouched'), 'untouched');
});
