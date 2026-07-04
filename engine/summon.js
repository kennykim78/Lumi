/**
 * Yeona — 소환(최고 케미 유형) (포터블 JS · 국가·로케일 무관) ★ P3
 *
 * 저장된 사람 없이 한 사람만으로 "최고 케미 유형"을 순수·결정론으로 산출한다.
 * 소환 카드·2인 소프트잠금의 반쪽 결과가 이 값을 소비한다.
 * 순수·결정론(rng 미소비) · 텍스트·한글·DOM·PHP·네트워크·저장 0 — 인덱스/키만 반환.
 * 라벨(띠 KR 토끼/VN 고양이 · 원소)은 locale/{country}·i18n 이 소유(불변 #1·#2).
 *
 * 규칙(결정론 단일값):
 *   띠   = 육합(六合) 파트너 — 각 띠당 정확히 1개(유일·대칭). yukhapPartner 조회.
 *   원소 = 나를 생(生)해주는 오행 — GENERATES 역방향 유일값. elementFeeder 조회.
 *
 * @module engine/summon
 * @typedef {import('./types').Person} Person
 * @typedef {import('./types').Element} Element
 * @typedef {import('./types').SummonType} SummonType
 */

import { yukhapPartner } from './zodiacHarmony.js';
import { elementFeeder } from './element.js';

/**
 * 한 사람의 "최고 케미 유형"(띠·원소)을 순수·결정론으로 산출.
 * 같은 사람(zodiac·element) → 항상 같은 유형(rng 미소비).
 * @param {Person} person 대상(zodiac 인덱스·element 보유)
 * @returns {SummonType} { zodiac:number(0~11), element:Element } — 인덱스/키만
 */
export function bestChemistryType(person) {
  return {
    zodiac: yukhapPartner(person.zodiac),
    element: elementFeeder(person.element),
  };
}
