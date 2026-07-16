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
