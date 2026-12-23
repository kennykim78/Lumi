import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLate1223 } from './0553-late-1223.mjs';
import { birthlessForm, birthlessFormHash, beforeBirthlessForm } from './0550-birthless-form.mjs';
import { beforeZodiacCircle } from './0551-zodiac-circle.mjs';
import { beforeMerge1223 } from './0552-merge-1223.mjs';

const read = file => beforeMerge1223(file, beforeZodiacCircle(file, beforeLate1223(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')))); // 0551, 0552 are reversed first

test('0550 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(birthlessForm.rows)) {
    const source = read(file), old = beforeBirthlessForm(file, source);
    assert.equal(birthlessFormHash(source), after, file);
    assert.equal(birthlessFormHash(old), before, file);
    assert.equal(beforeBirthlessForm(file, old), old, file);
    assert.notEqual(birthlessFormHash(beforeBirthlessForm(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeBirthlessForm(file, edited), edited, file);
    assert.equal(beforeBirthlessForm(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeBirthlessForm('engine/seed.js', 'untouched'), 'untouched');
});
