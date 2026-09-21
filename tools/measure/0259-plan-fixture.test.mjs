/**
 * `0259-plan-fixture` 잠금 — ★**10장 §7 을 읽는 자가 정말 그 절을 무는지**.
 *
 * ★**왜 이 자가 있나** — 10장 §7 은 `0258` 이 잡은 **주인 없는 층**에 감독이 준 그릇이다.
 *   그 절을 읽는 자가 **0** 이면 절은 산문일 뿐이다(`0259 §6-b` ⓶).
 *
 * ⛔**수를 박지 않는다** — 통마다의 판 수는 격자를 고치면 움직인다(`count-locks` 의 소음위험).
 *   여기서 드는 것은 ★**성질**이다: 통마다 닫히나 · 0 인 통을 숨기나 · 잣대가 살아 있나.
 *
 * ★**순서**: `P8`(양성 대조)이 없으면 나머지는 「안 울어서 초록」일 수 있다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { dayIndex } from '../../engine/element.js';
import {
  INSTRUMENTS, FALLBACK, ROTATION, CONDITIONS, LIMITS, MAX_CANDIDATES,
  fourFromChapter, planFor, recomputeIdentical, board, census,
} from './0259-plan-fixture.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SELF = join(ROOT, 'tools', 'measure', '0259-plan-fixture.mjs');

test('P1 ★★도구 수를 **장에서** 읽는다 — 두 경로가 같고, 손으로 든 넷과도 같다', () => {
  const four = fourFromChapter();
  assert.equal(four.byId, four.byArrow, '★장을 읽는 두 경로가 갈렸다 — ⛔고치지 말고 올려라');
  assert.equal(four.four, INSTRUMENTS.length, '★장의 수와 이 자가 든 도구 수가 다르다 — 장이 움직였다');
  assert.equal(CONDITIONS.length, INSTRUMENTS.length, '★조건 수와 도구 수가 다르다 — 후보표가 어긋났다');
  assert.deepEqual(CONDITIONS.map((c) => c.id), [...INSTRUMENTS], '★조건 차례가 후보표 차례와 다르다');
});

test('P2 ★후보 0 인 날은 `dice` · `fallback: no candidate` · **빈 후보표를 그대로 적는다**', () => {
  const m = census();
  const zero = m.rows.find((r) => r.n === 0);
  assert.ok(zero.plays > 0, '★후보 0 인 판이 하나도 안 나왔다 — 이 규칙이 **안 걸린** 채 초록이다');
  const b = board();
  let checked = 0;
  for (const person of b.people) {
    for (const when of b.when) {
      const plan = planFor(person, when);
      if (plan.instrument.why.candidates.length) continue;
      /* ★★**상수와 대조하지 않는다** — 09장 §3 이 글자로 정한 값과 대조한다(`0267` 4).
         ⚠️실측: `FALLBACK.id` 와 대조하던 앞 판은 그 상수를 바꿔도 **안 울었다**. */
      assert.equal(plan.instrument.id, 'dice', '★후보 0 인 날의 도구가 `dice` 가 아니다(09장 §3)');
      assert.equal(plan.instrument.why.rule, 'fallback: no candidate', '★후보 0 규칙 문자열이 09장 §3 과 갈렸다');
      assert.equal(FALLBACK.id, 'dice', '★선언 쪽 상수가 장의 글자와 갈렸다');
      assert.equal(FALLBACK.rule, 'fallback: no candidate', '★선언 쪽 규칙이 장의 글자와 갈렸다');
      assert.deepEqual(plan.instrument.why.candidates, [], '★빈 후보표를 숨겼다 — 09장 §3 은 그대로 적으라고 했다');
      assert.equal(plan.instrument.why.picked, FALLBACK.id);
      checked += 1;
    }
  }
  assert.equal(checked, zero.plays, '★전수와 통의 수가 어긋난다');
});

test('P3 ★후보가 있으면 `picked` 는 **정의대로** 돈다 — `dayIndex(when) mod N`', () => {
  const b = board();
  let checked = 0;
  for (const person of b.people) {
    for (const when of b.when) {
      const why = planFor(person, when).instrument.why;
      if (!why.candidates.length) continue;
      assert.equal(why.rule, ROTATION);
      /* ⛔구현을 안 베낀다 — **정의**로 다시 센다. */
      assert.equal(why.picked, why.candidates[dayIndex(when) % why.candidates.length]);
      assert.ok(INSTRUMENTS.includes(why.picked), '★도구 넷 밖의 값이 골라졌다');
      checked += 1;
    }
  }
  assert.ok(checked > 0, '★후보가 있는 판이 0 — 위 단언이 공허하다');
});

test('P4 ★★**통마다** 닫는다 — 판이 있는 통은 **그 통에서** 재계산이 바이트 동일이다', () => {
  const m = census();
  /* ⛔합 하나로 닫지 않는다(상수 ⑨) — 통 각각을 단언한다. */
  const open = [];
  for (const row of m.rows) {
    if (!row.plays) continue;
    if (row.recomputed !== row.plays) open.push(row.n + '번 통 ' + row.recomputed + '/' + row.plays);
  }
  assert.deepEqual(open, [], '★재계산이 흔들린 통이 있다 — 저장 없이 같은 값이 안 나온다(10장 §7-2)');
  assert.deepEqual(m.drifted, [], '★자가 스스로 흔들림을 들었는데 위가 안 울었다 — 두 축이 어긋난다');
  assert.ok(m.rows.length === INSTRUMENTS.length + 1, '★통 수가 도구 수 + 1 이 아니다(0 부터 넷까지)');
});

test('P5 ★판이 **0 인 통을 숨기지 않는다** — 0 도 값이다', () => {
  const m = census();
  /* ⛔「안 나왔다」를 「없다」로 적지 않는다. 자가 그 목록을 **내야** 한다. */
  assert.ok(Array.isArray(m.empty), '★판이 0 인 통 목록이 없다 — 0 이 조용히 사라진다');
  for (const n of m.empty) {
    const row = m.rows.find((r) => r.n === n);
    assert.equal(row.plays, 0);
    assert.equal(row.sample, null, '★판이 0 인데 표본이 있다');
  }
  const played = m.rows.filter((r) => r.plays > 0);
  assert.ok(played.length > 1, '★판이 한 통에만 몰렸다 — 격자가 축을 못 가른다');
});

test('P5-b ★★「구조적으로 못 나는 통」과 「이 격자에 안 나온 통」을 **가른다**(0269 1-①)', () => {
  const m = census();
  /* ★★통 4 는 상한 3 위라 **못 난다**. ⛔`empty`(안 나온 통)에 섞이면
     「못 본 것」이 「못 나는 것」을 덮는다 — 그게 앞 판의 결함이었다. */
  assert.deepEqual(m.impossible, [4], '★구조적으로 못 나는 통이 [4] 가 아니다 — 상한이 움직였다');
  assert.equal(m.empty.includes(4), false, '★통 4 가 「안 나온 통」에 섞였다 — 두 축을 한 칸에 담았다');
  /* ★덫 — 못 나야 할 통에 판이 들어오면 「드디어 나왔다」가 아니라 구조가 깨진 것이다. */
  assert.deepEqual(m.broken, [], '★못 나야 할 통에 판이 들어왔다 — ⛔고치지 말고 올려라');
  const four = m.rows.find((r) => r.n === 4);
  assert.ok(four, '★통 4 를 **지웠다** — 지우면 그 날이 왔을 때 조용히 터진다(덫이 사라진다)');
  assert.equal(four.plays, 0);
  /* ⑩ — 상한을 **상수와 대조하지 않는다**. 장의 글자 3 과 댄다. */
  assert.equal(MAX_CANDIDATES, 3, '★상한 상수가 장의 글자(3)와 갈렸다');
});

test('P6 ⛔`plan` 에 **판단값**을 넣지 않는다(10장 §7-1·§7-5)', () => {
  const plan = planFor({ birth: '1990-05-17', hour: 9 }, '2026-09-18');
  assert.deepEqual(Object.keys(plan), ['instrument'], '★`plan` 에 `instrument` 밖의 자리가 생겼다');
  assert.deepEqual(Object.keys(plan.instrument).sort(), ['id', 'why']);
  assert.deepEqual(Object.keys(plan.instrument.why).sort(), ['candidates', 'picked', 'rule']);
  const text = JSON.stringify(plan);
  for (const banned of ['favor', 'band', 'yongshin']) {
    assert.equal(text.includes(banned), false, '★`plan` 에 판단값 `' + banned + '` 가 들었다 — 그건 트레이스 것이다');
  }
});

test('P7 ★**사본 0** — **생산자**를 임포트해서 쓴다(다시 구현하지 않는다)', () => {
  /* ★★`0267` 4-② 로 축이 **좁아지지 않고 옮겨 갔다**:
     앞 판은 「엔진 자(`dayIndex`·`judgeToday`)를 베끼지 않았나」를 물었고,
     이제는 ★**「`plan` 규칙 자체를 여기서 다시 만들지 않았나」**를 묻는다 — 더 센 물음이다.
     ⛔엔진에 생산자가 선 뒤에도 이 파일이 조건표를 들고 있으면 **두 구현**이고 그게 결함이다. */
  const src = readFileSync(SELF, 'utf8');
  /* ⚠️**이름 목록을 통째로 박지 않는다** — 이름이 하나 늘 때마다 빨개지면 다음 사람이
     ⛔**자를 넓혀서** 끈다. 드는 것은 ★「어디서 수입하나」와 ★「무엇을 수입하나」 둘이다. */
  const importLine = src.split('\n').find((l) => /^import \{[^}]*\} from '\.\.\/\.\.\/engine\/plan\.js';$/.test(l));
  assert.ok(importLine, '★생산자를 안 수입한다 — `engine/plan.js` 가 정본이다');
  for (const name of ['CONDITIONS', 'planFor']) {
    assert.match(importLine, new RegExp('\\b' + name + '\\b'), '★`' + name + '` 을 생산자에서 안 가져온다');
  }
  assert.equal(/^export const CONDITIONS\s*=/m.test(src), false, '★조건표를 여기서 다시 만들었다 — 두 구현이다');
  assert.equal(/^export function planFor\s*\(/m.test(src), false, '★`planFor` 를 여기서 다시 만들었다 — 두 구현이다');
  assert.equal(/function dayIndex\s*\(/.test(src), false, '★`dayIndex` 를 여기서 다시 만들었다 — 사본이다');
  assert.equal(/function judgeToday\s*\(/.test(src), false, '★`judgeToday` 를 여기서 다시 만들었다 — 사본이다');
});

test('P8 ★★양성 대조 — 잣대가 **살아 있다**(바꿔서 안 울면 잠금이 아니다)', () => {
  const person = { birth: '1990-05-17', hour: 9 };
  const b = board();
  const picks = new Set(b.when.map((when) => planFor(person, when).instrument.id));
  assert.ok(picks.size > 1, '★한 사람의 도구가 날마다 **안 갈린다** — 이 자는 아무것도 안 보고 있다');

  const sizes = new Set(b.when.map((when) => planFor(person, when).instrument.why.candidates.length));
  assert.ok(sizes.size > 1, '★후보 수가 **한 값으로 굳었다** — 조건 넷 중 도는 것이 없다');

  /* ★재계산 축도 살아 있나 — 같은 입력은 같고, **다른 입력은 달라야** 한다. */
  assert.equal(recomputeIdentical(person, b.when[0]).same, true);
  const a = JSON.stringify(planFor(person, b.when[0]));
  const c = JSON.stringify(planFor({ birth: '1978-02-09', hour: 23 }, b.when[0]));
  assert.notEqual(a, c, '★사람이 달라도 같은 `plan` 이 나온다 — 생일이 안 들어간다');
});

test('P9 ★한계가 **한 상수**에 있고 비어 있지 않다(헤더·출력이 같은 곳을 읽는다)', () => {
  assert.ok(LIMITS.length > 2, '★한계가 ' + LIMITS.length + ' 개 — 「안 보는 것」을 안 적었다');
  assert.ok(LIMITS.some((one) => one.includes('산문')), '★「09장 §3 산문을 안 본다」가 빠졌다 — 이 자의 가장 큰 구멍이다');
});
