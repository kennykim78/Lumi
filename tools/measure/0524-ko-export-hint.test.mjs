import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportHintRows, exportHintHash, beforeExportHintCopy } from './0524-ko-export-hint.mjs';

test('0524 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(exportHintRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeExportHintCopy(file, current);
    assert.equal(exportHintHash(old), row.beforeSha256, file);
    assert.equal(beforeExportHintCopy(file, old), old);
    assert.throws(() => beforeExportHintCopy(file, current + ' '), /0524 registered/);
    assert.deepEqual(beforeExportHintCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeExportHintCopy('engine/board.js', 'untouched'), 'untouched');
});
