import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chat1224, chat1224Hash, beforeChat1224 } from './0557-chat-wire-1224.mjs';
import { beforeLanes1224b } from './0558-lane-results-1224.mjs';

const read = file => beforeLanes1224b(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0558 is reversed first

test('0557 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(chat1224.rows)) {
    const source = read(file), old = beforeChat1224(file, source);
    assert.equal(chat1224Hash(source), after, file);
    assert.equal(chat1224Hash(old), before, file);
    assert.equal(beforeChat1224(file, old), old, file);
    assert.notEqual(chat1224Hash(beforeChat1224(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeChat1224(file, edited), edited, file);
    assert.equal(beforeChat1224(file, 'unrelated'), 'unrelated', file);
    if (file.endsWith('.json')) assert.deepEqual(beforeChat1224(file, JSON.parse(source)), JSON.parse(old), file);
  }
  assert.equal(beforeChat1224('engine/seed.js', 'untouched'), 'untouched');
});
