import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { motionExtrasLayer, motionExtrasHash, beforeMotionExtras } from './0566-motion-extras.mjs';
import { beforeResultClass } from './0567-result-class.mjs';

const read = file => beforeResultClass(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0566 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(motionExtrasLayer.rows)) {
    const source = read(file), old = beforeMotionExtras(file, source);
    assert.equal(motionExtrasHash(source), after, file);
    assert.equal(motionExtrasHash(old), before, file);
    assert.equal(beforeMotionExtras(file, old), old, file);
    assert.notEqual(motionExtrasHash(beforeMotionExtras(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeMotionExtras(file, edited), edited, file);
    assert.equal(beforeMotionExtras(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeMotionExtras('engine/seed.js', 'untouched'), 'untouched');
});
