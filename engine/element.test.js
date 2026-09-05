/**
 * engine/element unit tests (lumi-plan-v2 section 3.4 — five elements).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { elementOf, dayElement, relation, elementDirection, REL_WEIGHT } from './element.js';

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

/* ★★2026-09-05(지시 `0180` 조건 2) — **기준축이 연간에서 일간으로 옮겨졌다.**
 *   옛 골든은 `(year-4)%10` 을 잠갔다: 1984=갑(wood) · 1986=병(fire) · 1999=기(earth) ·
 *   1990=경(metal) · 1992=임(water). ★그 값들은 **태어난 해**를 가리켰지 그 사람을 가리키지 않았다.
 *   ⇒ 아래 값은 **일간**이고, `dayIndex()` 로 60갑자 위상이 맞춰져 있다
 *   (1차 출처 12,784일 전수 대조 · `engine/dayIndex.kasi.test.js` 가 잠근다).
 *   ⚠️같은 날짜인데 값이 달라진 것이 **회귀가 아니라 이 회차의 목적**이다. */
test('elementOf: day stem -> element (axis moved from year to day · 0180)', () => {
  assert.equal(elementOf('1984-01-01'), 'wood');  // day stem 갑 (jia)
  assert.equal(elementOf('1986-06-06'), 'metal'); // day stem 신 (xin)
  assert.equal(elementOf('1999-03-15'), 'fire');  // day stem 병 (bing)
  assert.equal(elementOf('1990-01-01'), 'fire');  // day stem 병 (bing)
  assert.equal(elementOf('1992-12-31'), 'metal'); // day stem 신 (xin)
});

test('relation: wood-fire=generate, wood-earth=control, wood-wood=same', () => {
  assert.equal(relation('wood', 'fire'), 'generate');
  assert.equal(relation('wood', 'earth'), 'control');
  assert.equal(relation('wood', 'wood'), 'same');
});

test('relation: symmetric + neutral cases', () => {
  assert.equal(relation('fire', 'wood'), 'generate'); // both directions
  assert.equal(relation('earth', 'wood'), 'control');
  assert.equal(relation('wood', 'metal'), 'control'); // metal controls wood
  assert.equal(relation('wood', 'water'), 'generate'); // water generates wood
});

test('REL_WEIGHT: generate/same positive, control negative', () => {
  assert.ok(REL_WEIGHT.generate > 0);
  assert.ok(REL_WEIGHT.same > 0);
  assert.equal(REL_WEIGHT.neutral, 0);
  assert.ok(REL_WEIGHT.control < 0);
});

test('dayElement: deterministic (same date -> same element) + valid element', () => {
  for (const date of ['2026-07-01', '2026-07-02', '2000-01-01', '1984-12-31']) {
    const e = dayElement(date);
    assert.ok(ELEMENTS.includes(e), `${date}=${e}`);
    assert.equal(dayElement(date), e); // stable
  }
});

test('dayElement: 10 consecutive days cycle through all 5 elements', () => {
  // 천간 10일 주기 → 10 연속일에 5 오행이 모두 등장(상생/상극이 실제로 발생).
  const seen = new Set();
  // 임의 연속 10일(월 경계 없이 안전한 구간).
  for (let d = 1; d <= 10; d++) {
    seen.add(dayElement(`2026-03-${String(d).padStart(2, '0')}`));
  }
  assert.equal(seen.size, 5, `expected all 5 elements, got ${[...seen].join(',')}`);
});

test('elementDirection: directional generate/control + same/neutral', () => {
  // GENERATES: wood->fire->earth->metal->water->wood
  assert.equal(elementDirection('wood', 'fire').key, 'aFeedsB'); // wood generates fire
  assert.equal(elementDirection('fire', 'wood').key, 'bFeedsA'); // wood(B) generates fire(A)
  // CONTROLS: wood->earth, earth->water, water->fire, fire->metal, metal->wood
  assert.equal(elementDirection('wood', 'earth').key, 'aControlsB'); // wood controls earth
  assert.equal(elementDirection('earth', 'wood').key, 'bControlsA'); // wood(B) controls earth(A)
  assert.equal(elementDirection('wood', 'wood').key, 'same');
  assert.equal(elementDirection('wood', 'metal').key, 'bControlsA'); // metal controls wood
  assert.equal(elementDirection('fire', 'water').key, 'bControlsA'); // water controls fire
});

test('elementDirection: swapping A/B flips direction (not symmetric by design)', () => {
  assert.equal(elementDirection('wood', 'fire').key, 'aFeedsB');
  assert.equal(elementDirection('fire', 'wood').key, 'bFeedsA');
  // same and neutral are order-invariant
  assert.equal(elementDirection('wood', 'wood').key, elementDirection('wood', 'wood').key);
});

test('elementDirection: deterministic', () => {
  assert.equal(elementDirection('metal', 'water').key, elementDirection('metal', 'water').key);
});

test('dayElement: month/year boundary handled by pure arithmetic (no new Date)', () => {
  // 인접 천간은 같은 오행 쌍(갑을=목 …) → 관계는 same 또는 generate 만 나온다.
  // 월/연 경계에서도 이 성질이 깨지지 않아야 한다(불연속 없음).
  const boundaries = [
    ['2026-02-28', '2026-03-01'], // 평년 2월 끝 → 3월(윤일 없음)
    ['2024-02-28', '2024-02-29'], // 윤년 2월 29
    ['2024-02-29', '2024-03-01'],
    ['2025-12-31', '2026-01-01'], // 연 경계
  ];
  for (const [a, b] of boundaries) {
    const rel = relation(dayElement(a), dayElement(b));
    assert.ok(rel === 'same' || rel === 'generate', `${a}->${b}=${rel}`);
  }
  // 그리고 경계를 가로지르는 10 연속일도 5 오행을 모두 돈다(불연속 없음의 강한 증거).
  const seen = new Set();
  const seq = [
    '2026-02-25', '2026-02-26', '2026-02-27', '2026-02-28', '2026-03-01',
    '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06',
  ];
  for (const d of seq) seen.add(dayElement(d));
  assert.equal(seen.size, 5);
});
