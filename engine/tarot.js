/**
 * Yeona — 타로 오늘의 카드 (포터블 JS · 국가·로케일 무관) ★ M4
 *
 * 결정론 draw: 생일+날짜 시드 → 메이저 아르카나 22장 중 1장 + 정/역방향.
 * 하루 고정(같은 생일·같은 날 = 같은 카드). 카드명·의미는 content/{locale}/tarot.json.
 * 순수·결정론(hashSeed 만; Math.random·Date 금지).
 *
 * @module engine/tarot
 */
import { hashSeed, pairSeed } from './seed.js';

/** 메이저 아르카나 22장 키(0 fool ~ 21 world · 구조 토큰). */
export const MAJOR_ARCANA = [
  'fool', 'magician', 'high_priestess', 'empress', 'emperor', 'hierophant',
  'lovers', 'chariot', 'strength', 'hermit', 'wheel', 'justice',
  'hanged_man', 'death', 'temperance', 'devil', 'tower', 'star',
  'moon', 'sun', 'judgement', 'world',
];

/**
 * 오늘의 타로 한 장(결정론). 생일+날짜로 카드·방향 결정.
 * @param {string} birth 'YYYY-MM-DD'
 * @param {string} date  'YYYY-MM-DD'
 * @returns {{card:string, reversed:boolean}}
 */
export function drawTarot(birth, date) {
  const seed = hashSeed(`tarot:${birth}:${date}`);
  const idx = seed % MAJOR_ARCANA.length;
  const reversed = ((seed >>> 8) & 1) === 1;
  return { card: MAJOR_ARCANA[idx], reversed };
}

/**
 * 관계 타로 한 장(R5). 두 사람 id + ctx → 카드·방향(정렬 대칭·결정론).
 * pairSeed(정렬페어, 'reltarot:'+ctx) 로 기존 데일리 타로/궁합 시드와 스트림 분리.
 * 카드·방향 도출 로직은 drawTarot 와 동일(인덱스=seed%22, reversed=(seed>>>8)&1).
 * @param {string} aId 한쪽 id
 * @param {string} bId 다른쪽 id
 * @param {string} ctx 컨텍스트(roomId·date 또는 'reltarot')
 * @returns {{card:string, reversed:boolean}}
 */
export function drawPairTarot(aId, bId, ctx) {
  const seed = pairSeed(aId, bId, `reltarot:${ctx}`);
  const idx = seed % MAJOR_ARCANA.length;
  const reversed = ((seed >>> 8) & 1) === 1;
  return { card: MAJOR_ARCANA[idx], reversed };
}
