import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lanes1224, lanes1224Hash, beforeLanes1224, beforeLoader1223 } from './0555-lanes-1224.mjs';
import { beforeWire1224 } from './0554-wire-1224.mjs';
import { beforeCopy1224 } from './0556-copy-mocks-1224.mjs';

const read = file => beforeCopy1224(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0556 is reversed first

test('0555 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(lanes1224.rows)) {
    const source = read(file), old = beforeLanes1224(file, source);
    assert.equal(lanes1224Hash(source), after, file);
    assert.equal(lanes1224Hash(old), before, file);
    assert.equal(beforeLanes1224(file, old), old, file);
    assert.notEqual(lanes1224Hash(beforeLanes1224(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLanes1224(file, edited), edited, file);
    assert.equal(beforeLanes1224(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeLanes1224('engine/seed.js', 'untouched'), 'untouched');
});

test('0555 gap: the loader state under 0554 goes back to what 0542 recorded', () => {
  for (const [file, { before, after, reverse }] of Object.entries(lanes1224.gap)) {
    const source = beforeWire1224(file, read(file)), old = beforeLoader1223(file, source);
    assert.equal(lanes1224Hash(source), after, file);
    assert.equal(lanes1224Hash(old), before, file);
    assert.notEqual(lanes1224Hash(beforeLoader1223(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLoader1223(file, edited), edited, file);
  }
});
