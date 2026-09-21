/**
 * LUMI — **궁합 면**이 쓰는 팩 키 지도(09장 §1·§2 · 판정 `0282` §3 뼈대)
 *
 * ★**한 줄**: 「궁합 걸음 넷 · 어느 슬롯에 어느 팩 키가 앉나」를 **한 곳**에 둔다.
 *
 * ⚠️★★**정본은 이 파일이 아니다 — 재료표다**(`web/v2StepKeys.js` 와 같은 규약).
 *   `web/v2CoupleKeys.test.js` 가 `material()` × `stepKeys()` 로 **다시 계산해** 이 지도와 댄다
 *   (상수 ⑩ — 잠그려는 것 **바깥**의 값과 댄다). 재료표가 움직이면 **이 지도가 운다**.
 *
 * ★**걸음 넷**(09장 §1): 끌림 → 긴장 → 흐름 → 이해.
 *   | 걸음 | 여는 층 | 이 지도가 주는 것 |
 *   |---|---|---|
 *   | 끌림 | `relation.natal.aToB` | `{attract}` **4 갈래**(용신 有無 × 희신 有無 · 09장 §2-a 규약 5) |
 *   | 긴장 | `relation.directional.aToB` | `{tension}` × 밴드 5 |
 *   | 흐름 | `relation.directional.bToA` + `relation.current` | `{flow_couple}` × 밴드 5 |
 *   | 이해 | 넷의 합류 | `{understand}` · `{story}` × 밴드 5 |
 *
 * ⛔**이 지도가 안 정하는 것**(규칙이 없는 자리 — `web/skeletonTemp.js` 가 센다):
 *   · 끌림 걸음의 `{signal}`·`{interp}` **밴드** — 여는 층 `natal.aToB` 에 **밴드가 없다**(09장 §2-a 규약 5).
 *   · 흐름 걸음의 밴드가 `directional.bToA` 인지 `current` 인지 — **여는 층이 둘**인데 장이 안 골랐다.
 *   ⇒ 키는 **여기 다 적어 두고**, 어느 밴드를 집을지는 화면이 임시로 잇는다(⛔지어낸 규칙 0).
 * @module web/v2CoupleKeys
 */

/** 걸음 넷의 id — 차례가 09장 §1 차례다. */
export const COUPLE_STEPS = Object.freeze(['attract', 'tension', 'flow', 'understand']);

/** favor 밴드 다섯 — 좋은 쪽부터(`engine/yongshin.js FAVOR_BANDS` 차례). */
export const COUPLE_BANDS = Object.freeze(['good', 'smooth', 'neutral', 'caution', 'hard']);

/** 면 셋 — 걸음 ① 의 **첫 질문만** 면마다 다르다(09장 §1 ★ 「면은 파라미터」). */
export const COUPLE_FACES = Object.freeze(['friend', 'lover', 'work']);

const ATTRACT_FAMILY = 'step.attract-tension-flow_couple-understand-story';
const Q_FAMILY = 'step.q_couple1-q_couple2-q_couple3-q_couple4-q_friend1-q_lover1-q_work1';
const SI_FAMILY = 'step.signal-interp';

/** 걸음마다의 공용 질문 `{q_couple1..4}` — 한 식구에 차례대로 앉는다. */
export const Q_COUPLE = Object.freeze({
  attract: `${Q_FAMILY}.1`,
  tension: `${Q_FAMILY}.2`,
  flow: `${Q_FAMILY}.3`,
  understand: `${Q_FAMILY}.4`,
});

/** 면별 **첫 질문** — 면이 정해졌을 때 걸음 ① 의 `{q_couple1}` 을 갈음한다(09장 §1). */
export const Q_FIRST_BY_FACE = Object.freeze({
  friend: `${Q_FAMILY}.5`,
  lover: `${Q_FAMILY}.6`,
  work: `${Q_FAMILY}.7`,
});

/**
 * 끌림 `{attract}` — ★밴드가 아니라 **용신 有無 × 희신 有無 넷**(09장 §2-a 규약 5 · `0253`).
 * 열쇠는 `'<용신>:<희신>'`(`'yes'|'no'`) — ⛔개수를 5단으로 접지 않는다.
 */
export const ATTRACT = Object.freeze({
  'yes:yes': `${ATTRACT_FAMILY}.1`,
  'yes:no': `${ATTRACT_FAMILY}.2`,
  'no:yes': `${ATTRACT_FAMILY}.3`,
  'no:no': `${ATTRACT_FAMILY}.4`,
});

/** 밴드 다섯을 차례대로 `start` 부터 다섯 칸에 앉힌다(재료표가 그 차례다). */
function byBand(family, start) {
  const out = {};
  COUPLE_BANDS.forEach((band, i) => { out[band] = `${family}.${start + i}`; });
  return Object.freeze(out);
}

/** 긴장 `{tension}` × 밴드. */
export const TENSION_BY_BAND = byBand(ATTRACT_FAMILY, 5);
/** 흐름 `{flow_couple}` × 밴드. */
export const FLOW_COUPLE_BY_BAND = byBand(ATTRACT_FAMILY, 10);
/** 이해 `{understand}` × 밴드. */
export const UNDERSTAND_BY_BAND = byBand(ATTRACT_FAMILY, 15);
/** 이해 `{story}` × 밴드 — ⛔`{understand}` 와 **같은 걸음**이라 같은 밴드를 쓴다(09장 §2). */
export const STORY_BY_BAND = byBand(ATTRACT_FAMILY, 20);

/** 걸음 × 밴드 → `{signal}`(재료표 「궁합 끌림·긴장·흐름·이해」 차례). */
export const COUPLE_SIGNAL = Object.freeze({
  attract: byBand(SI_FAMILY, 13),
  tension: byBand(SI_FAMILY, 18),
  flow: byBand(SI_FAMILY, 23),
  understand: byBand(SI_FAMILY, 28),
});

/** 걸음 × 밴드 → `{interp}`. */
export const COUPLE_INTERP = Object.freeze({
  attract: byBand(SI_FAMILY, 60),
  tension: byBand(SI_FAMILY, 65),
  flow: byBand(SI_FAMILY, 70),
  understand: byBand(SI_FAMILY, 75),
});

/** 걸음 → 그 걸음의 본문 슬롯 키 묶음(밴드로 갈리는 것만). */
export const BODY_BY_STEP = Object.freeze({
  tension: TENSION_BY_BAND,
  flow: FLOW_COUPLE_BY_BAND,
  understand: UNDERSTAND_BY_BAND,
});
