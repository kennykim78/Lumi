/**
 * Yeona — 시기 축: **대운** · 세운 · 월운 · 일진 (포터블 JS · 순수) ★06장 §1·§2
 *
 * ★**대운이 들어왔다**(`0192` 조건 5 · Kenny 결정 2026-09-07: **성별을 묻되 「말하지 않음」 허용**).
 *   ⇒ 성별이 없으면 폴백으로 남자 값을 쓰지 **않는다** — 방향 **둘을 다** 내고 `partial` 로 표시한다(제3조).
 *   ⛔**입력 화면·03장 필드는 여기 없다**(감독 장) — 이 파일은 **엔진 파라미터**까지다. 소비자 0.
 *
 * ── ★간지를 **다시 안 짠다** ──────────────────────────────────────────────
 *   세운 = 그 날짜의 **연주** · 월운 = **월주** · 일진 = **일주**. 그러니까
 *   `sajuProfile(<그 날짜>)` 가 이미 셋을 다 계산해 뒀다. ⇒ **거기서 꺼내 쓴다.**
 *   ★사본을 만들면 갈라진다 — 절기년 경계·五虎遁·`dayIndex` 교정이 두 벌이 되고,
 *     한쪽만 고치는 날 조용히 틀린다(이 저장소에서 이미 두 번 겪었다).
 *   `luck.test.js: L2` 가 「같은 함수에서 나왔나」를 **값으로** 확인한다.
 *
 * ── 「그래서 좋은가」는 05장이 답한다 ────────────────────────────────────
 *   이 파일은 **간지까지**다. 유리/불리는 `yongshin.js: favorOf` 가 용신 체계에 대봐서 낸다(06장 §3).
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0 · 소비자 0.
 * @module engine/luck
 */
import { sajuProfile } from './saju.js';
import { favorOf } from './yongshin.js';
import { solarTermInstant, jdFromGregorian, MAJOR_TERM_LONGITUDES } from './solarterms.js';

/** 시기 층 — 순서가 곧 「배경 → 사건」이다(06장 §3 · 긴 주기가 배경). */
export const LUCK_LAYERS = Object.freeze(['year', 'month', 'day']);

/**
 * 그 날짜의 세운·월운·일진 간지.
 * @param {string} date 'YYYY-MM-DD'
 * @returns {{year:number[], month:number[], day:number[]}} 각 `[stemIdx, branchIdx]`
 */
export function luckPillarsAt(date) {
  const { pillars } = sajuProfile(date);
  // ⛔새로 만들지 않는다 — 같은 객체의 세 칸을 그대로 집어 온다(사본 0).
  return { year: pillars.year, month: pillars.month, day: pillars.day };
}

/**
 * 그 날짜가 이 사람에게 어떤가 — 층마다 5단(05장 §5).
 *
 * @param {ReturnType<import('./yongshin.js').judge>} judgment `judge()` 결과. ⛔`null`(밴드 미정)이면 층도 `null`.
 * @param {string} date 'YYYY-MM-DD'
 * @returns {{year:object|null, month:object|null, day:object|null, pillars:object}}
 */
export function luckAt(judgment, date) {
  const pillars = luckPillarsAt(date);
  /** @type {any} */
  const out = { pillars };
  for (const layer of LUCK_LAYERS) {
    const [stem, branch] = pillars[layer];
    // ⛔용신이 없으면(밴드 uncertain) 여기도 `null` — 「모르면 0 점」이 아니다(제3조).
    out[layer] = favorOf(judgment, stem, branch);
  }
  return out;
}

/* ══ 대운 — 06장 §1 ══════════════════════════════════════════════════════ */

/** 대운 한 벌의 자리 수(10년 × 10 = 100세). */
export const DAEUN_COUNT = 10;

/**
 * ★**대운수 반올림 규약** — 06장 §1-2 가 정한다. 여기 적힌 것이 코드가 쓰는 것이다.
 *
 * 갈림이 실재한다(감독 손검산이 짚었다): 반올림 / 버림 / 「3일=1년·1일=4개월」 세분.
 * ⇒ 우리는 **반올림 + 최소 1**(`round-min1`)을 쓴다. 이유는 둘:
 *   · 절 사이가 하루 미만이면 `÷3` 이 0.22 처럼 나오는데, **0세 대운은 통용 규약에 없다**(실측: 2016-02-04 여자).
 *   · 버림을 쓰면 절입 직전 출생이 전부 0 으로 뭉친다.
 * ⚠️`daeunAgeRaw`(자르지 않은 실수)를 **같이 낸다** — 규약이 바뀌면 이 한 줄만 바꾸면 되게.
 */
export const DAEUN_ROUNDING = 'round-min1';

/**
 * ★연 단위 메모 — `solarterms.js` 의 `majorsOfYear` 와 같은 이유의 캐시인데,
 *   그 함수가 export 되어 있지 않아 여기서 다시 만든다(⛔`solarterms.js` 무접촉 · `0192` 게이트).
 *   결정론에 영향 없다(같은 입력 → 같은 값 · 시계/난수/저장소 0).
 */
const DAEUN_MAJORS = new Map();
/** 그 해의 절(節) 12개 — `jdKST` 오름차순. */
function majorsAsc(year) {
  let hit = DAEUN_MAJORS.get(year);
  if (!hit) {
    hit = MAJOR_TERM_LONGITUDES.map((lon) => solarTermInstant(year, lon)).sort((a, b) => a.jdKST - b.jdKST);
    DAEUN_MAJORS.set(year, hit);
  }
  return hit;
}

/**
 * 대운 방향 — **양남음녀 순행 · 음남양녀 역행**(06장 §1).
 * @param {number} yearStem 연간 인덱스 0..9(짝수 = 陽)
 * @param {'M'|'F'|null} gender
 * @returns {'forward'|'backward'|null} 성별을 모르면 `null` — ⛔남자로 폴백하지 않는다(제3조).
 */
export function daeunDirection(yearStem, gender) {
  if (gender !== 'M' && gender !== 'F') return null;
  const yang = yearStem % 2 === 0;
  return yang === (gender === 'M') ? 'forward' : 'backward';
}

/** 방향 하나짜리 대운. `when.hour` 가 없으면 대운수는 `null`(⛔정오 가정 금지). */
function daeunOneWay(monthPillar, when, forward) {
  const [ms, mb] = monthPillar;
  const pillars = [];
  for (let i = 1; i <= DAEUN_COUNT; i++) {
    const step = forward ? i : -i;
    pillars.push([((ms + step) % 10 + 10) % 10, ((mb + step) % 12 + 12) % 12]);
  }
  const hasHour = Number.isInteger(when.hour) && when.hour >= 0 && when.hour <= 23;
  if (!hasHour) {
    // ⛔간지열은 생시와 무관하게 선다 — 모르는 건 **대운수뿐**이다. 그 한 칸만 비운다.
    return { pillars, anchor: null, daeunAge: null, daeunAgeRaw: null, startAges: null };
  }
  const birthJd = jdFromGregorian(when.y, when.m, when.d + when.hour / 24);
  /* 앞뒤 해까지 봐야 12월생(다음 해 소한)·1월생(전 해 대설)이 잡힌다. */
  const pool = [...majorsAsc(when.y - 1), ...majorsAsc(when.y), ...majorsAsc(when.y + 1)];
  const anchor = forward
    ? pool.find((t) => t.jdKST > birthJd)
    : [...pool].reverse().find((t) => t.jdKST <= birthJd);
  if (!anchor) throw new RangeError(`daeun: no adjacent major term near ${when.y}-${when.m}-${when.d}`);
  const days = Math.abs(anchor.jdKST - birthJd);
  const raw = days / 3;
  const age = Math.max(1, Math.round(raw));   // ← DAEUN_ROUNDING 이 말하는 그 한 줄
  return {
    pillars,
    anchor: { longitude: anchor.longitude, y: anchor.y, m: anchor.m, d: anchor.d, days },
    daeunAgeRaw: raw,
    daeunAge: age,
    startAges: pillars.map((_, i) => age + i * DAEUN_COUNT),
  };
}

/**
 * 대운(大運) — 10년 한 칸씩 열 칸.
 *
 * ⚠️★발주는 `daeun(natal, gender)` 로 적었는데 **`natal` 에는 생일이 없다**(`sajuProfile` 출력에 birth 가 없다).
 *   대운수는 출생 **순간**이 있어야 나오므로 `when` 을 셋째로 받는다 — `strengthOf(natal, when)` 이
 *   이미 쓰는 규약과 같은 모양이다(새 규약을 만들지 않았다).
 *
 * ⛔**용신 favor 를 안 낸다**(발주) — 「그래서 좋은가」는 05장이고, 대운은 아직 간지·나이까지다.
 *
 * @param {ReturnType<import('./saju.js').sajuProfile>} natal
 * @param {'M'|'F'|null} gender ★`null` = 「말하지 않음」. 방향 **둘을 다** 내고 `partial`.
 * @param {{y:number,m:number,d:number,hour?:number}} when 출생 순간
 */
export function daeun(natal, gender, when) {
  const yearStem = natal.pillars.year[0];
  const direction = daeunDirection(yearStem, gender);
  const why = { yearStemYang: yearStem % 2 === 0, gender: gender ?? null, rounding: DAEUN_ROUNDING };
  if (!direction) {
    /* ★성별을 모르면 「부정확」이 아니라 **둘 다 참일 수 있다**(제3조) — 하나를 고르지 않는다. */
    return {
      direction: null,
      pillars: null,
      anchor: null,
      daeunAge: null,
      daeunAgeRaw: null,
      startAges: null,
      precision: 'partial',
      why: {
        ...why,
        bothDirections: {
          forward: daeunOneWay(natal.pillars.month, when, true),
          backward: daeunOneWay(natal.pillars.month, when, false),
        },
      },
    };
  }
  const one = daeunOneWay(natal.pillars.month, when, direction === 'forward');
  return {
    direction,
    ...one,
    // ⚠️생시가 없으면 방향은 서고 **대운수만** 미정이다 — 그것도 `partial` 이다.
    precision: one.daeunAge === null ? 'partial' : 'full',
    why,
  };
}
