/**
 * Yeona — 사주 오행 프로필 (포터블 JS · 국가·로케일 무관) ★ M1
 *
 * 생일의 연·월·일 3주(柱) 간지에서 오행 분포를 집계 → 강한 오행(dominant)·약한 오행(lacking).
 * 기존 엔진은 생년 '연도'만 썼으나(오행 1개), 여기서는 월·일까지 반영해 같은 해 출생도
 * 프로필이 갈린다. 텍스트 0 — 해설은 content/{locale}/saju.json 이 소유(불변 #1·#2).
 *
 * ★근사: 절기(節氣) 보정 없음·시주는 2시간 블록 근사(야자시/조자시 일주 보정 없음)
 * → 정밀 만세력은 Tier3. 월주는 五虎遁 근사, 일주는 순수 일수 기반 60갑자 근사,
 * 시주는 五鼠遁(일간→시간) 근사. 계약은 "전체 생일(+선택 생시)에 결정론적으로 반응"이다.
 *
 * 생시(hour)는 별도 optional 인자 — 부재 시 3주 로직 그대로(바이트 동결). 데일리 시드
 * `hashSeed(birth:date)` 는 생시를 절대 참조하지 않는다(불변 #3). birth 문자열에 병합 금지.
 *
 * @module engine/saju
 * @typedef {import('./types').Element} Element
 */
import { dayNumber } from './element.js';

/** 천간 인덱스(0갑..9계) → 오행. 갑을=목·병정=화·무기=토·경신=금·임계=수. */
const STEM_EL = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];
/** 지지 인덱스(0자..11해) → 오행. 자수·축토·인목·묘목·진토·사화·오화·미토·신금·유금·술토·해수. */
const BRANCH_EL = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water'];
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

  // 연주: 천간 (y-4)%10, 지지 (y+8)%12(0=자 · zodiacIndex 와 동일 규약).
  const yS = mod(y - 4, 10);
  const yB = mod(y + 8, 12);
  // 월주(근사): 월지 (m+1)%12(정월=인=2), 월간 五虎遁 base + (m-1).
  const mB = mod(m + 1, 12);
  const mS = mod(MONTH_STEM_BASE[yS] + (m - 1), 10);
  // 일주(근사): 순수 일수 → 60갑자 위상.
  const dn = dayNumber(s);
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
