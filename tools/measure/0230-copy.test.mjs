/**
 * ★★**상시 잠금 — 감독 문구 62 가 발주 그대로 앉아 있다** (`0230` 조건 1-a·1-d).
 *
 * ★왜 — 팩 값은 **화면에 그대로 나간다**. 그리고 발주가 정본이고 팩은 **사본**이다 ⇒
 *   사본이 정본과 **바이트로 같은지**를 기계가 들어야 한다(`0216 S1`·`0220 C1`·`0222 C1` 과 같은 규약).
 *
 * ★여기서 재는 것: 62 가 **바이트 동일**한가 · 움직인 자리가 **정확히 62** 인가(덮어쓰기 0) ·
 *   ★**표를 세는가**(절 제목을 안 믿는다) · 키 집합이 뼈대 ⓑ 와 **같은가** ·
 *   ★**서식 0**(마크다운·백틱·별표) · ★**62 안 중복 0** · ★★**`core` 44 와 겹치는 문장 0** ·
 *   ★**날 규정 0**(「~한 날」은 `today` 층 말이다) · 106 이 **전부 값**인가.
 * ★안 보는 것: 문장이 **좋은가**(감독 자리) · 오탈자(⛔안 고친다 · 값으로 묻는다) · `vi`.
 *
 * ⛔절대수 0(`0226` 4-a 규율) — 62·106·44 를 안 박고 **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MAJOR_IDS, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { buildSkeleton as build0226 } from './0226-pack-skeleton.mjs';
import { buildSkeleton, DIR } from './0230-pack-skeleton.mjs';
import { copy, copyTables, headingCounts, setCheck } from './0230-order-copy.mjs';
import { bKeys } from './0228-tarot-material.mjs';

const packOf = (r) => JSON.parse(r.files.find((f) => f.path === 'tarot.json').body);

test('C1 — ★발주 문구 62 가 팩에 **바이트 동일**하다', () => {
  const o = copy();
  const pack = packOf(buildSkeleton());
  assert.ok(o.byKey.size > 0, '발주에서 문구를 하나도 못 읽었다 — 이 시험이 공허하다');
  for (const [k, text] of o.byKey) {
    assert.equal(pack[k], text, `★발주와 팩이 다르다: ${k}`);
  }
});

test('C2 — ★움직인 자리가 **정확히 62**(덮어쓰기 0 · 다른 값 무접촉)', () => {
  const before = packOf(build0226());
  const after = packOf(buildSkeleton());
  const changed = Object.keys(after).filter((k) => before[k] !== after[k]);
  const o = copy();
  assert.deepEqual(changed.sort(), [...o.byKey.keys()].sort(), '★움직인 자리가 발주 키와 다르다');
  // 키가 늘거나 줄지 않았다(이 회차는 **값만** 넣는다).
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), '★타로 키 공간이 바뀌었다');
  // ⛔덮어쓰기 0 — 움직인 자리는 전부 **비어 있던** 자리다.
  for (const k of changed) assert.equal(before[k], '', `★값이 있던 자리를 덮어썼다: ${k}`);
});

test('C3 — ★**표를 센다**(절 제목을 안 믿는다 · 감독이 어림이라고 밝혔다)', () => {
  const tables = copyTables();
  const heads = headingCounts();
  assert.equal(tables.length, heads.length, '문구 표 수와 절 수가 다르다');
  const counted = tables.reduce((n, t) => n + t.rows.length, 0);
  assert.equal(counted, bKeys().length, '★표를 센 합이 뼈대 ⓑ 수와 다르다');
  // ★갈리는 절이 있다 — 그 사실 자체가 이 시험의 내용이다(절 제목은 어림이다).
  const split = heads.filter((h, i) => h.said !== tables[i].rows.length);
  assert.ok(split.length > 0, '★절 제목과 표가 하나도 안 갈린다 — 감독이 「어림」이라 밝힌 것과 다르다');
  // 그런데 **합은 같다**(어림이 서로 상쇄됐다) — 그래서 합만 보면 못 잡는다.
  assert.equal(heads.reduce((n, h) => n + h.said, 0), counted,
    '절 제목 합과 표 합이 다르다 — 값으로 적어라');
});

test('C4 — ★키 집합이 뼈대 ⓑ 와 **같다**(수가 아니라 집합)', () => {
  const s = setCheck();
  assert.deepEqual(s.onlyOrder, [], '★발주에만 있는 키가 있다');
  assert.deepEqual(s.onlySkeleton, [], '★뼈대에만 있는 키가 있다(감독이 빠뜨렸다)');
  assert.ok(s.same);
});

test('C5 — ★팩 값에 **서식 0**(마크다운·백틱·별표) · 화면에 그대로 나간다', () => {
  const pack = packOf(buildSkeleton());
  const bad = Object.entries(pack).filter(([, v]) => v && /[*_`★⛔]/.test(v));
  assert.deepEqual(bad.map(([k]) => k), [], '★팩 값에 서식이 들어갔다');
});

test('C6 — ★62 안에 **같은 문장 둘 0**', () => {
  const o = copy();
  const seen = new Map();
  for (const [k, text] of o.byKey) {
    if (seen.has(text)) assert.fail(`★같은 문장이 둘이다: ${seen.get(text)} ↔ ${k} — "${text}"`);
    seen.set(text, k);
  }
  assert.equal(seen.size, o.byKey.size);
});

test('C7 — ★★ⓑ 62 와 `core` 44 가 **같은 문장 0**(감독이 넷을 일부러 달리 썼다)', () => {
  const pack = packOf(buildSkeleton());
  const core = Object.keys(pack).filter((k) => k.endsWith('.core'));
  const b = [...copy().byKey.keys()];
  assert.ok(core.length === MAJOR_IDS.length * ORIENTATIONS.length, '`core` 자리 수가 22 × 정·역 이 아니다');
  const coreText = new Map(core.map((k) => [pack[k], k]));
  const clash = b.filter((k) => coreText.has(pack[k])).map((k) => `${k} ↔ ${coreText.get(pack[k])}`);
  assert.deepEqual(clash, [],
    '★ⓑ 문장이 `core` 문장과 같다 — 감독이 넷(`wheel.up`·`devil.rev`·`star.up`·`sun.up`)을 일부러 피했는데 놓친 자리다');
});

test('C8 — ★**날 규정 0** — 「~한 날」·「오늘은」은 `today` 층 말이다(08장 §9)', () => {
  const o = copy();
  const bad = [...o.byKey].filter(([, t]) => /(?:^|[\s,.])오늘은|[가-힣] ?날(?:이|이에요|입니다|이다|에요)|하루(?:가|예요|입니다)/.test(t));
  assert.deepEqual(bad.map(([k, t]) => `${k}: ${t}`), [], '★카드 문장이 날을 규정한다 — 그 자리는 사주(`today.favor`)다');
});

test('C9 — ★타로 뜻 자리가 **전부 값**이고 빈 자리는 **걸음뿐**이다', () => {
  const r = buildSkeleton();
  const pack = packOf(r);
  const live = liveMeaningKeys();
  assert.deepEqual(live.filter((k) => pack[k] === ''), [], '★뜻 자리에 빈 것이 남았다');
  assert.equal(r.meaningFilled, live.length);
  // 빈 자리는 걸음 파일이 통째로다(다른 파일엔 빈 자리가 없다).
  const step = JSON.parse(r.files.find((f) => f.path === 'step.json').body);
  assert.equal(r.keys - r.filled, Object.keys(step).length, '★빈 자리가 걸음 수와 다르다');
  assert.deepEqual(Object.values(step).filter((v) => v !== ''), [], '걸음에 값이 들어갔다');
});

test('C10 — ★디스크가 그 산출이다(지금 소유자는 `0230`) · 결정론', () => {
  const a = buildSkeleton().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSkeleton().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  for (const f of buildSkeleton().files) {
    assert.equal(readFileSync(join(DIR, f.path), 'utf8'), f.body, `디스크가 생성물과 다르다: ${f.path}`);
  }
});
