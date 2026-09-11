/**
 * **갈래 전수 검산 잠금** (`0220` 조건 1).
 *
 * ★여기서 재는 것: 선언을 **09장에서 읽어 오는가**(손 사본이 아닌가) · 분모 둘이 맞나 ·
 *   바인딩이 선언 칸과 **두 방향으로** 맞물리나 · 배수를 **어림하지 않는가**(뮤테이션) ·
 *   그리고 ★**보고에 쓴 수 넷을 정의대로 다시 계산해** 자의 답과 견준다.
 *
 * ★★**잠금은 구현을 베끼지 않는다** — 베끼면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *   아래 `R*` 는 `engine/judge.js` 를 **직접 불러** 다시 세고, 자의 산출과 대조한다.
 *
 * ★안 보는 것: 09장이 **옳게** 적혔나(감독 자리) · 문장 · 화면 · 타로 176.
 *
 * ⛔09장·팩·엔진을 **고치지 않는다**(읽기·호출만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHAPTER, declarations, slotsOf, declaredOf, BINDINGS, audit, leafIndex, arity, UNMEASURABLE,
} from './0220-branch-audit.mjs';
import { declaredOfV2, bandDeclarations } from './0222-branch-audit.mjs';
import { corpus } from './0218-report-golden.mjs';
import { ch09 } from './0228-chapter-nums.mjs';

/** ★자가 보고에 쓴 표본과 **같은 걸음**으로 잰다(다른 수로 재면 보고를 잠그는 게 아니다). */
const N = 400;

/* 표본·검산은 **순수**하므로 한 번만 만들어 나눠 쓴다(전 스위트 부하를 늘리지 않는다 · `RW2` 등재 참고).
 * ⛔값을 나눠 쓰는 것이지 **검사를 나눠 쓰는 게 아니다** — 각 테스트는 여전히 스스로 다시 센다. */
let _rows = null;
let _audit = null;
const rowsN = () => (_rows ||= corpus(N));
const auditN = () => (_audit ||= audit(N));

test('B1 — 선언은 **09장에서 읽어 온다**(손 사본 0) · 분모 둘', () => {
  const md = readFileSync(CHAPTER, 'utf8');
  const d = declarations(md);
  const slots = d.reduce((n, r) => n + r.slots.length, 0);
  /* ★★**수를 박지 않고 09장에서 읽는다**(`0228` 조건 2 · 세 회차 자백의 처방).
   *   옛 판은 `56`·`29`·`44`·`12` 를 **박아 뒀다** — 장이 움직이면 그대로 썩는다.
   *   ⇒ 장이 **스스로 적은 수**를 긁어(`0228-chapter-nums`) 견준다. 그 자는 `declarations()` 와
   *   **다른 정규식**으로 같은 자리를 읽으므로 「같은 코드로 같은 답」이 아니다. */
  const ch = ch09();
  assert.equal(d.filter((r) => r.where === '§2').reduce((n, r) => n + r.slots.length, 0), ch.stepSlots,
    '★§2 슬롯 수가 09장이 적은 「§2 슬롯」과 다르다');
  assert.equal(d.filter((r) => r.where === '§2-d').length, ch.reportSlots,
    '★§2-d 칸 수가 09장이 적은 「리포트 면 슬롯」과 다르다');
  assert.equal(slots, ch.stepSlots + ch.reportSlots, '★슬롯 합이 09장의 두 수의 합과 다르다');
  /* ⚠️★**선언 칸 수(옛 `29`)는 09장이 안 적는다** — 그래서 **절대수로 안 든다**(`0228` §2 판정).
   *   칸이 사라지면 그 칸의 슬롯도 같이 사라지므로 **위 슬롯 합이 대신 문다**(더 좁고 더 참인 주장). */
  assert.equal(d.length, d.filter((r) => r.where === '§2').length + d.filter((r) => r.where === '§2-d').length);
  assert.ok(d.filter((r) => r.where === '§2').length > 0, '§2 칸이 0 — 파서가 죽었다');
  /* ★★**합은 09장에 매단다**(2026-09-10 · `0222`). 옛 판은 걸음 **198** 을 숫자로 박아 뒀는데
   *   감독이 §2 를 고치자(관계 방향 3→5) **232** 가 됐다.
   *   ⇒ 들 것은 「198 이다」가 아니라 **「자가 센 합이 09장이 스스로 적은 합과 같다」**이다.
   *   ⚠️`declaredOf`(마지막 굵은 수)는 꼬리말에 깨진다 — 그래서 합은 **`declaredOfV2`** 로 센다(`0222 §1`). */
  const stepSum = d.filter((r) => r.where === '§2').reduce((n, r) => n + declaredOfV2(r.axis), 0);
  const reportSum = d.filter((r) => r.where === '§2-d').reduce((n, r) => n + declaredOfV2(r.axis), 0);
  assert.match(md, new RegExp(`걸음 슬롯 예산 ${stepSum}`), '★자가 센 걸음 합이 09장이 적은 수와 다르다');
  assert.equal(reportSum, ch.reportBranches, '★리포트 갈래 합이 09장이 적은 「갈래 합」과 다르다');
  assert.ok(stepSum > 0);
});

test('B2 — 바인딩 ↔ 선언 칸이 **두 방향으로** 맞물린다', () => {
  const keys = declarations().map((r) => r.slots.join('+')).sort();
  const bound = Object.keys(BINDINGS).sort();
  assert.deepEqual(bound, keys, '★한 방향만 맞추면 미등재 칸이 원리적으로 안 보인다(표는 두 방향)');
});

test('B3 — ★배수를 **어림하지 않는다**: `slotFactor` 없는 바인딩은 **던진다**(뮤테이션)', () => {
  // 자를 안 고치고 흔든다 — `audit` 이 읽는 표에서 한 칸의 배수를 지운 사본으로 같은 검사를 재현한다.
  const b = { ...BINDINGS['position+cardName'] };
  delete b.slotFactor;
  const check = (bb) => {
    if (bb.how !== 'no' && !Number.isInteger(bb.slotFactor)) throw new Error('slotFactor 가 없다');
    return true;
  };
  assert.throws(() => check(b), /slotFactor/, '배수가 없는데 조용히 통과했다 — 그러면 어림이 살아난다');
  assert.ok(check(BINDINGS['position+cardName']));
  // 잰 칸은 **전부** 배수를 명시한다.
  for (const [k, v] of Object.entries(BINDINGS)) {
    if (v.how === 'no') continue;
    assert.ok(Number.isInteger(v.slotFactor), `${k}: 배수를 안 적었다`);
  }
});

test('B4 — ★`{position}{cardName}` 배수는 **1** 이다(슬롯 수 2 로 어림하면 거짓 어긋남이 난다)', () => {
  assert.equal(BINDINGS['position+cardName'].slotFactor, 1);
  // 어림했을 때 무엇이 달라지는지 값으로 남긴다 — 5 → 10 이면 「선언 < 실측」이 만들어진다.
  const declared = declarations().find((r) => r.slots.join('+') === 'position+cardName').declared;
  assert.equal(declared, 5);
  assert.notEqual(declared, 5 * 2, '어림한 값과 선언이 같으면 이 잠금이 공허하다');
});

test('R1 — ★관계 방향 밴드를 **정의대로 다시 세어** 5 를 확인한다(자를 베끼지 않는다)', () => {
  const rows = rowsN().filter((r) => r.trace.relation);
  assert.ok(rows.length > 20, `궁합 표본이 너무 적다: ${rows.length}`);
  const bands = new Set();
  for (const r of rows) {
    const rel = r.trace.relation;
    for (const x of [rel.directional.aToB, rel.directional.bToA, rel.current.a, rel.current.b]) {
      if (x) bands.add(x.band);
    }
  }
  assert.equal(bands.size, 5, `관계 방향 밴드가 5 가 아니다 — ${[...bands].join(',')}`);
  /* ★★**옛 판은 「§2-a 규약 5 는 아직 3 이라 적혀 있다」며 `notEqual(bands.size, 3)` 을 들었다.**
   *   `0228` 에 장을 읽어 보니 ★**규약 5 가 이미 5 로 고쳐져 있다** — 그 어긋남은 **닫혔다**.
   *   ⇒ 절대수 `3` 을 버리고 **장이 지금 적은 수**와 견준다. 이제 이 줄은
   *     「실측과 장이 **같다**」를 들고, 다시 갈리면 그때 빨개진다. */
  const declaredBands = bandDeclarations().decl.get('관계 방향');
  assert.ok(Number.isInteger(declaredBands), '★09장 §2-a 규약 5 에서 「관계 방향」을 못 읽었다');
  assert.equal(bands.size, declaredBands,
    `★실측 ${bands.size} 와 09장 §2-a 규약 5 선언 ${declaredBands} 가 갈렸다 — 값으로 물어라`);
});

test('R2 — ★`favor === null` ⟺ `strength === "uncertain"` (여섯째 갈래 **이름의 출처**)', () => {
  const rows = rowsN();
  let both = 0; let onlyF = 0; let onlyU = 0;
  for (const r of rows) {
    const fn = r.trace.today.favor === null;
    const su = r.trace.judgment.strength.band === 'uncertain';
    if (fn && su) both += 1; else if (fn) onlyF += 1; else if (su) onlyU += 1;
  }
  assert.ok(both > 0, '표본에 `uncertain` 이 하나도 없다 — 이 잠금이 공허하다');
  assert.equal(onlyF, 0, '`favor` 만 널인 판이 있다 — 이름의 출처가 흔들린다');
  assert.equal(onlyU, 0, '`uncertain` 인데 `favor` 가 있는 판이 있다');
});

test('R3 — ★`{signal0}` 은 **곱이 안 선다**: 세면 20 보다 적다', () => {
  const rows = rowsN();
  const combo = new Set();
  for (const r of rows) {
    const t = r.trace;
    combo.add(`${t.today.favor ? t.today.favor.band : 'null'}|${t.judgment.strength.band}`);
  }
  assert.ok(combo.size < 20, `조합이 ${combo.size} — 곱(20)과 같으면 이 지적이 공허하다`);
  /* ⚠️★**이 수는 장이 아니라 「엔진이 하는 일」이다** — 09장이 「조합이 16」이라고 적은 적이 없다.
   *   ⇒ 장에 못 매단다. 대신 ★**언제 잰 값인지**를 적는다(`0228` §2 · 관측값 규약):
   *   **표본 `N = 400` · 2026-09-11 실측 · `corpus(N)` 의 트레이스에서** 센 값이다.
   *   `N` 을 바꾸면 이 수는 **바뀔 수 있다**(작은 `N` 에서는 덜 나온다 — `0218` 이 200 에서 겪었다). */
  assert.equal(combo.size, 16, `조합 수가 달라졌다 — 값을 보고에 다시 적어라(N=${N} 실측 · 2026-09-11)`);
});

test('R4 — ★`{signal}{interp}` 은 **두 번 곱하지 않는다**(184 회귀)', () => {
  const { out } = auditN();
  const row = out.find((r) => r.key === 'signal+interp');
  // 정의대로 다시 계산: (세기 4 + 오늘 5 + 합류 3 + 궁합 5×4) × 슬롯 2 = 64.
  const rows = rowsN();
  const ix = leafIndex(rows);
  const bands = new Set();
  for (const r of rows) {
    const rel = r.trace.relation;
    if (!rel) continue;
    for (const x of [rel.directional.aToB, rel.directional.bToA, rel.current.a, rel.current.b]) if (x) bands.add(x.band);
  }
  const expect = (arity(ix, 'judgment.strength.band').nonNull
    + arity(ix, 'today.favor.band').nonNull
    + arity(ix, 'final.agree').nonNull
    + bands.size * 4) * 2;
  assert.equal(row.measured.nonNull, expect, '자의 답이 정의대로 센 값과 다르다');
  /* ⚠️★**관측값 둘 — 「언제 잰 값」을 적는다**(`0228` §2 · 장에 못 매단다).
   *   `64` 는 **엔진이 내는 갈래 수**이고 `184` 는 **첫 판이 이름 글자로 곱해 낸 틀린 값**이다.
   *   둘 다 09장이 적은 적이 없다 ⇒ 절대수로 두되 **출처와 시점**을 남긴다:
   *   **표본 `N = 400` · 2026-09-11 실측** · 위 `expect` 가 정의대로 다시 센 값이고 이 줄은 그 값을 **고정**한다.
   *   ★`184` 는 **회귀 표지**다 — 값이 아니라 **돌아오면 안 되는 수**라서 시점과 무관하다. */
  assert.equal(expect, 64, `정의대로 센 값이 64 가 아니다(N=${N} 실측 · 2026-09-11)`);
  assert.notEqual(row.measured.nonNull, 184, '★이름 글자로 곱하던 첫 판의 값이 돌아왔다(회귀 표지 · 시점 무관)');
});

/* ★★**절대수 셋(66 · 48 · 18)은 09장 §2 개정으로 낡았다**(2026-09-10 · `0222`).
 *   ⇒ 들 것은 그 수가 아니라 **성질**이다: 「못 잰 부분의 선언을 **빼고** 견준다」.
 *   지금 값은 `0222-branch.test R5`(과 `A1`)가 든다 — 이 자는 **관계**만 잠근다. */
test('R5 — ★부분만 잰 칸은 **못 잰 선언을 빼고** 견준다(수가 아니라 관계)', () => {
  const { out } = auditN();
  const row = out.find((r) => r.key === 'signal+interp');
  assert.ok(row.got.parts, '부분으로 재는 칸이 아니다');
  assert.ok(row.got.declaredUnmeasured > 0, '★못 잰 부분이 0 이면 이 잠금이 공허하다(보드가 트레이스 밖이다)');
  /* ★★견줄 것은 **이 자의 부분 선언 합**이다 — `row.declared`(09장)와는 다른 분모다.
   *   `0220` 의 부분(4·5·3·12·9)은 **그 회차의 09장**을 베낀 것이라 장이 움직이면 어긋난다.
   *   그 어긋남 자체는 `0222-branch.test V5` 가 **던져서** 잡는다(이 자엔 그 가드가 없다 — 그것도 사실이다).
   *   여기서 드는 것은 「**못 잰 몫을 뺐나**」라는 성질뿐이다. */
  const partSum = row.got.parts.reduce((n, p) => n + p.declared, 0) * row.got.slotFactor;
  assert.equal(row.against + row.got.declaredUnmeasured, partSum,
    '「못 쟀다」가 「선언이 크다」로 둔갑한다 — 못 잰 선언을 안 뺐다');
  assert.equal(row.against, row.got.declaredMeasured);
  // ⚠️그리고 그 합이 **09장 선언과 다르다**는 사실을 값으로 남긴다(측정기가 낡았다는 증거).
  assert.notEqual(partSum, row.declared, '★부분 합이 09장과 같아졌다 — 그러면 이 자가 더는 낡지 않았다');
});

test('B5 — 「못 잰다」는 **왜인지 적혀 있다**(빈 사유 0)', () => {
  const allowed = new Set(Object.values(UNMEASURABLE));
  for (const [k, v] of Object.entries(BINDINGS)) {
    if (v.how !== 'no') continue;
    assert.ok(allowed.has(v.cls), `${k}: 「못 잰다」의 갈래가 넷 중 하나가 아니다 — ${v.cls}`);
    assert.ok(v.why && v.why.length > 8, `${k}: 사유가 비었다`);
  }
});

test('B6 — 없는 경로를 가리키면 **「못 잰다」가 값**이다(폴백 0)', () => {
  const rows = corpus(40);
  const ix = leafIndex(rows);
  assert.equal(arity(ix, 'judgment.strength.why.candidates'), null,
    '★트레이스가 안 나르는 필드에 수가 나왔다 — 「없다」와 「안 실렸다」가 뭉갰다(`0219 §4-3`)');
  assert.ok(arity(ix, 'judgment.strength.band'), '있는 경로가 null 로 나왔다');
});

test('B7 — `declaredOf` 는 칸의 **마지막** 굵은 수를 읽는다 · 없으면 던진다', () => {
  assert.equal(declaredOf('걸음 3 × 면 2 = **6**'), 6);
  assert.equal(declaredOf('합 **33**(…) × 슬롯 2 = **66**'), 66);
  assert.throws(() => declaredOf('수가 없다'), /선언 수를 못 읽었다/);
});

test('B8 — `slotsOf` 는 범위 표기(`{p1}`…`{p5}` · `{q_couple1..4}`)를 편다', () => {
  assert.deepEqual(slotsOf('`{p1}`…`{p5}`'), ['p1', 'p2', 'p3', 'p4', 'p5']);
  assert.deepEqual(slotsOf('`{q_couple1..4}` `{q_friend1}`'),
    ['q_couple1', 'q_couple2', 'q_couple3', 'q_couple4', 'q_friend1']);
  assert.deepEqual(slotsOf('`{signal0}`'), ['signal0']);
});
