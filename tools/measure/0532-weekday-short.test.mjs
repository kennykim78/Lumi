import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeFirstChar } from './0533-first-char.mjs';
import { weekdayShortRows, weekdayShortHash, beforeWeekdayShort } from './0532-weekday-short.mjs';

test('0532 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(weekdayShortRows)) {
    const current = beforeFirstChar(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'), { ifCurrent: true });
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeWeekdayShort(file, current);
    assert.equal(weekdayShortHash(old), row.beforeSha256, file);
    assert.equal(beforeWeekdayShort(file, old), old);
    assert.throws(() => beforeWeekdayShort(file, current + ' '), /0532 registered/);
  }
  assert.equal(beforeWeekdayShort('engine/board.js', 'untouched'), 'untouched');
});

test('0532 short weekday keys: ko keeps the first letter of the full name, vi names all differ', () => {
  const load = (l) => JSON.parse(readFileSync(new URL('../../i18n/' + l + '.json', import.meta.url), 'utf8'));
  const ko = load('ko'), vi = load('vi');
  for (let i = 0; i < 7; i++) assert.equal(ko.birth.weekday[i], ko.home.weekdays[i].charAt(0));
  assert.equal(new Set(Object.values(vi.birth.weekday)).size, 7);
});
