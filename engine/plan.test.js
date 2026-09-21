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
import { INSTRUMENTS, FALLBACK, ROTATION, CONDITIONS, planFor, planFromTrace } from './plan.js';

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
  /* ★★10장 §7-6 은 「조건 1·2 는 배타적일 **수 있어** 상한이 4 가 아닐 수 있다」고 적었다.
     「수 있다」는 짐작이고, 여기서 **구조로** 닫는다:
     `judgeToday` 가 `today.favor = flow.day.favor` 로 **같은 객체**를 물린다(`engine/judge.js`).
     ⇒ 조건 1(`|v| >= 2`)과 조건 2(`|v| === 1`)는 **한 수**를 보므로 같이 설 수 없다 ⇒ 상한 **3**.
     ⛔이걸 표본(「300판에서 4가 안 나왔다」)으로 닫으면 「안 나왔다」와 「못 난다」가 섞인다. */
  const t = judgeToday({ birth: PERSON.birth, hour: PERSON.hour, when: '2026-09-18' }, {});
  assert.equal(t.today.favor, t.flow.day.favor,
    'today.favor is now a COPY of flow.day.favor — the two numbers can diverge and the bound argument collapses');

  for (const person of [PERSON, NO_HOUR]) {
    for (const when of DAYS) {
      const c = planFor(person, when).instrument.why.candidates;
      assert.ok(c.length <= 3, `candidate count ${c.length} broke the bound of 3 (${c.join(',')})`);
      assert.equal(c.includes('dice') && c.includes('pendulum'), false,
        'dice and pendulum stood together — the exclusivity argument collapsed');
    }
  }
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
