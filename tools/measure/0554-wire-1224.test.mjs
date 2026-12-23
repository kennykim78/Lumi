import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wire1224, wire1224Hash, beforeWire1224 } from './0554-wire-1224.mjs';
import { beforeLanes1224 } from './0555-lanes-1224.mjs';

const read = file => beforeLanes1224(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0555 and newer are reversed first

test('0554 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(wire1224.rows)) {
    const source = read(file), old = beforeWire1224(file, source);
    assert.equal(wire1224Hash(source), after, file);
    assert.equal(wire1224Hash(old), before, file);
    assert.equal(beforeWire1224(file, old), old, file);
    assert.notEqual(wire1224Hash(beforeWire1224(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeWire1224(file, edited), edited, file);
    assert.equal(beforeWire1224(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeWire1224('engine/seed.js', 'untouched'), 'untouched');
});
