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

import { dailySeed, hashSeed, rng } from './seed.js';
import { toBand, clamp } from './score.js';
import { personFromRaw } from './person.js';
import { generatePairwise } from './relationship.js';

/** @type {DomainKey[]} */
const DOMAINS = ['overall', 'work', 'money', 'love', 'health'];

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

/** 가장 낮은/높은 도메인. */
function lowestDomain(scores) {
  return DOMAINS.reduce((lo, d) => (scores[d] < scores[lo] ? d : lo), DOMAINS[0]);
}
function highestDomain(scores) {
  return DOMAINS.reduce((hi, d) => (scores[d] > scores[hi] ? d : hi), DOMAINS[0]);
}

/**
 * 오늘의 운세를 생성. 결정론(dailySeed(user.id,date)) · 순수함수.
 * @param {User} user 사용자
 * @param {string} date 'YYYY-MM-DD' (호출자 주입)
 * @param {object} pack 로드된 content/{locale} 콘텐츠 팩
 * @param {SavedPerson[]} [savedPeople] 저장된 사람(있으면 todayChemistry 산출)
 * @returns {DailyFortune} 오늘의 운세
 */
export function generateDaily(user, date, pack, savedPeople) {
  const seed = dailySeed(user.id, date);
  const rand = rng(seed);
  const persona = user.mode;

  // 1) 도메인 점수: 두 난수 평균 → 중앙편향(중간이 잘 나옴). 1~100.
  /** @type {Record<DomainKey, number>} */
  const scores = /** @type {any} */ ({});
  for (const d of DOMAINS) {
    scores[d] = clamp(Math.round(((rand() + rand()) / 2) * 99) + 1);
  }

  // 2) 페르소나 보정: office/student 는 총운에 work 가중.
  if (persona !== 'general') {
    scores.overall = clamp(Math.round(scores.overall * 0.6 + scores.work * 0.4));
  }

  // 3) 도메인별 fragment.
  /** @type {Record<DomainKey, string>} */
  const fragments = /** @type {any} */ ({});
  for (const d of DOMAINS) {
    fragments[d] = pickFragment(rand, pack, d, toBand(scores[d]), persona);
  }

  // 4) 오늘의 행동: 50% 약점 / 50% 강점 도메인.
  const focus = rand() < 0.5 ? lowestDomain(scores) : highestDomain(scores);
  const action = pickAction(rand, pack, focus, persona);

  // 5) 럭키.
  const lucky = pickLucky(rand, pack);

  /** @type {DailyFortune} */
  const result = { userId: user.id, date, seed, scores, fragments, action };
  if (lucky) result.lucky = lucky;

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
