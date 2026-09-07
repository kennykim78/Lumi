/**
 * **트레이스 조립 잠금**(2026-09-07 · 지시 `0194` 조건 2·3 · spec-v2 **11장**).
 *
 * 자 여덟:
 *   J1 ★**층 여섯 · 이름 · 순서** — 11장 §1 이 고정했다(09장 슬롯이 이 이름에 매달린다).
 *   J2 ★**결정론** — 같은 입력 2회 → **바이트 동일 JSON** · 조립 경로에 난수 호출 **0**.
 *   J3 ★**사실 층에 판단 없음**(11장 §3-3) — `calendar`·`natal` 어디에도 `favor`·`band`·`yongshin` 이 없다.
 *   J4 ★**전파, 덮어쓰기 금지**(11장 §3-2) — 밴드 미정 → 용신 `null` → `today.favor` **`null`**(0 아님).
 *   J5 ★**06장 §3 ⓐ** — `today.favor` 는 **일진 그대로**이고 배경은 **합산되지 않는다**.
 *   J6 ★**이름은 트레이스에 없다**(03장) — 받되 안 싣는다.
 *   J7 **미지 두 종류** — 성별 모름(네 칸이 2-배열) · 생시 모름(대운수만 빈다).
 *   J8 `judgePair` **대칭** — a↔b 를 바꾸면 `relation` 방향만 뒤집힌다.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 「이 판단이 맞는가」(1차 출처 없는 층) · 문구·화면(소비자 0) ·
 *   09장 슬롯 매핑(감독 장) · 대운의 favor(11장 §2 가 안 뒀다 — `0195 §감독에게` 로 올린다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { judgeToday, judgePair, TRACE_LAYERS, TODAY_METHOD, dayElementOf } from './judge.js';
import { CURRENT_REASONS } from './luck.js';
import { sajuProfile } from './saju.js';
import { strengthOf } from './strength.js';
import { judge, favorOf } from './yongshin.js';
import { luckPillarsAt } from './luck.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const WHEN = '2026-09-07';
const P = { birth: '1992-12-31', hour: 7, gender: 'M' };

test('J1 ★six layers, named and ordered by chapter 11 section 1', () => {
  const t = judgeToday({ ...P, when: WHEN });
  assert.deepEqual(Object.keys(t), [...TRACE_LAYERS], 'key ORDER is part of the contract (bytes)');
  assert.deepEqual([...TRACE_LAYERS], ['input', 'calendar', 'natal', 'judgment', 'flow', 'today']);
  // 각 층의 필드 — 11장 §2 표 그대로.
  assert.deepEqual(Object.keys(t.input),
    ['birthDate', 'birthTime', 'birthPlace', 'calendar', 'leapMonth', 'gender', 'confidence']);
  assert.deepEqual(Object.keys(t.calendar), ['pillars', 'termYear', 'anchor', 'precision']);
  assert.deepEqual(Object.keys(t.natal), ['dayStem', 'elements', 'tenGods', 'twelveStages', 'hidden']);
  assert.deepEqual(Object.keys(t.judgment), ['strength', 'yongshin']);
  assert.deepEqual(Object.keys(t.flow), ['day', 'month', 'year', 'daeun']);
  assert.deepEqual(Object.keys(t.today), ['favor', 'context', 'method']);
  // ★`anchor` 는 규약 표지다 — 사실인 척하지 않는다(02장 §2-3).
  assert.equal(t.calendar.anchor, 'ipchun(convention)');
  assert.equal(t.today.method, TODAY_METHOD);
  // 파생자는 다시 세지 않고 트레이스에서 읽는다.
  assert.equal(dayElementOf(t), 'metal');
});

test('J2 ★deterministic to the byte, and the assembly path calls no RNG', () => {
  const a = JSON.stringify(judgeToday({ ...P, when: WHEN }));
  const b = JSON.stringify(judgeToday({ ...P, when: WHEN }));
  assert.equal(a, b, 'same input must give byte-identical JSON');
  // 다른 날은 달라야 한다 — 아니면 위 단언이 「늘 같은 상수」를 잠근 것이다(공허 단언 방지).
  assert.notEqual(a, JSON.stringify(judgeToday({ ...P, when: '2026-09-08' })));

  /* ★제5조: 난수는 표현층에만. 조립이 지나는 파일 전부를 **소스로** 훑는다.
   * ⚠️「호출이 없다」를 실행으로 보이는 건 어렵다 — 그래서 텍스트로 본다.
   *   ★**좁힘을 적어 둔다**: ① 주석은 **떼고** 본다(안 떼면 `saju.js` 머리말의 `hashSeed` 설명이
   *   위반으로 잡힌다 — 실제로 잡혔다) ② 간접 호출·동적 이름(`globalThis['Math']['random']`)은 **못 본다**
   *   ③ import 로 들어온 남의 난수도 못 본다(그래서 파일 목록을 손으로 적는다). 회귀 잡이용이다. */
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
  const FILES = ['judge.js', 'saju.js', 'solarterms.js', 'hiddenStems.js', 'sipseong.js',
    'twelveStages.js', 'strength.js', 'yongshin.js', 'luck.js', 'relation-judgment.js'];
  const BAD = [[/Math\s*\.\s*random/, 'Math.random'], [/hashSeed|\brng\s*\(/, 'a seed or a draw'],
    [/new\s+Date\s*\(|Date\s*\.\s*now/, 'the clock']];
  for (const f of FILES) {
    const src = strip(readFileSync(join(HERE, f), 'utf8'));
    for (const [re, what] of BAD) assert.equal(re.test(src), false, `${f} must not use ${what}`);
  }
  /* ★주석 제거기가 실제로 무는지 — 안 그러면 이 검사 전체가 「늘 통과」다.
   * `saju.js` 머리말에는 `hashSeed` 라는 글자가 **있고**, 코드에는 **없다**. 둘 다 값으로 든다. */
  const rawSaju = readFileSync(join(HERE, 'saju.js'), 'utf8');
  assert.match(rawSaju, /hashSeed/, 'the comment does mention it (so the stripper has work to do)');
  assert.doesNotMatch(strip(rawSaju), /hashSeed/, 'and after stripping comments it is gone');
  // 그리고 `when` 을 안 주면 **터진다**(시계를 대신 읽지 않는다).
  assert.throws(() => judgeToday({ ...P }), /when/);
});

test('J3 ★no judgment inside the fact layers (ch.11 section 3-3)', () => {
  const t = judgeToday({ ...P, when: WHEN });
  const FORBIDDEN = new Set(['favor', 'band', 'yongshin', 'score', 'method']);
  const walk = (node, path) => {
    if (node === null || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node)) {
      assert.equal(FORBIDDEN.has(k), false, `${path}.${k} is a judgment field inside a fact layer`);
      walk(v, `${path}.${k}`);
    }
  };
  walk(t.calendar, 'calendar');
  walk(t.natal, 'natal');
  walk(t.input, 'input');
  // ⚠️반대쪽도 든다 — 판단 층에는 실제로 그 이름들이 **있어야** 한다(위 검사가 공허하지 않게).
  assert.ok(t.judgment.strength.band);
  assert.ok(t.judgment.yongshin.method);
  assert.ok(t.today.favor.band);
});

test('J4 ★an uncertain band propagates all the way to today.favor as null — never 0', () => {
  const t = judgeToday({ birth: '1940-01-06', gender: 'F', when: WHEN });  // 절입일 + 생시 없음
  assert.equal(t.judgment.strength.band, 'uncertain');
  assert.equal(t.judgment.yongshin, null, 'no band -> no yongshin (05 section 6)');
  for (const layer of ['day', 'month', 'year']) {
    assert.equal(t.flow[layer].favor, null, `${layer} favor must be null`);
    assert.ok(t.flow[layer].pillar, 'the ganji itself is still a fact — it stays');
  }
  assert.equal(t.today.favor, null);
  for (const c of t.today.context) assert.equal(c.favor, null);
  // ⛔`today` 가 partial 을 full 로 덮어쓰지 않는다 — 원인 층의 표시가 그대로 있다.
  assert.equal(t.calendar.precision.month, 'partial');
  assert.equal(t.calendar.precision.reason, 'term-day-no-hour');
});

test('J5 ★the day decides today, and the background is NOT summed (ch.06 section 3 a)', () => {
  const t = judgeToday({ ...P, when: WHEN });
  // 같은 객체여야 한다 — 사본을 만들면 언젠가 갈라진다(luck.js L2 와 같은 규율).
  assert.equal(t.today.favor, t.flow.day.favor);
  // ★바깥에서 다시 계산해 댄다 — 위 단언만이면 자기참조다.
  const natal = sajuProfile(P.birth, P.hour);
  const j = judge(natal, strengthOf(natal, { y: 1992, m: 12, d: 31, hour: P.hour }));
  assert.deepEqual(t.today.favor, favorOf(j, ...luckPillarsAt(WHEN).day));

  // 배경 셋 — 이름과 순서가 고정(09장이 이름으로 찾는다).
  assert.deepEqual(t.today.context.map((c) => c.layer), ['month', 'year', 'daeun']);
  assert.equal(t.today.context.length, 3);
  // ⛔합산 0 — `today.favor.value` 는 어느 배경도 안 더한 값이다.
  const bg = t.today.context.reduce((s, c) => s + (c.favor ? c.favor.value : 0), 0);
  assert.equal(t.today.favor.value, t.flow.day.favor.value);
  assert.notEqual(t.today.favor.value, t.flow.day.favor.value + bg,
    'this sample must actually have a non-zero background, or the no-sum claim is untested here');
  // ★대운 칸은 `flow.daeun.current.favor` 다(`0196` 조건 1 — 예전엔 항상 null 이었다).
  assert.equal(t.today.context.find((c) => c.layer === 'daeun').favor, t.flow.daeun.current.favor);
});

test('J6 ★a name is accepted and NEVER stored (ch.03: the name is presentation)', () => {
  const withName = judgeToday({ ...P, when: WHEN, name: 'ZZTOPSECRET' });
  const without = judgeToday({ ...P, when: WHEN });
  assert.equal(JSON.stringify(withName), JSON.stringify(without), 'the name must not move a single byte');
  assert.equal(JSON.stringify(withName).includes('ZZTOPSECRET'), false);
});

test('J7 ★two kinds of unknown — gender gives two directions, a missing hour empties only the age', () => {
  const noGender = judgeToday({ ...P, gender: null, when: WHEN });
  const d = noGender.flow.daeun;
  assert.deepEqual(d.direction, ['forward', 'backward']);
  // 네 칸이 **같은 순서의 2-배열**이다 — 하나를 골라 주지 않는다(제3조).
  assert.equal(d.age.length, 2);
  assert.equal(d.ageRaw.length, 2);
  assert.equal(d.sequence.length, 2);
  assert.equal(d.sequence[0].length, 10);
  assert.equal(d.precision, 'partial');
  assert.equal(noGender.input.confidence.gender, 'unknown');
  // ⛔'unknown' 같은 딴 문자열도 성별이 아니다.
  assert.deepEqual(judgeToday({ ...P, gender: 'unknown', when: WHEN }).flow.daeun.direction, ['forward', 'backward']);

  const noHour = judgeToday({ birth: P.birth, gender: 'M', when: WHEN });
  assert.equal(noHour.flow.daeun.direction, 'forward');
  assert.equal(noHour.flow.daeun.age, null, 'the age is unknown');
  assert.equal(noHour.flow.daeun.sequence.length, 10, 'but the sequence still stands');
  assert.equal(noHour.flow.daeun.precision, 'partial');
  assert.equal(noHour.input.confidence.birthTime, 'unknown');
  assert.equal('hour' in noHour.calendar.pillars, false, 'an unknown hour leaves no empty slot — the key is absent');
  assert.equal(noHour.judgment.strength.hourMissing, true);
});

test('J9 ★flow.daeun.current feeds today.context — and null never becomes 0 (ch.11 s2 · order 0196)', () => {
  const t = judgeToday({ ...P, when: WHEN });
  const c = t.flow.daeun.current;
  assert.deepEqual(Object.keys(c), ['index', 'pillar', 'favor', 'startAge', 'endAge']);
  assert.deepEqual(Object.keys(c.pillar), ['stem', 'branch'], 'the pillar wears the calendar shape');
  assert.equal(c.endAge, c.startAge + 10);
  // 그 칸이 곧 `today.context` 의 대운 favor 다 — 같은 객체여야 사본이 갈라지지 않는다.
  const ctxDaeun = t.today.context.find((x) => x.layer === 'daeun');
  assert.equal(ctxDaeun.favor, c.favor);
  assert.ok(ctxDaeun.favor.band);
  // ★그리고 `sequence` 의 그 자리와 같은 기둥이어야 한다(index 가 딴 데를 가리키면 안 된다).
  assert.deepEqual(t.flow.daeun.sequence[c.index], c.pillar);

  /* ⛔없는 경우 **셋** — 전부 `null` 이고 `today.context` 도 `null`(0 이 아니다).
   * ⚠️`hour` 를 빼려면 `P` 를 펼치면 안 된다(펼치면 7이 따라온다 — 이 테스트를 한 번 그렇게 틀렸다). */
  const NONE = [
    { birth: P.birth, hour: P.hour, gender: null, when: WHEN },      // 성별 모름
    { birth: P.birth, gender: 'M', when: WHEN },                     // 생시 모름
    { birth: P.birth, hour: P.hour, gender: 'M', when: '1993-06-01' }, // 첫 대운 전
  ];
  for (const p of NONE) {
    const x = judgeToday(p);
    assert.equal(x.flow.daeun.current, null, JSON.stringify(p));
    assert.equal(x.today.context.find((y) => y.layer === 'daeun').favor, null);
  }
  // 그리고 셋이 **서로 구별된다** — 같은 null 이어도 원인이 트레이스에 남는다.
  assert.ok(Array.isArray(judgeToday(NONE[0]).flow.daeun.direction));
  assert.equal(judgeToday(NONE[1]).flow.daeun.age, null);
  assert.ok(judgeToday(NONE[2]).flow.daeun.age > 0, 'too young: the age exists, we are just before it');
  // 판단이 없으면(밴드 미정) 기둥은 있고 favor 만 없다 — 층마다 같은 규칙.
  const u = judgeToday({ birth: '1940-01-06', gender: 'F', when: WHEN });
  assert.equal(u.flow.daeun.current, null, 'no hour here, so no current at all');
  assert.equal(u.judgment.yongshin, null);
});

test('J11 ★currentReason says WHY there is no current — and before-first is a FACT, not an unknown', () => {
  const CASES = [
    [{ birth: P.birth, hour: P.hour, gender: 'M', when: WHEN }, null, 'full'],
    [{ birth: P.birth, hour: P.hour, gender: null, when: WHEN }, 'gender-unknown', 'partial'],
    [{ birth: P.birth, gender: 'M', when: WHEN }, 'hour-unknown', 'partial'],
    [{ birth: P.birth, hour: P.hour, gender: 'M', when: '1993-06-01' }, 'before-first', 'full'],
  ];
  for (const [input, reason, precision] of CASES) {
    const d = judgeToday(input).flow.daeun;
    assert.equal(d.currentReason, reason, JSON.stringify(input));
    /* ★핵심 — `before-first` 는 「모른다」가 아니라 「아직 없다」는 **사실**이다.
     *   ⇒ `precision` 을 `partial` 로 **내리지 않는다**(모르는 것과 없는 것은 다른 칸이다). */
    assert.equal(d.precision, precision, `${reason}: precision`);
    assert.equal(d.current === null, reason !== null, 'reason and current must agree');
  }
  // 우선순위 — 성별·생시 **둘 다** 모르면 앞의 것(11장 §2 의 나열 순서).
  const both = judgeToday({ birth: P.birth, gender: null, when: WHEN }).flow.daeun;
  assert.equal(both.currentReason, 'gender-unknown');
  // 값 집합이 계약대로인가(그 밖의 문자열이 새어 나오면 09장이 못 읽는다).
  assert.deepEqual([...CURRENT_REASONS], ['gender-unknown', 'hour-unknown', 'before-first']);
  for (const [input] of CASES) {
    const r = judgeToday(input).flow.daeun.currentReason;
    assert.ok(r === null || CURRENT_REASONS.includes(r), `unexpected reason ${r}`);
  }
});

test('J10 the trace still holds only the six layers after daeun.current landed', () => {
  const t = judgeToday({ ...P, when: WHEN });
  assert.deepEqual(Object.keys(t), [...TRACE_LAYERS]);
  assert.deepEqual(Object.keys(t.flow.daeun),
    ['direction', 'ageRaw', 'age', 'sequence', 'current', 'currentReason', 'precision']);
  // 성별 미상이면 같은 키인데 `current` 만 null — 키 모양이 갈라지지 않는다(09장이 한 벌만 읽는다).
  const nog = judgeToday({ ...P, gender: null, when: WHEN });
  assert.deepEqual(Object.keys(nog.flow.daeun), Object.keys(t.flow.daeun));
  assert.equal(nog.flow.daeun.current, null);
  // ⛔`current` 가 붙어도 사실 층은 여전히 판단이 없다.
  assert.equal(JSON.stringify(t.calendar).includes('favor'), false);
});

test('J8 judgePair — two traces plus the relation, and swapping flips only the directions', () => {
  const A = { birth: '1992-12-31', hour: 7, gender: 'M' };
  const B = { birth: '1985-12-25', hour: 12, gender: 'F' };
  const ab = judgePair(A, B, WHEN);
  const ba = judgePair(B, A, WHEN);
  assert.deepEqual(Object.keys(ab), ['a', 'b', 'relation']);
  assert.deepEqual(ab.a, ba.b);
  assert.deepEqual(ab.b, ba.a);
  assert.deepEqual(ab.relation.natal.aToB, ba.relation.natal.bToA);
  assert.deepEqual(ab.relation.directional.aToB, ba.relation.directional.bToA);
  // ⛔점수 합산은 아직 없다(15장 「점수 2급」 전 · 2급 점수는 제안 단계).
  assert.equal(ab.relation.why.combinedScore, null);
  assert.equal('score' in ab.relation, false);
  // 면은 받아서 되돌려 줄 뿐 값을 안 바꾼다.
  const work = judgePair(A, B, WHEN, 'work');
  assert.equal(work.relation.why.context, 'work');
  assert.equal(work.relation.why.contextUsed, false);
  assert.deepEqual(JSON.stringify(work.a), JSON.stringify(ab.a));
  // 결정론 — 쌍도 바이트 동일.
  assert.equal(JSON.stringify(judgePair(A, B, WHEN)), JSON.stringify(ab));
});
