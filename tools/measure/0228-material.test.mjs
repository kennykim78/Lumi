/**
 * ★★**상시 잠금 — 62 의 재료표는 장에서 연역한 것이다** (`0228` 조건 1).
 *
 * ★왜 — 이 표는 감독이 **문장을 쓸 입력**이다. 표가 틀리면 **62 개의 문장이 틀린 전제 위에 쓰인다**.
 *   그래서 「값이 나왔다」가 아니라 **「어디서 나왔나」**를 든다 — 팩에서 베낀 것은 `display.name` 하나뿐이고
 *   나머지는 전부 `engine/tarot2/` 규칙에서 나온다.
 *
 * ★여기서 재는 것: 62 가 **연역과 같나** · 짝이 **구조적으로** 닫히나(정·역이 축을 안 가른다) ·
 *   `weight` 가 **둘 다 나나**(한쪽만이면 모델이 틀렸다) · 여는 면을 **다시 계산해** 견주나(자를 안 베낀다) ·
 *   ★**코드가 만든 문구 0**(이름은 팩 바이트 그대로) · 1-b 후보가 **그 카드의 ⓑ 축과 같나** ·
 *   1-c 가 `TBD-ⓑ` 줄을 **빼고** 세나.
 * ★안 보는 것: 문장이 **좋은가** · **어느 후보가 맞나**(감독 자리) · `vi`.
 *
 * ⛔**절대수 0**(`0226` 조건 4-a 규율) — 62·32·30·20 을 안 박는다. **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MAJOR_IDS, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { FACE_AXES, themeFor } from '../../engine/tarot2/spread.js';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { material, bKeys, tbdCells, tbdCandidates, oldRefs, packNames, ritualCards } from './0228-tarot-material.mjs';
import { copy as orderCopy } from './0230-order-copy.mjs';
/* ★키 표가 가져간 자리 — ⛔목록을 손으로 적지 않는다(발주 파싱 · `0303 §3`). */
import { keyAmendRows } from './0295-pack-amend.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CARD_BY_ID = new Map(MAJORS.map((c) => [c.id, c]));

test('M1 — ★ⓑ 는 **자리 − `core`** 다(연역과 같다 · 수를 안 박는다)', () => {
  const live = liveMeaningKeys();
  const core = live.filter((k) => k.endsWith('.core'));
  const b = bKeys();
  assert.equal(b.length + core.length, live.length, 'ⓑ + core 가 자리 전체가 아니다');
  assert.equal(core.length, MAJOR_IDS.length * ORIENTATIONS.length, '`core` 는 22 × 정·역 이라야 한다');
  assert.equal(material().length, b.length);
  assert.ok(b.length > 0, 'ⓑ 가 0 — 아래가 전부 공허하다');
  assert.deepEqual(b.filter((k) => k.endsWith('.core')), [], 'ⓑ 에 `core` 가 섞였다');
});

test('M2 — ★짝은 **구조적으로** 닫힌다(`themeFor` 가 정·역을 안 받는다)', () => {
  const rows = material();
  assert.deepEqual(rows.filter((r) => !r.pairIn62).map((r) => r.key), [],
    '★짝이 없는 키가 있다 — 엔진이 정·역으로 축을 가르기 시작했다는 뜻이다');
  // 잣대를 베끼지 말고 **성질을 직접** 확인한다 — 같은 카드·면이면 정·역과 무관하게 같은 축이 나온다.
  for (const c of MAJORS) {
    for (const face of Object.keys(FACE_AXES)) {
      const a = themeFor(c, face);
      assert.equal(typeof a.axis, 'string');
      assert.equal(themeFor(c, face).axis, a.axis, '`themeFor` 가 같은 입력에 다른 답을 낸다');
    }
  }
  // 키 집합이 **정·역 뒤집기에 닫혀** 있다(위 성질의 관측 가능한 결과).
  const set = new Set(bKeys());
  for (const k of set) {
    const [, id, ori, axis] = k.split('.');
    assert.ok(set.has(`tarot.${id}.${ori === 'up' ? 'rev' : 'up'}.${axis}`), `짝이 없다: ${k}`);
  }
});

test('M3 — ★`weight` 는 **둘 다 난다**(한쪽만이면 모델이 틀렸다)', () => {
  const rows = material();
  const strong = rows.filter((r) => r.weights.includes('strong'));
  const plain = rows.filter((r) => r.weights.includes('plain'));
  assert.ok(strong.length > 0, '★`strong` 이 0 — `primary` 가 걸리는 자리가 없다는 뜻이다');
  assert.ok(plain.length > 0, '★`plain` 이 0 — `secondary` 로 내려오는 자리가 없다는 뜻이다');
  // 값이 `strong`·`plain` 둘 중 하나여야 한다(엔진이 세 번째를 내면 표가 거짓이 된다).
  for (const r of rows) for (const w of r.weights) assert.ok(['strong', 'plain'].includes(w), `모르는 weight ${w}`);
  // ★`strong` 은 **`primary` 가 그 축**일 때만 난다 — 정의대로 다시 계산해 견준다(자를 안 베낀다).
  for (const r of rows) {
    const card = CARD_BY_ID.get(r.id);
    const byDef = new Set();
    for (const face of Object.keys(FACE_AXES)) {
      const t = themeFor(card, face);
      if (t.axis === r.axis) byDef.add(t.weight);
    }
    assert.deepEqual([...r.weights].sort(), [...byDef].sort(), `weight 가 정의와 다르다: ${r.key}`);
  }
});

test('M4 — ★여는 면을 **다시 계산해** 견준다(자가 자기 답을 안 베낀다)', () => {
  for (const r of material()) {
    const card = CARD_BY_ID.get(r.id);
    const byDef = Object.keys(FACE_AXES).filter((f) => themeFor(card, f).axis === r.axis);
    assert.deepEqual([...r.faces].sort(), byDef.sort(), `여는 면이 정의와 다르다: ${r.key}`);
    assert.ok(r.faces.length > 0, `여는 면이 0 인데 ⓑ 에 있다: ${r.key}`);
  }
});

test('M5 — ★**코드가 만든 문구 0** — 이름은 팩 바이트 그대로다', () => {
  const pack = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', '_v2', 'tarot.json'), 'utf8'));
  const names = packNames();
  for (const r of material()) {
    assert.equal(r.name, pack[`tarot.${r.id}.display.name`], `이름이 팩과 다르다: ${r.id}`);
    assert.equal(r.name, names.get(r.id));
    assert.ok(r.name && r.name.length > 0, `이름이 비었다: ${r.id}`);
  }
  /* ⚠️★**옛 판은 「ⓑ 자리는 아직 비어 있다」를 들었다** — `0230` 이 감독 문구 62 를 앉히면서
   *   그 주장은 **시간이 지나 거짓**이 됐다(관측이지 불변식이 아니었다).
   *   ⇒ 들 것을 **안 썩는 쪽**으로 바꾼다: ★**그 값은 여전히 코드가 만든 것이 아니다** —
   *     발주 `0230 §2` 와 **바이트 동일**이다. 「비어 있다」보다 **좁고 참한 주장**이다. */
  /* ★★**그 주장이 또 한 번 좁아졌다**(2026-09-26 · `0303 §3` 쉬운 말 교체) — 키 표가 ⓑ 자리
     일부를 갈았다. ⛔지우지 않고 **갈라서** 든다: 넘긴 자리는 **코드가 만든 것이 아님**을
     **키 표 글자와 바이트 동일**로 들고(주장의 뜻은 그대로다), 나머지는 `0230` 발주로 든다. */
  const order = orderCopy();
  const table = new Map(keyAmendRows().map((r) => [r.key, r.text]));
  let held = 0;
  let handed = 0;
  for (const r of material()) {
    assert.ok(order.byKey.has(r.key), `★ⓑ 자리가 발주에 없다: ${r.key}`);
    if (table.has(r.key)) {
      assert.equal(pack[r.key], table.get(r.key), `★팩 값이 키 표와 다르다: ${r.key}`);
      handed += 1;
      continue;
    }
    assert.equal(pack[r.key], order.byKey.get(r.key), `★팩 값이 발주와 다르다: ${r.key}`);
    held += 1;
  }
  // 0451③ 이 ⓑ 자리를 전부 다시 썼다: `0230` 발주로 드는 자리는 0 이어도 되고, 두 통의 합이 전체여야 한다.
  assert.equal(held + handed, material().length, '★두 통의 합이 ⓑ 자리 수와 다르다');
  assert.equal(held, 0, '★발주 `0230` 글자가 되살아났다');
  assert.ok(handed > 0, '★키 표로 드는 자리가 0 — 그 통이 공허하다');
  // ★이 표 자체는 여전히 **문장을 안 싣는다**(재료표이지 문구표가 아니다).
  for (const r of material()) assert.equal(Object.prototype.hasOwnProperty.call(r, 'text'), false);
});

test('M6 — ★ⓑ 자리가 **하나도 없는** 카드는 「축이 `core` 뿐」인 카드와 같다', () => {
  const have = new Set(material().map((r) => r.id));
  const noSeat = MAJOR_IDS.filter((id) => !have.has(id));
  // 정의대로 다시 계산 — 어느 면에서도 `core` 밖으로 안 나오는 카드.
  const byDef = MAJOR_IDS.filter((id) => {
    const card = CARD_BY_ID.get(id);
    return Object.keys(FACE_AXES).every((f) => themeFor(card, f).axis === 'core');
  });
  assert.deepEqual(noSeat.sort(), byDef.sort(), '★「자리 없음」이 연역과 다르다');
  // ★양성 대조 — 전부가 그런 것은 아니다(그러면 이 시험이 공허하다).
  assert.ok(have.size > 0 && noSeat.length < MAJOR_IDS.length, '모든 카드가 한쪽으로 몰렸다');
  // 08장 §5 가 **이름으로 지목한** 둘이 여기 있다(장과 코드가 같은 것을 말하는지).
  for (const id of ['hanged_man', 'judgement']) {
    assert.ok(noSeat.includes(id), `★${id} 은 §5 가 지목한 카드인데 ⓑ 자리가 있다`);
  }
  // 반대 대조 — `primary` 가 `self` 인 카드는 자리가 **있다**.
  assert.ok(have.has('fool'), '★fool 까지 자리가 없다 — 너무 많이 접혔다');
});

test('M7 — 1-b 후보는 **그 카드의 ⓑ 축과 같다**(⛔고르지 않는다)', () => {
  const cells = tbdCells();
  assert.ok(cells.length > 0, '`TBD-ⓑ` 를 못 읽었다 — `0216` 산출이 바뀌었나');
  const byCard = new Map();
  for (const r of material()) {
    if (!byCard.has(r.id)) byCard.set(r.id, new Set());
    byCard.get(r.id).add(r.axis);
  }
  for (const c of tbdCandidates()) {
    const want = [...(byCard.get(c.id) || new Set())].sort();
    assert.deepEqual([...c.axes].sort(), want, `후보가 그 카드의 ⓑ 축과 다르다: ${c.from}`);
    // 후보 키는 **정·역 둘 다** 나온다(짝이 구조적으로 닫혀 있으므로).
    assert.equal(c.candidates.length, c.axes.length * ORIENTATIONS.length, `후보 키 수가 축 × 정·역 이 아니다: ${c.from}`);
    // ⛔**고르지 않았다** — 후보가 둘 이상인 줄이 남아 있어야 감독이 고를 자리가 있다.
    assert.ok(c.axes.length >= 1, `★후보가 0 이다: ${c.from} — 감독 §5 읽기와 어긋난다`);
  }
  assert.ok(tbdCandidates().some((c) => c.axes.length > 1), '★후보가 전부 하나다 — 「고른다」는 말이 무의미해진다');
});

test('M8 — 1-c 는 `TBD-ⓑ` 줄을 **빼고** 센다(항등이 닫힌다)', () => {
  const ritual = ritualCards();
  const cells = tbdCells();
  const refs = oldRefs();
  assert.ok(refs.length > 0);
  for (const r of refs) {
    const taken = cells.filter((c) => c.id === r.id).map((c) => c.index).sort();
    assert.deepEqual([...r.taken].sort(), taken, `뺀 줄이 다르다: ${r.id}`);
    assert.equal(r.lines.length + r.taken.length, r.total, `줄 수 항등이 안 닫힌다: ${r.id}`);
    assert.equal(r.total, ritual.get(r.id).lines.length);
    for (const i of r.lines) assert.ok(!r.taken.includes(i), `뺀 줄이 다시 들어왔다: ${r.id}[${i}]`);
  }
  // 62 에 걸린 카드만 센다(자리 없는 카드는 표에도 없다).
  const have = new Set(material().map((x) => x.id));
  assert.deepEqual(refs.map((r) => r.id).sort(), [...have].sort());
});
