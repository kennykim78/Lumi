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
  calendar = 'solar', leapMonth = null, name }, options) {
  if (!when) throw new TypeError('judgeToday: `when` is required — this engine never reads the clock');
  void name;                                        // ⛔의도적으로 안 쓴다(위 주석)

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
  const relation = relationJudgment(
    { natal: sajuProfile(a.birth, a.hour), judgment: ta.judgment.yongshin },
    { natal: sajuProfile(b.birth, b.hour), judgment: tb.judgment.yongshin },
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

/** 일간 오행 — 표현층이 다시 세지 않게 파생만 노출한다(사실). */
export const dayElementOf = (trace) => STEM_EL[trace.natal.dayStem];
