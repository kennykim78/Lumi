import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toolMotionLayer, toolMotionHash, beforeToolMotion } from './0560-tool-motion.mjs';
import { beforeLanesAb } from './0561-lanes-a-b.mjs';

const read = file => beforeLanesAb(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0561 is reversed first.

test('0560 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(toolMotionLayer.rows)) {
    const source = read(file), old = beforeToolMotion(file, source);
    assert.equal(toolMotionHash(source), after, file);
    assert.equal(toolMotionHash(old), before, file);
    assert.equal(beforeToolMotion(file, old), old, file);
    assert.notEqual(toolMotionHash(beforeToolMotion(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeToolMotion(file, edited), edited, file);
    assert.equal(beforeToolMotion(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeToolMotion('engine/seed.js', 'untouched'), 'untouched');
});
