import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lanes1224b, lanes1224bHash, beforeLanes1224b } from './0558-lane-results-1224.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0558 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(lanes1224b.rows)) {
    const source = read(file), old = beforeLanes1224b(file, source);
    assert.equal(lanes1224bHash(source), after, file);
    assert.equal(lanes1224bHash(old), before, file);
    assert.equal(beforeLanes1224b(file, old), old, file);
    assert.notEqual(lanes1224bHash(beforeLanes1224b(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLanes1224b(file, edited), edited, file);
    assert.equal(beforeLanes1224b(file, 'unrelated'), 'unrelated', file);
    if (file.endsWith('.json')) assert.deepEqual(beforeLanes1224b(file, JSON.parse(source)), JSON.parse(old), file);
  }
  assert.equal(beforeLanes1224b('engine/seed.js', 'untouched'), 'untouched');
});
