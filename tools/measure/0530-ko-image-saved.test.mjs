import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { koImageSavedRows, koImageSavedHash, beforeKoImageSavedCopy } from './0530-ko-image-saved.mjs';

test('0530 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(koImageSavedRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeKoImageSavedCopy(file, current);
    assert.equal(koImageSavedHash(old), row.beforeSha256, file);
    assert.equal(beforeKoImageSavedCopy(file, old), old);
    assert.throws(() => beforeKoImageSavedCopy(file, current + ' '), /0530 registered/);
    assert.deepEqual(beforeKoImageSavedCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeKoImageSavedCopy('engine/board.js', 'untouched'), 'untouched');
});
