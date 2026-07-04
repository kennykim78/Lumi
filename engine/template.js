/**
 * Yeona — 템플릿 치환 (포터블 JS · 국가·로케일 무관)
 *
 * 콘텐츠 팩의 라인 템플릿 {A}{B} → 실제 닉네임 치환 seam. 순수·부수효과 0.
 * 중립 leaf 모듈: relationship.js·relationAxes.js 가 함께 import 해 순환을 끊는다
 * (P4 D5). 여기엔 한글·DOM·PHP·네트워크 0 — 구조 문자열만 치환한다.
 *
 * @module engine/template
 * @typedef {import('./types').Person} Person
 */

/**
 * 템플릿 {A}{B} → 닉네임 치환. 닉네임 없으면 id.
 * 조사쌍 마커(와/과·은/는 등)는 보존 — web localeText 가 해소한다.
 * @param {string} tpl 템플릿
 * @param {Person} a A(정렬상)
 * @param {Person} b B(정렬상)
 * @returns {string} 치환된 문자열
 */
export function fillTemplate(tpl, a, b) {
  const an = a.nickname || a.id;
  const bn = b.nickname || b.id;
  return String(tpl).split('{A}').join(an).split('{B}').join(bn);
}
