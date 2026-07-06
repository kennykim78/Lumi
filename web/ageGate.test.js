/**
 * W6-1 연령 게이트 경계 회귀 가드 — ageFromBirth 만 나이 산술(법적 13+ 차단의 근거).
 * asOf 주입으로 오늘에 무관한 결정론 경계 검증(qa-verifier 지적: in-repo 경계 미검증 해소).
 * 순수 산술 — engine/·DOM·저장 미접촉.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ageFromBirth } from './app.js';

const ASOF = '2026-07-06'; // 고정 기준일

test('ageFromBirth — 생일 경계(만 13세 정확=13, 하루 전=12)', () => {
  // 2013-07-06 출생 → 2026-07-06 에 정확히 만 13세.
  assert.equal(ageFromBirth('2013-07-06', ASOF), 13, '생일 당일 = 만 13');
  // 2013-07-07 출생 → 아직 생일 전 → 만 12.
  assert.equal(ageFromBirth('2013-07-07', ASOF), 12, '생일 하루 전 = 만 12(차단 대상)');
  // 2013-08-06(12년 11개월) → 만 12.
  assert.equal(ageFromBirth('2013-08-06', ASOF), 12, '12년 11개월 = 만 12(차단)');
});

test('ageFromBirth — 월/일 미도래 시 -1 보정', () => {
  assert.equal(ageFromBirth('2000-12-31', ASOF), 25, '연말 출생·기준 7월 → 미도래 -1');
  assert.equal(ageFromBirth('2000-01-01', ASOF), 26, '연초 출생·기준 7월 → 도래');
  assert.equal(ageFromBirth('2000-07-06', ASOF), 26, '기준일 == 생일 → 도래(만 26)');
});

test('ageFromBirth — asOf 미지정 시 오늘 기준(호출부 계약 유지)', () => {
  // 결정론 불가(오늘 의존)라 값은 단정하지 않되, 숫자 반환·크래시 0 만 확인.
  const a = ageFromBirth('2000-01-01');
  assert.equal(typeof a, 'number');
  assert.ok(a >= 20 && a <= 60, '합리적 범위');
});
