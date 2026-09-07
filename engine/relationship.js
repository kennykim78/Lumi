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

import { pairSeed, rng, withSituation } from './seed.js';
import { relation, REL_WEIGHT, elementDirection, dayNumber } from './element.js';
import { toBand, clamp } from './score.js';
import { personFromRaw } from './person.js';
import { fillTemplate } from './template.js';
import { relationAxisKeys } from './relationAxes.js';
import { pickConditional } from './composer.js';
import { sajuProfile, hourElement } from './saju.js';
import { lifePathNumber } from './numerology.js';
import { starSign } from './starsign.js';

// 하위호환 재-export: 기존 테스트/호출부가 relationship.js 에서 fillTemplate 을 import.
export { fillTemplate };

/**
 * ★★**2인 궁합이 쓸 수 있는 라인 id** — `0200` 조건 1(감독 판정 §1-②).
 *
 * ⚠️★**왜 id 목록인가.** 이 자리는 「팔고 있는 화면의 헌법 제4조 위반」이다 —
 *   `kind='bestMatch'` 는 **보드에서 「오늘 1등 짝」을 뽑으라고** 쓴 문장인데
 *   `generatePairwise`(2인)가 같은 풀을 썼다. 2인 화면에는 **비교할 집단이 없으므로**
 *   「오늘 제일 잘 맞는 짝」·「케미 1등」·「이 모임에서 가장」은 **참이 아닌 판단**이다.
 *   ⇒ 축(`kind`·`tone`)으로는 못 가른다(같은 `kind` 안에서 갈린다) · 문구로도 못 가른다
 *     (엔진에 한글 리터럴 금지 · 불변 #1) · 콘텐츠에 새 축을 넣는 것은 이 회차 금지(`content/` 0).
 *   ⇒ 남는 길이 **id 목록**이고, 그 목록이 무엇인지 여기 적어 둔다.
 *
 * 실측 근거: `tools/measure/0198-chemline-map.mjs`(문장 전수 · `0199 §4`) —
 *   16 중 **9 가 최상급·순위 선언**(ⓒ) · **7 이 쌍 묘사**(ⓑ). 아래가 그 7 이다.
 * ⚠️7 은 09장 네 슬롯을 채우기엔 **모자란다** — 그러나 **틀린 9 를 계속 보여 주는 것보다 맞는 7 이 낫다**(감독 판정).
 *   수리 후보 5(최상급 구절만 빼면 ⓑ)는 `0202` 감독 문구 회차에서 돌아온다.
 * ⚠️**vi 도 확인했다**(읽기만): vi 팩엔 01~09 만 있고, 그중 제외되는 01·02·04 가 각각
 *   `Cặp hợp nhất`·`số 1`·`Cặp vàng` — **ko 와 같은 최상급**이다. ⇒ 이 목록이 vi 에서도 맞다(풀은 4 개).
 * ⛔이 목록을 **늘릴 때는 최상급 여부를 자로 먼저 재라**(`0198-chemline-map.mjs`).
 * @type {readonly string[]}
 */
export const PAIR_LINE_IDS = Object.freeze([
  'c_bestMatch_pos_03', 'c_bestMatch_pos_05', 'c_bestMatch_pos_08', 'c_bestMatch_pos_09',
  'c_bestMatch_pos_11', 'c_bestMatch_pos_13', 'c_bestMatch_pos_15',
]);

/**
 * 케미 라인 선택. ★2인 경로 전용 — 보드는 이 함수를 **안 쓴다**(`engine/board.js` 가 따로 고른다).
 * {A}{B} 치환은 호출자/보드가 수행하지 않고,
 * 2인 궁합 line 은 닉네임이 양쪽이므로 여기서 치환한다(템플릿 → 실제 라인).
 * @param {() => number} rand 시드 난수
 * @param {object} pack 콘텐츠 팩
 * @param {Person} a 정렬상 A
 * @param {Person} b 정렬상 B
 * @returns {string} 행동형 라인('' 폴백)
 */
function pickChemLine(rand, pack, a, b) {
  const all = (pack && pack.chemistry) || [];
  /* ★2인 경로 전용 풀 — `kind==='bestMatch'` 를 **떼었다**(`0200` 조건 1 · 아래 상수 참조).
   * ⛔`bestMatch` 로 폴백하지 않는다 — 폴백이 곧 결함의 재도입이다.
   *   풀이 비면 라인 **없음**(''): 「모르면 안 낸다」가 틀린 문장보다 낫다(제3·4조). */
  const pool = all.filter((c) => PAIR_LINE_IDS.includes(c.id));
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
 * @param {import('./types').Situation} [situation] (optional) 상황 축 — 부재 시 레거시 시드 동결.
 *   명명 상황이면 pairSeed ctx 에 `:sit:<situation>` salt(withSituation) → 점수/라인 완전 분기.
 *   정렬 대칭은 id 정렬로 유지(salt 는 ctx 에만 붙음).
 * @returns {Pairwise} 궁합 결과
 */
export function generatePairwise(a, b, ctx, pack, situation) {
  // 방어적: RawMember 가 들어와도 element/zodiac 파생.
  const pa = personFromRaw(a);
  const pb = personFromRaw(b);

  // 정렬로 대칭: 출력의 a/b 도 항상 같은 순서가 되도록 id 로 정렬.
  const [first, second] = [pa, pb].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));

  // situation 부재 → withSituation 이 ctx 그대로 반환 → 시드 바이트 동일(freeze).
  const seed = pairSeed(first.id, second.id, withSituation(ctx, situation));
  const rand = rng(seed);

  const rel = relation(first.element, second.element);

  // base: 중앙편향(두 난수 평균) 1~100, 거기에 오행 가중.
  const base = Math.round(((rand() + rand()) / 2) * 99) + 1;
  const score = clamp(base + REL_WEIGHT[rel]);
  const band = toBand(score);
  const line = pickChemLine(rand, pack, first, second);

  /** @type {Pairwise} */
  const result = {
    a: first,
    b: second,
    seed,
    score,
    elementRelation: rel,
    band,
    line,
  };
  // situation truthy 일 때만 세팅 → 부재 경로 출력 deep-equal 동결(freeze).
  if (situation) result.situation = situation;
  return result;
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

/* ── P9 신규 섹션 헬퍼(순수 가산·전부 별도 격리 스트림) ────────────────
 * 레거시 4섹션(pairSeed ctx)·reasons(reportaxes:ctx) 스트림은 절대 소비하지 않는다.
 * 신규 조립 섹션은 각자 자기 스트림 rng 1개로 파트를 순차 픽(레버 2 조립 폭발). */

/** 조립 파트 순서(고정 구조 토큰). */
const PARTS3 = ['intro', 'core', 'action']; // hero·phases·dialog·hourHabit·numPair
const PARTS_FC = ['observe', 'advise']; // forecast week/month
const PARTS_HEADER = ['lead', 'synth']; // header(점수 분해) 텍스트
/** 국면(phase) 순서 고정. */
const PHASES = ['love', 'friend', 'work'];

/**
 * 카테고리 렌즈 → 강조 phase 키 매핑(순수 상수·한글 0). situation 진입에 맞춰 본문의
 * 어느 국면(phases[focus])을 하이라이트할지 web 에 전달. love/friend/work 만 phases 에
 * 존재하므로 focus 는 이 셋 중 하나. 미매핑 상황 → 'love' 폴백.
 * @type {Record<string, 'love'|'friend'|'work'>}
 */
const SITUATION_PHASE = { bond: 'friend', date: 'love', work: 'work', party: 'friend' };

/**
 * 점수 분해(레버 6) 축 기여 방향표. reasons 축키 → 정성 방향('up'|'flat'|'down').
 * 점수 산식 재구성이 아니라 방향 정성표시(정확 점수 오해 방지). key 미매핑 → 'flat'.
 * @type {Record<string, Record<string, 'up'|'flat'|'down'>>}
 */
const AXIS_DIRECTION = {
  zodiac: { samhap: 'up', yukhap: 'up', chung: 'down', hyung: 'down', hae: 'down', none: 'flat' },
  element: { aFeedsB: 'up', bFeedsA: 'up', same: 'up', aControlsB: 'down', bControlsA: 'down', neutral: 'flat' },
  saju: { complement: 'up', partialComplement: 'up', amplify: 'flat', neutral: 'flat' },
  star: { same: 'up', synergy: 'up', tension: 'down', neutral: 'flat' },
  tarot: { upright: 'up', reversed: 'down' },
};

/**
 * band 풀 해소: node[band] 우선, 없으면 general 폴백('' 아님·null).
 * @param {object|null} node { good?, mid?, caution?, general? } 형태의 조립 노드
 * @param {Band} band 페어 band
 * @returns {object|null} { intro?, core?, action? } 등 파트 풀 노드
 */
function bandPool(node, band) {
  if (!node) return null;
  return node[band] || node.general || null;
}

/**
 * 조립 섹션(레버 2): 자기 스트림 rand 로 parts 를 순차 픽 → 문장부호(공백)로 연결.
 * 파트 풀 부재 → 그 파트 rng 미소비 skip(graceful). 전 파트 부재 → '' 반환.
 * @param {() => number} rand 섹션 전용 격리 스트림 난수
 * @param {object|null} poolByPart { intro?:string[], core?:string[], action?:string[] } 등
 * @param {string[]} parts 파트 순서(PARTS3·PARTS_FC·PARTS_HEADER)
 * @param {Person} a 정렬상 A
 * @param {Person} b 정렬상 B
 * @returns {string} 조립·치환된 텍스트('' 폴백)
 */
function pickAssembled(rand, poolByPart, parts, a, b) {
  if (!poolByPart) return '';
  const out = [];
  for (const part of parts) {
    const pool = poolByPart[part];
    if (!Array.isArray(pool) || pool.length === 0) continue; // rng 미소비 skip
    const tpl = pool[Math.floor(rand() * pool.length)];
    out.push(fillTemplate(tpl, a, b));
  }
  return out.join(' ');
}

/**
 * 두 생명수(P6 lifePathNumber)의 공명 키(레버 5). 순수·대칭.
 * master(11·22 포함) > resonance(동일) > harmony(동일 홀짝) > tension.
 * @param {number} na 정렬상 A 생명수
 * @param {number} nb 정렬상 B 생명수
 * @returns {'master'|'resonance'|'harmony'|'tension'} 공명 키
 */
function numPairKey(na, nb) {
  const isMaster = (n) => n === 11 || n === 22;
  if (isMaster(na) || isMaster(nb)) return 'master';
  if (na === nb) return 'resonance';
  return na % 2 === nb % 2 ? 'harmony' : 'tension';
}

/**
 * forecast 주(week) 스트림 키. asOf('YYYY-MM-DD') 주면 주 버킷(dayNumber/7)로 시간 의존,
 * 미지정이면 고정 'w'(레거시처럼 비시간 — 캐시 안정). 캐시 키에 이 값 포함 필수(리스크②).
 * @param {string} [asOf] 기준일
 * @returns {string} 주 키
 */
function weekKey(asOf) {
  return asOf ? `w${Math.floor(dayNumber(asOf) / 7)}` : 'w';
}
/**
 * forecast 달(month) 스트림 키. asOf 주면 'YYYY-MM', 미지정이면 고정 'm'.
 * @param {string} [asOf] 기준일
 * @returns {string} 달 키
 */
function monthKey(asOf) {
  return asOf ? `m${String(asOf).slice(0, 7)}` : 'm';
}

/**
 * 개인화 facts(레버 7) — 순수 인덱스/키만(한글 0). 슬롯 해소는 web localeText 몫(불변 #1).
 * @param {Person} first 정렬상 A
 * @param {Person} second 정렬상 B
 * @returns {import('./types').ReportFacts} facts
 */
function buildFacts(first, second) {
  return {
    zodiacA: first.zodiac,
    zodiacB: second.zodiac,
    elementA: first.element,
    elementB: second.element,
    elementDir: elementDirection(first.element, second.element).key,
    starA: starSign(first.birth),
    starB: starSign(second.birth),
    lifePathA: lifePathNumber(first.birth),
    lifePathB: lifePathNumber(second.birth),
  };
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
 * @param {string} [asOf] (선택) forecast 시간축 기준일 'YYYY-MM-DD'. 주면 주/월 흐름이
 *   시간에 따라 재생성(스트림 키에 주키 포함·리스크②). 미지정 → forecast 비시간 고정.
 * @param {import('./types').Situation} [situation] (선택) 진입 상황(카테고리 렌즈). 본문을
 *   바꾸지 않고 위에 얹는 프레이밍 — situation truthy 이고 pack.report.lens[situation] 존재 시만
 *   result.lens 세팅(격리 스트림 `reportlens:`). 부재 → result.lens 미세팅(부재 경로 deep-equal
 *   freeze). 내부 generatePairwise 는 situation 미전달(본문 시드/점수/전 섹션 바이트 동결).
 * @returns {PairwiseReport} 리포트 결과
 */
export function generateReport(a, b, ctx = 'report', pack, asOf, situation) {
  // 산식 재사용(오행 동결): score/band/정렬순서를 generatePairwise 에서 그대로 취한다.
  // situation 미전달(본문 동결) — 렌즈는 아래에서 순수 가산으로만 얹는다.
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

  /** @type {PairwiseReport} */
  const result = { score, band, element: { aToB, bToA }, sections, reasons };

  // ── P9 신규 섹션(순수 가산) — 전부 별도 격리 스트림. pack.report 부재 → 전 신규 필드 생략. ──
  // 위 레거시 스트림(pairSeed ctx · reportaxes:ctx)을 절대 소비하지 않으므로 sections/reasons/
  // score/band/element 는 신규 팩 유무와 무관하게 바이트 동일(freeze).
  if (report) {
    // 레버 7 facts(순수 데이터·한글 0) + 레버 6 breakdown(축 기여 방향).
    result.facts = buildFacts(first, second);
    result.breakdown = relationAxisKeys(first, second, ctx).map((k) => ({
      axis: k.axis,
      direction: (AXIS_DIRECTION[k.axis] && AXIS_DIRECTION[k.axis][k.key]) || 'flat',
      key: k.key,
    }));

    // header(점수 분해 서술) — reportbreakdown: 스트림, lead+synth 2파트.
    if (report.breakdown) {
      const r = rng(pairSeed(first.id, second.id, `reportbreakdown:${ctx}`));
      result.header = pickAssembled(r, report.breakdown, PARTS_HEADER, first, second);
    }
    // hero 관계 한 줄 정의 — reporthero: 스트림.
    if (report.hero) {
      const r = rng(pairSeed(first.id, second.id, `reporthero:${ctx}`));
      result.hero = pickAssembled(r, bandPool(report.hero, band), PARTS3, first, second);
    }
    // phases 국면(연애·우정·일) — reportphase:{phase}: 스트림(각 독립).
    if (report.phases) {
      /** @type {Record<string,string>} */
      const phases = {};
      for (const ph of PHASES) {
        const r = rng(pairSeed(first.id, second.id, `reportphase:${ph}:${ctx}`));
        phases[ph] = pickAssembled(r, bandPool(report.phases[ph], band), PARTS3, first, second);
      }
      result.phases = phases;
    }
    // dialog 대화 처방(추천·피해야 할 말) — reportdialog: 단일 스트림 순차(recommend→avoid).
    // ── O6 대화 스타일 파일럿(Rule Composer·AI 0) ─────────────────────────────
    // report.dialogWhen(조건 셀 풀)이 있으면, 현재 관계 축 신호(relationAxisKeys)+band 로 매치되는
    // 셀을 격리 스트림(reportdialogwhen:)으로 먼저 픽 → 매치되면 그 셀의 recommend/avoid 사용.
    // 매치 없음(또는 dialogWhen 부재) → 아래 기존 base 픽 그대로(reportdialog: 스트림·바이트 동일).
    // → dialogWhen 부재/미매치 시 출력 100% 레거시와 deep-equal(freeze). 셀 조립은 별도 스트림이라
    //   base reportdialog: 스트림을 소비하지 않는다(다른 섹션 rng 미영향).
    if (report.dialog) {
      let picked = null;
      if (Array.isArray(report.dialogWhen) && report.dialogWhen.length) {
        /** @type {import('./types').Signals} */
        const signals = { band };
        for (const k of relationAxisKeys(first, second, ctx)) signals[k.axis] = k.key;
        const rw = rng(pairSeed(first.id, second.id, `reportdialogwhen:${ctx}`));
        const cell = pickConditional(rw, report.dialogWhen, signals);
        if (cell) {
          const rc = rng(pairSeed(first.id, second.id, `reportdialogwhen:cell:${ctx}`));
          picked = {
            recommend: pickAssembled(rc, cell.recommend, PARTS3, first, second),
            avoid: pickAssembled(rc, cell.avoid, PARTS3, first, second),
          };
        }
      }
      if (picked) {
        result.dialog = picked;
      } else {
        const r = rng(pairSeed(first.id, second.id, `reportdialog:${ctx}`));
        result.dialog = {
          recommend: pickAssembled(r, bandPool(report.dialog.recommend, band), PARTS3, first, second),
          avoid: pickAssembled(r, bandPool(report.dialog.avoid, band), PARTS3, first, second),
        };
      }
    }
    // forecast 흐름(주·달) — reportforecast:{ctx}:{주키|달키} 스트림(observe+advise 2파트).
    if (report.forecast) {
      const rw = rng(pairSeed(first.id, second.id, `reportforecast:${ctx}:${weekKey(asOf)}`));
      const rm = rng(pairSeed(first.id, second.id, `reportforecast:${ctx}:${monthKey(asOf)}`));
      result.forecast = {
        week: pickAssembled(rw, bandPool(report.forecast.week, band), PARTS_FC, first, second),
        month: pickAssembled(rm, bandPool(report.forecast.month, band), PARTS_FC, first, second),
      };
    }
    // hourHabit 시주 관계 습관 — self(first) 생시 有(pillarCount===4)만. reporthour: 스트림.
    if (report.hourHabit) {
      const prof = sajuProfile(first.birth, first.birthHour);
      if (prof.pillarCount === 4) {
        const el = hourElement(prof);
        const r = rng(pairSeed(first.id, second.id, `reporthour:${ctx}`));
        result.hourHabit = pickAssembled(r, report.hourHabit[el], PARTS3, first, second);
      }
    }
    // numPair 생명수 페어 — reportnum: 스트림, 공명 키(P6 lifePath 2회).
    if (report.numPair) {
      const key = numPairKey(lifePathNumber(first.birth), lifePathNumber(second.birth));
      const r = rng(pairSeed(first.id, second.id, `reportnum:${ctx}`));
      result.numPair = pickAssembled(r, report.numPair[key], PARTS3, first, second);
    }
  }

  // ── 카테고리 렌즈(순수 가산·격리 스트림 `reportlens:`) — 본문을 바꾸지 않고 위에 얹는
  //    상황 프레이밍. situation truthy 이고 pack.report.lens[situation] 존재 시만 result.lens 세팅.
  //    부재(situation falsy 또는 pack.report.lens 없음) → result.lens 미세팅 → 부재 경로 deep-equal
  //    freeze(레거시/전 P9 섹션·score·band·시드 무접촉). lens[situation] = { good|mid|caution: string[] }
  //    band 배열에서 자기 스트림 rng 1개로 단순 픽 → fillTemplate({A}{B}). 기존 섹션 rng 미영향.
  if (situation && report && report.lens && report.lens[situation]) {
    const rl = rng(pairSeed(first.id, second.id, `reportlens:${situation}:${ctx}`));
    const pool = bandPool(report.lens[situation], band);
    const text = Array.isArray(pool) && pool.length
      ? fillTemplate(pool[Math.floor(rl() * pool.length)], first, second)
      : '';
    result.lens = { situation, focus: SITUATION_PHASE[situation] || 'love', text };
  }

  return result;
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
