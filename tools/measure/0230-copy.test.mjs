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
import { copy as order0236 } from './0236-order-copy.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
/* ★키 표가 가져간 자리 · 생성물↔디스크 대조 — ⛔목록을 손으로 적지 않는다(`0303 §3`). */
import { keyAmendedKeys, diskHandoff } from './0295-pack-amend.mjs';

const TAKEN_KEYTABLE = keyAmendedKeys();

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

/* ★★**소유권이 `0236` 으로 넘어갔다**(2026-09-14 · 발주 `0236` 조건 1 · 타로 `core` 20).
 *   ⛔「디스크 == 내 산출」을 그대로 두면 **뒤 회차가 문장을 고칠 때마다 이 줄이 빨개진다**
 *   (`0216 S6` 이 `0226` 에게 넘길 때 한 그대로 · 메모리 `generated-artifact-ownership-handoff`).
 *   ⇒ 이 자는 **자기 것**만 든다: ★**`0230` 이 앉힌 ⓑ 62 는 디스크에 바이트 그대로 있다.**
 *   「디스크 == 생성물」 전체는 **지금 소유자**의 시험(`0236-seat.test S8`)이 든다. */
test('C10 — ★★`0230` 이 앉힌 ⓑ 62 는 디스크에 그대로다 · 결정론 (소유권은 `0236` 으로 넘어갔다)', () => {
  const a = buildSkeleton().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSkeleton().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  /* ★★**`0238` 이 걸음 115 를 채웠다** — 「걸음도 파일째 그대로」는 **`0236` 까지의 사실**이었다.
   *   ⇒ 걸음은 **키 공간**만 들고, 리포트는 파일째 든다(그 둘의 주인이 다르다). */
  /* ★★**리포트도 파일째를 놓았다**(2026-09-26 · `0303 §3`) — 키 표가 리포트 **열** 자리를 갈았다.
     ⇒ **키마다** 대고 넘긴 것·든 것을 따로 센다(⛔통째 바이트는 소유권 이동을 결함으로 읽는다). */
  const h = diskHandoff(buildSkeleton().files, { dir: DIR, skip: ['tarot.json', 'README.md', 'step.json'] });
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다');
  assert.deepEqual(h.diff, [], '디스크가 생성물과 다르다');
  assert.ok(h.held.length > 0, '★아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  /* ★★`0253` — 디스크 걸음 키 공간은 이제 `0253-seat.test` 가 든다(230 → 229). 이 자는 **옛 장**으로 편 제 키 공간만 든다. */
  const stepMine = JSON.parse(buildSkeleton().files.find((f) => f.path === 'step.json').body);
  assert.deepEqual(Object.keys(stepMine).sort(), keysOf({ md: CHAPTER09_BEFORE_0253 }).filter((k) => k.startsWith('step.')).sort(),
    '★내 걸음 키 공간이 옛 장 선언과 다르다');
  const mine = copy().byKey;                                  // ⓑ 62 — 이 자가 앉힌 자리
  const taken = new Set(order0236().byKey.keys());            // 0236 이 가져간 20(전부 `core`)
  const onDisk = JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8'));
  assert.ok(mine.size > 0, '0230 이 앉힌 자리가 0 — 이 단언이 공허하다');
  /* ★★**ⓑ 62 에서도 한 무더기가 넘어갔다**(2026-09-26 · `0303 §3`) — 키 표가 타로 `love` 를 갈았다.
     ⛔지우지 않고 **갈라서** 든다 · 통마다 따로 문다(상수 ⑨). */
  let held = 0;
  let handedTable = 0;
  for (const [k, v] of mine) {
    assert.equal(taken.has(k), false, `★\`0236\` 이 ⓑ 자리를 가져갔다 — ${k}(그러면 이 잠금을 다시 좁혀라)`);
    if (TAKEN_KEYTABLE.has(k)) {
      assert.notEqual(onDisk[k], v, `★키 표가 가져간 자리인데 옛 글자 그대로다 — ${k}`);
      handedTable += 1;
      continue;
    }
    assert.equal(onDisk[k], v, `0230 이 앉힌 문장이 디스크에서 바뀌었다: ${k}`);
    held += 1;
  }
  // 0451③ 이 ⓑ 자리를 전부 다시 써서 `held` 는 0 이어도 된다. 합계 항등식(아래)이 전체를 든다.
  assert.ok(handedTable > 0, '★키 표에 넘긴 ⓑ 자리가 0 — 그 통이 공허하다');
  assert.equal(held + handedTable, mine.size, '★두 통의 합이 ⓑ 자리 수와 다르다');
});
