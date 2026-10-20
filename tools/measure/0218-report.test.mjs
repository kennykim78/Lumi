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
import { ch09 } from './0228-chapter-nums.mjs';

/** ★자가 보고에 쓴 표본과 **같은 수**로 잰다 — 다른 수로 재면 「보고의 값」을 잠그는 게 아니다.
 *  (첫 판은 200 이라 `r_precision.5` 와 5단 밴드가 덜 나와 잠금이 보고와 갈렸다.) */
const N = 400;

test('P1 — 슬롯 열둘의 이름이 팩 키의 슬롯 이름과 **정확히 같다**', () => {
  const inPack = [...new Set(Object.keys(PACK).map((k) => k.split('.')[1]))].sort();
  assert.deepEqual(SLOTS.map((s) => s.slot).sort(), inPack, '슬롯 이름이 팩과 다르다 — 09장 §2-d 와 갈렸다');
  /* ★**수를 09장에 매단다**(`0228` 조건 2) — 옛 판은 `12` 를 박아 뒀다.
   *   09장 §2-d 가 「리포트 면 슬롯 `{r_*}` — **12**」라고 **스스로 적는다**. 거기서 읽는다. */
  assert.equal(SLOTS.length, ch09().reportSlots, '★슬롯 수가 09장 §2-d 가 적은 수와 다르다');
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

/* ★★**이 회차의 산출이 다음 회차에 처분됐다** (`0220` §1-④ · 조건 2).
 *   `0218` 은 「미충족 = `{r_relation}` 1·2·3」을 냈고, 감독이 그 셋을 **지우고 밴드 id 다섯**을 넣었다.
 *   ⇒ 옛 세 키는 이제 팩에 **없다**. 이 자(0218 슬롯)로 재면 `{r_relation}` 은 여전히 「못 얻음」이라
 *   0 줄을 내므로 **다섯이 통째로 안 닿는다** — 그건 결함이 아니라 **이 자가 낡은 것**이다.
 *   ★새 잣대는 `0220-report-golden`(36/36)이고 `0220-copy.test G1` 이 든다.
 *   ⛔여기서 「닿았다」로 고쳐 적지 않는다 — **낡았다는 사실 자체**를 잠근다. */
test('P5 — ★이 자는 `0220` 에 처분됐다: 옛 세 키는 사라졌고, 못 닿는 것은 **새 다섯**이다 · `0364` 둘', () => {
  const m = measure(N);
  for (const k of ['report.r_relation.1', 'report.r_relation.2', 'report.r_relation.3']) {
    assert.equal(k in PACK, false, `${k} 가 아직 팩에 있다 — 0220 교체가 안 돌았다`);
  }
  /* 못 닿는 것은 **감독이 고친 그 두 슬롯뿐**이다(다른 데로 번지지 않았다):
   *   `{r_relation}` 새 다섯 — 이 자는 「못 얻음」이라 0 줄을 낸다.
   *   `{r_today}` 여섯째 — 이 자는 `'판단없음'` 이라는 **자가 지은 이름**을 내서 새 키에 안 맞는다.
   *   ★후자가 이 회차의 산출을 그대로 보여 준다 — 지어낸 이름은 문장이 생기는 순간 어긋난다. */
  assert.ok(m.unmet.length > 0, '0218 슬롯으로도 전부 닿는다면 이 잠금이 공허하다');
  /* ★`0364 §11` — 0218 자의 코퍼스는 양력뿐이라 새 둘도 못 닿는다 · 닿는 잣대는 `0220-copy G1`.
     (2026-10-20 실측 덧: 코퍼스에 「lunar」 줄은 있으나 두 후보(`birthCandidates`)가 없고, 이 자의 `SLOTS` 에
     `{r_calendar}` 셋째 · `{r_judgment}` `leap` 갈래가 없다 — 못 닿는 까닭은 그 둘이다.) */
  assert.deepEqual(m.unmet.sort(), [
    'report.r_calendar.3', 'report.r_judgment.leap',
    'report.r_relation.caution', 'report.r_relation.good', 'report.r_relation.hard',
    'report.r_relation.neutral', 'report.r_relation.smooth', 'report.r_today.uncertain',
  ]);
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
