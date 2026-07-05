/**
 * LUMI — 오늘의 운세 (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v2 §3 / lumi-plan-v1 §3.2. generateDaily 순수함수.
 * 입력: user + date + 주입된 content pack. 출력: DailyFortune.
 * 모든 텍스트는 pack 에서만 선택 — 엔진에 리터럴 없음.
 *
 * @module engine/fortune
 * @typedef {import('./types').User} User
 * @typedef {import('./types').DomainKey} DomainKey
 * @typedef {import('./types').Band} Band
 * @typedef {import('./types').Persona} Persona
 * @typedef {import('./types').DailyFortune} DailyFortune
 * @typedef {import('./types').SavedPerson} SavedPerson
 */

import { hashSeed, rng, withSituation } from './seed.js';
import { toBand, clamp } from './score.js';
import { personFromRaw } from './person.js';
import { generatePairwise } from './relationship.js';
import { elementOf, dayElement, relation, REL_WEIGHT } from './element.js';

/** @type {DomainKey[]} */
const DOMAINS = ['overall', 'work', 'money', 'love', 'health'];

/**
 * ①상황 완전차등 — 상황 축 → 도메인 점수 가중(모듈 상수·named-only).
 * 부재/미매칭 상황 → 0(freeze). 명명 상황이면 해당 도메인 base 에 델타 가산(산술만·rand
 * 추가 소비 0). DOMAINS 실키(overall/work/money/love/health) 기준 — social 도메인 부재라
 * love 를 관계/사회 proxy 로 사용(minor 부채). band 이동 → fragment/action/lucky 초점까지
 * semantically 상황쪽으로 이동. 시드는 withSituation salt 로 이미 분기됨(가중은 방향성 강화).
 * @type {Record<import('./types').Situation, Partial<Record<DomainKey, number>>>}
 */
const SITUATION_WEIGHT = {
  bored: { overall: 4, love: 3 }, // 심심 — 재미/사람 관심
  bond: { love: 6, health: 3 }, // 친목 — 관계 온기/컨디션
  party: { overall: 5, love: 4 }, // 모임 — 사회 에너지
  date: { love: 8, overall: 3 }, // 소개팅 — 애정 최우선
  work: { work: 8, money: 5 }, // 회사 — 업무/재물
};

/**
 * 상황 가중 델타(순수 산술·rng 무관·격리 유닛테스트 대상). export 는 결정론 가중 단위검증용.
 * @param {import('./types').Situation|undefined} situation 상황 축
 * @param {DomainKey} domain 도메인
 * @returns {number} 가중 델타(부재/미매칭 → 0)
 */
export function situationDelta(situation, domain) {
  const w = situation ? SITUATION_WEIGHT[situation] : null;
  return (w && w[domain]) || 0;
}

/**
 * 타임라인 슬롯 순서(고정). 구조 토큰만 — 라벨/아이콘은 로케일/ i18n 이 소유.
 * @type {import('./types').SlotKey[]}
 */
const SLOTS = ['morning', 'afternoon', 'evening', 'night'];

/**
 * 페르소나 우선 + 풀 부족(<5) 시 general 폴백. lumi-plan-v1 §3.2.
 * @param {() => number} rand 시드 난수
 * @param {object} pack 콘텐츠 팩
 * @param {DomainKey} domain 도메인
 * @param {Band} band 밴드
 * @param {Persona} persona 페르소나
 * @returns {string} 선택된 fragment text ('' 폴백 없을 때)
 */
function pickFragment(rand, pack, domain, band, persona) {
  const all = (pack && pack.fragments) || [];
  let pool = all.filter(
    (f) => f.domain === domain && f.band === band && f.persona === persona
  );
  if (pool.length < 5) {
    pool = pool.concat(
      all.filter(
        (f) => f.domain === domain && f.band === band && f.persona === 'general'
      )
    );
  }
  if (pool.length === 0) return '';
  return pool[Math.floor(rand() * pool.length)].text;
}

/**
 * 행동 아이템 선택. 페르소나 우선 + general 폴백.
 * @param {() => number} rand 시드 난수
 * @param {object} pack 콘텐츠 팩
 * @param {DomainKey} domain 초점 도메인
 * @param {Persona} persona 페르소나
 * @returns {{text:string, domain:DomainKey, timeHint?:string}} 행동
 */
function pickAction(rand, pack, domain, persona) {
  const all = (pack && pack.actions) || [];
  let pool = all.filter((a) => a.domain === domain && a.persona === persona);
  if (pool.length === 0) {
    pool = all.filter((a) => a.domain === domain && a.persona === 'general');
  }
  if (pool.length === 0) pool = all.filter((a) => a.domain === domain);
  if (pool.length === 0) pool = all;
  if (pool.length === 0) return { text: '', domain };
  const a = pool[Math.floor(rand() * pool.length)];
  return { text: a.text, domain: a.domain, timeHint: a.timeHint };
}

/**
 * 럭키(색·숫자·메뉴) 선택. pack.lucky 가 풀이면 무작위, 단일 객체면 그대로.
 * @param {() => number} rand 시드 난수
 * @param {object} pack 콘텐츠 팩
 * @returns {{colors:string[],numbers:number[],menus:string[]}|undefined} 럭키
 */
function pickLucky(rand, pack) {
  const l = pack && pack.lucky;
  if (!l) return undefined;
  const one = (arr) =>
    Array.isArray(arr) && arr.length ? [arr[Math.floor(rand() * arr.length)]] : [];
  return {
    colors: one(l.colors),
    numbers: one(l.numbers),
    menus: one(l.menus),
  };
}

/**
 * 타임라인 슬롯 fragment 선택. pack.timeline[slot][band] 풀에서 시드로 픽.
 * band 풀이 비면 general 폴백. 둘 다 없으면 '' (하위호환).
 * @param {() => number} rand 타임라인 전용 시드 난수
 * @param {object} timelinePack pack.timeline (slot × band 풀)
 * @param {import('./types').SlotKey} slot 슬롯
 * @param {Band} band 밴드
 * @returns {string} 선택된 fragment text
 */
function pickTimelineFragment(rand, timelinePack, slot, band) {
  const bySlot = timelinePack[slot] || {};
  let pool = Array.isArray(bySlot[band]) ? bySlot[band] : [];
  if (pool.length === 0 && Array.isArray(bySlot.general)) {
    pool = bySlot.general;
  }
  if (pool.length === 0) return '';
  return pool[Math.floor(rand() * pool.length)];
}

/**
 * (E5) 총운(overall) 2파트 조립: observe(관찰)+advise(조언)을 각각 픽해 연결.
 * pack.overallParts[band]({observe,advise}) 또는 general 폴백. 파트 풀 부재 → rng 미소비 skip.
 * 조립 불가(전 파트 부재)면 '' → 호출부가 기존 단일 픽으로 폴백(하위호환·팩 출력 불변).
 * ★데일리 시드 계약 유지: 별도 격리 스트림(`${seed}:overall`)만 소비 → scores·타 도메인·
 * action·lucky·timeline 출력 1비트 불변(freeze).
 * @param {() => number} rand overall 전용 격리 스트림 난수
 * @param {object|null} node { observe?:string[], advise?:string[] } band 노드
 * @returns {string} 조립된 총운('' = 조립 불가)
 */
function assembleOverall(rand, node) {
  if (!node) return '';
  const out = [];
  for (const part of ['observe', 'advise']) {
    const pool = node[part];
    if (!Array.isArray(pool) || pool.length === 0) continue; // rng 미소비 skip
    out.push(pool[Math.floor(rand() * pool.length)]);
  }
  return out.join(' ');
}

/** 가장 낮은/높은 도메인. */
function lowestDomain(scores) {
  return DOMAINS.reduce((lo, d) => (scores[d] < scores[lo] ? d : lo), DOMAINS[0]);
}
function highestDomain(scores) {
  return DOMAINS.reduce((hi, d) => (scores[d] > scores[hi] ? d : hi), DOMAINS[0]);
}

/**
 * 오늘의 운세를 생성. 결정론(hashSeed(`${user.birth||user.id}:${date}`)) · 순수함수.
 *
 * 불변 #3 갱신: 데일리 시드 = hashSeed(생일:date)(생일 있으면 생일, 없으면 anonId 폴백).
 * → 생일이 바뀌면 결과가 바뀐다(과거엔 anonId 만 써서 생일이 결과에 무영향이었음).
 * 오행 가중: 사용자 오행(생년 천간)과 그날 오행(일진 근사)의 상생/상극을 점수에 반영
 * (상생일=전반 가점 · 상극일=감점) → "오행 상생상극" 비전이 실제로 체감된다.
 *
 * @param {User} user 사용자
 * @param {string} date 'YYYY-MM-DD' (호출자 주입)
 * @param {object} pack 로드된 content/{locale} 콘텐츠 팩
 * ①상황 완전차등: situation(bored·bond·party·date·work) 전달 시 시드에 `:sit:<situation>`
 * salt(withSituation) → 종합점수·전 도메인·fragment·action·lucky·timeline 완전 분기 +
 * SITUATION_WEIGHT 로 상황 도메인(회사→work/money, 소개팅→love…) 가중. situation **부재/미전달**
 * → 시드 문자열 레거시와 바이트 동일 + 가중 0 → 출력 deep-equal 동결(freeze).
 *
 * @param {User} user 사용자
 * @param {string} date 'YYYY-MM-DD' (호출자 주입)
 * @param {object} pack 로드된 content/{locale} 콘텐츠 팩
 * @param {SavedPerson[]} [savedPeople] 저장된 사람(있으면 todayChemistry 산출)
 * @param {import('./types').Situation} [situation] (optional) 상황 축 — 부재 시 레거시 동결
 * @returns {DailyFortune} 오늘의 운세
 */
export function generateDaily(user, date, pack, savedPeople, situation) {
  // 생일이 결과에 실제로 영향을 주도록 시드에 반영(폴백: anon id).
  // situation 부재 → withSituation 이 원본 문자열 그대로 반환 → 시드 바이트 동일(freeze).
  const seed = hashSeed(withSituation(`${user.birth || user.id}:${date}`, situation));
  const rand = rng(seed);
  const persona = user.mode;

  // 오행 가중치: 사용자 오행 vs 그날 오행(일진 근사)의 관계 → REL_WEIGHT.
  // birth 없으면 가중 0(neutral) — 폴백 사용자도 안전.
  const userEl = user.element || (user.birth ? elementOf(user.birth) : null);
  const dayEl = dayElement(date);
  const elWeight = userEl ? REL_WEIGHT[relation(userEl, dayEl)] : 0;

  // 1) 도메인 점수: 두 난수 평균 → 중앙편향(중간이 잘 나옴). 1~100.
  //    오행 가중을 base 에 더한 뒤 clamp(상생일=전 도메인 가점 · 상극일=감점).
  /** @type {Record<DomainKey, number>} */
  const scores = /** @type {any} */ ({});
  for (const d of DOMAINS) {
    const base = Math.round(((rand() + rand()) / 2) * 99) + 1;
    // 상황 가중은 산술만(rand 추가 소비 0) → 부재 시 델타 0 → 레거시 점수 동일(freeze).
    scores[d] = clamp(base + elWeight + situationDelta(situation, d));
  }

  // 2) 페르소나 보정: office/student 는 총운에 work 가중.
  //    (오행 가중이 이미 반영된 overall/work 를 블렌드 → 순서상 가중이 유지된다.)
  if (persona !== 'general') {
    scores.overall = clamp(Math.round(scores.overall * 0.6 + scores.work * 0.4));
  }

  // 3) 도메인별 fragment.
  /** @type {Record<DomainKey, string>} */
  const fragments = /** @type {any} */ ({});
  for (const d of DOMAINS) {
    fragments[d] = pickFragment(rand, pack, d, toBand(scores[d]), persona);
  }

  // 3b) (optional·하위호환) 총운 2파트 조립. pack.overallParts 있을 때만 overall 덮어씀.
  //    ★별도 격리 스트림(`${seed}:overall`) — 위 rand 스트림 미소비 → scores·타 도메인·
  //    action·lucky·timeline 출력 불변(freeze). 조립 불가('')면 단일 픽 유지(팩 부재 호환).
  if (pack && pack.overallParts) {
    const oRand = rng(hashSeed(`${seed}:overall`));
    const node = pack.overallParts[toBand(scores.overall)] || pack.overallParts.general;
    const assembled = assembleOverall(oRand, node);
    if (assembled) fragments.overall = assembled;
  }

  // 4) 오늘의 행동: 50% 약점 / 50% 강점 도메인.
  const focus = rand() < 0.5 ? lowestDomain(scores) : highestDomain(scores);
  const action = pickAction(rand, pack, focus, persona);

  // 5) 럭키.
  const lucky = pickLucky(rand, pack);

  /** @type {DailyFortune} */
  const result = { userId: user.id, date, seed, scores, fragments, action };
  if (lucky) result.lucky = lucky;
  // situation truthy 일 때만 세팅 → 부재 경로 출력 deep-equal 동결(freeze).
  if (situation) result.situation = situation;

  // 6) (optional·하위호환) 시간대 타임라인. pack.timeline 있을 때만.
  //    ★결정론 회귀 방지: 위 rand 스트림을 절대 소비하지 않는다 — 별도 시드(rng)에서
  //    슬롯 score·fragment 를 뽑으므로 overall/도메인/action/lucky 출력이 1비트도 안 바뀐다.
  if (pack && pack.timeline) {
    const tlRand = rng(hashSeed(`${seed}:timeline`));
    /** @type {import('./types').TimelineSlot[]} */
    const timeline = [];
    for (const slot of SLOTS) {
      // 슬롯 score: 도메인 점수 산식 스타일 재사용(중앙편향 두 난수 평균) — 단 별도 스트림.
      const s = clamp(Math.round(((tlRand() + tlRand()) / 2) * 99) + 1);
      const fragment = pickTimelineFragment(tlRand, pack.timeline, slot, toBand(s));
      timeline.push({ slot, score: s, fragment });
    }
    result.timeline = timeline;
  }

  // 7) (optional) 저장된 사람 있으면 "오늘 잘 맞는 사람".
  if (Array.isArray(savedPeople) && savedPeople.length > 0) {
    const self = personFromRaw(user);
    let best = null;
    for (const sp of savedPeople) {
      const p = personFromRaw(sp);
      const pw = generatePairwise(self, p, date, pack);
      if (!best || pw.score > best.score) {
        best = { personId: p.id, score: pw.score, line: pw.line };
      }
    }
    if (best) result.todayChemistry = best;
  }

  return result;
}
