/**
 * **리포트 면 33 갈래 잠금** (`0218` 조건 2).
 *
 * ★여기서 재는 것: 고르는 함수가 **순수**한가 · 슬롯이 09장 §2-d 열둘과 **같은 이름**인가 ·
 *   갈래 이름이 **지어낸 것이 아닌가**(출처 셋 중 하나로 선언돼 있나) · 도달의 **항등** ·
 *   규칙 셋 · ⓐ 의 **증거**(3단이 없다) · ★구멍 잣대가 **무는가**(뮤테이션).
 * ★안 보는 것: 문장이 좋은가 · 09장이 옳은가 · 화면.
 *
 * ⛔팩·09장·엔진을 **고치지 않는다**. 합성 입력으로만 잣대를 흔든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PACK, SLOTS, NAME_FROM, pickReportKeys, pickedOf, corpus, measure, rules,
  relationArity, PIN_FIXTURES, personAt,
} from './0218-report-golden.mjs';

/** ★자가 보고에 쓴 표본과 **같은 수**로 잰다 — 다른 수로 재면 「보고의 값」을 잠그는 게 아니다.
 *  (첫 판은 200 이라 `r_precision.5` 와 5단 밴드가 덜 나와 잠금이 보고와 갈렸다.) */
const N = 400;

test('P1 — 슬롯 열둘의 이름이 팩 키의 슬롯 이름과 **정확히 같다**', () => {
  const inPack = [...new Set(Object.keys(PACK).map((k) => k.split('.')[1]))].sort();
  assert.deepEqual(SLOTS.map((s) => s.slot).sort(), inPack, '슬롯 이름이 팩과 다르다 — 09장 §2-d 와 갈렸다');
  assert.equal(SLOTS.length, 12);
});

test('P2 — 갈래 이름의 출처가 **선언돼 있다**(지어낸 이름 0)', () => {
  const allowed = new Set(Object.values(NAME_FROM));
  for (const s of SLOTS) assert.ok(allowed.has(s.from), `${s.slot}: 출처가 셋 중 하나가 아니다 — ${s.from}`);
  // 「못 얻음」은 갈래를 **하나도** 안 낸다(못 얻었는데 이름을 내면 그게 지어낸 것이다).
  for (const s of SLOTS.filter((x) => x.from === NAME_FROM.NONE)) {
    const t = corpus(20).find((r) => r.trace.relation).trace;
    assert.deepEqual(s.branches(t, null), [], `${s.slot}: 「못 얻음」인데 이름을 냈다`);
  }
});

test('P3 — 고르는 함수는 **순수**하다 (같은 트레이스 → 같은 결과 · 두 번)', () => {
  const rows = corpus(40);
  for (const r of rows.slice(0, 12)) {
    assert.deepEqual(pickReportKeys(r.trace), pickReportKeys(r.trace), '같은 입력에 다른 답이 나왔다');
  }
});

test('P4 — 도달 항등 — 닿은 것 + 안 닿은 것 = 팩 갈래', () => {
  const m = measure(N);
  assert.equal(m.seen.size + m.unmet.length, m.all.length);
  assert.equal(m.all.length, Object.keys(PACK).length);
  // 닿은 키는 전부 팩에 있는 키다(자가 키를 만들지 않았다).
  for (const k of m.seen.keys()) assert.ok(k in PACK, `팩에 없는 키가 닿았다: ${k}`);
});

test('P5 — 미충족은 `{r_relation}` 셋뿐이다 (ⓐ — 이 회차의 산출)', () => {
  const m = measure(N);
  assert.deepEqual(m.unmet.sort(), ['report.r_relation.1', 'report.r_relation.2', 'report.r_relation.3']);
});

test('P6 — ⓐ 의 증거: `relation` 에 **3단인 밴드가 없다**', () => {
  const m = measure(N);
  const ar = relationArity(m.rows);
  assert.ok(ar.pairs > 10, `궁합 판이 ${ar.pairs} 뿐 — 증거가 공허하다`);
  const bands = ar.fields.filter((f) => /band$/.test(f.path));
  assert.ok(bands.length >= 2, '밴드 잎을 하나도 못 찾았다 — 이 증거가 공허하다');
  // 짊어지는 주장은 이것 하나다 — **3단인 밴드가 없다**.
  for (const b of bands) assert.notEqual(b.arity, 3, `${b.path} 가 3단이다 — ⓐ 판정을 다시 봐라`);
  // 공허 방지: 표본이 밴드를 실제로 다 훑었는지(적어도 하나는 5단으로 관측된다).
  assert.ok(bands.some((b) => b.arity === 5), `밴드가 5단으로 관측된 잎이 없다 — 표본이 얕다(${bands.map((b) => `${b.path}:${b.arity}`).join(' ')})`);
});

test('P7 — 규칙 셋이 **참**이다', () => {
  const m = measure(N);
  for (const r of rules(m.rows)) assert.equal(r.ok, true, `규칙 거짓: ${r.rule}`);
});

test('P8 — ★구멍 잣대가 **문다** (뮤테이션 — 팩에 없는 갈래를 만들면 `gaps` 로 간다)', () => {
  const rows = corpus(30);
  const t = rows[0].trace;
  // 합성: `today.favor` 를 null 로 만든 트레이스(실제로 `uncertain` 에서 그렇게 온다).
  const noFavor = { ...t, today: { ...t.today, favor: null } };
  const { picked, gaps } = pickReportKeys(noFavor);
  assert.ok(gaps.some((g) => g.key === 'report.r_today.판단없음'), '구멍이 `gaps` 에 안 잡혔다');
  assert.ok(!picked.some((x) => x.slot === 'r_today'), '구멍인데 **다른 밴드로 채웠다** — 그게 조용한 오답이다');
});

test('P9 — 그 구멍이 **합성이 아니라 실제로** 나온다(그리고 원인이 하나다)', () => {
  const m = measure(N);
  assert.ok(m.gaps.get('report.r_today.판단없음') > 0, '실표본에서 안 나왔다면 P8 은 합성일 뿐이다');
  const bad = m.rows.filter((r) => !r.trace.today.favor);
  assert.ok(bad.length > 0);
  for (const r of bad) {
    assert.equal(r.trace.judgment.strength.band, 'uncertain', '원인이 `uncertain` 이 아닌 판이 있다 — 설명이 틀렸다');
    assert.equal(r.trace.judgment.yongshin, null);
  }
});

test('P10 — `r_pin` 은 **트레이스로는 안 열리고** 저장 레코드로만 열린다(ⓒ)', () => {
  const t = corpus(10)[0].trace;
  assert.deepEqual(pickedOf(t).filter((x) => x.slot === 'r_pin'), []);
  const got = PIN_FIXTURES.map((f) => pickedOf(t, f.record).filter((x) => x.slot === 'r_pin').map((x) => x.branch));
  assert.deepEqual(got, [['1'], ['2']], '픽스처 둘이 두 갈래를 안 연다');
});

test('P11 — 표본은 **엔진 정의역 안**이다(1900~2050 · 던지지 않는다)', () => {
  for (const i of [0, 1, 399, 1000, 3999]) {
    const y = Number(personAt(i).birth.slice(0, 4));
    assert.ok(y >= 1900 && y <= 2050, `표본 생일이 정의역 밖이다: ${y}`);
  }
});
