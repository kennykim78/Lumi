/**
 * LUMI — Person 파생 어댑터 (포터블 JS · 국가·로케일 무관) ★ gap #2 계약
 * lumi-plan-v2 §2. RawMember(와이어/PHP shape) → Person(zodiac·element 파생).
 *
 * 계약을 코드로 명시: generateBoard/generatePairwise 호출 전, 클라(web/RN)는
 * RawMember[] 를 personFromRaw 로 Person[] 으로 변환한다. board.js 는
 * room.members 가 RawMember 여도 내부에서 personFromRaw 를 방어적으로 적용한다.
 * 띠 라벨은 여기서 다루지 않는다(인덱스만 — country별 라벨은 locale/).
 *
 * @module engine/person
 * @typedef {import('./types').RawMember} RawMember
 * @typedef {import('./types').Person} Person
 */

import { zodiacIndex } from './zodiac.js';
import { elementOf } from './element.js';

/**
 * 이미 Person 인지(zodiac·element 파생 완료) 판별.
 * @param {Person | RawMember} m 멤버
 * @returns {boolean} zodiac·element 가 모두 채워졌으면 true
 */
export function isPerson(m) {
  return (
    m != null &&
    typeof m.zodiac === 'number' &&
    typeof m.element === 'string'
  );
}

/**
 * RawMember → Person. birth 에서 zodiacIndex·elementOf 를 파생해 채운다.
 * 이미 Person 이면(zodiac·element 보유) 그대로 반환(멱등).
 * country 무관 — 인덱스/오행은 국가 공통이고 라벨만 locale 이 가른다.
 * @param {RawMember | Person} raw 원시 멤버 또는 이미 파생된 Person
 * @returns {Person} zodiac·element 가 채워진 Person
 */
export function personFromRaw(raw) {
  if (isPerson(raw)) return /** @type {Person} */ (raw);
  return {
    id: raw.id,
    nickname: raw.nickname,
    birth: raw.birth,
    // 생시(선택)는 있을 때만 통과 — 없으면 키 부재(기존 shape 동결). 사주 4주 정밀화 전용.
    ...(raw.birthHour != null ? { birthHour: raw.birthHour } : {}),
    zodiac: zodiacIndex(raw.birth),
    element: elementOf(raw.birth),
  };
}

/**
 * RawMember[] → Person[]. 멤버 목록 전체를 방어적으로 변환.
 * @param {(RawMember | Person)[]} members 멤버 목록
 * @returns {Person[]} Person 목록
 */
export function peopleFromRaw(members) {
  return members.map(personFromRaw);
}
