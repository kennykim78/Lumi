import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeSeatSeven, seatSevenLayer } from './0588-seat7-ring.mjs';

const ROOT = new URL('../../', import.meta.url);

test('0588 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(seatSevenLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL(file, ROOT), 'utf8').replaceAll('\r\n', '\n');
    const old = beforeSeatSeven(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeSeatSeven(file, old), old, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeSeatSeven(file, edited), edited, file);
    assert.equal(beforeSeatSeven(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeSeatSeven('unrelated', 'untouched'), 'untouched');
});

test('0588 changes 7 seats only', async () => {
  const load = (code) => import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const source = readFileSync(new URL('web/ui/charts.js', ROOT), 'utf8').replaceAll('\r\n', '\n');
  const now = await load(source);
  const old = await load(beforeSeatSeven('web/ui/charts.js', source));
  for (const count of [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const seats = Array.from({ length: count }, () => ({ label: '민수' }));
    const args = { seats, ariaLabel: 'seats', highlight: { seats: [0, 1] } };
    assert.equal(now.seatingRing(args) === old.seatingRing(args), count !== 7, String(count));
  }
});
