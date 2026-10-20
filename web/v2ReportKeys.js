/**
 * LUMI — **리포트 면**이 쓰는 팩 키 지도(09장 §2-d · 판정 `0282` §3 뼈대)
 *
 * ★**리포트 면은 걸음이 없다**(09장 §2-b·§2-d): 걸음 0 · 액션 0 · 도구 0.
 *   **층을 순서대로 펼치는** 자리만 있고, 슬롯 이름은 **층 이름**을 딴다(11장 §1).
 *
 * ★이 팩의 키는 **뜻 있는 이름**이다(`report.r_today.good` 꼴) — 걸음 팩처럼 번호가 아니다.
 *   ⇒ 지도가 얇고, 잠금은 「내가 적은 키가 **장이 펴는 키 목록**에 있나」를 묻는다.
 *
 * ⛔**이 면이 안 그리는 섹션과 그 이유**(09장이 그렇게 적었다 — 빈 섹션 0):
 *   · `{r_tarot}` — 「없으면 **섹션째 없다**」. 이 뼈대는 카드를 안 뽑는다.
 *   · `{r_final}` — `final` 은 사주와 타로의 **합류**다. 타로가 없으면 합류가 없다.
 *   · `{r_relation}` — 「★**궁합 리포트에만**」. 혼자 보는 리포트에는 자리가 없다.
 * @module web/v2ReportKeys
 */

/** ★섹션 차례 = 09장 §2-d 표 차례(층 순서). ⛔이 차례가 리포트의 뼈대다. */
export const R_SECTIONS = Object.freeze([
  'head', 'input', 'calendar', 'natal', 'judgment', 'flow',
  'today', 'tarot', 'final', 'relation', 'precision', 'pin',
]);

/** 머리 한 줄 · 받은 것 한 줄 · 원국 한 줄 — 갈래가 하나인 섹션들. */
export const R_HEAD = 'report.r_head.1';
export const R_INPUT = 'report.r_input.1';
export const R_NATAL = 'report.r_natal.1';
export const R_TAROT = 'report.r_tarot.1';

/** 네 기둥 — 시주 있음·없음 + 윤달 몰라요(`confidence.calendar === 'partial'`) 셋(09장 §2-d 갈래 3 · 0364 §10). */
export const R_CALENDAR = Object.freeze({ withHour: 'report.r_calendar.1', noHour: 'report.r_calendar.2', partial: 'report.r_calendar.3' });

/** 용신 체계 — `judgment.yongshin.method` 넷 + 판단이 안 선 자리 + 윤달 몰라요로 용신이 빈 자리(갈래 6 · 0364 §10). */
export const R_JUDGMENT = Object.freeze({
  eokbu: 'report.r_judgment.eokbu',
  'jeonwang-strong': 'report.r_judgment.jeonwang-strong',
  'jeonwang-weak': 'report.r_judgment.jeonwang-weak',
  johu: 'report.r_judgment.johu',
  leap: 'report.r_judgment.leap',
  uncertain: 'report.r_judgment.uncertain',
});

/** 운 네 줄 — 대운 · 세운 · 월운 · 일진(갈래 4 · **고르는 게 아니라 넷 다 선다**). */
export const R_FLOW = Object.freeze(['report.r_flow.1', 'report.r_flow.2', 'report.r_flow.3', 'report.r_flow.4']);

/** 이날 — favor 밴드 5 + **판단 없음** 1(09장 §2-d 갈래 6 · `today.favor === null` 이 여섯째다). */
export const R_TODAY = Object.freeze({
  good: 'report.r_today.good',
  smooth: 'report.r_today.smooth',
  neutral: 'report.r_today.neutral',
  caution: 'report.r_today.caution',
  hard: 'report.r_today.hard',
  uncertain: 'report.r_today.uncertain',
});

/** 합류 한 문장 — `final.agree` 셋. ⛔타로가 없으면 이 섹션이 **없다**. */
export const R_FINAL = Object.freeze({
  align: 'report.r_final.align', cross: 'report.r_final.cross', open: 'report.r_final.open',
});

/** 두 사람 — 관계 방향 밴드 5. ⛔**궁합 리포트에만**. */
export const R_RELATION = Object.freeze({
  good: 'report.r_relation.good', smooth: 'report.r_relation.smooth', neutral: 'report.r_relation.neutral',
  caution: 'report.r_relation.caution', hard: 'report.r_relation.hard',
});

/**
 * 미지 다섯 — 층마다 흩어진 것을 **한 번** 모은다. ⛔결과를 바꾸는 층만(03장 §4).
 * ⚠️★**이 뼈대가 고르는 것은 셋**(`birthTime`·`gender`·윤달) — 앞 둘은 `input.confidence` 에
 *   **값으로** 적혀 있고, 윤달은 이제 `confidence.calendar === 'partial'` 로 적혀 있다(0364 §10).
 *   나머지 둘(절입일·첫 대운 전)은 **어느 필드가 그것인지** 장이
 *   값으로 안 적었다 ⇒ ⛔지어내지 않고 표지로 남긴다(`web/skeletonTemp.js` 의 `reportPrecision`).
 */
export const R_PRECISION = Object.freeze({
  birthTime: 'report.r_precision.birthTime',
  gender: 'report.r_precision.gender',
  leapMonth: 'report.r_precision.3',
  termDay: 'report.r_precision.4',
  beforeFirstDaeun: 'report.r_precision.5',
});

/** 핀 — 「그때의 계산」 자리. 갈래 2(핀 있음 · 엔진 판이 없던 구 레코드). */
export const R_PIN = Object.freeze({ pinned: 'report.r_pin.1', legacy: 'report.r_pin.2' });

/**
 * 트레이스 → 섹션마다의 팩 키(또는 `null` = **섹션째 없다**).
 * ⛔없는 섹션을 빈 칸으로 그리지 않는다(09장 §2-d 「빈 섹션 0」).
 *
 * @param {object} trace 11장 트레이스
 * @returns {Array<{id:string, key:string|null, keys?:string[], why?:string}>}
 */
export function reportSections(trace, pin = null) {
  const hasHour = Boolean(trace.calendar.pillars.hour);
  const yong = trace.judgment.yongshin;
  const favor = trace.today.favor;
  const conf = trace.input.confidence || {};

  /* ★윤달 몰라요 ∧ 두 후보(0364 §10 · 03장 §2): 일주가 두 날로 갈려 원국이 통째로 빈다.
     사유는 precision 한 곳에서만 말한다(03장 §4) · 성별 줄 0(대운이 이미 윤달로 비어 성별이 바꾸는 층이 없다). */
  const partial = conf.calendar === 'partial';
  const precision = [];
  if (partial) precision.push(R_PRECISION.leapMonth);
  if (conf.birthTime === 'unknown') precision.push(R_PRECISION.birthTime);
  if (conf.gender === 'unknown' && !partial) precision.push(R_PRECISION.gender);

  /* ★★**대운 줄은 「지금 선 대운」이 있을 때만 선다**(2026-09-22 · `0284` §2-나).
     `flow.daeun.current` 가 `null` 이면(성별 미지 ⇒ 방향 둘 · `currentReason`) 그 줄이 말할 것이 없다 —
     ⛔`{pillar}`·`{startAge}`·`{endAge}` 를 **맨 중괄호로 내보내는 것**이 감독이 캡처에서 잡은 그 결함이다.
     ★왜 안 지어내나: 방향을 못 고른 것은 **판단이 안 선 것**이고(제3조), 그 사실은 `{r_precision}` 의
     성별 줄이 **이미 말한다**(「대운이 어느 쪽으로 흐르는지 정하지 않고 둘 다 적어 둡니다」). */
  const flowKeys = trace.flow.daeun && trace.flow.daeun.current ? [...R_FLOW] : R_FLOW.slice(1);

  return [
    { id: 'head', key: R_HEAD },
    { id: 'input', key: R_INPUT },
    { id: 'calendar', key: partial ? R_CALENDAR.partial : (hasHour ? R_CALENDAR.withHour : R_CALENDAR.noHour) },
    /* ★natal 이 비면(03장 §2 윤달 몰라요) 섹션째 없다 — 규약 7 갈래 아님(0364 §10). */
    /* ⚠️why 는 비었을 때만 단다 — 서는 쪽 출력(reportTexts)은 앞 판과 바이트 동일해야 한다. */
    Number.isInteger(trace.natal && trace.natal.dayStem)
      ? { id: 'natal', key: R_NATAL }
      : { id: 'natal', key: null, why: 'leap: natal empty (03 §2)' },
    { id: 'judgment', key: yong ? keyOfMethod(yong.method) : (partial ? R_JUDGMENT.leap : R_JUDGMENT.uncertain) },
    { id: 'flow', key: null, keys: flowKeys },
    { id: 'today', key: favor ? keyOfBand(favor.band) : R_TODAY.uncertain },
    /* ⛔아래 셋은 **섹션째 없다** — 없는 것을 비슷한 것으로 채우지 않는다. */
    { id: 'tarot', key: trace.tarot ? R_TAROT : null, why: 'no picks' },
    /* ★★**카드가 없으면 합류는 섹션째 없다**(09장 §2-d · `0284 §1-ⓓ`).
       엔진은 카드 없이도 `final{agree:'open'}` 을 내지만 그 「열림」은 **중립 카드의 열림과 다른 사실**이다 ⇒
       `tarot` 층이 없으면 `{r_final}` 을 **안 그린다**(규약 7 · 「저장 당시 없던 층은 섹션이 없다」와 같은 원리).
       ⛔`agree` 에 넷째 값을 만들지 않는다 — 합류를 한 번 더 판단하는 것이다(제6조). */
    { id: 'final', key: trace.tarot && trace.final ? keyOfAgree(trace.final.agree) : null,
      why: 'no tarot: the confluence has no second half (09 §2-d)' },
    { id: 'relation', key: null, why: 'solo report (09 §2-d: pair only)' },
    { id: 'precision', key: null, keys: precision },
    /* ★★**핀 줄이 섰다**(2026-09-23 · `0290` §2-① · 15장 §0-1):
         핀이 있으면 「그때의 계산 그대로」 · 그 레코드에 **엔진 판이 없으면** 옛 갈래(④) ·
         핀이 아예 없으면 **섹션째 없다**(⛔「저장했다」를 지어내지 않는다 · 규약 7). */
    { id: 'pin', key: pin ? (pin.engineVersion ? R_PIN.pinned : R_PIN.legacy) : null, why: 'nothing saved yet' },
  ];
}

function keyOfMethod(method) {
  const key = R_JUDGMENT[method];
  if (!key) throw new Error(`v2ReportKeys: unknown yongshin method '${method}'`);
  return key;
}

function keyOfBand(band) {
  const key = R_TODAY[band];
  if (!key) throw new Error(`v2ReportKeys: unknown favor band '${band}'`);
  return key;
}

function keyOfAgree(agree) {
  const key = R_FINAL[agree];
  if (!key) throw new Error(`v2ReportKeys: unknown agree '${agree}'`);
  return key;
}

/**
 * 자리표시를 **채울 수 있는 만큼만** 채운다 — ⛔못 채우는 것은 **그대로 두고 이름을 돌려준다**.
 *
 * ★왜 이렇게 — 팩 글자에는 `{pillar}`·`{dayStem}` 처럼 **간지 이름**을 요구하는 자리가 있는데,
 *   이 저장소의 팩·i18n 어디에도 그 이름이 없다(기둥 글자는 「해의 기둥」 같은 **라벨**이다).
 *   ⛔없는 이름을 지어 넣으면 그건 새 문구다 ⇒ **못 채운 이름을 세어서 표지로 낸다**.
 *
 * @param {string} text 팩 글자
 * @param {Record<string,string|number>} values 채울 값
 * @returns {{text:string, unfilled:string[]}}
 */
export function fillOrMark(text, values) {
  const unfilled = [];
  const out = String(text).replace(/\{([^{}]+)\}/g, (whole, name) => {
    const v = values[name];
    if (v === undefined || v === null) { unfilled.push(name); return whole; }
    return String(v);
  });
  return { text: out, unfilled };
}
