import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { koAriaRows, koAriaHash, beforeKoAriaCopy } from './0529-ko-aria.mjs';

test('0529 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(koAriaRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeKoAriaCopy(file, current);
    assert.equal(koAriaHash(old), row.beforeSha256, file);
    assert.equal(beforeKoAriaCopy(file, old), old);
    assert.throws(() => beforeKoAriaCopy(file, current + ' '), /0529 registered/);
    assert.deepEqual(beforeKoAriaCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeKoAriaCopy('engine/board.js', 'untouched'), 'untouched');
});
