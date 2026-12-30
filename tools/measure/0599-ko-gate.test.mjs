import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeKoGate, koGateLayer } from './0599-ko-gate.mjs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0599 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(koGateLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = read(file);
    const old = beforeKoGate(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeKoGate(file, old), old, file);
    let restored = old;
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeKoGate(file, edited), edited, file);
    assert.equal(beforeKoGate(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeKoGate('unrelated', 'untouched'), 'untouched');
});
