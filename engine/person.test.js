/**
 * engine/person unit tests — gap #2 (RawMember -> Person derivation contract).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { personFromRaw, peopleFromRaw, isPerson } from './person.js';

test('personFromRaw: fills zodiac + element from birth', () => {
  const p = personFromRaw({ id: 'u1', birth: '1999-03-15' });
  assert.equal(p.id, 'u1');
  assert.equal(p.zodiac, 3); // rabbit/cat — 띠는 **연지**라 축 이동과 무관하다(안 바뀐다)
  /* ★2026-09-05(`0180` 조건 2) — 옛 골든은 `'earth'`(1999=기 · **연간**)였다.
   *   기준축이 **일간**으로 옮겨져 이 날의 일간은 병(bing) = fire 다. */
  assert.equal(p.element, 'fire'); // day stem 병 (bing)
  assert.equal(p.birth, '1999-03-15');
});

test('personFromRaw: idempotent on an already-derived Person', () => {
  const p = personFromRaw({ id: 'u1', birth: '1999-03-15' });
  const again = personFromRaw(p);
  assert.deepEqual(again, p);
});

test('personFromRaw: keeps nickname when present', () => {
  const p = personFromRaw({ id: 'u2', nickname: 'Min', birth: '1990-01-01' });
  assert.equal(p.nickname, 'Min');
  // ★`0180` 축 이동 — 옛 골든 `'metal'`(1990=경 · 연간) → 일간 병(bing) = fire
  assert.equal(p.element, 'fire');
});

test('isPerson: distinguishes raw vs derived', () => {
  assert.equal(isPerson({ id: 'x', birth: '2000-01-01' }), false);
  assert.equal(isPerson(personFromRaw({ id: 'x', birth: '2000-01-01' })), true);
});

test('personFromRaw: passes through optional birthHour when present (P5 A3)', () => {
  const p = personFromRaw({ id: 'u3', birth: '1990-03-15', birthHour: 14 });
  assert.equal(p.birthHour, 14);
});

test('personFromRaw: no birthHour key when raw omits it (shape freeze)', () => {
  const p = personFromRaw({ id: 'u4', birth: '1990-03-15' });
  assert.equal('birthHour' in p, false);
});

test('personFromRaw: idempotent passthrough keeps birthHour on already-derived Person', () => {
  const derived = { id: 'u5', birth: '1990-03-15', zodiac: 6, element: 'metal', birthHour: 9 };
  assert.equal(personFromRaw(derived).birthHour, 9);
});

test('peopleFromRaw: maps a list', () => {
  const list = peopleFromRaw([
    { id: 'a', birth: '1999-03-15' },
    { id: 'b', birth: '1990-01-01' },
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[0].zodiac, 3);
  // ★`0180` 축 이동 — 옛 골든 `'metal'`(1990=경 · 연간) → 일간 병(bing) = fire
  assert.equal(list[1].element, 'fire');
});
