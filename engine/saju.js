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
import {
  solarMonthAt, solarTermsOfYear, jdFromGregorian, gregorianFromJD, COMPUTABLE_YEARS,
} from './solarterms.js';
import { tenGodsOf } from './sipseong.js';
import { twelveStagesOf } from './twelveStages.js';

/**
 * ★절기 하루치 조회를 위한 **연 단위 메모**(순수 함수의 캐시 · `solarterms.js` 의 것과 같은 이유).
 * 한 해의 24절기는 VSOP 190항 × 뉴턴 반복 × 24 라, 생일마다 다시 세면 화면이 느려진다.
 * ⚠️결정론에 영향 없다 — 같은 입력이면 같은 값이고 캐시는 두 번 안 세는 것뿐이다.
 */
const TERM_DAYS = new Map();

/** `자정 ±(이 분) 안의 절입`을 위험으로 본다 — ★S1 이 잰 **시각 오차 max**(1분)가 그 폭이다. */
const MIDNIGHT_RISK_MIN = 1;

/**
 * 그 해의 (a) 절(節)이 떨어지는 날 (b) 자정 위험일 집합.
 *
 * (a) **절(節)만** 넣는다 — 달을 여는 것은 12 절이고 중기(中氣)는 달 경계가 아니다.
 *     중기까지 넣으면 비율이 두 배로 부풀어 「절입일」의 뜻이 달라진다.
 * (b) **24절기 전부**를 본다 — 이 축은 「그 절기가 어느 날에 속하는지」가 흔들린다는 뜻이라
 *     달을 여는지와 무관하다. 위험일 = **그 자정 경계의 앞날**(경계가 넘어가면 그 날의 판정이 바뀐다).
 */
function termDaysOf(year) {
  let hit = TERM_DAYS.get(year);
  if (!hit) {
    const major = new Set();
    const midnight = new Set();
    for (const t of solarTermsOfYear(year)) {
      const key = `${t.year}-${t.month}-${t.day}`;
      if (t.longitude % 30 === 15) major.add(key);
      const min = t.hour * 60 + t.minute + t.second / 60;
      if (min <= MIDNIGHT_RISK_MIN) {
        // 자정 **직후** — 흔들리면 앞날로 넘어간다 ⇒ 위험한 것은 앞날이다.
        // ⚠️`Date` 를 안 쓴다(엔진 포터블 규약 · `solarterms.js` 도 그렇다) — 율리우스일로 하루 뺀다.
        const p = gregorianFromJD(jdFromGregorian(t.year, t.month, t.day) - 1);
        midnight.add(`${p.year}-${p.month}-${p.day}`);
      } else if (min >= 1440 - MIDNIGHT_RISK_MIN) {
        // 자정 **직전** — 흔들리면 다음날로 넘어간다 ⇒ 위험한 것은 이 날이다.
        midnight.add(key);
      }
    }
    hit = { major, midnight };
    TERM_DAYS.set(year, hit);
  }
  return hit;
}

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
 * ★입력이 답을 결정하지 못하는 자리를 **결과에 실어 보낸다**(헌법 제3조 · 04장 §5 · 지시 `0186` 조건 1).
 *
 * | 축 | `partial` 이 되는 때 | 왜 |
 * |---|---|---|
 * | `month` | ① **절(節)이 떨어지는 날 + 생시 모름** | 그날의 절입 **전**이면 앞 달이다. 생시가 없으면 못 가른다(약 3.3%) |
 * | `month` | ② 그날의 절입이 **자정 ±1분**(생시가 있어도) | 식의 시각 오차 max 가 1분이라 **절기가 어느 날에 속하는지**가 흔들린다 |
 * | `day` | **23시대 출생**(야자시/조자시 규약 갈림) | 그 시각의 일주를 어느 날로 보는지가 유파마다 다르다 — ⛔**판정은 안 한다**(02장 §미지 · 표지만) |
 *
 * ★★**축이 한 번 바뀌었다**(회차 `0188` 조건 5): 자정 절입은 `0186` 때 `day` 에 있었는데,
 *   일주(日柱)는 `dayIndex` 하나로 나오고 **절기를 전혀 안 탄다** ⇒ 그 축이 말하던 것은 처음부터
 *   「이 날짜의 **달** 소속이 흔들린다」였다. 코드 트랙이 `0187 §A-1` 로 올렸고 감독이 이름을 고쳤다.
 *   ⇒ 지금 `day` 축은 **진짜 일주 미지**(야자시)만 든다.
 *
 * ⛔이 함수는 **표현층을 모른다** — 문구·배지는 09/B-2 뒤다(`web/` 무접촉).
 * @param {number} y @param {number} m @param {number} d @param {boolean} hasHour
 * @returns {{month:'full'|'partial', day:'full'|'partial', reason:string|null}}
 */
export function precisionAt(y, m, d, hasHour, hour) {
  const lateJa = hour === 23;
  // 계산 가능 구간(ΔT 정의역) 밖이면 절기를 못 본다 ⇒ 이 축은 **모른다**(추측으로 full 을 주지 않는다).
  if (y < COMPUTABLE_YEARS.min || y > COMPUTABLE_YEARS.max) {
    return {
      month: 'partial',
      day: 'partial',
      reason: lateJa ? 'out-of-range+late-ja-hour' : 'out-of-range',
    };
  }
  const key = `${y}-${m}-${d}`;
  const { major, midnight } = termDaysOf(y);
  // 12/31 은 다음 해 1/1 새벽의 절입이 흔들릴 때 그 앞날이 된다 — 그 해만 한 번 더 본다.
  const nextYear = m === 12 && d === 31 && y + 1 <= COMPUTABLE_YEARS.max ? termDaysOf(y + 1).midnight : null;
  const onTermDay = major.has(key);
  const midnightRisk = midnight.has(key) || (nextYear ? nextYear.has(key) : false);
  const reasons = [];
  if (onTermDay && !hasHour) reasons.push('term-day-no-hour');
  if (midnightRisk) reasons.push('midnight-term');
  // ★야자시 — 23시대 출생은 **일주 규약이 갈린다**(야자시/조자시). 판정은 안 한다(02장 §미지 · 표지만).
  if (lateJa) reasons.push('late-ja-hour');
  return {
    /* ★★2026-09-06(회차 `0188` 조건 5) — **자정 절입을 `day` 에서 `month` 로 옮겼다.**
     *   앞 판은 발주 계약대로 `day: partial` 이었는데, 일주는 `dayIndex` 하나로 나와
     *   **절기를 안 탄다** ⇒ 그 축이 말하던 것은 처음부터 「이 날짜의 **달** 소속이 흔들린다」였다
     *   (내가 `0187 §A-1` 로 올렸고 감독이 이름을 고쳤다). 이제 두 사유가 같은 축에서 만난다. */
    month: (onTermDay && !hasHour) || midnightRisk ? 'partial' : 'full',
    // ★`day` 축은 이제 **진짜 일주 미지**만 든다 — 23시대 출생(야자시 규약 갈림).
    day: lateJa ? 'partial' : 'full',
    // 여러 사유가 겹치는 날이 있다(1964-09-07 백로 23:59:27) ⇒ 순서를 고정해 한 문자열로 잇는다.
    reason: reasons.length ? reasons.join('+') : null,
  };
}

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
  return {
    pillars,
    counts,
    dominant,
    lacking,
    pillarCount: hasHour ? 4 : 3,
    // ★04장 §5 — 미지는 접어서 위로 올린다(지시 `0186` 조건 1). 소비자는 아직 0(표현층은 09/B-2 뒤).
    precision: precisionAt(y, m, d, hasHour, hasHour ? hour : undefined),
    /* ★04장 §2 십성 — **얹기만 한다**(지시 `0186` 조건 2). 소비자 0 · 화면 0 · 문구 0.
     * ⚠️순환 없음: `sipseong.js` 는 이 파일의 `STEM_EL`·`BRANCH_EL`(상수)만 읽고
     *   `sajuProfile` 은 안 부른다(테스트가 부르는 것은 별개다). */
    tenGods: tenGodsOf(pillars),
    /* ★04장 §3 십이운성 — 역시 **얹기만**(지시 `0186` 조건 3). 소비자 0.
     * ⚠️학설 갈림(火土同宮 vs 水土同宮)은 `twelveStages.js` 머리에 표로 적혀 있다. */
    stages: twelveStagesOf(pillars),
  };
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
