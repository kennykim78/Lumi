/**
 * Yeona — 24절기 절입 시각 (포터블 JS · 국가·로케일 무관 · 순수)
 *
 * ★**이 파일이 있는 이유**: KASI 절기 API 는 **2000~2028 만** 답한다(회차 `0183` 실측 · 이분 탐색).
 *   지금 사용자 대부분은 그 구간 **밖**에서 태어났고, 월주는 절기 없이는 세울 수 없다.
 *   ⇒ 지시 `0184` 판정: **천문식으로 계산하되, 1차 대조표를 통과한 뒤에만 싣는다.**
 *
 * ── 출처 (표 상수는 전부 여기서 왔다) ────────────────────────────────────
 *   · Jean Meeus, *Astronomical Algorithms*, 2nd ed. (Willmann-Bell, 1998)
 *       7장 율리우스일 · 22장 장동(주요 4항 · 0.5" 정확도) · 25장 태양의 위치(higher accuracy)
 *       부록 III VSOP87D 요약 계수표(Bretagnon & Francou 1988 의 요약판) — 아래 `L*`·`R*`
 *   · ΔT(= TT − UT): Espenak & Meeus 다항식(NASA Eclipse Web Site) — **1900~2050 구간만** 옮겼다.
 *
 * ── ★검증(이 파일을 실을 자격) ───────────────────────────────────────────
 *   게이트 **S1**(`engine/solarterms.kasi.test.js` · 1차 대조표 `kasi-solarterms-2000-2028.json` 696건):
 *     날짜 **695/696**(불일치 1 = 표 자체의 결함 · 아래) · 시각 오차 **max 1분 · p50 0분** ·
 *     분 단위 완전일치 **624/692**(예외 넷 제외).
 *   ★**대조표 창 밖의 다리 둘**(출판된 검산값 — KASI 창 2000~2028 밖이다):
 *     · Meeus 27장 예제: 1962 하지 = 1962-06-21 **21:24:42 TD** ↔ 이 식 21:24:41.1 (**0.9초** 차)
 *     · Meeus 25.b 예제: 1992-10-13.0 TD 겉보기 황경 199°54'21.6" ↔ 이 식 199°54'21.94" (**0.4"** 차)
 *   ⇒ 1940~1999 로 넓히는 것은 **추정이 아니라 검증된 함수의 정의역 확장**이다(지시 `0184` 머리).
 *
 * ⚠️★**이 식이 못 보는 것**: 대조표는 2000~2028 뿐이다. 그 밖의 연도는 위 검산값 **두 점**과
 *   「태양 황경은 매끄럽다」는 성질에 기댄다 — **전수 대조가 아니다.** 1900 미만·2050 초과는
 *   ΔT 다항식의 정의역 밖이라 **폴백하지 않고 던진다**(추측으로 채운 값이 조용한 오답을 만든다).
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0.
 * @module engine/solarterms
 */

/* ── VSOP87D 요약 계수 (Meeus 부록 III) ────────────────────────────────────
 * 각 행 [A, B, C] · 항 = A·cos(B + C·tau) · A 단위 1e-8 rad · tau = 율리우스 천년(TT 기준). */
const L0 = [
  [175347046, 0, 0], [3341656, 4.6692568, 6283.07585], [34894, 4.6261, 12566.1517],
  [3497, 2.7441, 5753.3849], [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715],
  [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097], [1324, 0.7425, 11506.7698],
  [1273, 2.0371, 529.691], [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
  [902, 2.045, 26.298], [857, 3.508, 398.149], [780, 1.179, 5223.694],
  [753, 2.533, 5507.553], [505, 4.583, 18849.228], [492, 4.205, 775.523],
  [357, 2.92, 0.067], [317, 5.849, 11790.629], [284, 1.899, 796.298],
  [271, 0.315, 10977.079], [243, 0.345, 5486.778], [206, 4.806, 2544.314],
  [205, 1.869, 5573.143], [202, 2.4458, 6069.777], [156, 0.833, 213.299],
  [132, 3.411, 2942.463], [126, 1.083, 20.775], [115, 0.645, 0.98],
  [103, 0.636, 4694.003], [102, 0.976, 15720.839], [102, 4.267, 7.114],
  [99, 6.21, 2146.17], [98, 0.68, 155.42], [86, 5.98, 161000.69],
  [85, 1.3, 6275.96], [85, 3.67, 71430.7], [80, 1.81, 17260.15],
  [79, 3.04, 12036.46], [75, 1.76, 5088.63], [74, 3.5, 3154.69],
  [74, 4.68, 801.82], [70, 0.83, 9437.76], [62, 3.98, 8827.39],
  [61, 1.82, 7084.9], [57, 2.78, 6286.6], [56, 4.39, 14143.5],
  [56, 3.47, 6279.55], [52, 0.19, 12139.55], [52, 1.33, 1748.02],
  [51, 0.28, 5856.48], [49, 0.49, 1194.45], [41, 5.37, 8429.24],
  [41, 2.4, 19651.05], [39, 6.17, 10447.39], [37, 6.04, 10213.29],
  [37, 2.57, 1059.38], [36, 1.71, 2352.87], [36, 1.78, 6812.77],
  [33, 0.59, 17789.85], [30, 0.44, 83996.85], [30, 2.74, 1349.87],
  [25, 3.16, 4690.48],
];
const L1 = [
  [628331966747, 0, 0], [206059, 2.678235, 6283.07585], [4303, 2.6351, 12566.1517],
  [425, 1.59, 3.523], [119, 5.796, 26.298], [109, 2.966, 1577.344],
  [93, 2.59, 18849.23], [72, 1.14, 529.69], [68, 1.87, 398.15],
  [67, 4.41, 5507.55], [59, 2.89, 5223.69], [56, 2.17, 155.42],
  [45, 0.4, 796.3], [36, 0.47, 775.52], [29, 2.65, 7.11],
  [21, 5.34, 0.98], [19, 1.85, 5486.78], [19, 4.97, 213.3],
  [17, 2.99, 6275.96], [16, 0.03, 2544.31], [16, 1.43, 2146.17],
  [15, 1.21, 10977.08], [12, 2.83, 1748.02], [12, 3.26, 5088.63],
  [12, 5.27, 1194.45], [12, 2.08, 4694], [11, 0.77, 553.57],
  [10, 1.3, 6286.6], [10, 4.24, 1349.87], [9, 2.7, 242.73],
  [9, 5.64, 951.72], [8, 5.3, 2352.87], [6, 2.65, 9437.76],
  [6, 4.67, 4690.48],
];
const L2 = [
  [52919, 0, 0], [8720, 1.0721, 6283.0758], [309, 0.867, 12566.152],
  [27, 0.05, 3.52], [16, 5.19, 26.3], [16, 3.68, 155.42],
  [10, 0.76, 18849.23], [9, 2.06, 77713.77], [7, 0.83, 775.52],
  [5, 4.66, 1577.34], [4, 1.03, 7.11], [4, 3.44, 5573.14],
  [3, 5.14, 796.3], [3, 6.05, 5507.55], [3, 1.19, 242.73],
  [3, 6.12, 529.69], [3, 0.31, 398.15], [3, 2.28, 553.57],
  [2, 4.38, 5223.69], [2, 3.75, 0.98],
];
const L3 = [
  [289, 5.844, 6283.076], [35, 0, 0], [17, 5.49, 12566.15],
  [3, 5.2, 155.42], [1, 4.72, 3.52], [1, 5.3, 18849.23], [1, 5.97, 242.73],
];
const L4 = [[114, 3.142, 0], [8, 4.13, 6283.08], [1, 3.84, 12566.15]];
const L5 = [[1, 3.14, 0]];
const R0 = [
  [100013989, 0, 0], [1670700, 3.0984635, 6283.07585], [13956, 3.05525, 12566.1517],
  [3084, 5.1985, 77713.7715], [1628, 1.1739, 5753.3849], [1576, 2.8469, 7860.4194],
  [925, 5.453, 11506.77], [542, 4.564, 3930.21], [472, 3.661, 5884.927],
  [346, 0.964, 5507.553], [329, 5.9, 5223.694], [307, 0.299, 5573.143],
  [243, 4.273, 11790.629], [212, 5.847, 1577.344], [186, 5.022, 10977.079],
  [175, 3.012, 18849.228], [110, 5.055, 5486.778], [98, 0.89, 6069.78],
  [86, 5.69, 15720.84], [86, 1.27, 161000.69], [65, 0.27, 17260.15],
  [63, 0.92, 529.69], [57, 2.01, 83996.85], [56, 5.24, 71430.7],
  [49, 3.25, 2544.31], [47, 2.58, 775.52], [45, 5.54, 9437.76],
  [43, 6.01, 6275.96], [39, 5.36, 4694], [38, 2.39, 8827.39],
  [37, 0.83, 19651.05], [37, 4.9, 12139.55], [36, 1.67, 12036.46],
  [35, 1.84, 2942.46], [33, 0.24, 7084.9], [32, 0.18, 5088.63],
  [32, 1.78, 398.15], [28, 1.21, 6286.6], [28, 1.9, 6279.55], [26, 4.59, 10447.39],
];
const R1 = [
  [103019, 1.10749, 6283.07585], [1721, 1.0644, 12566.1517], [702, 3.142, 0],
  [32, 1.02, 18849.23], [31, 2.84, 5507.55], [25, 1.32, 5223.69],
  [18, 1.42, 1577.34], [10, 5.91, 10977.08], [9, 1.42, 6275.96], [9, 0.27, 5486.78],
];
const R2 = [
  [4359, 5.7846, 6283.0758], [124, 5.579, 12566.152], [12, 3.14, 0],
  [9, 3.63, 77713.77], [6, 1.87, 5573.14], [3, 5.47, 18849.23],
];
const R3 = [[145, 4.273, 6283.076], [7, 3.92, 12566.15]];
const R4 = [[4, 2.56, 6283.08]];

const RAD = Math.PI / 180;
/** 태양의 하루 평균 이동(도) — 근찾기의 보폭과 「황경 편차 → 시간」 환산에 같이 쓴다. */
const DEG_PER_DAY = 0.9856473;
const norm360 = (x) => ((x % 360) + 360) % 360;
const series = (rows, tau) => {
  let s = 0;
  for (let i = 0; i < rows.length; i++) s += rows[i][0] * Math.cos(rows[i][1] + rows[i][2] * tau);
  return s;
};

/**
 * ★식의 판 번호 — **산출물이 어느 식에서 나왔는지** 말하기 위한 것이다(`tests/fixtures/derived/`).
 * 계수표·장동 항 수·ΔT 다항식 중 **하나라도 바뀌면 올린다.** 그러면 S1-c(624)도 같이 움직인다.
 */
export const FORMULA_VERSION = 'solarterms-1.0.0';

/** ★이 파일이 계산할 수 있는 연도 — ΔT 다항식의 정의역이 곧 한계다. 밖은 던진다. */
export const COMPUTABLE_YEARS = Object.freeze({ min: 1900, max: 2050 });
/** ★1차 대조표로 **전수 검증한** 구간. 그 밖은 검산값 두 점 + 매끄러움에 기댄다(위 머리말). */
export const VERIFIED_YEARS = Object.freeze({ min: 2000, max: 2028 });

/**
 * 지구 일심 황경 L(도) · 동경 R(AU). tau = (JDE − 2451545)/365250.
 * @param {number} jde TT 기준 율리우스일
 */
export function earthLR(jde) {
  const tau = (jde - 2451545) / 365250;
  const l = (series(L0, tau) + tau * (series(L1, tau) + tau * (series(L2, tau)
    + tau * (series(L3, tau) + tau * (series(L4, tau) + tau * series(L5, tau)))))) / 1e8;
  const r = (series(R0, tau) + tau * (series(R1, tau) + tau * (series(R2, tau)
    + tau * (series(R3, tau) + tau * series(R4, tau))))) / 1e8;
  return { L: norm360(l / RAD), R: r };
}

/**
 * 장동에 의한 황경차(도) — Meeus 22장 주요 4항(정확도 0.5" ≈ 시간으로 0.2분).
 * @param {number} jde TT 기준 율리우스일
 */
export function nutationLongitude(jde) {
  const t = (jde - 2451545) / 36525;
  const om = (125.04452 - 1934.136261 * t) * RAD;   // 달 승교점 평균황경
  const ls = (280.4665 + 36000.7698 * t) * RAD;     // 태양 평균황경
  const lm = (218.3165 + 481267.8813 * t) * RAD;    // 달 평균황경
  return (-17.20 * Math.sin(om) - 1.32 * Math.sin(2 * ls)
    - 0.23 * Math.sin(2 * lm) + 0.21 * Math.sin(2 * om)) / 3600;
}

/**
 * 태양 겉보기 황경(도) — 기하황경 → FK5 보정 → 장동 → 광행차.
 * @param {number} jde TT 기준 율리우스일
 * @returns {{lambda:number, R:number}}
 */
export function apparentSolarLongitude(jde) {
  const { L, R } = earthLR(jde);
  const theta = norm360(L + 180);          // 태양 기하 황경 = 지구 황경 + 180
  const fk5 = theta - 0.09033 / 3600;      // VSOP87 → FK5 (Meeus 25.9)
  return { lambda: norm360(fk5 + nutationLongitude(jde) - (20.4898 / 3600) / R), R };
}

/**
 * ΔT(초) = TT − UT. Espenak & Meeus 다항식. ⛔정의역 밖이면 **던진다**(폴백 금지).
 * @param {number} decimalYear
 */
export function deltaTSeconds(decimalYear) {
  const y = decimalYear;
  if (y >= 1900 && y < 1920) { const t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t * t + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
  if (y >= 1920 && y < 1941) { const t = y - 1920; return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3; }
  if (y >= 1941 && y < 1961) { const t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547; }
  if (y >= 1961 && y < 1986) { const t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718; }
  if (y >= 1986 && y < 2005) { const t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
  if (y >= 2005 && y <= 2050) { const t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
  throw new RangeError(`solarterms: year ${decimalYear} is outside ${COMPUTABLE_YEARS.min}..${COMPUTABLE_YEARS.max}`);
}

/**
 * 그레고리력 → 율리우스일(Meeus 7.1). `day` 는 소수 가능(시각 포함).
 * @param {number} y @param {number} m 1..12 @param {number} day
 */
export function jdFromGregorian(y, m, day) {
  let Y = y; let M = m;
  if (M <= 2) { Y -= 1; M += 12; }
  const A = Math.floor(Y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + day + B - 1524.5;
}

/**
 * 율리우스일 → 그레고리력 + 시각(Meeus 7장 역변환).
 * @param {number} jd
 * @returns {{year:number,month:number,day:number,hour:number,minute:number,second:number}}
 */
export function gregorianFromJD(jd) {
  const z = Math.floor(jd + 0.5);
  const f = jd + 0.5 - z;
  const alpha = Math.floor((z - 1867216.25) / 36524.25);
  const A = z + 1 + alpha - Math.floor(alpha / 4);
  const B = A + 1524;
  const C = Math.floor((B - 122.1) / 365.25);
  const D = Math.floor(365.25 * C);
  const E = Math.floor((B - D) / 30.6001);
  const dayF = B - D - Math.floor(30.6001 * E) + f;
  const day = Math.floor(dayF);
  const month = E < 14 ? E - 1 : E - 13;
  const year = month > 2 ? C - 4716 : C - 4715;
  let rest = (dayF - day) * 24;
  const hour = Math.floor(rest); rest = (rest - hour) * 60;
  const minute = Math.floor(rest);
  return { year, month, day, hour, minute, second: (rest - minute) * 60 };
}

/**
 * 24절기의 태양 황경(도) — 소한(285)에서 시작해 한 해를 돈다. 인덱스가 곧 절기 순서다.
 * 0=소한 1=대한 2=입춘 3=우수 4=경칩 5=춘분 6=청명 7=곡우 8=입하 9=소만 10=망종 11=하지
 * 12=소서 13=대서 14=입추 15=처서 16=백로 17=추분 18=한로 19=상강 20=입동 21=소설 22=대설 23=동지
 * ⚠️이름은 콘텐츠 팩 소관이다 — 이 파일은 **황경과 순서**만 안다(불변 #1).
 */
export const TERM_LONGITUDES = Object.freeze([285, 300, 315, 330, 345, 0, 15, 30, 45, 60, 75, 90,
  105, 120, 135, 150, 165, 180, 195, 210, 225, 240, 255, 270]);

/**
 * 달을 여는 12 절(節)의 황경 — 황경을 30 으로 나눈 나머지가 15 인 것들.
 * 중기(中氣)는 달을 열지 않는다(입춘=인월 · 경칩=묘월 … 소한=축월).
 */
export const MAJOR_TERM_LONGITUDES = Object.freeze(TERM_LONGITUDES.filter((l) => l % 30 === 15));

/**
 * 절(節)의 황경 → 그 절이 여는 월지 인덱스(0=자 … 2=인). 입춘(315)=인(2)에서 30도마다 하나씩.
 * @param {number} longitude
 */
export function monthBranchOfMajorTerm(longitude) {
  if (longitude % 30 !== 15) throw new RangeError(`solarterms: ${longitude} is not a month-opening term`);
  return ((Math.round((longitude - 315) / 30) + 2) % 12 + 12) % 12;
}

/**
 * 목표 황경에 이르는 순간(TT 율리우스일) — 그 연도 안에서 처음 만나는 지점.
 * 1월 1일의 황경에서 출발해 뉴턴 반복(태양은 하루 약 0.9856도).
 * @param {number} year @param {number} targetLongitude
 */
export function termInstantTT(year, targetLongitude) {
  if (year < COMPUTABLE_YEARS.min || year > COMPUTABLE_YEARS.max) {
    throw new RangeError(`solarterms: year ${year} is outside ${COMPUTABLE_YEARS.min}..${COMPUTABLE_YEARS.max}`);
  }
  const jan1 = jdFromGregorian(year, 1, 1);
  let jde = jan1 + norm360(targetLongitude - apparentSolarLongitude(jan1).lambda) / DEG_PER_DAY;
  for (let i = 0; i < 12; i++) {
    let d = targetLongitude - apparentSolarLongitude(jde).lambda;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    jde += d / DEG_PER_DAY;
    if (Math.abs(d) < 1e-9) break;
  }
  return jde;
}

/**
 * 한 절기의 절입 순간을 **KST 달력시각**으로. TT → UT(ΔT) → +9h.
 * @param {number} year @param {number} longitude
 * @returns {{longitude:number, jdeTT:number, jdKST:number, year:number, month:number, day:number, hour:number, minute:number, second:number}}
 */
export function solarTermInstant(year, longitude) {
  const tt = termInstantTT(year, longitude);
  const jdKST = tt - deltaTSeconds(year) / 86400 + 9 / 24;
  return { longitude, jdeTT: tt, jdKST, ...gregorianFromJD(jdKST) };
}

/**
 * 한 해의 24절기 — 소한부터 동지까지 순서대로.
 * @param {number} year
 */
export function solarTermsOfYear(year) {
  return TERM_LONGITUDES.map((lon) => solarTermInstant(year, lon));
}

/**
 * ★연 단위 메모(순수 함수의 캐시) — `sajuProfile` 한 번이 절입 12~24개를 부르고,
 * 절입 하나가 VSOP 190항 × 뉴턴 반복이라 캐시가 없으면 화면이 눈에 띄게 느려진다.
 * ⚠️**결정론에 영향 없다** — 같은 입력이면 같은 값이고, 캐시는 그 값을 두 번 안 세는 것뿐이다.
 * (시계·난수·저장소를 안 쓰므로 불변 #3 과 무관하다.)
 */
const YEAR_MAJORS = new Map();
/**
 * ★**export 로 올렸다**(`0194` 조건 4) — `luck.js` 가 대운 때문에 **같은 캐시를 복제**하고 있었다
 * (`0192` 에는 이 파일이 허용 목록 밖이라 복제가 옳았고, 이번 회차에 열려서 지웠다).
 * ⚠️반환은 **`jdKST` 내림차순**이고 원소는 `{lon, at}` 다 — `solarMonthAt` 이 「지나간 절기 중 가장 최근」을
 *   찾느라 그렇게 정렬돼 있다. 오름차순이 필요하면 부르는 쪽이 정렬한다(여기서 두 벌을 만들지 않는다).
 * @param {number} year @returns {{lon:number, at:ReturnType<typeof solarTermInstant>}[]}
 */
export function majorsOfYear(year) {
  let hit = YEAR_MAJORS.get(year);
  if (!hit) {
    hit = MAJOR_TERM_LONGITUDES.map((lon) => ({ lon, at: solarTermInstant(year, lon) }))
      .sort((a, b) => b.at.jdKST - a.at.jdKST);
    YEAR_MAJORS.set(year, hit);
  }
  return hit;
}

/**
 * 어떤 순간의 **절기월**(월지 + 절기년). 월주와 연주가 같이 여기서 나온다.
 *
 * ★경계 규칙 — 두 가지다:
 *   · 생시를 **아는** 경우: 절입 **순간**과 비교한다(그 시각 0분으로 본다 — 우리 모델의 생시는 정수 시각이다).
 *   · 생시를 **모르는** 경우: **절입일은 새 달에 넣는다**(날짜 단위 만세력의 관행 ·
 *     회차 `0183` 의 절기월 재구성과 같은 규약). ⚠️이날 태어난 사람의 약 60%가
 *     실제로는 앞 달일 수 있다 — 그것이 `precision: partial` 후보다(02장 §5).
 *
 * @param {number} y @param {number} m 1..12 @param {number} d
 * @param {number} [hour] 0..23. 없으면 날짜 규칙.
 * @returns {{branch:number, termYear:number, longitude:number}} branch=월지 · termYear=입춘 기준 절기년
 */
export function solarMonthAt(y, m, d, hour) {
  const hasHour = Number.isInteger(hour) && hour >= 0 && hour <= 23;
  // 날짜 규칙은 「그날 00:00 이후의 절입도 이미 지난 것으로 본다」 ⇒ 하루의 끝(23:59:59)에 세운다.
  const jdKST = jdFromGregorian(y, m, d + (hasHour ? hour / 24 : (1 - 1 / 86400)));
  // 직전 절(節)을 찾는다. 연초에는 앞 해의 소한(축월)까지 거슬러야 한다.
  for (let yy = y; yy >= y - 1; yy--) {
    for (const { lon, at } of majorsOfYear(yy)) {
      if (at.jdKST <= jdKST) {
        // 절기년은 입춘에서 넘어간다 — 입춘 전이면 앞 해다.
        const ipchun = majorsOfYear(yy).find((x) => x.lon === 315).at.jdKST;
        return { branch: monthBranchOfMajorTerm(lon), longitude: lon, termYear: jdKST >= ipchun ? yy : yy - 1 };
      }
    }
  }
  throw new RangeError(`solarterms: no preceding major term for ${y}-${m}-${d}`);
}
