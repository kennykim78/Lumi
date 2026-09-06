/**
 * Yeona — 십성(十星) (포터블 JS · 국가·로케일 무관 · 순수) ★L1
 *
 * 일간(日干)을 기준점으로, 원국의 다른 글자가 나와 어떤 관계인지 열 갈래로 부른다.
 * ⛔**텍스트 0** — 해설·이름 표기는 콘텐츠 팩 소관이다(불변 #1). 이 파일은 **키만** 안다.
 *
 * ── 규칙 (spec-v2 04장 §2 · `0169` 에서 검산 완료) ────────────────────────
 *   오행 관계 5 × 음양 같음/다름 2 = **10**. 새 외부 데이터가 필요 없다 —
 *   재료가 전부 엔진에 있다: `STEM_EL`·`BRANCH_EL`(`saju.js`) · `elementDirection`(`element.js`) ·
 *   음양 = **천간 인덱스 짝/홀**(0갑=양 · 1을=음 …).
 *
 * | 오행 관계(일간 기준) | 음양 같음 | 음양 다름 |
 * |---|---|---|
 * | 같은 오행 | 비견 bigyeon | 겁재 geopjae |
 * | 내가 生   | 식신 siksin  | 상관 sanggwan |
 * | 내가 剋   | 편재 pyeonjae | 정재 jeongjae |
 * | 나를 剋   | 편관 pyeongwan | 정관 jeonggwan |
 * | 나를 生   | 편인 pyeonin | 정인 jeongin |
 *
 * ── ⚠️★지지의 음양은 **인덱스 짝/홀이 아니다** ────────────────────────────
 *   지지에서 십성을 뽑을 때는 **본기(本氣 · 지장간의 정기)** 천간으로 환산한다.
 *   오행은 `BRANCH_EL` 과 12/12 같지만 **음양이 네 자리에서 갈린다**:
 *     子(0) 인덱스=양 ↔ 본기 癸=**음** · 午(6) 양 ↔ 丁=**음** · 巳(5) 음 ↔ 丙=**양** · 亥(11) 음 ↔ 壬=**양**
 *   ⇒ 그 넷에서 **정/편이 뒤집힌다.** 어느 쪽을 쓰는지 안 적으면 다음 사람이 반대로 짠다.
 *   ★이 파일은 **본기**를 쓴다(지시 `0186` 조건 2 · 명리 통용).
 *   ⛔**중기·여기(지장간 나머지)는 이 회차 0** — L1-b(04장 §미지).
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0.
 * @module engine/sipseong
 */
import { elementDirection } from './element.js';
import { STEM_EL, BRANCH_EL } from './saju.js';

/**
 * 십성 키 — ★**순서가 곧 규약**이다(같은 오행 → 내가生 → 내가剋 → 나를剋 → 나를生 · 각 쌍은 같음/다름).
 * 표기(한자·한글·베트남어)는 콘텐츠 팩이 소유한다.
 * @type {readonly string[]}
 */
export const SIPSEONG_KEYS = Object.freeze([
  'bigyeon', 'geopjae',      // 비견 · 겁재
  'siksin', 'sanggwan',      // 식신 · 상관
  'pyeonjae', 'jeongjae',    // 편재 · 정재
  'pyeongwan', 'jeonggwan',  // 편관 · 정관
  'pyeonin', 'jeongin',      // 편인 · 정인
]);

/** `elementDirection` 의 방향 키 → [음양 같음, 음양 다름] 십성. */
const BY_DIRECTION = Object.freeze({
  same: ['bigyeon', 'geopjae'],
  aFeedsB: ['siksin', 'sanggwan'],       // 일간이 상대를 生
  aControlsB: ['pyeonjae', 'jeongjae'],  // 일간이 상대를 剋
  bControlsA: ['pyeongwan', 'jeonggwan'], // 상대가 일간을 剋
  bFeedsA: ['pyeonin', 'jeongin'],       // 상대가 일간을 生
});

/**
 * 지지 → **본기(本氣)** 천간 인덱스. 정기(正氣) 하나만 — 중기·여기는 안 쓴다(L1-b).
 * 자癸 축己 인甲 묘乙 진戊 사丙 오丁 미己 신庚 유辛 술戊 해壬.
 * ★검산: 이 표가 주는 **오행**은 `BRANCH_EL` 과 12/12 같아야 한다(`sipseong.test.js` T5 가 잠근다) —
 *   같지 않으면 둘 중 하나가 틀린 것이고, 이 표만 고쳐서 맞추면 그 순간 근거가 사라진다.
 * @type {readonly number[]}
 */
export const BRANCH_MAIN_STEM = Object.freeze([9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]);

/** 천간 음양 — 짝수 인덱스가 양(甲丙戊庚壬). */
export const isYangStem = (stem) => stem % 2 === 0;

/**
 * 일간 기준 십성 — **천간 대 천간**.
 * @param {number} dayStem 일간 0..9
 * @param {number} otherStem 상대 천간 0..9
 * @returns {string} `SIPSEONG_KEYS` 중 하나
 */
export function sipseongOf(dayStem, otherStem) {
  if (!Number.isInteger(dayStem) || dayStem < 0 || dayStem > 9) throw new RangeError(`sipseong: dayStem ${dayStem}`);
  if (!Number.isInteger(otherStem) || otherStem < 0 || otherStem > 9) throw new RangeError(`sipseong: otherStem ${otherStem}`);
  const dir = elementDirection(STEM_EL[dayStem], STEM_EL[otherStem]).key;
  const pair = BY_DIRECTION[dir];
  // ⛔`neutral` 은 오행 다섯에서 나올 수 없다 — 나오면 표가 깨진 것이므로 조용히 폴백하지 않는다.
  if (!pair) throw new Error(`sipseong: unexpected element direction ${dir}`);
  return isYangStem(dayStem) === isYangStem(otherStem) ? pair[0] : pair[1];
}

/**
 * 일간 기준 십성 — **천간 대 지지**(지지는 본기로 환산).
 * @param {number} dayStem 일간 0..9
 * @param {number} branch 지지 0..11
 */
export function sipseongOfBranch(dayStem, branch) {
  if (!Number.isInteger(branch) || branch < 0 || branch > 11) throw new RangeError(`sipseong: branch ${branch}`);
  return sipseongOf(dayStem, BRANCH_MAIN_STEM[branch]);
}

/**
 * 원국 전체의 십성 — 기준점(일간)을 뺀 **일곱 글자**(생시가 없으면 다섯).
 *
 * ★**일간 자리는 비운다** — 자기 자신은 십성이 아니다(비견은 「다른 글자가 나와 같을 때」다).
 *   `day.stem = null` 로 **명시적으로** 남긴다(키를 빼면 「안 센 것」과 「없는 것」이 같아진다).
 *
 * @param {{year:number[],month:number[],day:number[],hour?:number[]}} pillars `sajuProfile().pillars`
 * @returns {{year:{stem:string,branch:string}, month:{stem:string,branch:string},
 *            day:{stem:null,branch:string}, hour?:{stem:string,branch:string}}}
 */
export function tenGodsOf(pillars) {
  const dayStem = pillars.day[0];
  const of = (p) => ({ stem: sipseongOf(dayStem, p[0]), branch: sipseongOfBranch(dayStem, p[1]) });
  /** @type {any} */
  const out = {
    year: of(pillars.year),
    month: of(pillars.month),
    day: { stem: null, branch: sipseongOfBranch(dayStem, pillars.day[1]) },
  };
  if (Array.isArray(pillars.hour)) out.hour = of(pillars.hour);
  return out;
}
