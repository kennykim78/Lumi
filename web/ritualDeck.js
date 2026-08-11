/**
 * **리추얼 덱 — 비복원 추출**(컴프 13a · DW-2R W3 · 2026-08-11 신설).
 *
 * ★왜 web/ 인가 — `engine/` 은 이 웨이브에서 diff 공백이 규율이고, **웹측 순수 픽은 선례가 있다**
 *   (V6-2 `dateTemp` 가 격리 salt `date:temp:` 로 웹에서 `hashSeed` 를 썼다).
 *   `engine/seed.js` 는 **import 만** 한다 — 기존 시드 계약에 한 글자도 안 닿는다.
 *
 * ★**비복원(셔플 후 앞 3장)이 사양인 이유** — 컴프 13a 캡션이
 *   **「셋 다 같은 뒷면이에요. 고른 순서만 오늘의 것이 돼요」** 라고 말한다.
 *   독립 salt 로 3번 뽑으면 **13.55%** 확률로 최소 2장이 같아지고(실측 35,040 person-day),
 *   그 날은 **어느 자리를 골라도 같은 카드** = **죽은 컨트롤**이며 캡션이 **문자 그대로 거짓**이 된다.
 *   Fisher-Yates 로 덱 전체를 섞고 앞 3장을 쓰면 **중복이 원리적으로 0** 이다.
 *
 * ⚠️ **이 모듈이 보는 것과 안 보는 것**:
 *   본다   `(birth, date)` 로 정해지는 **덱 순열**과 그 앞 `n` 장 · 자리 → 카드의 대응.
 *   안 본다 ① 카드의 **텍스트**(콘텐츠 팩 소관 — 여기는 **인덱스만**) ② 사용자가 무엇을 고를지
 *          ③ 하루 고정(`ritualStore` 소관) ④ 로케일.
 *
 * ★ 시드 격리 — `ritual:deck:` · `ritual:line:` 은 **신규 스트림**이다.
 *   `daily:`·`couple:`·`report*:`·`saju:`·`date:temp:` 어디와도 겹치지 않는다(유닛 잠금).
 */
import { hashSeed, rng } from '../engine/seed.js';

/** 자리 수(컴프 13a = 3장). */
export const DECK_PICKS = 3;

/**
 * **결정론 셔플** — Fisher-Yates. `rng` 를 `size-1` 회 소비한다(소비 횟수도 결정론).
 * @param {number} size 덱 크기
 * @param {() => number} rand 0..1 난수
 * @returns {number[]} 0..size-1 의 순열
 */
export function shuffleIndices(size, rand) {
  const a = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/**
 * 그날의 **후보 3장**(비복원). 자리 순서가 그대로 화면 좌→우다.
 * @param {string} birth 'YYYY-MM-DD'(없으면 anonId 등 호출부 폴백 문자열)
 * @param {string} date  'YYYY-MM-DD'
 * @param {number} deckSize 카드 종류 수(팩 길이)
 * @param {number} [picks=DECK_PICKS]
 * @returns {number[]} 길이 picks 의 **서로 다른** 카드 인덱스
 */
export function drawDeck(birth, date, deckSize, picks = DECK_PICKS) {
  if (!(deckSize > 0)) throw new Error('drawDeck: deckSize > 0 이어야 한다');
  if (picks > deckSize) throw new Error('drawDeck: picks 가 deckSize 보다 클 수 없다(비복원)');
  const rand = rng(hashSeed(`ritual:deck:${birth || ''}:${date || ''}`));
  return shuffleIndices(deckSize, rand).slice(0, picks);
}

/**
 * 고른 카드의 **관찰문 한 줄**. 자리(`slot`)까지 시드에 넣어 **같은 카드라도 자리가 다르면 다른 줄**이
 * 나오게 한다 — 자리가 결과에 닿는다는 캡션의 두 번째 층이다.
 * @returns {number} 0..lineCount-1
 */
export function drawLine(birth, date, cardId, slot, lineCount) {
  if (!(lineCount > 0)) throw new Error('drawLine: lineCount > 0 이어야 한다');
  const rand = rng(hashSeed(`ritual:line:${cardId}:${slot}:${birth || ''}:${date || ''}`));
  return Math.floor(rand() * lineCount);
}
