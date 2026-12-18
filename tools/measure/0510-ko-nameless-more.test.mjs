import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { namelessMoreRows, namelessMoreHash, beforeKoNamelessMore } from './0510-ko-nameless-more.mjs';

test('0510 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(namelessMoreRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeKoNamelessMore(file, current);
    assert.equal(namelessMoreHash(old), row.beforeSha256, file);
    assert.equal(beforeKoNamelessMore(file, old), old);
    assert.throws(() => beforeKoNamelessMore(file, current + ' '), /0510 registered/);
  }
  assert.equal(beforeKoNamelessMore('engine/board.js', 'untouched'), 'untouched');
});
