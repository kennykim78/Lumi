/**
 * LUMI — 수비학 배선 glue (web glue · 빌드리스 ESM) ★ P6 N1/L2
 *
 * 두 계층을 배선한다(불변 #1 포팅 경계):
 *   (1) engine/numerology.js — 순수 숫자 계산(생명수·이름수 축약). 이름 문자열 미진입.
 *   (2) locale/{lang}/nameMap.js — 이름 문자열 → digit 배열(라틴/한글 매핑·모음 판정, 언어 종속).
 * web glue 는 nameMap[locale].nameToDigits(name) → nameNumbers(all, vowels) 순서로만 잇는다.
 * → 이름(PII)은 digit 배열로만 엔진에 진입(이름 문자열은 엔진·서버 미진입).
 *
 * 이름 로컬 저장/조회는 identity.js(setSelfName/getSelfName)에 산다 — self 정보 한 곳(불변 #3 PII).
 * 이 모듈은 계산 배선만: DOM 없음. localeText.js 정적 로케일 import 레지스트리 패턴 계승.
 *
 * @module web/numerology
 * @typedef {import('../engine/types').Numerology} Numerology
 */

import { lifePathNumber, nameNumbers } from '../engine/numerology.js';
import nameToDigitsKo, { supportsName as supportsNameKo } from '../locale/ko/nameMap.js';
import nameToDigitsVi, { supportsName as supportsNameVi } from '../locale/vi/nameMap.js';

/**
 * 정적 로케일 nameMap 레지스트리(localeText.js 정적 import 패턴).
 * 각 항목: { nameToDigits(name)→{all,vowels}, supportsName:boolean }.
 * @type {Record<string, {nameToDigits: (name:string)=>{all:number[],vowels:number[]}, supportsName: boolean}>}
 */
const NAME_MAPS = {
  ko: { nameToDigits: nameToDigitsKo, supportsName: supportsNameKo },
  vi: { nameToDigits: nameToDigitsVi, supportsName: supportsNameVi },
};

/**
 * 솔로 수비학 계산. 생명수(생일만·무마찰)는 항상, 이름수(영혼수·사명수)는
 * (a)이름이 있고 (b)해당 로케일이 supportsName 일 때만 채운다(KR=false → 생명수만).
 *
 * ★ 불변 #1: 이름 문자열은 nameMap 을 통해서만 digit 배열로 변환된다 — engine 은 배열만 본다.
 * ★ graceful: 이름 매핑이 빈 배열이면 nameNumbers → null → 이름수 미첨부(생명수는 유지).
 *
 * @param {string} birth 'YYYY-MM-DD'
 * @param {string|null} name 이름 문자열(없으면 null) · 로컬 전용 PII
 * @param {string} locale 콘텐츠 로케일('ko' | 'vi')
 * @returns {{lifePath:number, expression?:number, soulUrge?:number, supportsName:boolean}}
 */
export function computeNumerology(birth, name, locale) {
  const lifePath = lifePathNumber(birth);
  const map = NAME_MAPS[locale] || NAME_MAPS.ko;
  const supportsName = !!(map && map.supportsName);
  /** @type {{lifePath:number, expression?:number, soulUrge?:number, supportsName:boolean}} */
  const result = { lifePath, supportsName };
  if (supportsName && name && String(name).trim()) {
    const { all, vowels } = map.nameToDigits(name);
    const nn = nameNumbers(all, vowels);
    if (nn) {
      result.expression = nn.expression;
      if (nn.soulUrge != null) result.soulUrge = nn.soulUrge;
    }
  }
  return result;
}

// 이름 로컬 저장/조회는 identity.js 로 위임(self 정보 한 곳). 편의 재수출.
export { setSelfName, getSelfName } from './identity.js';
