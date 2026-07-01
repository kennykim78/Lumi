/**
 * LUMI — locale/ko/particles.js 유닛테스트 (node --test)
 * 조사쌍 마커 해소: 받침 유무 · 비한글 폴백 · 다중 마커 · 스모크.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveParticles, hasJongseong } from './particles.js';

test('hasJongseong: 받침 있음/없음', () => {
  assert.equal(hasJongseong('훈'), true); // 받침 ㄴ
  assert.equal(hasJongseong('연'), true); // 받침 ㄴ
  assert.equal(hasJongseong('서'), false); // 받침 없음
  assert.equal(hasJongseong('수'), false); // 받침 없음
  assert.equal(hasJongseong('n'), false); // 영문
  assert.equal(hasJongseong('7'), false); // 숫자
});

test('(이)랑: 무받침 이름 "서연" → "서연이랑"? (앞 글자 연=받침O)', () => {
  // 마커 바로 앞 글자는 "연"(받침 O) → 이랑
  assert.equal(resolveParticles('서연(이)랑'), '서연이랑');
});

test('(이)랑: "서연" 뒤 무받침 글자면 랑', () => {
  assert.equal(resolveParticles('서(이)랑'), '서랑'); // 서=무받침
});

test('이/가: 받침 이름 "지훈" → "지훈이"', () => {
  assert.equal(resolveParticles('지훈이/가'), '지훈이');
});

test('이/가: 무받침 이름 "서연"의 마지막 "연"은 받침 → 이', () => {
  assert.equal(resolveParticles('서연이/가'), '서연이');
});

test('와/과: "민수"(수=무받침) → "민수와"', () => {
  assert.equal(resolveParticles('민수와/과'), '민수와');
});

test('와/과: "지훈"(훈=받침) → "지훈과"', () => {
  assert.equal(resolveParticles('지훈와/과'), '지훈과');
});

test('을/를: "철수"(수=무받침) → "철수를"', () => {
  assert.equal(resolveParticles('철수을/를'), '철수를');
});

test('을/를: 받침 → 을', () => {
  assert.equal(resolveParticles('지훈을/를'), '지훈을');
});

test('은/는: 받침 → 은, 무받침 → 는', () => {
  assert.equal(resolveParticles('지훈은/는'), '지훈은');
  assert.equal(resolveParticles('철수은/는'), '철수는');
});

test('(으)로: 받침 → 으로, 무받침 → 로', () => {
  assert.equal(resolveParticles('지훈(으)로'), '지훈으로');
  assert.equal(resolveParticles('철수(으)로'), '철수로');
});

test('영문 이름 "Kevin"+이/가 → 기본(무받침) 가', () => {
  assert.equal(resolveParticles('Kevin이/가'), 'Kevin가');
});

test('아/야 호격: 받침 → 아 (지훈아)', () => {
  assert.equal(resolveParticles('지훈아/야'), '지훈아');
});

test('아/야 호격: 무받침 → 야 (민수야)', () => {
  assert.equal(resolveParticles('민수아/야'), '민수야'); // 수=무받침
});

test('아/야 호격: 무받침 이름 "서연"의 마지막 "연"은 받침 → 아', () => {
  assert.equal(resolveParticles('서연아/야'), '서연아'); // 연=받침O
});

test('아/야 호격: 영문 이름 → 무받침 야', () => {
  assert.equal(resolveParticles('Kevin아/야'), 'Kevin야');
});

test('아/야 호격: 다른 마커와 한 문장에서 독립 해소', () => {
  assert.equal(resolveParticles('지훈아/야 서연(이)랑 가자'), '지훈아 서연이랑 가자');
});

test('다중 마커: 한 문장에 여러 조사쌍 독립 해소', () => {
  assert.equal(
    resolveParticles('서연(이)랑 지훈은/는 잘 맞아요'),
    '서연이랑 지훈은 잘 맞아요',
  );
});

test('마커 없으면 원문 그대로', () => {
  assert.equal(resolveParticles('오늘의 MVP는 지훈.'), '오늘의 MVP는 지훈.');
});

test('null/undefined 안전', () => {
  assert.equal(resolveParticles(null), null);
  assert.equal(resolveParticles(undefined), undefined);
});
