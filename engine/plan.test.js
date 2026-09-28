/**
 * `engine/plan.js` 잠금 — ★**생산자가 10장 §7 그대로인가**(판정 `0267` 4).
 *
 * ★**픽스처와 무엇이 다른가** — `tools/measure/0259-plan-fixture.mjs` 는 이제 이 파일의 생산자를
 *   **수입한다**(사본 0). 그래서 「조건을 독립으로 다시 계산하는 축」은 **거기에 없다**.
 *   ⇒ 이 자가 드는 것은 ★**꼴·규칙·결정론·금지**이고, 「조건의 뜻이 장과 같은가」는 ⛔**아무도 안 본다**
 *     (장의 산문은 기계가 못 읽는다 · 픽스처가 읽는 것은 **도구 수 4** 하나다).
 *   ★그 구멍을 `T7` 이 **문장으로** 든다 — 다음 사람이 초록을 넓게 읽지 않게.
 *
 * ⚠️★**단언 문구는 영어다** — `engine/` 은 한글 리터럴 0 이 규약이고(불변 #1 · `edit-guard`·`qa-gate`),
 *   실측으로 기존 엔진 시험 전부가 주석 밖 한글 **0** 이다. 뜻은 주석에 적는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { dayIndex } from './element.js';
import { judgeToday } from './judge.js';
import {
  INSTRUMENTS, FALLBACK, ROTATION, CONDITIONS, EXCLUSIVE_PAIR, MAX_CANDIDATES,
  planFor, planFromTrace, pendulumTilt,
} from './plan.js';

const PERSON = { birth: '1990-05-17', hour: 9 };
const NO_HOUR = { birth: '1985-12-24', hour: undefined };
/** ⛔무작위가 아니다 — 격자. 잠금이 한 날에 기대면 그 날만 참이 된다. */
const DAYS = Array.from({ length: 40 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 0, 1 + i));
  return d.toISOString().slice(0, 10);
});

test('T1 shape is exactly 10 §7-1 — instrument.{id, why:{candidates, rule, picked}}', () => {
  const plan = planFor(PERSON, '2026-09-18');
  assert.deepEqual(Object.keys(plan), ['instrument']);
  assert.deepEqual(Object.keys(plan.instrument).sort(), ['id', 'why']);
  assert.deepEqual(Object.keys(plan.instrument.why).sort(), ['candidates', 'picked', 'rule']);
  assert.equal(plan.instrument.id, plan.instrument.why.picked, 'id and picked diverged');
  assert.ok(INSTRUMENTS.includes(plan.instrument.id), 'picked outside the four instruments');
});

test('T2 no judgement values inside plan (10 §7-1 tail, §7-5)', () => {
  // ⛔`favor`·`band`·`yongshin` 은 트레이스 것이다. `plan` 은 고른 것과 고른 이유만 든다.
  for (const when of DAYS) {
    const text = JSON.stringify(planFor(PERSON, when));
    for (const banned of ['favor', 'band', 'yongshin']) {
      assert.equal(text.includes(banned), false, `judgement value '${banned}' leaked into plan`);
    }
  }
});

test('T3 zero candidates — dice, fallback rule, empty list kept as-is (09 §3)', () => {
  /* ⛔「후보 0 인 날이 있겠지」로 두지 않는다 — **조건 넷이 다 거짓인 트레이스**를 지어 직접 민다. */
  const trace = {
    flow: { day: { favor: { value: 0 } } },
    today: { favor: { value: 0 }, context: [] },
    input: { confidence: { birthTime: 'known' } },
  };
  const plan = planFromTrace(trace, '2026-09-18');
  /* ★★**상수와 대조하지 않는다** — 09장 §3 이 글자로 정한 값과 대조한다.
     ⚠️실측(`0267` 4 뮤테이션): `FALLBACK.id` 와 대조하던 앞 판은 그 상수를 `pendulum` 으로
     바꿔도 **안 울었다**(같은 코드로 같은 답). 상수를 잠그려면 **장의 글자**를 들어야 한다. */
  assert.equal(plan.instrument.id, 'dice', 'fallback instrument is not dice (09 §3)');
  assert.equal(plan.instrument.why.rule, 'fallback: no candidate', 'fallback rule string drifted from 09 §3');
  assert.equal(plan.instrument.why.picked, 'dice', 'fallback picked is not dice (09 §3)');
  // 상수 자신도 장의 글자와 같아야 한다 — 위 셋과 **다른 축**이다(출력 ↔ 선언).
  assert.equal(FALLBACK.id, 'dice');
  assert.equal(FALLBACK.rule, 'fallback: no candidate');
  // ★빈 후보표를 숨기지 않는다 — 09장 §3 은 그대로 적으라고 했다.
  assert.deepEqual(plan.instrument.why.candidates, [], 'empty candidate list was hidden');
});

test('T4 with candidates, picked follows the definition — dayIndex(when) mod N', () => {
  let seen = 0;
  for (const person of [PERSON, NO_HOUR]) {
    for (const when of DAYS) {
      const why = planFor(person, when).instrument.why;
      if (!why.candidates.length) continue;
      assert.equal(why.rule, ROTATION);
      /* ⛔구현을 안 베낀다 — **정의**로 다시 센다. */
      assert.equal(why.picked, why.candidates[dayIndex(when) % why.candidates.length]);
      seen += 1;
    }
  }
  assert.ok(seen > 0, 'no play had candidates — the assertion above is vacuous');
});

test('T5 determinism — same person+when is byte-identical, different input diverges (10 §7-4)', () => {
  for (const when of DAYS.slice(0, 5)) {
    assert.equal(JSON.stringify(planFor(PERSON, when)), JSON.stringify(planFor(PERSON, when)),
      'same input produced two different plans');
  }
  /* ★양성 대조 — 안 갈리면 이 자는 아무것도 안 보고 있다. */
  const byDay = new Set(DAYS.map((w) => JSON.stringify(planFor(PERSON, w))));
  assert.ok(byDay.size > 1, 'plan never varies by day — `when` is not reaching the rule');
  const a = JSON.stringify(planFor(PERSON, DAYS[0]));
  const b = JSON.stringify(planFor({ birth: '1978-02-09', hour: 23 }, DAYS[0]));
  assert.notEqual(a, b, 'plan never varies by person — birth is not reaching the rule');
});

test('T6 the real upper bound is 3 — conditions 1 and 2 read one number (structure, not sampling)', () => {
  /* ★★**옛 장은 짐작이었고, 이 잠금이 그것을 닫았다.**
     `0268` 때 10장 §7-6 은 「조건 1·2 는 배타적일 **수 있어** 상한이 4 가 아닐 수 있다」였다.
     ⇒ `0269` 에서 감독이 장을 **「상한은 3」**으로 고쳤다(09장 §3 도 같이). 이 자가 그 근거다.

     구조(⛔표본 아님): `judgeToday` 가 `today.favor = flow.day.favor` 로 **같은 객체**를 물린다.
     ⇒ 조건 1(`|v| >= 2`)과 조건 2(`|v| === 1`)는 **한 수**를 보므로 같이 설 수 없다 ⇒ 상한 **3**.
     ⛔표본(「300판에서 4가 안 나왔다」)으로 닫으면 「안 나왔다」와 「못 난다」가 섞인다. */
  const t = judgeToday({ birth: PERSON.birth, hour: PERSON.hour, when: '2026-09-18' }, {});
  assert.equal(t.today.favor, t.flow.day.favor,
    'today.favor is now a COPY of flow.day.favor — the two numbers can diverge and the bound argument collapses');

  /* ★상수 ⑩ — 상한을 `MAX_CANDIDATES` 와 대조하면 그 상수를 바꿔도 안 운다.
     **장의 글자 3** 과 대조하고, 상수가 그 글자와 같은지는 **따로** 묻는다(출력 ↔ 선언은 다른 축). */
  for (const person of [PERSON, NO_HOUR]) {
    for (const when of DAYS) {
      const c = planFor(person, when).instrument.why.candidates;
      assert.ok(c.length <= 3, `candidate count ${c.length} broke the bound of 3 (${c.join(',')})`);
      assert.equal(c.includes('dice') && c.includes('pendulum'), false,
        'dice and pendulum stood together — the exclusivity argument collapsed');
    }
  }
  assert.equal(MAX_CANDIDATES, 3, 'MAX_CANDIDATES drifted from the chapter glyph 3');
  assert.deepEqual([...EXCLUSIVE_PAIR], ['dice', 'pendulum'], 'the mutually exclusive pair drifted from 09 §3');
});

/**
 * ★★**손 사례 — 09장 §3 의 글자에서 옮겨 적은 명세 예시**(`0269` 2).
 *
 * ★**왜 필요한가** — `0267 §4-②` 로 픽스처가 생산자를 **수입**하면서 「조건의 뜻을 독립으로 다시
 *   계산하는 자」가 사라졌다(`0268 §4-1`). 두 구현을 되살리지는 않는다. 대신 ★**기대값을 손으로 적는다.**
 *
 * ⛔**생산자를 불러 기대값을 만들지 않는다** — 그러면 상수 ⑩ 그대로 **같은 코드로 같은 답**이다.
 *   아래 `want` 는 전부 09장 §3 후보표에서 **사람이 읽어 옮긴 글자**다:
 *     `|favor| >= 2` → dice · `|favor| = 1` → pendulum
 *     · `daeun`/`year` 가 `day` 와 부호 반대 → crystal · `birthTime = unknown` → almanac
 *
 * ⚠️이건 **두 번째 구현이 아니라 명세의 예시**다 — 계산하지 않고 적는다.
 */
const HAND_CASES = Object.freeze([
  // [이름, 트레이스, 손으로 적은 기대 후보]
  ['favor +2 → dice', { day: 2, today: 2, ctx: [], birthTime: 'known' }, ['dice']],
  ['favor -2 → dice', { day: -2, today: -2, ctx: [], birthTime: 'known' }, ['dice']],
  ['favor +1 → pendulum', { day: 1, today: 1, ctx: [], birthTime: 'known' }, ['pendulum']],
  ['favor -1 → pendulum', { day: -1, today: -1, ctx: [], birthTime: 'known' }, ['pendulum']],
  // ★0 은 어느 쪽도 아니다 — `>= 2` 도 `= 1` 도 거짓. 그리고 부호가 0 이라 crystal 도 안 선다.
  ['favor 0 -> no candidate', { day: 0, today: 0, ctx: [], birthTime: 'known' }, []],
  ['daeun opposite sign -> crystal',
    { day: 3, today: 3, ctx: [['daeun', -1]], birthTime: 'known' }, ['dice', 'crystal']],
  ['year opposite sign -> crystal',
    { day: -3, today: -3, ctx: [['year', 2]], birthTime: 'known' }, ['dice', 'crystal']],
  /* ⛔`null` 은 「후보 아님」이지 0 이 아니다(09장 §3 · 10장 §7 주석).
     ⚠️★**이 사례가 무는 것은 「안 터진다」뿐이다**(`0269` 2 뮤테이션 실측):
       `null` 을 `0` 으로 때워도 **답이 안 바뀐다** — 아래 `other !== 0` 가드가 이미 sign 0 을 쳐내기 때문이다.
       ⇒ 가드를 **지우면** `layer.favor.value` 가 터진다. ★그 「터짐」이 이 사례의 전부다.
     ⇒ `other !== 0` 를 무는 것은 **바로 다음 사례**(`favor 0`)다 — 둘을 갈라 둔다. */
  ['daeun null -> not crystal', { day: 3, today: 3, ctx: [['daeun', null]], birthTime: 'known' }, ['dice']],
  /* ★`other !== 0` 가드를 무는 사례 — 층 favor 가 **0**(null 아님)이면 「부호 반대」가 아니다.
     ⛔이 가드를 빼면 `0 !== 3` 이 참이 되어 crystal 이 **잘못 선다**. */
  ['daeun favor 0 -> not crystal', { day: 3, today: 3, ctx: [['daeun', 0]], birthTime: 'known' }, ['dice']],
  // ⚠️`month` 는 후보표에 없다 — `daeun`·`year` 만이다.
  ['month opposite sign -> not crystal', { day: 3, today: 3, ctx: [['month', -1]], birthTime: 'known' }, ['dice']],
  ['birthTime unknown -> almanac', { day: 0, today: 0, ctx: [], birthTime: 'unknown' }, ['almanac']],
  ['zero candidates -> fallback', { day: 0, today: 0, ctx: [], birthTime: 'known' }, []],
  // ★최대 조합 — pendulum + crystal + almanac. ⛔dice 는 같은 수를 보므로 못 낀다(상한 3).
  ['three candidates (the maximum)', { day: 1, today: 1, ctx: [['daeun', -2]], birthTime: 'unknown' },
    ['pendulum', 'crystal', 'almanac']],
]);

/** 손 사례의 트레이스를 짓는다 — ⛔`judgeToday` 를 안 부른다(그러면 또 계산이다). */
function traceOf({ day, today, ctx, birthTime }) {
  return {
    flow: { day: { favor: { value: day } } },
    today: {
      favor: { value: today },
      context: ctx.map(([layer, v]) => ({ layer, favor: v === null ? null : { value: v } })),
    },
    input: { confidence: { birthTime } },
  };
}

test('T8 hand-written cases copied from 09 §3 — expected values written, not computed', () => {
  for (const [name, input, want] of HAND_CASES) {
    const why = planFromTrace(traceOf(input), '2026-09-18').instrument.why;
    assert.deepEqual(why.candidates, want, `hand case failed: ${name}`);
  }
});

test('T9 hand cases for the fallback and the rotation, still written by hand', () => {
  // 후보 0 → 09장 §3 의 글자 그대로. ⛔상수와 대조하지 않는다(⑩).
  const zero = planFromTrace(traceOf({ day: 0, today: 0, ctx: [], birthTime: 'known' }), '2026-09-18');
  assert.equal(zero.instrument.id, 'dice');
  assert.equal(zero.instrument.why.rule, 'fallback: no candidate');
  assert.deepEqual(zero.instrument.why.candidates, []);

  /* 후보 3 인 날의 `picked` — ★`dayIndex` 를 불러 **정의대로** 고른다(그건 10장 §4 의 규칙이고
     `dayIndex` 는 이 규칙의 **입력**이지 이 규칙의 구현이 아니다 — 베끼기가 아니다). */
  const input = { day: 1, today: 1, ctx: [['daeun', -2]], birthTime: 'unknown' };
  const want = ['pendulum', 'crystal', 'almanac'];        // ← 손으로 적은 것(T8 과 같은 글자)
  for (const when of ['2026-09-18', '2026-09-19', '2026-09-20']) {
    const why = planFromTrace(traceOf(input), when).instrument.why;
    assert.deepEqual(why.candidates, want);
    assert.equal(why.rule, 'rotation: dayIndex(when) mod N');
    assert.equal(why.picked, want[dayIndex(when) % 3], `rotation wrong on ${when}`);
  }
});

test('T10 pendulum tilt is the sign of today.favor — hand cases written from 09 §3', () => {
  /* ★기대값은 **장의 글자**에서 손으로 적는다(0277 ■2) — ⛔생산자를 불러 만들지 않는다.
     장: 「+1 → 「예」 쪽(순조) · −1 → 「아니오」 쪽(조심)」. */
  assert.equal(pendulumTilt(traceOf({ day: 1, today: 1, ctx: [], birthTime: 'known' })), 'yes');
  assert.equal(pendulumTilt(traceOf({ day: -1, today: -1, ctx: [], birthTime: 'known' })), 'no');
});

test('T11 ★favor 0 with a pendulum is a candidate-table defect — it throws, it does not guess', () => {
  /* ★장: 「값 0 인 날에는 펜듈럼이 서지 않는다 — 섰다면 후보표 결함이다(지어내지 말고 운다)」. */
  for (const v of [0, 2, -2, 3, undefined]) {
    assert.throws(() => pendulumTilt(traceOf({ day: v, today: v, ctx: [], birthTime: 'known' })),
      /pendulum stands only on favor/, `tilt was invented at favor ${v}`);
  }
  /* ★그리고 **실제로** 펜듈럼이 서는 날은 ±1 뿐인가 — 조건 2 와 맞물려 있어야 이 규칙이 공허하지 않다. */
  let stood = 0;
  for (const person of [PERSON, NO_HOUR]) {
    for (const when of DAYS) {
      const c = planFor(person, when).instrument.why.candidates;
      if (!c.includes('pendulum')) continue;
      const t = judgeToday({ birth: person.birth, hour: person.hour, when }, {});
      assert.equal(Math.abs(t.today.favor.value), 1,
        `pendulum is a candidate but favor is ${t.today.favor.value} — table and tilt rule diverged`);
      assert.ok(['yes', 'no'].includes(pendulumTilt(t)));
      stood += 1;
    }
  }
  assert.ok(stood > 0, 'no play had pendulum as a candidate — the assertion above is vacuous');
});

test('T7 what this lock cannot see, written down so green is not read too widely', () => {
  /* ⛔아래는 「아직 안 한 일」이 아니라 ★**원리적으로 못 보는 축**이다.
     ① 조건의 **뜻**이 09장 §3 산문과 같은가 — 기계가 산문을 못 읽는다.
        픽스처가 장에서 읽는 것은 **도구 수 4** 하나이고, 뜻이 바뀌면 **아무도 안 운다**.
     ② 조건 4 의 「첫 방문」 — 저장 상태라 엔진 밖이다(`birthTime unknown` 절반만 본다).
     ③ `localStorage lumi:plan:<face>:<date>` 저장·수명 — `web/` 것이고 **아직 안 지었다**(`0267` 4-③).
     ★그래서 이 셋은 **여기 적히는 것**이 유일한 잠금이다. */
  assert.equal(CONDITIONS.length, INSTRUMENTS.length, 'condition count differs from instrument count');
  assert.deepEqual(CONDITIONS.map((c) => c.id), [...INSTRUMENTS], 'condition order differs from instrument order');
  /* ★「첫 방문」 절반만 본다는 사실이 값으로 서는가 — 생시 없는 사람은 `almanac` 이 후보다. */
  const withUnknown = DAYS.map((w) => planFor(NO_HOUR, w).instrument.why.candidates)
    .filter((c) => c.includes('almanac'));
  assert.ok(withUnknown.length > 0, 'birthTime=unknown never produces a candidate — condition 4 is dead');
});

test('T12 ★uncertain day (favor null) — conditions 1-3 are not candidates, the day goes to almanac (0315 §12-3)', () => {
  /* ★장(09장 §2 규약 7 · 헌법 제3조): `today.favor === null` 은 「모른다」라는 값이다 —
     ⛔0 으로 채우지 않는다. null 은 「후보 아님」이다(86행이 context 층에 이미 쓰는 원리를 day 쪽에도).
     표본: 절입일 + 생시 모름(05장 138행) → 이 날의 도구는 만세력 하나. 기대값은 손으로 적는다. */
  const when = '2026-01-02';
  const t = judgeToday({ birth: '1980-01-06', hour: undefined, when }, {});
  // 표본이 정말 uncertain 인가 — 아니면 아래 단언은 이 갈래를 안 본다(공허).
  assert.equal(t.judgment.strength.band, 'uncertain', 'sample is no longer uncertain — T12 is vacuous');
  assert.equal(t.today.favor, null, 'sample favor is not null — T12 is vacuous');
  assert.equal(t.today.favor, t.flow.day.favor, 'today.favor and flow.day.favor diverged (T6 premise)');
  let plan;
  assert.doesNotThrow(() => { plan = planFromTrace(t, when); }, 'plan threw on a favor-null day');
  assert.deepEqual(plan.instrument.why.candidates, ['almanac']);
  assert.equal(plan.instrument.why.picked, 'almanac');
  assert.equal(plan.instrument.id, 'almanac');
  /* 손 트레이스로도 — 조건 넷 중 앞 셋이 null 을 0 이나 값으로 읽지 않는가(birthTime known → 후보 0 → 폴백). */
  const nullKnown = { flow: { day: { favor: null } }, today: { favor: null, context: [] }, input: { confidence: { birthTime: 'known' } } };
  nullKnown.today.favor = nullKnown.flow.day.favor;
  for (const c of CONDITIONS.slice(0, 3)) {
    assert.equal(c.holds(nullKnown), false, `condition ${c.id} held on favor null`);
  }
});
