import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { corruptReadsRows, corruptReadsHash, beforeCorruptReads } from './0535-corrupt-storage-reads.mjs';

test('0535 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(corruptReadsRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeCorruptReads(file, current);
    assert.equal(corruptReadsHash(old), row.beforeSha256, file);
    assert.equal(beforeCorruptReads(file, old), old);
    assert.throws(() => beforeCorruptReads(file, current + ' '), /0535 registered/);
  }
  assert.equal(beforeCorruptReads('engine/board.js', 'untouched'), 'untouched');
});
