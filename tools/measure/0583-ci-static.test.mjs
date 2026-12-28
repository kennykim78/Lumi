import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeCiStatic, ciStaticLayer } from './0583-ci-static.mjs';

test('0583 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(ciStaticLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.ok(!source.includes('\r'), file);
    const old = beforeCiStatic(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeCiStatic(file, old), old, file);
    let restored = old;
    for (const [now, previous] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, 2, file);
      restored = restored.replace(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeCiStatic(file, edited), edited, file);
    assert.equal(beforeCiStatic(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeCiStatic('unrelated', 'untouched'), 'untouched');
});
