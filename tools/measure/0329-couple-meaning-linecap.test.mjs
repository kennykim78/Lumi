/**
 * 0329 §3 B3 — 전 셀 뜻 줄 수 자의 잠금.
 *
 *   L1 도달 집합 — 352(면 4 × 카드 22 × 정역 2 × 자리 2) · 키 겹침 0 · `MAJORS` 가 22 가 아니면 던진다.
 *   L2 ★실렌더 × 430(판정) — pageerror 0 · 글꼴 커버리지 0 결함 · 줄 분포·`줄==3`·`줄>3` 절대수를 찍는다.
 *   L3 ★★**양방향 잠금** — `줄>3` 집합 == `KNOWN_OVER_CAP`(새로 넘쳐도 · 고쳐져도 운다 · 빈 집합이어도 선다).
 *   L4 360(참고) — pageerror 0 · 글꼴 커버리지 0 결함(판정 대상 아님 · 분포만 찍는다).
 *   L5 ★뮤테이션 — 셀 하나를 늘인 사본은 `줄>3` 으로 넘어가고, 그 결과를 `KNOWN_OVER_CAP` 과 맞대면 운다.
 *   L6 ★뮤테이션 — `KNOWN_OVER_CAP` 에서 한 칸을 빼거나(비어 있으면) 가짜 칸을 더하면 운다.
 * ⚠️**이 자가 안 보는 것**: 뜻 글자의 참(0330/0331 몫) · 픽셀·색(사람이 본다) · vi.
 * ⚠️무겁다(브라우저 × 2 회 — 430·360). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAJORS } from '../../engine/tarot2/ontology.js';
import {
  FACES, POSITIONS, ORIENTS, buildCells, cellOf, measureViewport,
  assertFontsLoaded, lineDistribution, overCapKeys, compareOverCap, KNOWN_OVER_CAP,
} from './0329-couple-meaning-linecap.mjs';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

test('L1 ★도달 집합 — 352 · 키 겹침 0 · 모르는 구조는 던진다', () => {
  assert.equal(MAJORS.length, 22, '메이저 22 가 아니다 — 온톨로지가 바뀌었다');
  const cells = buildCells();
  assert.equal(cells.length, FACES.length * MAJORS.length * ORIENTS.length * POSITIONS.length);
  assert.equal(cells.length, 352);
  assert.equal(new Set(cells.map((c) => c.key)).size, cells.length, '키 겹침이 있다');
  /* ★양성 대조 — 모르는 **자리**는 `cellOf` 가 던진다(폴백 0). ⚠️모르는 **면**은 안 던진다 —
     `engine/tarot2/spread.js themeFor` 가 `FACE_AXES[face] || FACE_AXES.today` 로 **조용히**
     `today` 축에 떨어진다(엔진 쪽 기존 동작 · 이 자가 고치는 범위 밖 · engine/ 무접촉). */
  assert.throws(() => cellOf('work', 'nope-pos', MAJORS[0], 'up'), /팩에/);
});

let runs = null;
/** 430 · 360 실측을 **한 번만** 돌린다(브라우저 2 회 — 뮤테이션 시험도 이 결과를 재사용). */
const realRuns = () => (runs ||= (async () => {
  const cells = buildCells();
  const r430 = await measureViewport(cells, 430);
  const r360 = await measureViewport(cells, 360);
  return { cells, r430, r360 };
})());

test('L2 ★★실렌더 430(판정) — pageerror 0 · 글꼴 커버리지 0 결함 · 분포·3 줄·초과 칸을 절대수로', { skip: SKIP }, async (tc) => {
  const { r430 } = await realRuns();
  assert.deepEqual(r430.errors, []);
  assert.doesNotThrow(() => assertFontsLoaded(r430.results), 'Noto Sans KR 가 일부 글자를 못 덮는다');
  const dist = lineDistribution(r430.results);
  tc.diagnostic(`430 줄 분포(절대수) ${JSON.stringify(dist)}`);
  const exactly3 = r430.results.filter((r) => r.lines === 3).length;
  tc.diagnostic(`430 줄==3 칸(절대) ${exactly3}`);
  const over = overCapKeys(r430.results);
  tc.diagnostic(`430 줄>3 칸(절대) ${over.length} — ${JSON.stringify(over)}`);
  assert.equal(Object.values(dist).reduce((a, b) => a + b, 0), r430.results.length, '분포 합이 칸 수와 다르다 — 통이 샌다');
});

test('L3 ★★양방향 잠금 — 줄>3 집합 == KNOWN_OVER_CAP(새로 넘쳐도 · 고쳐져도 운다)', { skip: SKIP }, async () => {
  const { r430 } = await realRuns();
  const over = overCapKeys(r430.results);
  const cmp = compareOverCap(over, KNOWN_OVER_CAP);
  assert.deepEqual(cmp.missing, [], `KNOWN_OVER_CAP 에만 있다(고쳐졌다) — ${cmp.missing.join(', ')}`);
  assert.deepEqual(cmp.extra, [], `지금만 넘친다(새로 넘쳤다) — ${cmp.extra.join(', ')}`);
  assert.ok(cmp.ok);
});

test('L4 360(참고) — pageerror 0 · 글꼴 커버리지 0 결함 · 분포만(판정 대상 아님)', { skip: SKIP }, async (tc) => {
  const { r360 } = await realRuns();
  assert.deepEqual(r360.errors, []);
  assert.doesNotThrow(() => assertFontsLoaded(r360.results));
  tc.diagnostic(`360 줄 분포(절대수 · 참고) ${JSON.stringify(lineDistribution(r360.results))}`);
});

test('L5 ★뮤테이션 — 셀 하나를 늘이면 줄>3 으로 넘어가고 KNOWN_OVER_CAP 대조가 운다', { skip: SKIP }, async () => {
  const { r430 } = await realRuns();
  /* ★양성 대조 먼저 — 안 늘인 셀은 KNOWN_OVER_CAP 비교가 선다(L3 이 이미 보였다 · 여기서도 다시). */
  const before = compareOverCap(overCapKeys(r430.results), KNOWN_OVER_CAP);
  assert.ok(before.ok, '대조군이 이미 안 선다 — 뮤테이션이 아무것도 못 증명한다');
  /* 지금 1~2 줄인 칸 하나를 골라 뜻을 늘인다(3 줄 칸은 늘이면 뭘 봐도 당연히 넘친다 — 1~2 줄에서
     넘어가는 게 진짜 증명이다). */
  const victim = r430.results.find((r) => r.lines <= 2);
  assert.ok(victim, '1~2 줄 칸이 하나도 없다 — 표본이 썩었다');
  const cells = buildCells();
  const target = cells.find((c) => c.key === victim.key);
  assert.ok(target, `키를 못 찾았다 — ${victim.key}`);
  const mutated = { ...target, meaning: `${target.meaning} ${target.meaning} ${target.meaning} ${target.meaning}` };
  const [mutantResult] = (await measureViewport([mutated], 430)).results;
  assert.ok(mutantResult.lines > 3, `늘였는데도 안 넘쳤다(${mutantResult.lines}줄) — 표본을 더 늘여라`);
  const after = compareOverCap([...overCapKeys(r430.results), mutantResult.key], KNOWN_OVER_CAP);
  assert.equal(after.ok, false, '늘인 뒤에도 대조가 선다 — 잠금이 못 잡는다');
  assert.ok(after.extra.includes(mutantResult.key));
});

test('L6 ★뮤테이션 — KNOWN_OVER_CAP 에서 한 칸을 빼거나(없으면) 가짜 칸을 더하면 운다', { skip: SKIP }, async () => {
  const { r430 } = await realRuns();
  const over = overCapKeys(r430.results);
  if (KNOWN_OVER_CAP.length > 0) {
    const shortened = KNOWN_OVER_CAP.slice(1);
    assert.notDeepEqual(shortened, [...KNOWN_OVER_CAP]);
    const cmp = compareOverCap(over, shortened);
    assert.equal(cmp.ok, false, '한 칸을 뺐는데도 대조가 선다');
    assert.ok(cmp.missing.includes(KNOWN_OVER_CAP[0]));
  } else {
    const fake = 'work|tension|__fake__|up';
    const cmp = compareOverCap(over, [...KNOWN_OVER_CAP, fake]);
    assert.equal(cmp.ok, false, '가짜 칸을 더했는데도 대조가 선다');
    assert.ok(cmp.missing.includes(fake));
  }
});
