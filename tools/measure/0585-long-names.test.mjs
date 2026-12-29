import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeLongNames, longNamesLayer } from './0585-long-names.mjs';

test('0585 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(longNamesLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    const old = beforeLongNames(file, source);
    assert.notEqual(old, source, file);
    let restored = old;
    for (const [now, previous] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, 2, file);
      restored = restored.replace(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeLongNames(file, edited), edited, file);
  }
  assert.equal(beforeLongNames('unrelated', 'untouched'), 'untouched');
});
