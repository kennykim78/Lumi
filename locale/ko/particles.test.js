/**
 * LUMI — locale/ko/particles.js 유닛테스트 (node --test)
 * 조사쌍 마커 해소: 받침 유무 · 비한글 폴백 · 다중 마커 · 스모크.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveParticles, hasJongseong, fillSelfSlot, SELF_SLOT } from './particles.js';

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

test('(으)로: ㄹ 받침은 「로」 (서울로 · 하늘로) · 다른 마커는 ㄹ 도 받침 있음', () => {
  assert.equal(resolveParticles('서울(으)로'), '서울로');
  assert.equal(resolveParticles('하늘(으)로'), '하늘로');
  assert.equal(resolveParticles('하늘은/는 하늘이/가 하늘을/를 하늘와/과'), '하늘은 하늘이 하늘을 하늘과');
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

/* ── W2-4 행동 카드 멘트 조사 패턴 ────────────────────────────────
 * ActionMentCard 가 {A}→표시명 치환 후 resolveParticles 로 조사를 해소한다.
 * scenario.json ment 셀이 실제로 쓰는 마커((이)랑·와/과) × 받침 유/무 이름 케이스. */
const fillName = (tpl, name) => tpl.replace(/\{(?:A|NAME)\}/g, name);
const ment = (tpl, name) => resolveParticles(fillName(tpl, name));

test('행동 카드 (이)랑: 무받침 이름 "민수" → "민수랑"', () => {
  assert.equal(ment('{A}(이)랑 오늘 커피 한잔 어때?', '민수'), '민수랑 오늘 커피 한잔 어때?');
});

test('행동 카드 (이)랑: 받침 이름 "지훈" → "지훈이랑"', () => {
  assert.equal(ment('{A}(이)랑 이번 주말에 뭐 할래?', '지훈'), '지훈이랑 이번 주말에 뭐 할래?');
});

test('행동 카드 와/과: 무받침 이름 "민수" → "민수와"', () => {
  assert.equal(ment('{A}와/과 조만간 얼굴 한번 보자', '민수'), '민수와 조만간 얼굴 한번 보자');
});

test('행동 카드 와/과: 받침 이름 "지훈" → "지훈과"', () => {
  assert.equal(ment('{A}와/과 오늘 안에 결론 냅시다', '지훈'), '지훈과 오늘 안에 결론 냅시다');
});

test('행동 카드 와/과: 받침 이름 "서연"(연=받침) → "서연과"', () => {
  assert.equal(ment('{A}와/과 맛집 발견했는데 같이 가자', '서연'), '서연과 맛집 발견했는데 같이 가자');
});

test('행동 카드 {NAME} 슬롯도 치환·해소', () => {
  assert.equal(ment('{NAME}(이)랑 우선순위부터 같이 정합시다', '민수'), '민수랑 우선순위부터 같이 정합시다');
});

test('행동 카드 영문 표시명 "Kevin" + (이)랑 → 무받침 "Kevin랑"', () => {
  assert.equal(ment('{A}(이)랑 오늘 커피 한잔 어때?', 'Kevin'), 'Kevin랑 오늘 커피 한잔 어때?');
});

test('마커 없으면 원문 그대로', () => {
  assert.equal(resolveParticles('오늘의 MVP는 지훈.'), '오늘의 MVP는 지훈.');
});

test('null/undefined 안전', () => {
  assert.equal(resolveParticles(null), null);
  assert.equal(resolveParticles(undefined), undefined);
});

test('이름 글자는 대명사로 바꾸지 않는다 — 「김 나」「2나」「J.나」「나」', () => {
  for (const name of ['김 나', '2나', 'J.나', '나', '유나', 'Ana나']) {
    assert.equal(resolveParticles(`${name}이/가 웃어요`), `${name}가 웃어요`);
  }
  assert.equal(resolveParticles('나은/는 나와/과 나의'), '나는 나와 나의');
});

test('코드가 준 대명사 자리(SELF_SLOT)만 「내가」', () => {
  assert.equal(resolveParticles(fillSelfSlot(`${SELF_SLOT}이/가 먼저, 나이/가 다음`, '나')), '내가 먼저, 나가 다음');
  assert.equal(resolveParticles(fillSelfSlot(`${SELF_SLOT}은/는 ${SELF_SLOT}이/가`, '나')), '나는 내가');
  // 저장한 이름이 있으면 그 이름 그대로.
  assert.equal(resolveParticles(fillSelfSlot(`${SELF_SLOT}이/가`, '지훈')), '지훈이');
});
