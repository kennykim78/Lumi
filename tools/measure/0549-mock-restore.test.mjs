import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLate1223 } from './0553-late-1223.mjs';
import { mockRestore, mockRestoreHash, beforeMockRestore } from './0549-mock-restore.mjs';
import { beforeBirthlessForm } from './0550-birthless-form.mjs';
import { beforeZodiacCircle } from './0551-zodiac-circle.mjs';
import { beforeMerge1223 } from './0552-merge-1223.mjs';

const read = file => beforeBirthlessForm(file, beforeMerge1223(file, beforeZodiacCircle(file, beforeLate1223(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'))))); // 0551, 0552, 0550 are reversed first

test('0549 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(mockRestore.rows)) {
    const source = read(file), old = beforeMockRestore(file, source);
    assert.equal(mockRestoreHash(source), after, file);
    assert.equal(mockRestoreHash(old), before, file);
    assert.equal(beforeMockRestore(file, old), old, file);
    assert.notEqual(mockRestoreHash(beforeMockRestore(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeMockRestore(file, edited), edited, file);
    assert.equal(beforeMockRestore(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeMockRestore('engine/seed.js', 'untouched'), 'untouched');
});
