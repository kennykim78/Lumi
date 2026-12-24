import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { focusClockLayer, focusClockHash, beforeFocusClock } from './0568-focus-clock.mjs';
import { beforePlayAlmanac } from './0569-play-almanac.mjs';

const read = file => beforePlayAlmanac(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0568 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(focusClockLayer.rows)) {
    const source = read(file), old = beforeFocusClock(file, source);
    assert.equal(focusClockHash(source), after, file);
    assert.equal(focusClockHash(old), before, file);
    assert.equal(beforeFocusClock(file, old), old, file);
    assert.notEqual(focusClockHash(beforeFocusClock(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeFocusClock(file, edited), edited, file);
    assert.equal(beforeFocusClock(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeFocusClock('engine/seed.js', 'untouched'), 'untouched');
});
