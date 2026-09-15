/**
 * `0253` 조건 ① 의 잠금 — ★**키 공간이 움직이는 첫 회차**: 걷은 5 · 앉은 4 · 그 밖 값 바이트 동일 · 이름 당김은 **수로**.
 * ★★디스크의 주인은 이제 이 자다(`0242-pack-patch` → `0253-pack-seat`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeated, seatPlan, attractRows, DIR } from './0253-pack-seat.mjs';
import { duplicatePairs } from './0242-pack-patch.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { material } from './0234-step-material.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';

const OLD_T = material(400, CHAPTER09_BEFORE_0253).table;
const NEW_T = material(400).table;
const PLAN = seatPlan(OLD_T, NEW_T);
const R = buildSeated('full', attractRows(), PLAN);

test('Z1 ★걷은 키 **5** — 옛 `{attract}` 밴드 다섯(#186~190)이고 · 그 글자가 옛 팩에 있던 그대로다', () => {
  assert.deepEqual(R.removed.map((x) => x.oldN), [186, 187, 188, 189, 190]);
  assert.deepEqual(R.removed.map((x) => x.name.split(' · ')[1]), ['good', 'smooth', 'neutral', 'caution', 'hard']);
  for (const x of R.removed) assert.equal(x.text, R.before[x.key]);
  const onDisk = new Set(Object.values(JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'))));
  for (const x of R.removed) assert.ok(!onDisk.has(x.text), `★걷은 글자가 디스크에 남았다 — 「${x.text}」`);
});

test('Z2 ★앉은 키 **4** — 발주 표 글자 그대로 · 차례대로 #186~189', () => {
  const rows = attractRows();
  assert.deepEqual(R.seated.map((x) => x.newN), [186, 187, 188, 189]);
  assert.deepEqual(R.seated.map((x) => x.text), rows.map((r) => r.text));
  assert.deepEqual(R.seated.map((x) => x.label), rows.map((r) => r.label));
});

test('Z3 ★★항등 **415 = 415 + 0** · 걸음 예산 **229** 는 지금 장이 다시 센다 · 그 밖 값 **411** 바이트 동일 · 이름 당김 **20**', () => {
  assert.equal(R.keys, 415);
  assert.equal(R.filled, 415);
  assert.equal(R.empty, 0);
  assert.equal(R.stepBudget, keysOf().filter((k) => k.startsWith('step.')).length);
  assert.equal(R.stepBudget, 229);
  assert.equal(R.same, 411, `★그 밖 바이트 동일이 411 이 아니다 — ${R.same}`);
  assert.equal(R.same + R.seated.length, R.keys, '★바이트 동일 + 앉은 것이 키와 안 닫힌다');
  assert.equal(R.renamed.length, 20, `★이름이 당겨진 키가 20 이 아니다 — ${R.renamed.length}`);
  for (const x of R.renamed) {
    assert.match(x.from, /^step\.attract-tension-flow_couple-understand-story\./, `★궁합 행 밖에서 이름이 움직였다 — ${x.from}`);
    assert.equal(Number(x.from.split('.').pop()) - 1, Number(x.to.split('.').pop()), `★한 칸이 아니다 — ${x.from} → ${x.to}`);
  }
});

test('Z4 ★서식 0 · 앉힌 뒤 A 0 · 숫자 0 · 두 마디 · 415 안 같은 글자 0(뮤테이션으로 문다)', () => {
  assert.deepEqual(markupIn(R.step), []);
  assert.deepEqual(R.aAfter, []);
  for (const x of R.seated) {
    assert.ok(!/[0-9０-９]/.test(x.text), `★숫자가 들어갔다 — ${x.text}`);
    assert.equal(x.text.split(/(?<=[.?!])\s+/).length, 2, `★두 마디가 아니다 — ${x.text}`);
  }
  const d = duplicatePairs(R);
  assert.equal(d.scanned, 415);
  assert.deepEqual(d.pairs, []);
  const faked = { ...R, files: R.files.map((f) => {
    if (f.path !== 'step.json') return f;
    const o = JSON.parse(f.body);
    const ks = Object.keys(o);
    o[ks[1]] = o[ks[0]];
    return { ...f, body: JSON.stringify(o) };
  }) };
  assert.equal(duplicatePairs(faked).pairs.length, 1, '★같게 만들었는데 안 걸린다');
});

test('Z5 ★★이름으로 잇는다 — 궁합 밖 갈래가 새 표에서 사라지면 **던진다**(폴백 0)', () => {
  assert.equal(PLAN.moved.length, 225);
  const broken = NEW_T.map((r) => (r.name === '{tension} · good' ? { ...r, name: '{tension} · 딴이름' } : r));
  assert.throws(() => seatPlan(OLD_T, broken), /밖에서/);
  const doubled = NEW_T.map((r) => (r.name === '{tension} · smooth' ? { ...r, name: '{tension} · good' } : r));
  assert.throws(() => seatPlan(OLD_T, doubled), /두 번/);
});

test('Z6 ★결정론 + **디스크가 이 자의 산출이다**(소유권이 `0242` 에서 넘어왔다) · 뼈대 밖 파일 0', () => {
  const again = buildSeated('full', attractRows(), PLAN);
  assert.equal(again.files.map((f) => f.body).join(' '), R.files.map((f) => f.body).join(' '), '두 번 만들면 다른 바이트가 나온다');
  for (const f of R.files) assert.equal(readFileSync(join(DIR, f.path), 'utf8'), f.body, `디스크가 생성물과 다르다: ${f.path}`);
  assert.deepEqual(readdirSync(DIR).sort(), R.files.map((f) => f.path).sort(), '★뼈대에 없는 파일이 디스크에 있다');
});
