/**
 * LUMI — resolution 유닛 테스트 (node --test) ★ W4-2 입력 해상도 사다리
 *
 * 커버: resolutionOf(L1~L4 판정·마이그레이션 0 회귀) · levelRank · hasFullBirth/hasYearOnly.
 *   순수 함수라 스텁 불필요(엔진·DOM·저장 미접촉).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  resolutionOf,
  levelRank,
  hasFullBirth,
  hasYearOnly,
  LEVELS,
} from './resolution.js';

test('L1 — 이름/태그만(생일 없음) → 엔진 신호 0 레벨', () => {
  assert.equal(resolutionOf({ nickname: '민수' }), 'L1');
  assert.equal(resolutionOf({ nickname: '민수', tags: ['calm'] }), 'L1');
  assert.equal(resolutionOf({ birth: '' }), 'L1');
  assert.equal(resolutionOf({}), 'L1');
  assert.equal(resolutionOf(null), 'L1');
});

test('L2 — 연도만(YYYY) → 띠 케미만 해금', () => {
  assert.equal(resolutionOf({ birth: '1999' }), 'L2');
  assert.equal(resolutionOf({ nickname: '지훈', birth: '2001' }), 'L2');
});

test('L3 — 전체 생일(YYYY-MM-DD) → 5축 해금', () => {
  assert.equal(resolutionOf({ birth: '1990-05-05' }), 'L3');
});

test('L4 — 전체 생일 + 생시(number) → 사주 정밀', () => {
  assert.equal(resolutionOf({ birth: '1990-05-05', birthHour: 9 }), 'L4');
  // birthHour 가 숫자 아님(모름/미설정)이면 L3 유지.
  assert.equal(resolutionOf({ birth: '1990-05-05', birthHour: null }), 'L3');
  assert.equal(resolutionOf({ birth: '1990-05-05', birthHour: 'unknown' }), 'L3');
});

test('회귀 — 구버전 SavedPerson(birth YYYY-MM-DD) 는 마이그레이션 없이 L3 자동 판정', () => {
  // savedPeople 은 결과 부산물로 항상 전체 생일 저장 → 기존 레코드 전부 L3.
  const legacy = { id: 'p_x', nickname: '서연', birth: '1992-03-03', relation: 'friend' };
  assert.equal(resolutionOf(legacy), 'L3');
  assert.equal(levelRank(resolutionOf(legacy)), 3);
});

test('levelRank — 순서 1..4, 미상은 1', () => {
  assert.deepEqual(LEVELS.map(levelRank), [1, 2, 3, 4]);
  assert.equal(levelRank('nope'), 1);
});

test('hasFullBirth / hasYearOnly — 형식 판정', () => {
  assert.equal(hasFullBirth('1990-05-05'), true);
  assert.equal(hasFullBirth('1990'), false);
  assert.equal(hasFullBirth('1990-5-5'), false); // zero-pad 아님
  assert.equal(hasYearOnly('1990'), true);
  assert.equal(hasYearOnly('1990-05-05'), false);
  assert.equal(hasYearOnly('abcd'), false);
});
