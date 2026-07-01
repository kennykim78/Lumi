/**
 * LUMI — 궁합 (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v2 §3.3. 2인 궁합 + N:N 페어 점수.
 * pairSeed(정렬된 페어+ctx) → 대칭. score = 중앙편향 난수 + 오행 가중.
 *
 * @module engine/relationship
 * @typedef {import('./types').Person} Person
 * @typedef {import('./types').Relation} Relation
 * @typedef {import('./types').Pairwise} Pairwise
 */

import { pairSeed, rng } from './seed.js';
import { relation, REL_WEIGHT } from './element.js';
import { toBand, clamp } from './score.js';
import { personFromRaw } from './person.js';

/**
 * 케미 라인 선택. positive 기본. {A}{B} 치환은 호출자/보드가 수행하지 않고,
 * 2인 궁합 line 은 닉네임이 양쪽이므로 여기서 치환한다(템플릿 → 실제 라인).
 * @param {() => number} rand 시드 난수
 * @param {object} pack 콘텐츠 팩
 * @param {Person} a 정렬상 A
 * @param {Person} b 정렬상 B
 * @returns {string} 행동형 라인('' 폴백)
 */
function pickChemLine(rand, pack, a, b) {
  const all = (pack && pack.chemistry) || [];
  // 2인 궁합 라인은 bestMatch positive 톤을 기본 풀로 사용.
  let pool = all.filter((c) => c.tone === 'positive' && c.kind === 'bestMatch');
  if (pool.length === 0) pool = all.filter((c) => c.tone === 'positive');
  if (pool.length === 0) pool = all;
  if (pool.length === 0) return '';
  const tpl = pool[Math.floor(rand() * pool.length)].template;
  return fillTemplate(tpl, a, b);
}

/**
 * 템플릿 {A}{B} → 닉네임 치환. 닉네임 없으면 id.
 * @param {string} tpl 템플릿
 * @param {Person} a A
 * @param {Person} b B
 * @returns {string} 치환된 문자열
 */
export function fillTemplate(tpl, a, b) {
  const an = a.nickname || a.id;
  const bn = b.nickname || b.id;
  return String(tpl).split('{A}').join(an).split('{B}').join(bn);
}

/**
 * 2인 궁합을 생성. (a,b) 와 (b,a) 가 동일 결과(대칭).
 * @param {Person} a 한쪽 사람
 * @param {Person} b 다른쪽 사람
 * @param {string} ctx 컨텍스트(roomId 또는 date)
 * @param {object} [pack] 로드된 content/{locale} 콘텐츠 팩(line 선택용)
 * @returns {Pairwise} 궁합 결과
 */
export function generatePairwise(a, b, ctx, pack) {
  // 방어적: RawMember 가 들어와도 element/zodiac 파생.
  const pa = personFromRaw(a);
  const pb = personFromRaw(b);

  // 정렬로 대칭: 출력의 a/b 도 항상 같은 순서가 되도록 id 로 정렬.
  const [first, second] = [pa, pb].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));

  const seed = pairSeed(first.id, second.id, ctx);
  const rand = rng(seed);

  const rel = relation(first.element, second.element);

  // base: 중앙편향(두 난수 평균) 1~100, 거기에 오행 가중.
  const base = Math.round(((rand() + rand()) / 2) * 99) + 1;
  const score = clamp(base + REL_WEIGHT[rel]);
  const band = toBand(score);
  const line = pickChemLine(rand, pack, first, second);

  return {
    a: first,
    b: second,
    seed,
    score,
    elementRelation: rel,
    band,
    line,
  };
}

/**
 * N:N 헬퍼 — 멤버 전체의 고유 페어 궁합 목록.
 * @param {Person[]} people 사람 목록(2명 이상)
 * @param {string} ctx 컨텍스트(roomId 등)
 * @param {object} [pack] 콘텐츠 팩
 * @returns {Pairwise[]} 모든 (i<j) 페어 결과
 */
export function allPairs(people, ctx, pack) {
  const ppl = people.map(personFromRaw);
  /** @type {Pairwise[]} */
  const out = [];
  for (let i = 0; i < ppl.length; i++) {
    for (let j = i + 1; j < ppl.length; j++) {
      out.push(generatePairwise(ppl[i], ppl[j], ctx, pack));
    }
  }
  return out;
}
