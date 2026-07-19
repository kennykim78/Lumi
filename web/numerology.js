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

import { lifePathNumber, nameNumbers, sagyeokTiers } from '../engine/numerology.js';
export { personalDayNumber } from '../engine/numerology.js';
import nameToDigitsKo, {
  supportsName as supportsNameKo,
  nameMode as nameModeKo,
  nameToStrokes as nameToStrokesKo,
  strokeGrids as strokeGridsKo,
} from '../locale/ko/nameMap.js';
import nameToDigitsVi, {
  supportsName as supportsNameVi,
  nameMode as nameModeVi,
} from '../locale/vi/nameMap.js';

/**
 * 정적 로케일 nameMap 레지스트리(localeText.js 정적 import 패턴).
 * 각 항목: { nameMode, supportsName, nameToDigits(pythagorean), nameToStrokes/strokeGrids(strokes) }.
 * ko=strokes(한글 획수→4격→81수리) · vi=pythagorean(라틴 영혼수·사명수). web 이 nameMode 로 분기.
 * @type {Record<string, {nameMode:string, supportsName:boolean, nameToDigits:(name:string)=>{all:number[],vowels:number[]}, nameToStrokes?:(name:string)=>number[], strokeGrids?:(strokes:number[])=>{won:number,hyeong:number,i:number,jeong:number}}>}
 */
const NAME_MAPS = {
  ko: {
    nameMode: nameModeKo,
    supportsName: supportsNameKo,
    nameToDigits: nameToDigitsKo,
    nameToStrokes: nameToStrokesKo,
    strokeGrids: strokeGridsKo,
  },
  vi: { nameMode: nameModeVi, supportsName: supportsNameVi, nameToDigits: nameToDigitsVi },
};

/**
 * 로케일의 이름 스킴을 돌려준다(web UI 분기용). 'strokes'(ko) | 'pythagorean'(vi/기타).
 * @param {string} locale 콘텐츠 로케일
 * @returns {string}
 */
export function nameSchemeOf(locale) {
  const map = NAME_MAPS[locale] || NAME_MAPS.ko;
  return map.nameMode || 'pythagorean';
}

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
  // 피타고라스(영혼수·사명수)는 pythagorean 로케일(vi)에서만. strokes(ko)는 computeSuri 경로.
  if (supportsName && map.nameMode === 'pythagorean' && name && String(name).trim()) {
    const { all, vowels } = map.nameToDigits(name);
    const nn = nameNumbers(all, vowels);
    if (nn) {
      result.expression = nn.expression;
      if (nn.soulUrge != null) result.soulUrge = nn.soulUrge;
    }
  }
  return result;
}

/**
 * 한글 성명 수리(4격) 계산 — strokes 로케일(ko) 전용.
 * 이름 문자열 → locale nameToStrokes(획수 배열) → strokeGrids(4격 raw 합·숫자) →
 * engine sagyeokTiers(81수리·길흉). ★ 이름 문자열은 locale 함수에만 전달, 엔진엔 grids(숫자)만.
 * ★ 불변 #1: 엔진(sagyeokTiers)은 숫자만 본다 · 불변 #3(PII): 이름은 로그·서버 미유출.
 * graceful: strokes 스킴 아님/이름 없음/비한글(빈 획수) → null.
 *
 * @param {string|null} name 이름 문자열(로컬 전용 PII)
 * @param {string} locale 콘텐츠 로케일
 * @returns {{won:{n:number,tier:string}, hyeong:{n:number,tier:string}, i:{n:number,tier:string}, jeong:{n:number,tier:string}}|null}
 */
export function computeSuri(name, locale) {
  const map = NAME_MAPS[locale] || NAME_MAPS.ko;
  if (map.nameMode !== 'strokes' || !map.nameToStrokes || !map.strokeGrids) return null;
  if (!name || !String(name).trim()) return null;
  const strokes = map.nameToStrokes(name); // 이름 문자열 → locale 함수(획수 배열)
  if (!Array.isArray(strokes) || strokes.length === 0) return null; // 비한글 등
  const grids = map.strokeGrids(strokes); // 획수 배열 → 4격 raw 합(숫자)
  // 총획(정격)이 0 = 유효 한글 획수 없음(비한글만) → 오표시(reduce81(0)=81 "좋아요") 방지·재프롬프트.
  if (!grids || !grids.jeong) return null;
  return sagyeokTiers(grids); // engine: 숫자만 진입
}

// 이름 로컬 저장/조회는 identity.js 로 위임(self 정보 한 곳). 편의 재수출.
export { setSelfName, getSelfName } from './identity.js';
