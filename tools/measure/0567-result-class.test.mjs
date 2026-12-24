import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resultClassLayer, resultClassHash, beforeResultClass } from './0567-result-class.mjs';
import { beforeFocusClock } from './0568-focus-clock.mjs';

const read = file => beforeFocusClock(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0567 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(resultClassLayer.rows)) {
    const source = read(file), old = beforeResultClass(file, source);
    assert.equal(resultClassHash(source), after, file);
    assert.equal(resultClassHash(old), before, file);
    assert.equal(beforeResultClass(file, old), old, file);
    assert.notEqual(resultClassHash(beforeResultClass(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeResultClass(file, edited), edited, file);
    assert.equal(beforeResultClass(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeResultClass('engine/seed.js', 'untouched'), 'untouched');
});
