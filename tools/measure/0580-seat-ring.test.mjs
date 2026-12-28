import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeSeatRing, seatRingLayer } from './0580-seat-ring.mjs';

test('0580 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(seatRingLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.ok(!source.includes('\r'), file);
    const old = beforeSeatRing(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeSeatRing(file, old), old, file);
    let restored = old;
    for (const [now, previous] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, 2, file);
      restored = restored.replace(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeSeatRing(file, edited), edited, file);
    assert.equal(beforeSeatRing(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeSeatRing('unrelated', 'untouched'), 'untouched');
});
