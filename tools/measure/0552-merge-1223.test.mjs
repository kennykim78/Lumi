import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLate1223 } from './0553-late-1223.mjs';
import { merge1223, merge1223Hash, beforeMerge1223 } from './0552-merge-1223.mjs';
import { beforeZodiacCircle } from './0551-zodiac-circle.mjs';

const read = file => beforeZodiacCircle(file, beforeLate1223(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'))); // 0551 is reversed first

test('0552 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(merge1223.rows)) {
    const source = read(file), old = beforeMerge1223(file, source);
    assert.equal(merge1223Hash(source), after, file);
    assert.equal(merge1223Hash(old), before, file);
    assert.equal(beforeMerge1223(file, old), old, file);
    assert.notEqual(merge1223Hash(beforeMerge1223(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeMerge1223(file, edited), edited, file);
    assert.equal(beforeMerge1223(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeMerge1223('engine/seed.js', 'untouched'), 'untouched');
});
