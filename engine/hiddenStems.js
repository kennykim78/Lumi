/**
 * Yeona — 지장간(支藏干) (포터블 JS · 국가·로케일 무관 · 순수) ★L2 재료
 *
 * ⛔**이 표는 통근(通根) 판정에만 쓴다**(spec-v2 05장 §1-b). 지지 십성 확장(L1-b)은 **안 한다** —
 *   05장이 통근만 쓰기로 했고(제8조), 쓰지도 않을 값을 얹으면 다음 사람이 그것을 근거로 삼는다.
 * ⛔텍스트 0 · 월률분야 **일수(세기)** 0 — 있고 없음만 본다(05장 §1-b).
 *
 * ── ★출처와 갈림 (지시 `0188` 조건 1 · 계보 둘 · 표 값만 · 인용 0) ────────
 *   | 계보 | 출처 | 子·卯·午·酉 여기 | 亥 여기 |
 *   |---|---|---|---|
 *   | 한국 명리(월률분야 계열) | `ko.wikipedia 지장간` | **적는다**(壬·甲·丙·庚) | **戊** |
 *   | 중국 통용 요약표 | 중국어 명리 해설(sohu·zhihu 계열) | **안 적는다**(정기만) | **없다**(壬甲) |
 *
 *   ⇒ 한국 계보가 **12/12 로 05장 표와 일치** ⇒ **05장 표를 따른다**(감독 표 · 발주 지시).
 *   ★**갈림이 통근에 닿는 칸은 하나뿐이다** — `亥의 戊`. 나머지 넷(子·卯·午·酉의 여기)은
 *     **본기와 같은 오행**이라 통근 규칙이 애초에 세지 않는다(아래 §통근). 그 사실이
 *     「예외 코드 없이 표에서 나온다」는 05장 마지막 줄의 뜻이다.
 *   갈린 값은 `CHINESE_SHORT_VARIANT` 로 **들고 있는다** — 감독이 계보를 바꾸면 그 목록만 뺀다.
 *
 * ── 통근 규칙 (05장 §1-b) ────────────────────────────────────────────────
 *   본기는 이미 채점표(§1-a)가 셌다 ⇒ 통근은 **중기·여기 중 본기와 다른 오행**만 본다.
 *   거기에 일간 오행이 있으면 그 지지에서 **+3**(지지당 1회).
 *   ★子·卯·酉 가 0 이 되는 것은 **예외가 아니라 이 규칙의 결과**다(여기가 본기와 같은 오행이다).
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0.
 * @module engine/hiddenStems
 */
import { STEM_EL, BRANCH_EL } from './saju.js';

/**
 * 지지(0자..11해) → 지장간 천간 인덱스. `mid`·`residual` 은 없으면 `null`.
 * 05장 §1-b 표 그대로: 정기(본기) · 중기 · 여기.
 * @type {readonly {main:number, mid:number|null, residual:number|null}[]}
 */
export const HIDDEN_STEMS = Object.freeze([
  { main: 9, mid: null, residual: 8 },  // 子 癸 · — · 壬
  { main: 5, mid: 7, residual: 9 },     // 丑 己 · 辛 · 癸
  { main: 0, mid: 2, residual: 4 },     // 寅 甲 · 丙 · 戊
  { main: 1, mid: null, residual: 0 },  // 卯 乙 · — · 甲
  { main: 4, mid: 9, residual: 1 },     // 辰 戊 · 癸 · 乙
  { main: 2, mid: 6, residual: 4 },     // 巳 丙 · 庚 · 戊
  { main: 3, mid: 5, residual: 2 },     // 午 丁 · 己 · 丙
  { main: 5, mid: 1, residual: 3 },     // 未 己 · 乙 · 丁
  { main: 6, mid: 8, residual: 4 },     // 申 庚 · 壬 · 戊
  { main: 7, mid: null, residual: 6 },  // 酉 辛 · — · 庚
  { main: 4, mid: 3, residual: 7 },     // 戌 戊 · 丁 · 辛
  { main: 8, mid: 0, residual: 4 },     // 亥 壬 · 甲 · 戊
].map(Object.freeze));

/**
 * ⚠️**갈린 계보(중국 통용 요약표)가 빼는 칸** — 쓰지 않는다. **적어 두는 이유**는
 * 십이운성 때와 같다: 「갈림이 있었다」를 문장으로만 두면 다음 사람이 어느 칸인지 다시 찾는다.
 * ★이 중 **통근에 실제로 닿는 것은 `亥`(戊) 하나**다 — 나머지 넷은 본기와 같은 오행이라
 *   어느 표를 쓰든 통근 가산이 0 이다(`hiddenStems.test.js: H4` 가 값으로 든다).
 * @type {readonly {branch:number, drops:'residual'}[]}
 */
export const CHINESE_SHORT_VARIANT = Object.freeze([
  { branch: 0, drops: 'residual' },   // 子 — 壬 을 안 적는다
  { branch: 3, drops: 'residual' },   // 卯 — 甲
  { branch: 6, drops: 'residual' },   // 午 — 丙
  { branch: 9, drops: 'residual' },   // 酉 — 庚
  { branch: 11, drops: 'residual' },  // ★亥 — 戊 (통근에 닿는 유일한 칸)
].map(Object.freeze));

const inRange = (b) => Number.isInteger(b) && b >= 0 && b <= 11;

/**
 * 그 지지에서 **통근을 만들 수 있는 오행들** — 중기·여기 중 **본기와 다른 오행**만.
 * ★본기는 채점표가 이미 셌다(05장 §1-a) ⇒ 여기서 또 세면 같은 글자를 두 번 세는 것이다.
 * @param {number} branch 0..11
 * @returns {import('./types').Element[]} 중복 없는 오행 목록(0~2개)
 */
export function rootElementsOf(branch) {
  if (!inRange(branch)) throw new RangeError(`hiddenStems: branch ${branch}`);
  const { main, mid, residual } = HIDDEN_STEMS[branch];
  const mainEl = STEM_EL[main];
  const out = [];
  for (const s of [mid, residual]) {
    if (s === null) continue;
    const el = STEM_EL[s];
    if (el === mainEl) continue;      // ★子·卯·酉 가 비는 자리 — 예외가 아니라 이 줄의 결과다
    if (!out.includes(el)) out.push(el);
  }
  return out;
}

/**
 * 일간 오행이 이 지지에 통근하나(05장 §1-b · 지지당 1회).
 * @param {import('./types').Element} dayEl 일간 오행
 * @param {number} branch 0..11
 */
export function isRootedIn(dayEl, branch) {
  return rootElementsOf(branch).includes(dayEl);
}
