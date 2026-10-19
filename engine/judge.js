/**
 * Yeona — **트레이스 조립** (포터블 JS · 순수) ★11장 정본 · 06장 §3 ⓐ
 *
 * ★**「오늘」이 하나의 객체가 된다.** 02(달력) · 04(원국) · 05(판단) · 06(운) · 07(관계)이
 *   따로 내던 값을 **층 여섯**으로 묶는다. 층 이름은 **11장 §1 이 고정**했다 —
 *   09장이 이 이름으로 슬롯을 묶으므로 이름을 바꾸면 디자인 슬롯까지 같이 움직인다.
 *
 * ── ★06장 §3 ⓐ — **일진이 오늘을 정한다** (감독 판정 · `0194`) ──────────
 *   `today.favor` 는 **일진 favor 그대로**다. 월운·세운·대운은 `context` 에 실리되
 *   ⛔**합산하지 않는다**(가중 합을 쓰면 「왜」가 사라진다 · 07장이 방향 둘을 안 합친 것과 같은 원리).
 *   ⚠️충돌은 예외가 아니라 기본값이다 — 세 층 밴드가 다 같은 날이 **5.3%**,
 *     일진과 세운의 **부호가 반대인 경우가 36.9%**(`0193` 실측). 그래서 우선순위가 필요했다.
 *
 * ── 세 불변(11장 §3) ────────────────────────────────────────────────────
 *   ① **결정론** — 같은 입력 → **바이트 동일 JSON**. 난수 호출 0(제5조).
 *   ② **전파, 덮어쓰기 금지** — `precision` 은 **원인 층에 한 번** 붙고 위로 그대로 흐른다.
 *      `today` 가 `day: partial` 을 `full` 로 바꾸는 코드는 **없다**.
 *   ③ **사실 객체에 판단 없음** — `calendar`·`natal` 에 `favor`·`band`·`yongshin` 이 있으면 결함.
 *
 * ⛔**소비자 0 · 화면 0 · 문장 0.** 이 객체는 09장(`Experience Plan`)의 **입력**이다.
 * ⛔`Date` 0 — 「오늘」은 부르는 쪽이 `when` 으로 준다(안 그러면 결정론이 시계에 걸린다).
 *
 * @module engine/judge
 */
import { sajuProfile, STEM_EL } from './saju.js';
import { solarMonthAt } from './solarterms.js';
import { HIDDEN_STEMS } from './hiddenStems.js';
import { strengthOf } from './strength.js';
import { judge, favorOf } from './yongshin.js';
import { luckPillarsAt, daeun, daeunCurrent, currentReasonOf } from './luck.js';
import { relationJudgment } from './relation-judgment.js';
import { drawSpread, finalComboOf, ELEMENT_SIGN } from './tarot2/spread.js';

/** 트레이스 층 이름 — ★11장 §1 이 고정했다(09장 슬롯이 이 이름에 매달린다). */
export const TRACE_LAYERS = Object.freeze(['input', 'calendar', 'natal', 'judgment', 'flow', 'today']);

/** 기둥 이름 — 출력 순서가 곧 결정론이다. */
const PILLARS = Object.freeze(['year', 'month', 'day', 'hour']);

/** 오늘을 정하는 층(06장 §3 ⓐ) · 배경으로만 실리는 층. */
export const TODAY_METHOD = 'day-decides';
const CONTEXT_LAYERS = Object.freeze(['month', 'year', 'daeun']);

const hasHourOf = (hour) => Number.isInteger(hour) && hour >= 0 && hour <= 23;

/* ── ★08장 §7 — **합류는 한 번**(제6조) ──────────────────────────────────
 *   타로는 **상황**을 내고 사주는 **구조·시간**을 낸다. 둘을 **더하지 않는다** —
 *   부호가 같은지 다른지 **한 칸**으로만 적는다(`align`·`cross`·`open`).
 *   ⚠️`cross` 는 결함이 아니라 이야기다(「구조는 순조로운데 지금 움직임이 걸린다」).
 *   ⛔타로가 `today.favor` 를 바꾸는 코드는 여기 없다 — `today` 는 위에서 이미 닫혔다. */

/** 사주 밴드의 부호(08장 §7). `null`(용신 미정)은 0 과 같은 자리 — 「모른다」는 「걸림」이 아니다. */
const BAND_SIGN = Object.freeze({ good: 1, smooth: 1, neutral: 0, caution: -1, hard: -1 });

/**
 * 합류 한 칸. @param {object|null} favor `today.favor` @param {object|null} tarot `trace.tarot`
 * @returns {{sajuBand:string|null, tarotSignal:string|null, agree:'align'|'cross'|'open'}}
 */
function mergeFinal(favor, tarot) {
  const sajuBand = favor ? favor.band : null;
  const combo = tarot ? finalComboOf(tarot) : null;
  const tarotSignal = combo ? combo.element : null;
  const s = sajuBand === null ? 0 : BAND_SIGN[sajuBand];
  const t = tarotSignal === null ? 0 : ELEMENT_SIGN[tarotSignal];
  const agree = s === 0 || t === 0 ? 'open' : (s === t ? 'align' : 'cross');
  return { sajuBand, tarotSignal, agree };
}

/**
 * 선택 → `trace.tarot`(08장 §6). 선택이 없으면 `null`(걸음 ③ 전 · 화면은 뒷면 카드).
 *
 * ★**첫 선택 고정은 여기서 함수 수준으로 선다**(5-b): `previous`(이미 만들어진 타로 트레이스)가
 *   오면 **그것을 그대로 돌려준다** — 두 번째 `picks` 는 이 문을 못 넘는다. 저장은 10장이 한다.
 */
function tarotOf(opt, birth, when) {
  if (!opt) return null;
  if (opt.previous) return opt.previous;              // ⛔두 번째 선택은 여기서 막힌다
  if (!opt.picks || opt.picks.length === 0) return null;
  return drawSpread({
    spread: opt.spread,
    picks: opt.picks,
    when,
    // 덱 섞기 자리(표현) — 부르는 쪽이 안 주면 생일로 고정한다(결정론 · 시계 0).
    personId: opt.personId ?? birth,
    face: opt.face,
    question: opt.question ?? null,
    pickedAt: opt.pickedAt ?? null,
  });
}

/** `[stem, branch]` → `{stem, branch}` — 11장 §2 의 `calendar.pillars` 모양. */
const pillarOf = (p) => (Array.isArray(p) ? { stem: p[0], branch: p[1] } : null);

/**
 * 03장 §3 `InputConfidence` — ★**원인**이다(각 층의 `precision` 이 **결과**).
 * ⚠️`approximate` 는 없다 — 03장이 헌법 원문에서 뺐다(2시간 지지 단위에 「대략」은 자리가 없다).
 */
function confidenceOf({ hour, birthPlace, gender, calendar, leapMonth }) {
  return {
    birthDate: 'confirmed',                                   // 필수라 항상
    calendar: calendar === 'lunar' && leapMonth === null ? 'partial' : 'confirmed',
    birthTime: hasHourOf(hour) ? 'confirmed' : 'unknown',
    birthPlace: birthPlace ? 'confirmed' : 'unknown',
    gender: gender === 'M' || gender === 'F' ? 'confirmed' : 'unknown',
  };
}

/**
 * 한 사람의 「오늘」 — 11장 트레이스.
 *
 * @param {object} p
 * @param {string} p.birth 'YYYY-MM-DD' **양력**. ⛔음력 변환은 03장 §2(02장 표) — 이 함수 밖이다.
 * @param {number} [p.hour] 0..23. 없으면 「모른다」(03장: 빈칸이 아니라 **버튼**).
 * @param {'M'|'F'|null} [p.gender] `null` = 「말하지 않음」. ⛔`'unknown'` 같은 딴 문자열은 성별이 아니다.
 * @param {string} p.when 'YYYY-MM-DD' — **판정하는 날**. ⛔기본값 없음(`Date` 를 안 쓴다 · 결정론).
 * @param {string|null} [p.birthPlace] 지금은 **저장만**(진태양시 보정은 16장 · 03장 §1).
 * @param {'solar'|'lunar'} [p.calendar]
 * @param {boolean|null} [p.leapMonth]
 * @param {string} [p.name] ⚠️★**받되 트레이스에 안 넣는다** — 03장: 「이름은 표현용이라 여기 없다」.
 *   발주 서명에 있어서 받지만, 넣으면 사실/표현 분리가 깨진다(`judge.test.js: J6` 이 부재를 잠근다).
 * @param {object} [options] ★**두 번째 인자를 주면** 층이 둘 늘어난다(`tarot` · `final` · 08장 §6·§7).
 *   ⛔안 주면 **옛 여섯 층 그대로**다 — `0195` 골든과 **바이트 동일**이라야 한다(타로가 없을 때는
 *   아무것도 안 바뀐다). 화면이 걸음 ③ 전이라 「아직 안 골랐다」를 표현하려면
 *   `judgeToday(input, { tarot: null })` 로 불러 `tarot: null` 을 받는다.
 * @param {object|null} [options.tarot] `{spread, picks, personId?, face?, question?, pickedAt?, previous?}`
 * @returns {object} 11장 §1 의 층 여섯(+ `tarot`·`final`)
 */
export function judgeToday({ birth, hour, gender = null, when, birthPlace = null,
  calendar = 'solar', leapMonth = null, lunarDate, birthCandidates, name }, options) {
  if (!when) throw new TypeError('judgeToday: `when` is required — this engine never reads the clock');
  void name;                                        // ⛔의도적으로 안 쓴다(위 주석)
  /* ★윤달 「몰라요」 ∧ 두 후보 — 한 벌로 합친다(11장 §2-b). 없으면 아래 옛 길 그대로(양력 바이트 동일). */
  if (birthCandidates !== undefined) {
    return judgeLeapUnknown({ birth, hour, gender, when, birthPlace, calendar, leapMonth, lunarDate, birthCandidates }, options);
  }
  if (lunarDate !== undefined && (calendar !== 'lunar' || !isIsoDate(lunarDate))) {
    throw new TypeError('judgeToday: lunarDate only with calendar lunar (YYYY-MM-DD)');
  }

  const [by, bm, bd] = birth.split('-').map(Number);
  const hasHour = hasHourOf(hour);
  const natal = sajuProfile(birth, hour);
  const strength = strengthOf(natal, { y: by, m: bm, d: bd, hour });
  const yongshin = judge(natal, strength);

  /* ── 02 · 사실 ─────────────────────────────────────────────────────── */
  const month = solarMonthAt(by, bm, bd, hasHour ? hour : undefined);
  const cal = {
    pillars: PILLARS.reduce((acc, k) => {
      const p = pillarOf(natal.pillars[k]);
      if (p) acc[k] = p;                            // 시주 없음 → **키 자체가 없다**(빈 칸을 채우지 않는다)
      return acc;
    }, {}),
    termYear: month.termYear,
    // ★규약 표지 — 「연이 입춘에 바뀐다」는 사실이 아니라 우리가 고른 규약이다(02장 §2-3).
    anchor: 'ipchun(convention)',
    precision: natal.precision,
  };

  /* ── 04 · 사실 ─────────────────────────────────────────────────────── */
  const nat = {
    dayStem: natal.pillars.day[0],
    elements: { counts: natal.counts, dominant: natal.dominant, lacking: natal.lacking },
    tenGods: PILLARS.filter((k) => natal.tenGods[k])
      .map((k) => ({ pillar: k, ...natal.tenGods[k] })),
    twelveStages: PILLARS.filter((k) => natal.stages[k])
      .map((k) => ({ pillar: k, stage: natal.stages[k] })),
    hidden: PILLARS.filter((k) => Array.isArray(natal.pillars[k]))
      .map((k) => ({ pillar: k, branch: natal.pillars[k][1], ...HIDDEN_STEMS[natal.pillars[k][1]] })),
  };

  /* ── 05 · 판단 ─────────────────────────────────────────────────────── */
  const jud = {
    strength: {
      score: strength.score,
      band: strength.band,
      parts: strength.parts,
      rooted: strength.rooted,
      hourMissing: strength.hourMissing,
    },
    // ⛔밴드가 `uncertain` 이면 용신이 **없다**(05장 §6) — 0 이나 기본값이 아니라 `null`.
    yongshin,
  };

  /* ── 06 · 운 ───────────────────────────────────────────────────────── */
  const luckPillars = luckPillarsAt(when);
  const dae = daeun(natal, gender, { y: by, m: bm, d: bd, hour });
  const both = dae.why.bothDirections;
  const flow = {
    day: { pillar: pillarOf(luckPillars.day), favor: favorOf(yongshin, ...luckPillars.day) },
    month: { pillar: pillarOf(luckPillars.month), favor: favorOf(yongshin, ...luckPillars.month) },
    year: { pillar: pillarOf(luckPillars.year), favor: favorOf(yongshin, ...luckPillars.year) },
    /* ★성별을 모르면 **네 칸이 같은 순서의 2-배열**이 된다(11장 §2 「direction:[…둘]」).
     *   ⛔하나를 골라 주지 않는다 — 둘 다 참일 수 있다(제3조). */
    daeun: both
      ? {
        direction: ['forward', 'backward'],
        ageRaw: [both.forward.daeunAgeRaw, both.backward.daeunAgeRaw],
        age: [both.forward.daeunAge, both.backward.daeunAge],
        sequence: [both.forward.pillars.map(pillarOf), both.backward.pillars.map(pillarOf)],
        // ⛔방향이 둘이면 「지금 몇 번째」도 둘이다 ⇒ 하나를 고르지 않는다(제3조).
        current: null,
        currentReason: 'gender-unknown',
        precision: dae.precision,
      }
      : {
        direction: dae.direction,
        ageRaw: dae.daeunAgeRaw,
        age: dae.daeunAge,
        sequence: dae.pillars.map(pillarOf),
        current: daeunCurrent(dae, { y: by, m: bm, d: bd }, when, yongshin),
        // ★없으면 **왜 없는지**를 같이 낸다(11장 §2) — 읽는 쪽이 되짚지 않게.
        currentReason: currentReasonOf(dae, { y: by, m: bm, d: bd }, when),
        precision: dae.precision,
      },
  };
  // 11장 §2 의 `current` 는 `{index, pillar, favor, startAge, endAge}` — 기둥은 `{stem,branch}` 모양으로.
  if (flow.daeun.current) flow.daeun.current.pillar = pillarOf(flow.daeun.current.pillar);

  /* ── 06 §3 ⓐ · 합류 ────────────────────────────────────────────────── */
  const today = {
    // ★**일진 favor 그대로**다 — 같은 객체를 가리킨다(사본을 만들면 언젠가 갈라진다).
    favor: flow.day.favor,
    /* 배경 셋. ★대운 칸은 `flow.daeun.current.favor` 다(11장 §2 · `0196` 조건 1) —
     *   09장이 「`daeun` 이 `day` 와 부호 반대」로 도구를 고르므로 그 칸이 필요했다.
     *   ⛔없으면 `null`(09장은 `null` 을 「후보 아님」으로 읽는다) — 0 으로 때우지 않는다. */
    context: CONTEXT_LAYERS.map((layer) => ({
      layer,
      favor: layer === 'daeun'
        ? (flow.daeun.current ? flow.daeun.current.favor : null)
        : (flow[layer].favor ?? null),
    })),
    method: TODAY_METHOD,
  };

  /* ── 03 · 입력(원인) ───────────────────────────────────────────────── */
  const input = {
    birthDate: birth,
    birthTime: hasHour ? hour : null,
    birthPlace,
    calendar,
    leapMonth,
    // ★음력일 때만(11장 §2 input 행) — 양력 사용자에게 새 키 0(바이트 동일)
    ...(lunarDate !== undefined ? { lunarDate } : {}),
    gender: gender === 'M' || gender === 'F' ? gender : null,
    confidence: confidenceOf({ hour, birthPlace, gender, calendar, leapMonth }),
  };

  // ★키 순서가 곧 바이트다 — 11장 §1 의 순서 그대로 조립한다.
  const trace = { input, calendar: cal, natal: nat, judgment: jud, flow, today };
  /* ⛔두 번째 인자가 **없으면** 여기서 끝난다 — 층 여섯이 `0195` 와 바이트 동일해야 하므로
   *   `tarot: null` 조차 붙이지 않는다(붙이면 옛 골든이 전부 깨진다). */
  if (options === undefined) return trace;
  const tarot = tarotOf(options.tarot, birth, when);
  // ★`today` 는 이미 닫혔다 — 아래 두 줄은 **읽기만** 한다(타로가 사주를 못 건드린다).
  return { ...trace, tarot, final: mergeFinal(today.favor, tarot) };
}

/**
 * 트레이스 한 벌 → `relationJudgment` 한쪽(`{natal:{counts, pillarCount, pillars:{day}}, judgment}`).
 *
 * ★읽는 자리는 `natal.elements.counts` · `calendar.pillars`(개수 + `day`) · `judgment.yongshin` 셋뿐이다 —
 *   `sajuProfile` 이 내던 같은 값(같은 객체 · 같은 기둥)이라 양력 · 윤달 확정 사용자는 관계가 바이트 동일이다.
 * ★윤달 「몰라요」 ∧ 두 후보(`input.birthCandidates`)면 합친 트레이스다 — 일주가 없고 `natal` 이 비어 있다
 *   ⇒ `counts` · `pillars.day` 를 **`null`** 로 넘긴다(⛔한 후보로 채우지 않는다 · 03장 §1). 읽는 방향은 그쪽에서 `null` 이 된다.
 * ⛔합친 트레이스가 아닌데 원국 · 일주가 없으면 **던진다**(모르면 터진다 — `null` 은 두 후보일 때만 뜻이 있다).
 */
function relationSideOf(trace) {
  const merged = Array.isArray(trace.input.birthCandidates);
  const p = trace.calendar.pillars;
  const counts = trace.natal.elements ? trace.natal.elements.counts : null;
  const day = p.day ? [p.day.stem, p.day.branch] : null;
  if (!merged && (counts === null || day === null)) {
    throw new TypeError('judge: a single-calendar trace must carry natal counts and a day pillar');
  }
  return {
    natal: { counts, pillarCount: PILLARS.filter((k) => p[k]).length, pillars: { day } },
    judgment: trace.judgment.yongshin,
  };
}

/**
 * 두 사람 — 각자의 트레이스 + 07장 관계.
 *
 * ⛔**점수 합산 0**(15장 「점수 2급」이 정해지기 전까지 · 2급 점수는 `0195` 제안 단계).
 * @param {object} a `judgeToday` 인자
 * @param {object} b
 * @param {string} when 'YYYY-MM-DD'
 * @param {string|null} [context] 면(친구·연인·직장·모임) — ★받아서 되돌려 줄 뿐 값을 안 바꾼다(09장 뒤).
 * @param {object} [options] `judgeToday` 와 같은 자리 — `{tarot:{spread:'pair-2', picks:[…]}}`.
 *   ⛔두 사람의 트레이스(`a`·`b`)에는 **안 내려간다** — 스프레드는 **둘 사이에 하나**다(08장 §2).
 */
export function judgePair(a, b, when, context = null, options) {
  const ta = judgeToday({ ...a, when });
  const tb = judgeToday({ ...b, when });
  /* ★★관계층의 원국은 **트레이스의 원국**이다(판정 `0362 §9-3` L4 · 03장 §1 · 11장 §2-b).
   *   앞 판은 `sajuProfile(a.birth)` 를 다시 계산했다 — 윤달 「몰라요」 ∧ 두 후보인 사람은 `birth` 가 평달 후보라
   *   **평달 원국**이 상대 방향(`natal.bToA` · `directional.bToA`)에 조용히 들어갔다(그것이 평달 가정이다).
   *   ⇒ 합친 트레이스(두 후보 공통 기둥만)에서 읽는다. 일주가 빠진 쪽을 읽는 방향은 `null`(07장 §4 · 값 없음). */
  const relation = relationJudgment(
    relationSideOf(ta),
    relationSideOf(tb),
    { date: when, context },
  );
  if (options === undefined) return { a: ta, b: tb, relation };
  const tarot = tarotOf(options.tarot, a.birth, when);
  /* ⚠️★08장 §7 은 궁합의 타로 쪽만 정했다(`aToB↔bToA` 한 쌍) — **사주 쪽 밴드는 사람마다 둘**인데
   *   어느 쪽을 쓸지는 안 정했다. 그래서 **하나를 고르지 않고 둘 다 낸다**(제3조 · 07장이 방향 둘을
   *   안 합친 것과 같은 자리). 합산 0 · 어느 쪽도 지워지지 않는다. */
  return {
    a: ta,
    b: tb,
    relation,
    tarot,
    final: { a: mergeFinal(ta.today.favor, tarot), b: mergeFinal(tb.today.favor, tarot) },
  };
}

/* ── ★윤달 「몰라요」 ∧ 두 후보 — **트레이스 한 벌로 합치기** (11장 §2-b · 판정 `0360` §11) ─────────
 *   규칙 두 줄:
 *   1. **1차 사실만 깊은 비교** — `calendar.pillars` 의 기둥 단위(`{stem,branch}` 통째) · `termYear` · `anchor`.
 *      같으면 남고 다르면 **키가 없다**(시주 없음 꼴).
 *   2. **나머지는 원천을 따른다** — 값을 비교하지 않는다. 그 값이 나온 기둥이 다 남았나로만 정한다
 *      (우연히 같은 값은 사실이 아니다 · `judge.leap.test.js` M5).
 *   ⛔판단층·운층에 **어느 한 후보의 숫자**를 내지 않는다(그것이 평달 가정이다 · 03장 §1). 키 집합은
 *     기존 uncertain 판 그대로 · 값만 null(선례 `yongshin:null` · `current:null` · `ageRaw:[null,null]`).
 */

/** `flow.daeun.currentReason` 의 윤달 갈래(11장 §2 flow 행 · 차례 leap > gender > hour 의 맨 앞). */
export const LEAP_REASON = 'leap-unknown';

/** `calendar.precision.reason` 토큰의 정해진 차례(`saju.js precisionAt` 이 잇는 차례 그대로 · 후보 순서 무관 — `judge.leap.test.js` G1-c~e 가 합성 쌍으로 잠근다). */
const PRECISION_REASON_ORDER = Object.freeze(['out-of-range', 'term-day-no-hour', 'midnight-term', 'late-ja-hour']);

/** 깊은 비교 — 두 후보는 같은 코드가 같은 키 차례로 지었으므로 직렬화 비교가 곧 구조 비교다. */
const sameFact = (x, y) => JSON.stringify(x) === JSON.stringify(y);

function mergedReason(a, b) {
  const tokens = new Set();
  for (const r of [a, b]) {
    if (r === null || r === undefined) continue;
    for (const tok of String(r).split('+')) {
      if (!PRECISION_REASON_ORDER.includes(tok)) throw new TypeError(`judge: unknown precision reason '${tok}'`);
      tokens.add(tok);
    }
  }
  return [LEAP_REASON, ...PRECISION_REASON_ORDER.filter((tok) => tokens.has(tok))].join('+');
}

/**
 * 한 벌 트레이스 둘(평달 · 윤달 후보) → 합친 층 다섯(`input` 은 부르는 쪽이 짓는다).
 * ★잠금 ① — 같은 트레이스 둘을 주면 사실 층이 그 한 벌과 바이트 동일(항등원).
 * @param {object} a `judgeToday` 한 벌(평달 후보) @param {object} b 한 벌(윤달 후보)
 * @returns {{calendar:object, natal:object, judgment:object, flow:object, today:object}}
 */
export function mergeLeapCandidates(a, b) {
  for (const k of ['day', 'month', 'year']) {
    // 운층 기둥은 `when` 에서 나온다 — 다르면 두 후보가 다른 날로 계산됐다(모르면 터진다).
    if (!sameFact(a.flow[k].pillar, b.flow[k].pillar)) throw new TypeError('judge: candidates were judged on different days');
  }
  if (a.input.gender !== b.input.gender || a.input.birthTime !== b.input.birthTime) {
    throw new TypeError('judge: candidates differ in a non-date input');
  }

  /* ── 사실 · 규칙 1 ── */
  const pillars = {};
  let dropped = false;
  for (const k of PILLARS) {
    const inA = k in a.calendar.pillars;
    const inB = k in b.calendar.pillars;
    if (!inA && !inB) continue;                     // 시주 없음 — 원래 없는 기둥은 「빠진」 것이 아니다
    if (inA && inB && sameFact(a.calendar.pillars[k], b.calendar.pillars[k])) pillars[k] = a.calendar.pillars[k];
    else dropped = true;
  }
  const cal = { pillars };
  if (sameFact(a.calendar.termYear, b.calendar.termYear)) cal.termYear = a.calendar.termYear;
  if (sameFact(a.calendar.anchor, b.calendar.anchor)) cal.anchor = a.calendar.anchor;
  cal.precision = {
    month: 'partial',
    day: 'partial',
    reason: mergedReason(a.calendar.precision.reason, b.calendar.precision.reason),
  };

  /* ── 사실 · 규칙 2 — natal 은 기둥 전부에서 나온다 ── */
  const nat = dropped ? {} : a.natal;

  /* ── 판단 — 키 유지 · 값 null ── */
  const jud = {
    strength: {
      score: null,
      band: 'uncertain',
      parts: null,
      rooted: null,
      hourMissing: a.judgment.strength.hourMissing,
    },
    yongshin: null,
  };

  /* ── 운 ── */
  const twoWays = a.input.gender === null;          // 성별 모름 = 네 칸이 2-배열(11장 §2)
  const unknownAge = twoWays ? [null, null] : null;
  const dayFlow = (k) => ({ pillar: a.flow[k].pillar, favor: favorOf(null, a.flow[k].pillar.stem, a.flow[k].pillar.branch) });
  const flow = {
    day: dayFlow('day'),
    month: dayFlow('month'),
    year: dayFlow('year'),
    daeun: {
      direction: 'year' in pillars ? a.flow.daeun.direction : null,
      ageRaw: unknownAge,
      age: twoWays ? [null, null] : null,
      sequence: 'month' in pillars ? a.flow.daeun.sequence : null,
      current: null,
      currentReason: LEAP_REASON,
      precision: 'partial',
    },
  };

  const today = {
    favor: flow.day.favor,                          // ★같은 객체(plan T6)
    context: CONTEXT_LAYERS.map((layer) => ({
      layer,
      favor: layer === 'daeun' ? null : (flow[layer].favor ?? null),
    })),
    method: TODAY_METHOD,
  };
  return { calendar: cal, natal: nat, judgment: jud, flow, today };
}

/** 'YYYY-MM-DD' 꼴인가 — 정규식 리터럴 없이(편집기가 역슬래시를 바이트로 굳히는 사고를 피한다). */
const isIsoDate = (s) => typeof s === 'string' && s.length === 10 && s[4] === '-' && s[7] === '-'
  && [0, 1, 2, 3, 5, 6, 8, 9].every((i) => s.charCodeAt(i) >= 48 && s.charCodeAt(i) <= 57);

/** 두 후보 갈래 — 입력 계약(11장 §2-b · 모르면 터진다) 뒤 한 벌 둘을 지어 합친다. */
function judgeLeapUnknown(p, options) {
  const { birth, hour, gender = null, when, birthPlace = null, calendar, leapMonth, lunarDate, birthCandidates } = p;
  if (!Array.isArray(birthCandidates) || birthCandidates.length !== 2
    || !isIsoDate(birthCandidates[0]) || !isIsoDate(birthCandidates[1])
    || birthCandidates[0] === birthCandidates[1]) {
    throw new TypeError('judgeToday: birthCandidates must be two different YYYY-MM-DD dates');
  }
  if (calendar !== 'lunar' || leapMonth !== null) {
    throw new TypeError('judgeToday: birthCandidates only with calendar lunar and leapMonth null');
  }
  if (!isIsoDate(lunarDate)) throw new TypeError('judgeToday: birthCandidates need lunarDate');
  const one = (b) => judgeToday({ birth: b, hour, gender, when, birthPlace });
  const merged = mergeLeapCandidates(one(birthCandidates[0]), one(birthCandidates[1]));
  const input = {
    birthDate: null,                                // 정해지지 않았다(11장 §2 input 행)
    birthTime: hasHourOf(hour) ? hour : null,
    birthPlace,
    calendar,
    leapMonth,
    lunarDate,
    birthCandidates: [birthCandidates[0], birthCandidates[1]],
    gender: gender === 'M' || gender === 'F' ? gender : null,
    confidence: confidenceOf({ hour, birthPlace, gender, calendar, leapMonth }),
  };
  const trace = { input, ...merged };
  if (options === undefined) return trace;
  // 덱 자리 = 평달 후보 양력(10장 §7-6 · 사람 id 이지 사실 주장이 아니다)
  const tarot = tarotOf(options.tarot, birth ?? birthCandidates[0], when);
  return { ...trace, tarot, final: mergeFinal(trace.today.favor, tarot) };
}

/**
 * 일간 오행 — 표현층이 다시 세지 않게 파생만 노출한다(사실).
 * ⛔일간이 없는 트레이스(윤달 모름 ∧ 두 후보 · `natal: {}`)에서는 **던진다** — 채우지 않는다(11장 §2-b).
 */
export const dayElementOf = (trace) => {
  const stem = trace && trace.natal ? trace.natal.dayStem : undefined;
  if (!Number.isInteger(stem)) throw new TypeError('dayElementOf: this trace has no day stem (natal is empty)');
  return STEM_EL[stem];
};
