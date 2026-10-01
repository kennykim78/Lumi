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
 * ★★**빈칸 둘이 장에 박혔다**(2026-09-22 · `0284 §1` · 09장 §2-a 규약 5 꼬리):
 *   · **끌림 걸음에는 `{signal}`·`{interp}` 가 서지 않는다** — 여는 층 `natal.aToB` 에 **밴드가 없기** 때문이다.
 *     그 걸음의 내용은 `{q_couple1}` + `{attract}`(4) **뿐**이다.
 *     ⇒ 재료표의 「궁합 끌림 × 밴드 5」 열 줄은 ★**낡은 행**이다(이 지도가 **안 집는다** ·
 *     `web/v2CoupleSteps.test.js` 가 그 열 줄이 **아직 표에 있다**는 사실을 수로 든다 — ⛔손으로 빼지 않는다).
 *   · **긴장(②) = `directional.aToB.band` · 흐름(③) = `directional.bToA.band`**(카드 위치 B→A 와 같은 방향).
 *     `current` 는 `{flow_couple}` 몫이다 — §1 표 「흐름」 칸의 둘을 **슬롯별로 가른 것**이다.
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

/**
 * ★★**`{score}` 배지 — A(나)의 오늘 favor**(2026-09-22 · 09장 §2 48행 개정 · `0286` §1-ⓕ).
 *
 * ⚠️`{score}` 의 면은 **couple** 인데 출처가 `today.favor` 라 「**누구의** 날인가」가 비어 있었다
 *   (`0285 §A-4ⓕ` 로 올렸다). 감독이 박았다: ★**보는 사람(A · 입력 순 앞자리)의 오늘** — 상대의 날이 아니다.
 * ★자리는 **그 면의 합류 걸음 뒤**다(규약 8) ⇒ 궁합에서는 **이해 걸음** 뒤.
 * ⛔숫자 0 — 밴드로만 말한다(헌법 제8조).
 */
export const SCORE_BY_BAND = Object.freeze({
  good: 'step.score.1',
  smooth: 'step.score.2',
  neutral: 'step.score.3',
  caution: 'step.score.4',
  hard: 'step.score.5',
});

/**
 * ★★**`{signal}` 은 궁합 걸음에서 화면에 안 선다 — 지도에서 걷었다**(2026-10-01 · `0332 §3` B3 ·
 *   `0332 §2-1`·`§9`·`§10` · 09장 §2 49행 개정 · 0288 꼴로 `.Lumi_doc/retired/0288-step-keys.json` 에 보존).
 *
 * ⚠️**옛 `COUPLE_SIGNAL`(걸음×밴드 → `{signal}`)은 지웠다** — 「`{interp}` 가 `{signal}` 과 같은 밴드
 *   갈래를 든다(빼도 잃는 층 0)」(09장 §2-e)는 전제가 층 표(`.Lumi_doc/gap-evidence/0329-couple-layer-table.md`)로
 *   확인됐다(0329 §3 B6 — 세 걸음 다 같은 필드). 팩 키 `step.signal-interp.13~27`(긴장·흐름·이해 각 5)도
 *   같은 커밋에서 걷혔다 — ⛔되살리려면 보존 파일에서 집는다(번호로 짝짓지 않는다).
 */

/** 걸음 × 밴드 → `{interp}`. ⛔끌림은 없다(여는 층에 밴드가 없다 · 09장 §2-a 규약 5 꼬리). */
/* ★65·70·75 → 55·60·65(`0288`) → **40·45·50**(2026-10-01 · `0332` — 같은 식구 안의 `{signal}` 궁합
   ②③④ 15 칸이 걷히며 그 뒤 `{interp}` 자리가 **열다섯 칸 더 당겨졌다**). */
export const COUPLE_INTERP = Object.freeze({
  tension: byBand(SI_FAMILY, 40),
  flow: byBand(SI_FAMILY, 45),
  understand: byBand(SI_FAMILY, 50),
});

/* ⚠️★**내렸다 — `ATTRACT_ORPHAN_FIRST`**(2026-09-22 · `0288` ③).
   그 상수는 「재료표에 **아직** 남아 있는 궁합 끌림 열 줄」의 첫 자리를 가리켰고, 시험이 그 수를 셌다.
   `0286` 이 장에서 그 열 줄을 접었고 `0288` 이 팩을 옮겼다 ⇒ **가리킬 자리가 없다**.
   ⇒ 주장은 `web/v2CoupleKeys.test.js` `C4` 가 **뒤집어** 든다(행 0 · 내린 글자는 보존 파일에).
   ⛔상수를 남겨 두면 **허공을 가리키는 등재**가 된다(썩은 등재). */

/** 걸음 → 그 걸음의 본문 슬롯 키 묶음(밴드로 갈리는 것만). */
export const BODY_BY_STEP = Object.freeze({
  tension: TENSION_BY_BAND,
  flow: FLOW_COUPLE_BY_BAND,
  understand: UNDERSTAND_BY_BAND,
});
