import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { beforeSeatTen, seatTenLayer } from './0587-seat10-ring.mjs';

const ROOT = new URL('../../', import.meta.url);

test('0587 reverses exactly to the committed source, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(seatTenLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL(file, ROOT), 'utf8').replaceAll('\r\n', '\n');
    const old = beforeSeatTen(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeSeatTen(file, old), old, file);
    assert.ok(!old.includes('wideSeatingRing'), file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeSeatTen(file, edited), edited, file);
    assert.equal(beforeSeatTen(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeSeatTen('unrelated', 'untouched'), 'untouched');
});

test('0587 leaves 2-7 and 11+ seats byte-identical', async () => {
  const load = (code) => import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const source = readFileSync(new URL('web/ui/charts.js', ROOT), 'utf8').replaceAll('\r\n', '\n');
  const now = await load(source);
  const old = await load(beforeSeatTen('web/ui/charts.js', source));
  for (const count of [0, 1, 2, 3, 5, 7, 8, 9, 10, 11, 12]) {
    const seats = Array.from({ length: count }, () => ({ label: '열두글자이름열두글자이름' }));
    const args = { seats, ariaLabel: 'seats', highlight: { seats: [0, 1] } };
    const same = count < 8 || count > 10;
    assert.equal(now.seatingRing(args) === old.seatingRing(args), same, String(count));
  }
});
