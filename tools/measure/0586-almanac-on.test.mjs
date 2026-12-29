import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeAlmanacOn, almanacOnLayer } from './0586-almanac-on.mjs';

test('0586 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(almanacOnLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
    const old = beforeAlmanacOn(file, source);
    assert.notEqual(old, source, file);
    let restored = old;
    for (const [now, previous] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, 2, file);
      restored = restored.replace(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeAlmanacOn(file, edited), edited, file);
    assert.deepEqual(beforeAlmanacOn(file, JSON.parse(source)), JSON.parse(old), file);
  }
  assert.equal(beforeAlmanacOn('unrelated', 'untouched'), 'untouched');
});
