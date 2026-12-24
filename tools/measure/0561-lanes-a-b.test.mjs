import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lanesAbLayer, lanesAbHash, beforeLanesAb } from './0561-lanes-a-b.mjs';
import { beforePage1 } from './0562-page1-decide-focus.mjs';

const read = file => beforePage1(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0562 is reversed first.

test('0561 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(lanesAbLayer.rows)) {
    const source = read(file), old = beforeLanesAb(file, source);
    assert.equal(lanesAbHash(source), after, file);
    assert.equal(lanesAbHash(old), before, file);
    assert.equal(beforeLanesAb(file, old), old, file);
    assert.notEqual(lanesAbHash(beforeLanesAb(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLanesAb(file, edited), edited, file);
    assert.equal(beforeLanesAb(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeLanesAb('engine/seed.js', 'untouched'), 'untouched');
});
