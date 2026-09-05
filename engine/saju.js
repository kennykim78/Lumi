/**
 * Yeona — 사주 오행 프로필 (포터블 JS · 국가·로케일 무관) ★ M1
 *
 * 생일의 연·월·일 3주(柱) 간지에서 오행 분포를 집계 → 강한 오행(dominant)·약한 오행(lacking).
 * 기존 엔진은 생년 '연도'만 썼으나(오행 1개), 여기서는 월·일까지 반영해 같은 해 출생도
 * 프로필이 갈린다. 텍스트 0 — 해설은 content/{locale}/saju.json 이 소유(불변 #1·#2).
 *
 * ★**절기 보정 있다**(2026-09-05 · 회차 `0184`) — 월지는 `engine/solarterms.js` 의 절입 시각에서
 * 온다(입춘=인월). 생시를 알면 **절입 순간**으로, 모르면 **절입일은 새 달**로 넣는다(날짜 규칙 ·
 * 그날 태어난 사람의 일부는 실제로 앞 달일 수 있다 = `precision: partial` 후보 · 02장 §5).
 * 남은 근사: 시주 2시간 블록(야자시/조자시 보정 없음 · 16장 NOT BUILD) · 진태양시(출생지 미수집).
 * 계약은 "전체 생일(+선택 생시)에 결정론적으로 반응"이다.
 *
 * 생시(hour)는 별도 optional 인자 — 부재 시 3주 로직 그대로(바이트 동결). 데일리 시드
 * `hashSeed(birth:date)` 는 생시를 절대 참조하지 않는다(불변 #3). birth 문자열에 병합 금지.
 *
 * @module engine/saju
 * @typedef {import('./types').Element} Element
 */
import { dayIndex } from './element.js';
import { solarMonthAt } from './solarterms.js';

/**
 * 천간 인덱스(0갑..9계) → 오행. 갑을=목·병정=화·무기=토·경신=금·임계=수.
 * ★**export 인 이유**(2026-09-03 · 지시 `0170` §2ⓒ): 간지→오행이 필요한 **다음 모듈**이
 *   이 표를 다시 적게 두지 않는다. 실제로 `_workspace/0168/tengod-table-check.mjs` 가
 *   사설 상수라서 **사본을 만들었다** — 사본은 갈라지고, 갈라지면 조용히 틀린다.
 * ⚠️**동작은 안 바뀐다** — 공개 표면만 넓혔다(`engine/saju.export.test.js` 가 잠근다).
 * @type {readonly import('./types').Element[]}
 */
export const STEM_EL = Object.freeze(['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water']);
/**
 * 지지 인덱스(0자..11해) → 오행. 자수·축토·인목·묘목·진토·사화·오화·미토·신금·유금·술토·해수.
 * ★위와 같은 이유로 export. **동작 불변.**
 * @type {readonly import('./types').Element[]}
 */
export const BRANCH_EL = Object.freeze(['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water']);
/** 五虎遁: 연 천간 → 정월(인월) 천간 인덱스. 갑기=병·을경=무·병신=경·정임=임·무계=갑. */
const MONTH_STEM_BASE = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
/** 五鼠遁: 일 천간 → 자시(子時) 천간 인덱스. 갑기=갑·을경=병·병신=무·정임=경·무계=임. */
const HOUR_STEM_BASE = [0, 2, 4, 6, 8, 0, 2, 4, 6, 8];
/** @type {Element[]} 집계·타이브레이크 순서(결정론). */
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

const mod = (n, k) => (((n % k) + k) % k);

/**
 * 생일 → 사주 오행 프로필(연·월·일 3주, 오행 6개 집계). 생시가 주어지면 시주 1주 추가(4주·8개).
 *
 * 생시(hour)는 **별도 optional 인자** — birth 문자열에 병합 금지(데일리 시드 동결·불변 #3).
 * hour 부재(null/undefined/범위밖) → 3주 로직 그대로(counts 합=6·바이트 동결). hour 정수 0..23 →
 * 시주 추가(counts 합=8·pillars.hour·pillarCount=4). 시지=2시간 블록 근사, 시간=五鼠遁(일간 기준).
 *
 * @param {string} birth 'YYYY-MM-DD'
 * @param {number|null} [hour] 생시 0..23(시각, 정수). null/undefined/범위밖 → 시주 생략(3주 동결).
 * @returns {{pillars:{year:number[],month:number[],day:number[],hour?:number[]}, counts:Record<Element,number>, dominant:Element, lacking:Element, pillarCount:number}}
 */
export function sajuProfile(birth, hour) {
  const s = String(birth);
  const y = parseInt(s.slice(0, 4), 10);
  const m = parseInt(s.slice(5, 7), 10);
  const d = parseInt(s.slice(8, 10), 10);

  /* ★★2026-09-05(회차 `0184`) — **달력월을 절기월로 바꿨다**(spec-v2 02장 §2).
   * ⚠️그 전까지 여기는 `mB = (m+1) % 12` 였다 = **달력 1월을 인월**로 놓은 것이고,
   *   절기월은 **입춘(2월 초)부터** 인월이라 우리가 한 달 앞서 있었다.
   *   1차 출처 대조(회차 `0183`): 판정 10,534일 **전부 불일치**(100.0%) — 경계 며칠이 아니라 **한 달 통째**.
   * ★연주도 같이 옮긴다 — 五虎遁이 **연간**에서 출발하므로 둘을 따로 두면 1~2월 출생자의
   *   월간과 연주가 서로 다른 해를 가리키는 **내부 모순**이 된다.
   * ⚠️★**앵커(입춘)에는 1차 출처가 없다**(회차 `0184` 실측): KASI `secha` 는 **음력 설**에서
   *   넘어간다(판정 가능 56건 전부 · 입춘과 겹친 3건은 우연). ⇒ 세차는 **음력 세차**지 사주 연주가 아니다.
   *   1차 출처로 검증된 것은 **표와 진행 규칙**이다(五虎遁 19,869/19,869 · 음력 축 · `_workspace/0184/tiger-rule-check.txt`).
   *   앵커는 명리 규약이고, 그 사실을 여기 적어 둔다 — 다음 사람이 「전부 1차로 검증됨」으로 읽지 않도록. */
  const { branch: mB, termYear } = solarMonthAt(y, m, d, hour);
  // 연주: 천간 (termYear-4)%10, 지지 (termYear+8)%12(0=자 · zodiacIndex 와 동일 규약).
  const yS = mod(termYear - 4, 10);
  const yB = mod(termYear + 8, 12);
  // 월간 五虎遁: 인월(寅) 천간에서 시작해 월지가 한 칸 돌 때마다 천간도 한 칸.
  const mS = mod(MONTH_STEM_BASE[yS] + mod(mB - 2, 12), 10);
  /* 일주: `dayIndex` 하나로 60갑자 위상을 맞춘다(spec-v2 02장 §1).
   * ⚠️★**2026-09-05(회차 `0180`) 전까지 여기는 `dayNumber` 를 그대로 썼다** —
   *   `element.js` 에는 캘리브레이션 상수 자리라도 있었는데 **여기엔 그 자리조차 없었고**,
   *   그래서 일주가 실제 60갑자와 **9일** 어긋나 있었다(1차 출처 12,784일 전수 대조 · `0177`).
   * ★두 파일이 **같은 함수**를 부른다 — 한쪽만 고치면 갈라지므로 표현이 아니라 **구조로** 묶었다. */
  const dn = dayIndex(s);
  const dS = mod(dn, 10);
  const dB = mod(dn, 12);

  /** @type {Record<Element, number>} */
  const counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
  for (const st of [yS, mS, dS]) counts[STEM_EL[st]] += 1;
  for (const br of [yB, mB, dB]) counts[BRANCH_EL[br]] += 1;

  /** @type {{year:number[],month:number[],day:number[],hour?:number[]}} */
  const pillars = { year: [yS, yB], month: [mS, mB], day: [dS, dB] };

  // 시주(근사): hour 정수 0..23 일 때만. 부재/범위밖 → 3주 폴백(동결).
  const hasHour = Number.isInteger(hour) && hour >= 0 && hour <= 23;
  if (hasHour) {
    const hB = mod((hour + 1) >> 1, 12); // 자시 23~01시 → 0, 2시간 블록.
    const hS = mod(HOUR_STEM_BASE[dS] + hB, 10); // 五鼠遁: 일간 → 자시 천간 base + 시지.
    counts[STEM_EL[hS]] += 1;
    counts[BRANCH_EL[hB]] += 1;
    pillars.hour = [hS, hB];
  }

  let dominant = ELEMENTS[0];
  let lacking = ELEMENTS[0];
  for (const e of ELEMENTS) {
    if (counts[e] > counts[dominant]) dominant = e;
    if (counts[e] < counts[lacking]) lacking = e;
  }
  return { pillars, counts, dominant, lacking, pillarCount: hasHour ? 4 : 3 };
}

/**
 * 사주 프로필의 시주(時柱) 천간 오행 키. 시주 부재(3주) → null.
 * sajuProfile 출력을 변형하지 않는 순수 파생자(리포트 시주 문단 키축·P9). rng 미소비.
 * @param {ReturnType<typeof sajuProfile>} profile sajuProfile 결과
 * @returns {Element|null} 시주 천간 오행('wood'..'water') 또는 시주 부재 시 null
 */
export function hourElement(profile) {
  const hour = profile && profile.pillars && profile.pillars.hour;
  if (!Array.isArray(hour)) return null;
  return STEM_EL[hour[0]];
}
