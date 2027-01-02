import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeKennyDecisions, kennyDecisionsLayer } from './0606-kenny-0102.mjs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0606 reverses the exact 01/02 decision lines and leaves unregistered edits alone', () => {
  for (const [file, row] of Object.entries(kennyDecisionsLayer.rows)) {
    const source = read(file);
    const restored = beforeKennyDecisions(file, source);
    assert.notEqual(restored, source, file);
    assert.equal(beforeKennyDecisions(file, restored), restored, file);
    for (const [now, , count] of row.reverse) {
      assert.equal(source.split(now).length, count + 1, file);
      assert.equal(restored.includes(now), false, file);
    }
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeKennyDecisions(file, edited), edited, file);
  }
  assert.equal(beforeKennyDecisions('unrelated', 'untouched'), 'untouched');
});
