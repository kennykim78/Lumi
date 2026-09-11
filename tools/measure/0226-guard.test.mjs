/**
 * ★★**상시 잠금 — 자기 참조 제외는 등재와 실물이 같다** (`0226` 조건 3-b).
 *
 * ★왜 — 같은 형태가 **여섯 번** 났다(`narrow-grammar`·`position-refs`·`copy-census`·`count-locks`·
 *   `hollow-assert`·`0224-name-mismatch`). 도구가 **자기 출력을 세면 수가 거짓이 된다.**
 *   그리고 ★**손 등재는 썩는다** — `0224` 의 `BLIND_LEGACY` 가 28 을 30 으로 적고 있었다(`0225 §4`).
 *   ⇒ 등재와 실물을 **양방향**으로 맞대고, 어긋나면 **던진다**.
 *
 * ★여기서 재는 것: 등재의 근거 줄이 **실재**하나 · 훑어 나온 술어가 **등재에 다 있나** ·
 *   ★**합치지 않기로 한 판정이 근거를 갖고 있나**(술어가 실제로 다른가) · 자기 자신을 안 무나.
 * ★안 보는 것: 이름이 `isSelfScan` 이 **아닌** 제외(자가 자기 입으로 「못 본다」를 찍는다).
 *
 * ⛔**절대수 0**(조건 4-a) — 6·2·4 를 안 박는다. **관계**를 든다: 코드 + 등재 = 전체 · 훑음 ⊆ 등재.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OCCURRENCES, verifyRegistry, scanDefinitions, audit, mergeVerdict } from './0226-self-exclusion.mjs';

test('X1 — ★등재의 근거가 **실재한다**(손 등재가 썩으면 던진다)', () => {
  const rows = verifyRegistry();                       // 근거가 없으면 여기서 던진다
  assert.equal(rows.length, OCCURRENCES.length);
  assert.ok(rows.length > 0, '등재가 비었다 — 이 시험이 공허하다');
  assert.ok(rows.every((r) => r.found));
});

test('X2 — ★양방향: 훑어 나온 술어가 **등재에 다 있다**', () => {
  const a = audit();                                   // 미등재가 있으면 던진다
  const coded = new Set(a.coded);
  assert.ok(coded.size > 0, '코드로 쓴 제외가 0 — 아래가 공허하다');
  assert.deepEqual(a.defs.filter((d) => !coded.has(d.file)), [], '등재에 없는 제외 술어가 있다');
  assert.deepEqual([...coded].filter((t) => !a.defs.some((d) => d.file === t)), [], '등재는 「코드」인데 정의가 없다');
  // 갈래 둘이 전체를 덮는다(관계로 든다 · 수를 안 박는다).
  assert.equal(a.byHow['코드'] + a.byHow['등재'], OCCURRENCES.length);
  assert.ok(a.byHow['등재'] > 0, '등재로 푼 자리가 0 — 「전부 코드」면 3-b 의 물음이 달라진다');
});

test('X3 — ★★「안 합친다」는 **근거가 있는 판정**이다(같은 이름 ≠ 같은 술어)', () => {
  const m = mergeVerdict();
  assert.equal(m.canMerge, false);
  assert.equal(m.sameArity, false, '★인자 수가 같아졌다 — 그러면 합치기를 **다시 따져야** 한다');
  const arities = m.arity.map((x) => x.args.length);
  assert.ok(new Set(arities).size > 1, '술어가 하나로 수렴했다 — 판정 근거가 사라졌다');
  assert.ok(m.arity.every((x) => x.args.length > 0), '인자를 못 읽었다 — 정규식이 죽었다');
});

test('X4 — ★자기 자신은 안 문다(일곱 번째가 되지 않는다)', () => {
  const defs = scanDefinitions();
  assert.deepEqual(defs.filter((d) => d.file.endsWith('0226-self-exclusion.mjs')), [],
    '★자기 참조 제외를 세는 자가 **자기를 셌다** — 그것이 바로 이 자가 세는 병이다');
});
