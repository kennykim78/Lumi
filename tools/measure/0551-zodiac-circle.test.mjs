import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLate1223 } from './0553-late-1223.mjs';
import { zodiacCircle, zodiacCircleHash, beforeZodiacCircle } from './0551-zodiac-circle.mjs';

const read = file => beforeLate1223(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0551 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(zodiacCircle.rows)) {
    const source = read(file), old = beforeZodiacCircle(file, source);
    assert.equal(zodiacCircleHash(source), after, file);
    assert.equal(zodiacCircleHash(old), before, file);
    assert.equal(beforeZodiacCircle(file, old), old, file);
    assert.notEqual(zodiacCircleHash(beforeZodiacCircle(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeZodiacCircle(file, edited), edited, file);
    assert.equal(beforeZodiacCircle(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeZodiacCircle('engine/seed.js', 'untouched'), 'untouched');
});
