/**
 * LUMI — 걸음 ①·② 가 쓰는 **팩 키 지도**(09장 §3 배치 · 판정 `0275` ■1)
 *
 * ★**한 줄**: 「어느 걸음·어느 도구에 어느 팩 키가 앉나」를 **한 곳**에 둔다.
 *
 * ⚠️★★**정본은 이 파일이 아니다 — 재료표(`material()` × `stepKeys()`)다**(09장 §3 꼬리).
 *   ⛔그래서 이 지도는 **손으로 적되 자에게 대진다**: `web/v2StepKeys.test.js` 가 재료표에서
 *   **다시 계산해** 이 지도와 대조한다(상수 ⑩ — 잠그려는 것 **바깥**의 값과 댄다).
 *   ⇒ 재료표가 움직이면 **이 지도가 운다**. 제품은 `tools/` 를 수입할 수 없어서 이 꼴이 됐다.
 *
 * ★**09장 §3 배치**(감독이 `0275` 에서 박았다 · today 면):
 *   · 걸음 ① 의 물음 자리는 `{invite}` 가 갈음한다(2026-09-29 · `0317` · 09장 §3) — `{q1}` today 칸은 오늘 면에서
 *     읽히지 않는다(칸·키는 둔다) · `{invite}` 는 **걸음을 더 세지 않고** ① 화면 안에서 넘어간다
 *   · 걸음 ② = 도구가 `dice` 면 `{q2}`(today) · `pendulum`·`crystal`·`almanac` 이면
 *     각각 `{q_pend}`·`{q_crystal}`·`{q_almanac}` 이 **`{q2}` 를 갈음**한다
 *   · 걸음 ③ = `{q3}`(today) — ⛔이 회차 밖(타로)
 *
 * ⛔**board 면은 여기 없다** — `{q1..3}` 의 board 칸은 보드 면 걸음이라 이 배치 밖이다(09장 §3).
 */

/** 09장 §3 이 정본인 도구 넷 — 차례가 후보표 차례다(`engine/plan.js` `INSTRUMENTS` 와 같아야 한다). */
export const STEP_INSTRUMENTS = Object.freeze(['dice', 'pendulum', 'crystal', 'almanac']);

/** 걸음 ① — `{q1}` · today 면. */
export const Q1_TODAY = 'step.q1-q2-q3.1';

/** 걸음 ③ — `{q3}` · today 면(09장 §3 배치 · `0309 §3` 2 ③ — 뽑기 전 상태에 선다). */
export const Q3_TODAY = 'step.q1-q2-q3.5';

/** 걸음 ① — `{invite}` × 도구(① 화면 안에서 넘어간다 · 걸음 안 셈). */
export const INVITE_BY_INSTRUMENT = Object.freeze({
  dice: 'step.invite-instrument.1',
  pendulum: 'step.invite-instrument.2',
  crystal: 'step.invite-instrument.3',
  almanac: 'step.invite-instrument.4',
});

/** 걸음 ② — `{instrument}` × 도구. */
export const INSTRUMENT_BY_INSTRUMENT = Object.freeze({
  dice: 'step.invite-instrument.5',
  pendulum: 'step.invite-instrument.6',
  crystal: 'step.invite-instrument.7',
  almanac: 'step.invite-instrument.8',
});

/**
 * 걸음 ② 질문 × 도구 — ★`dice` 만 `{q2}`(today) 이고 나머지 셋은 **갈음 슬롯**이다(09장 §3).
 * ⚠️이 비대칭이 배치의 핵심이라 **한 칸에 적는다** — 갈래를 코드로 흩으면 다음 사람이 못 읽는다.
 */
export const STEP2_QUESTION_BY_INSTRUMENT = Object.freeze({
  dice: 'step.q1-q2-q3.3',                          // {q2} · today
  pendulum: 'step.q_pend-q_crystal-q_almanac.1',    // {q_pend} 가 {q2} 를 갈음
  crystal: 'step.q_pend-q_crystal-q_almanac.2',     // {q_crystal}
  almanac: 'step.q_pend-q_crystal-q_almanac.3',     // {q_almanac}
});

/* ─── 걸음 ② 뒷부분(행동 → 반응) · 0277 ■3 ──────────────────────────────── */

/** 걸음 ② 해석 — `{interp} · 오늘 ② · <band>`(재료표). band 는 `today.favor.band`.
 *  ★52~56 → 47~51(`0288` 마이그레이션) → **32~36**(2026-10-01 · `0332` — 궁합 ②③④ 의 `{signal}`
 *  15 칸이 화면에서 내려가며 `{interp}` 식구의 뒤 자리가 **열다섯 칸 더 당겨졌다**). ⛔글자는 그대로다(자리로 짝지었다). */
export const INTERP_STEP2_BY_BAND = Object.freeze({
  good: 'step.signal-interp.32',
  smooth: 'step.signal-interp.33',
  neutral: 'step.signal-interp.34',
  caution: 'step.signal-interp.35',
  hard: 'step.signal-interp.36',
  /* ★★uncertain 날(`today.favor === null`) — 09장 §2 46행 꼬리 `{interp}` 오늘 ② (uncertain × null) 1
     (2026-09-29 · `0317 §5 A`) · 행 **끝** 자리(⛔기존 번호 이동 0 — 식구가 줄어드는 만큼 행 끝 번호만 따라 당겨진다).
     ★85 → **70**(`0332`). 호출부는 favor 가 null 이면 이 칸을 읽는다. */
  null: 'step.signal-interp.70',
});

/**
 * ★★걸음 ① 풀이 — `{interp} · 오늘 ① · <strength>`(재료표) · strength 는 `judgment.strength.band`
 * (09장 §2 46행 「오늘 ①4」 · 2026-09-28 · `0311 §5` 2-a). 컴프 `4a` 머리 요약 줄 「걸음 1 · {q1} · {interp}」 의 값이다.
 * ⚠️앞 판에는 이 지도가 **없었다** — 걸음 ① 머리에 오행 한 글자(라벨 없음)를 세웠다(`0311 §2-1` T1).
 * ★43~46 → **28~31**(2026-10-01 · `0332` — 궁합 ②③④ `{signal}` 15 칸 내림으로 열다섯 칸 당겨졌다).
 */
export const INTERP_STEP1_BY_STRENGTH = Object.freeze({
  balanced: 'step.signal-interp.28',
  strong: 'step.signal-interp.29',
  uncertain: 'step.signal-interp.30',
  weak: 'step.signal-interp.31',
});

/**
 * ★만세력 시주가 빈 자리의 한 줄 — `{precisionNote} · birthTime`(재료표 · 09장 §2 44행 「時柱 없으면 빈 자리 + `{precisionNote}`」).
 * 컴프 `4d` ③ 기둥 카드 아래 한 줄(2026-09-28 · `0311 §5` 2-e).
 */
export const PRECISION_BIRTHTIME = 'step.precisionNote-fillLater.1';

/**
 * ★윤달 「몰라요」 ∧ 두 후보 — 만세력 빠진 기둥의 한 줄 `{precisionNote} · calendar 윤달`(판정 `0360` §9 D-5 · 03장 §4).
 * 시주 줄보다 **먼저** 선다(생시도 모르면 둘 다 · 둘 다 그 층을 바꾼다).
 */
export const PRECISION_LEAP = 'step.precisionNote-fillLater.3';

/** 주사위 신호 — `{flow}` 는 **지지**(0~11)로 갈린다(재료표 「지지 0」…「지지 11」). */
export const FLOW_BY_BRANCH = Object.freeze(
  Array.from({ length: 12 }, (_, i) => `step.flow.${i + 1}`),
);

/**
 * 수정구 신호 — `{revealed}` 는 **(층 × 부호)** 로 갈린다(재료표 `month|year|daeun` × `+|−|0`).
 * ⚠️키에는 `month` 가 있지만 **후보표 조건은 `daeun`·`year` 뿐**이다(09장 §3) — 그래서 `month` 칸은 안 쓴다.
 */
export const REVEALED = Object.freeze({
  month: Object.freeze({ '+': 'step.revealed.1', '-': 'step.revealed.2', 0: 'step.revealed.3' }),
  year: Object.freeze({ '+': 'step.revealed.4', '-': 'step.revealed.5', 0: 'step.revealed.6' }),
  daeun: Object.freeze({ '+': 'step.revealed.7', '-': 'step.revealed.8', 0: 'step.revealed.9' }),
});

/** 만세력 신호 — 네 기둥 틀(재료표 `{pillar_y}`·`{pillar_m}`·`{pillar_d}`·`{pillar_h}`). */
export const PILLAR_KEYS = Object.freeze({
  y: 'step.pillar_y-pillar_m-pillar_d-pillar_h.1',
  m: 'step.pillar_y-pillar_m-pillar_d-pillar_h.2',
  d: 'step.pillar_y-pillar_m-pillar_d-pillar_h.3',
  h: 'step.pillar_y-pillar_m-pillar_d-pillar_h.4',
});

/* ─── 걸음 ③ 타로 · ④ 결론 · 0280 §2 ────────────────────────────────────── */

/** 걸음 ③ 자리 이름 — `{position}`(재료표 `now`·`motion`·`next` · 궁합 둘은 이 면 밖). */
export const POSITION_KEYS = Object.freeze({
  now: 'step.position-cardName.1',
  motion: 'step.position-cardName.2',
  next: 'step.position-cardName.3',
  /* ★두 사람 판(`pair-2`)의 자리 둘(2026-09-22 · `0284` · 08장 `PAIR_POSITIONS`).
     ⚠️이름과 방향이 **반대**다(08장 §6: `aToB` = B → A) — 여기서는 **이름만** 옮긴다. */
  aToB: 'step.position-cardName.4',
  bToA: 'step.position-cardName.5',
});

/** 걸음 ③ 카드 이름 — ⚠️`step.json` 이 아니라 **`tarot.json`** 에 있다(`tarot.<id>.display.name`). */
export const cardNameKey = (cardId) => `tarot.${cardId}.display.name`;

/**
 * 걸음 ④ 한 문장 — `{final}` 은 **(agree × band)** 로 갈린다(재료표 14칸 = 13 + open × null · `0317`).
 * ⚠️★`align`·`cross` 에는 **`neutral` 이 없다** — 09장 §2 가 「구조적 불가 2」로 적었다
 *   (`BAND_SIGN.neutral === 0` 이면 `agree` 가 언제나 `open`). ⇒ 그 두 칸은 **없는 것이 맞다**.
 */
export const FINAL_BY_AGREE_BAND = Object.freeze({
  align: Object.freeze({ good: 'step.final.1', smooth: 'step.final.2', caution: 'step.final.3', hard: 'step.final.4' }),
  cross: Object.freeze({ good: 'step.final.5', smooth: 'step.final.6', caution: 'step.final.7', hard: 'step.final.8' }),
  /* ★`null` = uncertain 날(favor null · agree 는 언제나 open) — 09장 §2 `{final}` 꼬리 (open × null) 1(`0317 §5 A`) · 행 끝. */
  open: Object.freeze({ good: 'step.final.9', smooth: 'step.final.10', neutral: 'step.final.11', caution: 'step.final.12', hard: 'step.final.13', null: 'step.final.14' }),
});

/** 걸음 ④ 배지 — `{score}` 는 **밴드**로 갈린다(재료표 5칸). */
export const SCORE_BY_BAND = Object.freeze({
  good: 'step.score.1', smooth: 'step.score.2', neutral: 'step.score.3',
  caution: 'step.score.4', hard: 'step.score.5',
});

/**
 * ★★걸음 ④ 반응 카드 — `{signal}`·`{interp}` 는 **agree** 로 갈린다(09장 §2 46행 · 오늘 ④ 3 갈래 · 컴프 `8b`).
 * ⚠️앞 판에는 이 지도가 **없었다** — 걸음 ④ 가 한 문장과 배지만 그렸다(`0309 §9-4 (c)` 감독 지적 · 실측 확인).
 * ⚠️★배지 `{score}` 는 오늘 면에 **없다**(09장 §2 `{score}` 면 = couple · `8b` 점수 0) — `SCORE_BY_BAND` 는 궁합·리포트가 쓴다.
 * 라벨은 「오늘과 카드」(i18n `v2steps.step4Signal` · `0309 §8-3`) · 「풀이」.
 */
/* ★`{signal}` 오늘 ④ 는 식구 **앞머리**(오늘 블록 1~12)에 있어 `0332`(궁합 ②③④ 내림)로 안 움직였다. */
export const SIGNAL_STEP4_BY_AGREE = Object.freeze({
  align: 'step.signal-interp.10', cross: 'step.signal-interp.11', open: 'step.signal-interp.12',
});
/** ★52~54 → **37~39**(2026-10-01 · `0332` — 궁합 ②③④ `{signal}` 15 칸 내림으로 열다섯 칸 당겨졌다). */
export const INTERP_STEP4_BY_AGREE = Object.freeze({
  align: 'step.signal-interp.37', cross: 'step.signal-interp.38', open: 'step.signal-interp.39',
});

/** 도구별 행동 버튼의 **i18n 키**(글자는 컴프 · `0277` §1 방식). */
export const ACTION_LABEL_KEY = Object.freeze({
  dice: 'v2steps.actDice',
  pendulum: 'v2steps.actPendulum',
  crystal: 'v2steps.actCrystal',
  almanac: 'v2steps.actAlmanac',
});

/**
 * ★지금 대운이 없는 이유 — `flow.daeun.currentReason` 4(11장 §2) → `step.daeun.6~9`
 * (09장 `{daeun}` 갈래 9 = favor 5 + `currentReason` 4 · 9 = 윤달 몰라요(0360 §11-4 · 0364 §10) · 판정 `0311` 3b-4 「이미 있는 글자」 · 리포트 면이 읽는다).
 * ⚠️키 차례는 팩 문장 뜻으로 묶었다 — 6 = 성별(방향) · 7 = 태어난 때 · 8 = 첫 대운 전.
 * ⚠️걸음 팩 키라 **이 지도에** 둔다(`tools/measure/0240-notes` N1 — 지도 밖에서 걸음 키를 읽지 않는다).
 */
export const DAEUN_REASON = Object.freeze({
  'gender-unknown': 'step.daeun.6',
  'hour-unknown': 'step.daeun.7',
  'before-first': 'step.daeun.8',
  'leap-unknown': 'step.daeun.9',
});

/**
 * 한 도구의 걸음 ①·② 키를 모은다.
 * ⛔모르는 도구는 **던진다**(`engine/plan.js` 와 같은 규율 — 폴백으로 덮으면 조용한 오답이 된다).
 * @param {string} instrument `STEP_INSTRUMENTS` 중 하나
 */
export function stepKeysFor(instrument) {
  if (!STEP_INSTRUMENTS.includes(instrument)) {
    throw new TypeError(`v2StepKeys: unknown instrument '${instrument}'`);
  }
  return {
    step1: { q: Q1_TODAY, invite: INVITE_BY_INSTRUMENT[instrument] },
    step2: { instrument: INSTRUMENT_BY_INSTRUMENT[instrument], q: STEP2_QUESTION_BY_INSTRUMENT[instrument] },
  };
}
