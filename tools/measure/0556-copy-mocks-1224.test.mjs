import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copy1224, copy1224Hash, beforeCopy1224 } from './0556-copy-mocks-1224.mjs';
import { beforeChat1224 } from './0557-chat-wire-1224.mjs';

const read = file => beforeChat1224(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0557 is reversed first

test('0556 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(copy1224.rows)) {
    const source = read(file), old = beforeCopy1224(file, source);
    assert.equal(copy1224Hash(source), after, file);
    assert.equal(copy1224Hash(old), before, file);
    assert.equal(beforeCopy1224(file, old), old, file);
    assert.notEqual(copy1224Hash(beforeCopy1224(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeCopy1224(file, edited), edited, file);
    assert.equal(beforeCopy1224(file, 'unrelated'), 'unrelated', file);
    assert.deepEqual(beforeCopy1224(file, JSON.parse(source)), JSON.parse(old), file);
  }
  assert.equal(beforeCopy1224('engine/seed.js', 'untouched'), 'untouched');
});
