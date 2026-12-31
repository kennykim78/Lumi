import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeVnScreens, vnScreensLayer } from './0601-vn-screens.mjs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0601 reverses the exact vn flag block, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(vnScreensLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = read(file);
    const old = beforeVnScreens(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeVnScreens(file, old), old, file);
    let restored = old;
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeVnScreens(file, edited), edited, file);
    assert.equal(beforeVnScreens(file, source + ' '), old + ' ', file);
    const value = JSON.parse(source);
    assert.deepEqual(beforeVnScreens(file, value), JSON.parse(old), file);
    assert.deepEqual(beforeVnScreens(file, { ...value, unrelated: 1 }), { ...JSON.parse(old), unrelated: 1 }, file);
  }
  assert.equal(beforeVnScreens('unrelated', 'untouched'), 'untouched');
});

test('only features change: age, calendar and rules stay vn', () => {
  const vn = JSON.parse(read('locale/vn/config.json'));
  assert.deepEqual([vn.timezone, vn.calendarDefault, vn.minAge], ['Asia/Ho_Chi_Minh', 'lunar', 16]);
  assert.deepEqual(vn.regFlags, { forceLoginBanned: true, skip5s: true, dataMinimization: true });
  assert.equal(vn.features.lunarCalendar, true);
  for (const key of ['premiumEnabled', 'spicyDefault', 'discoveryWhyEnabled', 'v2MeetCalendar', 'v2DatePaging']) assert.equal(vn.features[key], false, key);
  for (const key of ['v2GroupPair', 'v2SeasonTool', 'v2Yut']) assert.equal(key in vn.features, false, key);
});
