import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLanes1224 } from './0555-lanes-1224.mjs';
import { late1223,late1223Hash, beforeLate1223 } from './0553-late-1223.mjs';

const read = file => beforeLanes1224(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0555 is reversed first

test('0553 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(late1223.rows)) {
    const source = read(file), old = beforeLate1223(file, source);
    assert.equal(late1223Hash(source), after, file);
    assert.equal(late1223Hash(old), before, file);
    assert.equal(beforeLate1223(file, old), old, file);
    assert.notEqual(late1223Hash(beforeLate1223(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLate1223(file, edited), edited, file);
    assert.equal(beforeLate1223(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeLate1223('engine/seed.js', 'untouched'), 'untouched');
});
