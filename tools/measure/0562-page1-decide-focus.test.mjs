import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { page1Layer, page1Hash, beforePage1 } from './0562-page1-decide-focus.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0562 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(page1Layer.rows)) {
    const source = read(file), old = beforePage1(file, source);
    assert.equal(page1Hash(source), after, file);
    assert.equal(page1Hash(old), before, file);
    assert.equal(beforePage1(file, old), old, file);
    assert.notEqual(page1Hash(beforePage1(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforePage1(file, edited), edited, file);
    assert.equal(beforePage1(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforePage1('engine/seed.js', 'untouched'), 'untouched');
});
