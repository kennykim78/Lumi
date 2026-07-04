/**
 * LUMI — 궁합 (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v2 §3.3. 2인 궁합 + N:N 페어 점수.
 * pairSeed(정렬된 페어+ctx) → 대칭. score = 중앙편향 난수 + 오행 가중.
 *
 * @module engine/relationship
 * @typedef {import('./types').Person} Person
 * @typedef {import('./types').Relation} Relation
 * @typedef {import('./types').Pairwise} Pairwise
 * @typedef {import('./types').PairwiseReport} PairwiseReport
 * @typedef {import('./types').ReportSection} ReportSection
 * @typedef {import('./types').ReportSectionId} ReportSectionId
 * @typedef {import('./types').Band} Band
 */

import { pairSeed, rng } from './seed.js';
import { relation, REL_WEIGHT } from './element.js';
import { toBand, clamp } from './score.js';
import { personFromRaw } from './person.js';
import { fillTemplate } from './template.js';
import { relationAxisKeys } from './relationAxes.js';

// 하위호환 재-export: 기존 테스트/호출부가 relationship.js 에서 fillTemplate 을 import.
export { fillTemplate };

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
 * 리포트 섹션 id 순서(고정·구조 토큰). generateReport 는 항상 이 순서로 sections 반환.
 * @type {ReportSectionId[]}
 */
const REPORT_SECTIONS = ['summary', 'strengths', 'frictions', 'advice'];

/**
 * 한 섹션의 텍스트를 pack.report[id][band] 풀에서 시드로 픽 → fillTemplate.
 * band 풀이 비면 general 폴백. general 도 없으면 '' 반환.
 * @param {() => number} rand 시드 난수(섹션마다 순차 소비)
 * @param {object} report pack.report
 * @param {ReportSectionId} id 섹션 id
 * @param {Band} band 페어 band
 * @param {Person} a 정렬상 A
 * @param {Person} b 정렬상 B
 * @returns {string} 치환된 텍스트('' 폴백)
 */
function pickReportText(rand, report, id, band, a, b) {
  const bySection = (report && report[id]) || {};
  let pool = bySection[band];
  if (!Array.isArray(pool) || pool.length === 0) pool = bySection.general;
  if (!Array.isArray(pool) || pool.length === 0) return '';
  const tpl = pool[Math.floor(rand() * pool.length)];
  return fillTemplate(tpl, a, b);
}

/**
 * pack.report.reasons[axis][key] 심층 풀에서 시드로 한 라인을 뽑아 {A}{B} 치환.
 * 풀이 없거나 비면 '' (하위호환·크래시0). 무료 relation-axes 1줄과 별개인 유료 심층 풀.
 * @param {() => number} rand reasons 전용 독립 난수(축마다 순차 소비)
 * @param {object|null} reasons pack.report.reasons
 * @param {string} axis 축 키('zodiac'|'element'|'saju'|'star'|'tarot')
 * @param {string} key 그 축의 관계 키(하위 풀 키)
 * @param {Person} a 정렬상 A
 * @param {Person} b 정렬상 B
 * @returns {string} 치환된 라인('' 폴백)
 */
function pickReason(rand, reasons, axis, key, a, b) {
  const byAxis = (reasons && reasons[axis]) || null;
  const pool = byAxis && Array.isArray(byAxis[key]) ? byAxis[key] : null;
  if (!pool || pool.length === 0) return '';
  const tpl = pool[Math.floor(rand() * pool.length)];
  return fillTemplate(tpl, a, b);
}

/**
 * 2인 관계 리포트(유료 심화). 두 사람의 깊은 페어 분석.
 * 순수·로케일무관·결정론(정렬페어+ctx 시드 → 대칭). 텍스트 한글 0 — pack.report 에서만.
 * score/band 는 generatePairwise 산식 재사용(오행 산식 동결). 섹션은 pack.report 풀에서
 * 시드로 픽 후 fillTemplate({A}{B}). pack.report 없으면 sections 빈 배열(하위호환).
 *
 * @param {Person} a 한쪽 사람
 * @param {Person} b 다른쪽 사람
 * @param {string} [ctx='report'] 컨텍스트(roomId·date 또는 기본 'report')
 * @param {object} [pack] 로드된 content/{locale} 콘텐츠 팩(pack.report 사용)
 * @returns {PairwiseReport} 리포트 결과
 */
export function generateReport(a, b, ctx = 'report', pack) {
  // 산식 재사용(오행 동결): score/band/정렬순서를 generatePairwise 에서 그대로 취한다.
  const pw = generatePairwise(a, b, ctx, pack);
  const { a: first, b: second, score, band } = pw;

  const aToB = relation(first.element, second.element);
  const bToA = relation(second.element, first.element);

  const report = (pack && pack.report) || null;
  /** @type {ReportSection[]} */
  const sections = [];
  if (report) {
    // 섹션 텍스트 선택 전용 rng — generatePairwise 의 rng 소비와 독립(회귀 격리).
    const rand = rng(pairSeed(first.id, second.id, ctx));
    for (const id of REPORT_SECTIONS) {
      sections.push({ id, text: pickReportText(rand, report, id, band, first, second) });
    }
  }

  // ── R근거(reasons) 증축 — 순수 가산. 4섹션 로직·시드 무변경. ──────────
  // 축 키(zodiac·element·saju·star·tarot)는 relationAxisKeys 로 확정(pack·rng 無, DRY),
  // 텍스트는 pack.report.reasons 심층 풀에서 제3의 독립 스트림 'reportaxes:'+ctx 로 픽
  // → 4섹션(ctx)·relationAxes('relaxes:')·타로('reltarot:') 어느 것도 소비 안 함(회귀0).
  const reasonsPack = (report && report.reasons) || null;
  /** @type {import('./types').ReportReasonSection[]} */
  const reasons = [];
  if (reasonsPack) {
    const rand2 = rng(pairSeed(first.id, second.id, `reportaxes:${ctx}`));
    for (const k of relationAxisKeys(first, second, ctx)) {
      const entry = { axis: k.axis, key: k.key, text: pickReason(rand2, reasonsPack, k.axis, k.key, first, second) };
      if (k.axis === 'tarot') {
        entry.card = k.card;
        entry.reversed = k.reversed;
      }
      reasons.push(entry);
    }
  }

  return { score, band, element: { aToB, bToA }, sections, reasons };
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
