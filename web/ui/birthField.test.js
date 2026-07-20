/**
 * birthField 공통 SSOT 단위 테스트 — 포맷·ISO 변환·적격 판정(결정론 asOf 주입).
 * 순수 함수만 대상(DOM·저장·엔진 미접촉).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  formatBirthDigits,
  digitsToISO,
  isEligibleBirth,
  isoToDisplay,
  ageOf,
  birthYearOptions,
  daysInMonth,
  isoToParts,
  partsToISO,
  clampDay,
  monthGrid,
  MIN_BIRTH_YEAR,
  DEFAULT_MIN_AGE,
  todayISO,
} from './birthField.js';

const ASOF = '2026-07-16'; // 고정 기준일

test('formatBirthDigits — 완전 8자리 점 삽입', () => {
  assert.equal(formatBirthDigits('19960908'), '1996.09.08');
});

test('formatBirthDigits — 부분 입력', () => {
  assert.equal(formatBirthDigits('1996'), '1996');
  assert.equal(formatBirthDigits('199609'), '1996.09');
  assert.equal(formatBirthDigits('19960'), '1996.0');
});

test('formatBirthDigits — 비숫자 혼입 제거(붙여넣기·기존 점)', () => {
  assert.equal(formatBirthDigits('1996.09.08'), '1996.09.08');
  assert.equal(formatBirthDigits('1996-09-08'), '1996.09.08');
  assert.equal(formatBirthDigits('a1b9c9d6'), '1996');
});

test('formatBirthDigits — 8자리 초과 절삭', () => {
  assert.equal(formatBirthDigits('199609081234'), '1996.09.08');
});

test('formatBirthDigits — 빈/널 안전', () => {
  assert.equal(formatBirthDigits(''), '');
  assert.equal(formatBirthDigits(null), '');
  assert.equal(formatBirthDigits(undefined), '');
});

test('digitsToISO — 완전/부분/빈', () => {
  assert.equal(digitsToISO('1996.09.08'), '1996-09-08');
  assert.equal(digitsToISO('19960908'), '1996-09-08');
  assert.equal(digitsToISO('1996.09'), ''); // 부분 → 빈
  assert.equal(digitsToISO(''), '');
  assert.equal(digitsToISO(null), '');
});

test('isoToDisplay — 변환/빈', () => {
  assert.equal(isoToDisplay('1996-09-08'), '1996.09.08');
  assert.equal(isoToDisplay(''), '');
  assert.equal(isoToDisplay(null), '');
});

test('isEligibleBirth — 정상 통과', () => {
  assert.equal(isEligibleBirth('1996-09-08', { asOf: ASOF }), true);
});

test('isEligibleBirth — 미래 거부', () => {
  assert.equal(isEligibleBirth('2030-01-01', { asOf: ASOF }), false);
});

test('isEligibleBirth — 만 9세 거부 / 만 10세 정확 통과(하한 10)', () => {
  // 2016-07-17 → 2026-07-16 에 아직 만 9세(생일 하루 전).
  assert.equal(isEligibleBirth('2016-07-17', { minAge: 10, asOf: ASOF }), false);
  // 2016-07-16 → 정확히 만 10세.
  assert.equal(ageOf('2016-07-16', ASOF), 10);
  assert.equal(isEligibleBirth('2016-07-16', { minAge: 10, asOf: ASOF }), true);
});

test('isEligibleBirth — 1899 연도 하한 거부', () => {
  assert.equal(isEligibleBirth('1899-12-31', { asOf: ASOF }), false);
});

test('isEligibleBirth — 실재 아닌 날짜(2월 30일) 거부', () => {
  assert.equal(isEligibleBirth('2000-02-30', { asOf: ASOF }), false);
});

test('isEligibleBirth — 형식 위반 거부', () => {
  assert.equal(isEligibleBirth('1996.09.08', { asOf: ASOF }), false);
  assert.equal(isEligibleBirth('', { asOf: ASOF }), false);
});

/* ── 피커 지원 순수 헬퍼(가산) ─────────────────────────────────── */

test('birthYearOptions — 기본 범위 Y-10..Y-80 내림차순 71개', () => {
  const ys = birthYearOptions(ASOF);
  assert.equal(ys.length, 71);
  assert.equal(ys[0], 2016);
  assert.equal(ys.at(-1), 1946);
  for (let i = 1; i < ys.length; i += 1) assert.ok(ys[i] < ys[i - 1], '내림차순 위반 @' + i);
});

test('birthYearOptions — MIN_BIRTH_YEAR clamp', () => {
  const ys = birthYearOptions('1970-01-01');
  assert.equal(ys[0], 1960);
  assert.equal(ys.at(-1), MIN_BIRTH_YEAR); // 1890 이 아니라 1900 으로 clamp
  assert.equal(ys.length, 61);
});

test('daysInMonth — 윤년 4/100/400 + 일반 월', () => {
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2023, 2), 28);
  assert.equal(daysInMonth(2000, 2), 29);
  assert.equal(daysInMonth(1900, 2), 28);
  assert.equal(daysInMonth(2026, 4), 30);
  assert.equal(daysInMonth(2026, 12), 31);
  assert.equal(daysInMonth(2026, 13), 0); // 범위 밖
});

test('isoToParts — 세 포맷 동일 결과 / 부분·빈·null → null', () => {
  const want = { y: 1996, m: 9, d: 8 };
  assert.deepEqual(isoToParts('1996-09-08'), want);
  assert.deepEqual(isoToParts('1996.09.08'), want);
  assert.deepEqual(isoToParts('19960908'), want);
  assert.equal(isoToParts('1996.09'), null);
  assert.equal(isoToParts(''), null);
  assert.equal(isoToParts(null), null);
  assert.equal(isoToParts(undefined), null);
});

test('partsToISO — zero-pad · 누락 → ""', () => {
  assert.equal(partsToISO({ y: 1996, m: 9, d: 8 }), '1996-09-08');
  assert.equal(partsToISO({ y: 2000, m: 12, d: 31 }), '2000-12-31');
  assert.equal(partsToISO({ y: 1996, m: 9 }), '');
  assert.equal(partsToISO({ y: 1996, m: 0, d: 8 }), '');
  assert.equal(partsToISO({}), '');
  assert.equal(partsToISO(null), '');
});

test('partsToISO — digitsToISO 와 왕복 일치', () => {
  assert.equal(partsToISO(isoToParts('1996.09.08')), digitsToISO('1996.09.08'));
  assert.equal(partsToISO(isoToParts('20000229')), digitsToISO('20000229'));
});

test('clampDay — 월 변경 보정', () => {
  assert.equal(clampDay(2024, 2, 31), 29);
  assert.equal(clampDay(2023, 2, 31), 28);
  assert.equal(clampDay(2026, 4, 31), 30);
  assert.equal(clampDay(2026, 1, 15), 15);
  assert.equal(clampDay(2026, 1, 0), 1);
});

test('monthGrid — 선행 null · 길이 7 배수 · non-null === daysInMonth', () => {
  const cells = monthGrid(2026, 7);
  // 2026-07-01 = 수요일(getDay 3) → 선행 공백 3
  assert.equal(new Date(2026, 6, 1).getDay(), 3);
  assert.equal(cells.slice(0, 3).every((c) => c === null), true);
  assert.equal(cells[3], 1);
  assert.equal(cells.length % 7, 0);
  assert.equal(cells.filter((c) => c !== null).length, daysInMonth(2026, 7));
  assert.deepEqual(monthGrid(2026, 13), []);
});

test('계약 락 — partsToISO(isoToParts(x)) === x', () => {
  for (const x of ['1996-09-08', '2000-02-29']) {
    assert.equal(partsToISO(isoToParts(x)), x);
  }
});

test('하위호환 락 — 기존 8 export 존재(제거 방지)', () => {
  assert.equal(MIN_BIRTH_YEAR, 1900);
  assert.equal(DEFAULT_MIN_AGE, 10);
  assert.equal(typeof todayISO, 'function');
  assert.equal(typeof ageOf, 'function');
  assert.equal(typeof formatBirthDigits, 'function');
  assert.equal(typeof digitsToISO, 'function');
  assert.equal(typeof isEligibleBirth, 'function');
  assert.equal(typeof isoToDisplay, 'function');
  assert.match(todayISO(), /^\d{4}-\d{2}-\d{2}$/);
});
