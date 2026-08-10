/**
 * CW-C C-2 — "왜 이렇게 나왔나요?" 의 **reason 소스 리졸버**(계획 §6 W-B B-2).
 *
 * ── 왜 이 모듈이 필요한가 ────────────────────────────────────────────────
 * 접기 안의 3줄은 "결과를 실제로 만든 근거"를 짚어야 한다. 임의 문장을 뽑으면 죽은 UI 다.
 * 그런데 **엔진은 픽한 셀의 메타데이터를 돌려주지 않는다**(text 만 반환 · 계획 §1-3).
 * 엔진에 reason 반환을 추가하면 `engine/` diff 0 계약이 깨진다. → 웹에서 **텍스트 역인덱스**로
 * 복원한다: 화면에 실제로 렌더된 문장을 콘텐츠 팩에서 되찾아 그 셀의 `reason` 을 읽는다.
 *
 * ── 우선순위(결정론 · 랜덤 0) ────────────────────────────────────────────
 *   1) 셀에 `reason` 이 있으면 **그대로**(GUIDE §6 "엔진 우선순위 = 왜? 접기와 자동 일치")
 *   2) 부재(레거시 셀)면 그날 가장 두드러진 **엔진 신호** 순으로:
 *      Context 칩 선택됨 > **추세(C-4 재계산)** > 개인일 수 > 시간대(타임라인 슬롯) > 오행
 *   3) 2인 표면(궁합·그사람)은 relationAxes 5축 중 **중립이 아닌 첫 축**을 근거로 삼는다
 *   4) 모임 보드는 N인 조합 → 'combo' 고정(GUIDE §6 "조합의 결(모임)")
 *
 * 순수 · 저장/네트워크/DOM 0 · 한글 리터럴 0(문장은 콘텐츠 팩 소관).
 * @module web/reasonSource
 */

/** GUIDE §6 reason 소스 10종(= golden-lint REASONS_10 · discovery.json why 키). */
export const REASON_SOURCES = Object.freeze([
  'element', 'zodiac', 'date', 'numerology', 'hour', 'biorhythm', 'distance', 'recent', 'context', 'combo',
]);

/** 모임 보드(3d)의 근거는 언제나 "조합의 결" — N인 조합엔 개인 신호가 성립하지 않는다. */
export const BOARD_REASON_SOURCE = 'combo';

/** relationAxes 축 → reason 소스. 'saju'(사주 합)·'star'(별자리 원소)는 10종에 직접 대응이 없어
 *  가장 가까운 소스로 접는다: saju=생시/사주 구조 → 'hour', star=별자리 = 띠와 같은 상징 축 → 'zodiac'.
 *  tarot 은 근거가 아니라 해석 장치라 매핑하지 않는다(중립 취급). */
const AXIS_REASON = Object.freeze({
  zodiac: 'zodiac',
  element: 'element',
  saju: 'hour',
  star: 'zodiac',
});

/**
 * ★**리드 엔진(L1) → 그 엔진이 저자인 셀이 선언해야 할 reason 소스** — SSOT.
 *
 * 근거(짐작 금지 · 전부 이 파일 안에 있다): `REASON_SOURCES`(`:22-24`) 10종에는 `saju`·`starsign`
 * 이 **없다**. 그래서 위 `AXIS_REASON`(`:32-37`)이 이미 같은 접기를 한다 — `saju`(사주 구조/생시)
 * → `'hour'` · `star`(별자리 = 띠와 같은 상징 축) → `'zodiac'`. 리드 엔진 4종도 **같은 표에 접는다**
 * (두 곳에서 다르게 접으면 배지 ↔ "왜?" 접기가 다른 엔진을 가리킨다).
 *
 * ★**정의는 여기 한 곳뿐이다.** `.claude/skills/lumi-qa/ritual-lint.mjs` 축 ③(저자 귀속)이
 * 이 상수를 **import** 한다(복사 금지 — 두 곳에 두면 드리프트한다. 선례: `tools/reason-reach.mjs`
 * 가 이미 이 모듈을 import 한다). 값은 `content/ko/lead.json:8` "리드 엔진 셀은 그 엔진의
 * reason 만 선언한다"(GUIDE §6-1)와 짝이다.
 *
 * ⚠️ **미등재 엔진은 폴백하지 않는다** — 소비처(린트·렌더)가 `undefined` 를 보고 터지게 둔다.
 * 추측 폴백이 조용한 오답을 만든다(엔진이 늘면 여기 같이 등재한다).
 * @type {Readonly<Record<string,string>>}
 */
export const LEAD_REASON = Object.freeze({
  numerology: 'numerology',
  saju: 'hour',
  starsign: 'zodiac',
  element: 'element',
});

/** 축별 "특징 없음" 키 — 이게 나오면 그 축은 근거가 못 된다(다음 축으로). */
const AXIS_NEUTRAL_KEYS = Object.freeze({
  zodiac: ['none'],
  element: ['neutral'],
  saju: ['neutral'],
  star: ['neutral'],
});

/** 2인 표면 축 탐색 순서(고정 = 결정론). relationAxisKeys 의 선언 순서와 동일. */
const PAIR_AXIS_ORDER = Object.freeze(['zodiac', 'element', 'saju', 'star']);

/**
 * 콘텐츠 셀 텍스트 → reason 역인덱스.
 *
 * 총운(overall)은 P9 2파트 조립(observe 셀 + advise 셀)이라 화면 문장이 **한 셀의 text 와
 * 일치하지 않는다.** 그래서 `text`·`observe`·`advise` 세 표면을 모두 색인하고, 조회는
 * "긴 것부터 포함(includes)" 으로 한다(짧은 조각이 긴 문장을 가로채지 않게).
 *
 * ★ 입력 shape 2종을 모두 받는다: 원시 셀 배열(팩 JSON) **과** `loadFortunePack` 결과
 * (`{fragments:[...], actions, lucky, …}` 래퍼). 배열만 받게 두면 호출부가 래퍼를 넘겼을 때
 * 조용히 **빈 인덱스**가 되어 근거가 언제나 폴백으로 떨어진다(실측 사고 — 화면 전부 numerology).
 *
 * @param {Array<object>|{fragments?:Array<object>}} pack fortune 팩(셀 배열 또는 로더 래퍼)
 * @returns {{entries: Array<{text:string, reason:string}>}} 조회용 인덱스(길이 내림차순)
 */
export function buildCellReasonIndex(pack) {
  const cells = Array.isArray(pack) ? pack : pack && Array.isArray(pack.fragments) ? pack.fragments : null;
  const seen = new Map();
  const add = (text, reason) => {
    const s = typeof text === 'string' ? text.trim() : '';
    if (!s || !reason || !REASON_SOURCES.includes(reason)) return;
    if (!seen.has(s)) seen.set(s, reason);
  };
  const observed = new Map(); // tier1: 관찰부·전문
  const advised = new Map(); // tier2: 행동부
  const put = (map, text, reason) => {
    const s = typeof text === 'string' ? text.trim() : '';
    if (!s || !reason || !REASON_SOURCES.includes(reason)) return;
    if (!map.has(s)) map.set(s, reason);
  };
  if (cells) {
    for (const cell of cells) {
      if (!cell || typeof cell !== 'object' || !cell.reason) continue;
      put(observed, cell.observe, cell.reason);
      put(observed, cell.text, cell.reason);
      put(advised, cell.advise, cell.reason);
    }
  }
  const sorted = (map) =>
    [...map.entries()].map(([text, reason]) => ({ text, reason })).sort((a, b) => b.text.length - a.text.length);
  // ★ 2계층인 이유: 총운은 observe 셀 + advise 셀이 **다른 셀에서** 조립된다. 근거("무엇을 봤나")는
  //   관찰 문장에 있으므로 관찰부가 항상 이긴다. 행동부는 관찰부가 하나도 안 맞을 때만 쓴다
  //   (레거시 관찰부 + 신규 행동부 조합에서 행동의 reason 이 관찰을 참칭하는 걸 막는다).
  const entries = sorted(observed);
  return { entries, observed: entries, advised: sorted(advised) };
}

/**
 * 렌더된 문장에서 reason 복원. 미등록(레거시 셀·조립 변형)이면 null → 호출부가 폴백.
 * @param {{entries:Array<{text:string,reason:string}>}|null} index buildCellReasonIndex 결과
 * @param {string} text 화면에 실제로 렌더된 문장
 * @returns {string|null} reason 소스 또는 null
 */
export function reasonOfText(index, text) {
  const hay = typeof text === 'string' ? text.trim() : '';
  if (!hay || !index) return null;
  const tiers = [index.observed || index.entries, index.advised].filter(Array.isArray);
  for (const tier of tiers) {
    for (const e of tier) {
      if (hay === e.text || hay.includes(e.text)) return e.reason;
    }
  }
  return null;
}

/**
 * 솔로 표면(오늘 1d · 회사 3b · 그사람 6f)의 reason 소스.
 * @param {object} opts
 * @param {{entries:Array}|null} [opts.index] 셀 역인덱스
 * @param {string} [opts.heroText] 화면 히어로 문장(1순위 근거)
 * @param {boolean} [opts.hasContext] Context 칩(C-3)이 선택돼 결과에 반영됐는가
 * @param {number|null} [opts.personalDay] 개인일 수(1..9) — 있으면 수비학 근거 성립
 * @param {string|null} [opts.timelineSlot] 두드러진 타임라인 슬롯 — 있으면 시간대 근거 성립
 * @param {string|null} [opts.recentTrend] C-4 재계산 추세('rising'|'steady'|'falling')
 *        ★ W-C 승격: 'steady' 는 "달라진 게 없다" 라 근거로 삼을 만한 신호가 아니다 —
 *        추세가 실제로 **꺾인 날**(rising/falling)에만 근거가 된다. 미전달(기본 null)이면
 *        W-B 와 동일하게 동작한다(순수 가산 · 기존 호출부 회귀 0).
 * @returns {string} reason 소스(항상 10종 중 하나 — 최종 폴백 'element')
 */
export function soloReasonSource({
  index = null,
  heroText = '',
  hasContext = false,
  personalDay = null,
  timelineSlot = null,
  recentTrend = null,
} = {}) {
  // ★ Context 를 셀 역인덱스보다 **먼저** 본다(2026-08-07 · 2인과 일관).
  //   근거 = `pairReasonSource()` 가 이미 `if (hasChapter) return 'context'` 를 축 순회보다 앞에 둔다
  //   ("사용자가 준 맥락이 결과를 갈랐다면 그게 가장 정직한 근거"). 같은 판단의 solo 판이 없었다.
  //   ⚠️ R1(L1 리드 로테이션) 후 `fromCell` 이 항상 hit 하게 되므로, 이 줄이 없으면
  //      **사용자가 칩을 골라 결과가 실제로 갈렸는데도** 근거가 리드 엔진으로 덮인다.
  //   ⚠️ 이 순서 변경은 R1 이전에도 동작을 바꾼다 — 칩 선택 + reason 보유 셀이 겹치는 렌더에서
  //      근거가 셀 선언 → 'context' 로 이동한다(의도된 변경 · 테스트로 잠금).
  if (hasContext) return 'context';
  const fromCell = reasonOfText(index, heroText);
  if (fromCell) return fromCell;
  if (recentTrend === 'rising' || recentTrend === 'falling') return 'recent';
  if (Number.isFinite(personalDay)) return 'numerology';
  if (timelineSlot) return 'hour';
  return 'element';
}

/**
 * 2인 표면(친목 3a · 소개팅 3c)의 reason 소스 — relationAxes 5축 중 **중립이 아닌 첫 축**.
 * 전 축이 중립이면 관계 자체의 결(거리)이 유일한 근거 → 'distance'.
 * @param {{axes?:Array<{axis:string,key:string}>}|null} rax relationAxes 결과
 * @param {boolean} [hasChapter] 챕터 렌즈(C-5)가 선택돼 결과에 반영됐는가
 * @returns {string} reason 소스
 */
export function pairReasonSource(rax, hasChapter = false) {
  // 챕터를 골랐다면 사용자가 준 맥락이 결과를 실제로 갈랐다 → 그게 가장 정직한 근거.
  if (hasChapter) return 'context';
  const axes = rax && Array.isArray(rax.axes) ? rax.axes : [];
  const byAxis = new Map(axes.map((a) => [a && a.axis, a && a.key]));
  for (const axis of PAIR_AXIS_ORDER) {
    const key = byAxis.get(axis);
    if (!key) continue;
    if ((AXIS_NEUTRAL_KEYS[axis] || []).includes(key)) continue;
    return AXIS_REASON[axis] || 'element';
  }
  return 'distance';
}

export default {
  REASON_SOURCES,
  BOARD_REASON_SOURCE,
  LEAD_REASON,
  buildCellReasonIndex,
  reasonOfText,
  soloReasonSource,
  pairReasonSource,
};
