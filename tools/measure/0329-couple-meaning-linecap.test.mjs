/**
 * 0329 §3 B3 — 전 셀 뜻 줄 수 자의 잠금.
 *
 *   L1 도달 집합 — 352(면 4 × 카드 22 × 정역 2 × 자리 2) · 키 겹침 0 · `MAJORS` 가 22 가 아니면 던진다.
 *   L2 ★실렌더 × 430(판정) — pageerror 0 · 글꼴 커버리지 0 결함 · 줄 분포·`줄==3`·`줄>3` 절대수를 찍는다.
 *   L3 ★★**양방향 잠금** — `줄>3` 집합 == `KNOWN_OVER_CAP`(새로 넘쳐도 · 고쳐져도 운다 · 빈 집합이어도 선다).
 *   L4 360(참고) — pageerror 0 · 글꼴 커버리지 0 결함(판정 대상 아님 · 분포만 찍는다).
 *   L5 ★뮤테이션 — 셀 하나를 늘인 사본은 `줄>3` 으로 넘어가고, 그 결과를 `KNOWN_OVER_CAP` 과 맞대면 운다.
 *   L6 ★뮤테이션 — `KNOWN_OVER_CAP` 에서 한 칸을 빼거나(비어 있으면) 가짜 칸을 더하면 운다.
 *   L7 ★상한 경계(순수) — 3 줄 = 안 넘침 · 4 줄 = 넘침(`> 3` → `> 4` 뮤테이션이 운다 · qa 구멍 2).
 *   L8 ★종료 코드(실제 프로세스) — INVALID 는 2 · 불일치는 1(잡히지 않은 throw 가 1 로 떨어지던 것 · qa 구멍 3).
 *   L9 ★그려진 글꼴 판정(순수) — 안 물은 행 · 시스템 글꼴 런 · 다른 이름은 던진다(qa 구멍 1 · 실렌더 쪽은 L2·L4 가 CDP 로 든다).
 * ⚠️**이 자가 안 보는 것**: 뜻 글자의 참(0330/0331 몫) · 픽셀·색(사람이 본다) · vi.
 * ⚠️무겁다(브라우저 × 2 회 — 430·360). playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MAJORS } from '../../engine/tarot2/ontology.js';
import {
  FACES, POSITIONS, ORIENTS, buildCells, cellOf, measureViewport,
  assertFontsLoaded, lineDistribution, overCapKeys, compareOverCap, KNOWN_OVER_CAP,
  EXIT, exitForCompare,
} from './0329-couple-meaning-linecap.mjs';

const TOOL = join(dirname(fileURLToPath(import.meta.url)), '0329-couple-meaning-linecap.mjs');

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

/*
 * ★L7 — 상한 **경계** 잠금(0329 §3 B3 qa 구멍 2 · 순수 · 브라우저 없음). qa 실측: `lines > 3` 을 `> 4` 로
 *   바꿔도 전부 초록이었다(실측 430 분포에 4 줄 칸이 0 이라 L3·L5 가 경계를 못 가른다 — L5 의 늘인 칸은 4 줄을
 *   훌쩍 넘는다). 경계 양쪽 값을 **손으로 박아** 댄다: 3 줄 = 안 넘침 · 4 줄 = 넘침.
 */
test('L7 ★상한 경계 — overCapKeys: 3 줄은 안 넘치고 4 줄은 넘친다(> 4 뮤테이션이 운다)', () => {
  assert.deepEqual(overCapKeys([{ key: 'a', lines: 3 }]), []);
  assert.deepEqual(overCapKeys([{ key: 'b', lines: 4 }]), ['b']);
  assert.deepEqual(overCapKeys([{ key: 'z', lines: 5 }, { key: 'b', lines: 4 }, { key: 'a', lines: 3 }, { key: 'c', lines: 1 }]), ['b', 'z']);
});

/*
 * ★L8 — 종료 코드(0329 §3 B3 qa 구멍 3). 헤더 표: 0 일치 · 1 집합 불일치 · 2 INVALID. qa 실측: 잡히지 않은 throw 가
 *   노드 기본값 **1** 로 떨어져 「집합 불일치」와 구별되지 않았다. ★실제 프로세스를 띄워 종료 코드를 잰다(브라우저 전에
 *   던지는 두 길 — 둘 다 2 여야 한다 · ⛔1 이면 옛 결함 재발).
 */
test('L8 ★종료 코드 — 불일치 1 · INVALID 2 가 실제 프로세스에서 갈린다', () => {
  assert.deepEqual({ ...EXIT }, { OK: 0, MISMATCH: 1, INVALID: 2 });
  assert.equal(exitForCompare({ ok: true, missing: [], extra: [] }), 0);
  assert.equal(exitForCompare({ ok: false, missing: [], extra: ['x'] }), 1);
  assert.equal(exitForCompare(undefined), 1, '모르는 대조 결과는 「일치」가 아니다');
  const dir = mkdtempSync(join(tmpdir(), 'linecap-exit-'));
  try {
    /* ① 팩을 못 읽는다(LUMI_ROOT 가 빈 디렉터리) — 옛 판은 import 시점에 던져 1 이었다. */
    const a = spawnSync(process.execPath, [TOOL, `--out=${join(dir, 'outA')}`], { env: { ...process.env, LUMI_ROOT: dir }, encoding: 'utf8', timeout: 60000 });
    assert.equal(a.status, 2, `LUMI_ROOT 빈 곳 → ${a.status}\n${a.stderr}`);
    assert.match(a.stderr, /INVALID\(2\)/);
    /* ② 산출 디렉터리를 못 만든다(--out 이 파일 밑) — main() 안에서 던진 것. */
    const file = join(dir, 'plain-file');
    writeFileSync(file, 'x');
    const b = spawnSync(process.execPath, [TOOL, `--out=${join(file, 'sub')}`], { encoding: 'utf8', timeout: 60000 });
    assert.equal(b.status, 2, `--out 파일 밑 → ${b.status}\n${b.stderr}`);
    assert.match(b.stderr, /INVALID\(2\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

/* ★L9 — 그려진 글꼴을 안 물은 행 · 시스템 글꼴 런은 assertFontsLoaded 가 던진다(0329 §3 B3 qa 구멍 1 · 순수). */
test('L9 ★글꼴 판정 — platform 없음 · 시스템 런 · 다른 이름은 던지고 Noto custom 은 선다', () => {
  const base = {
    key: 'none|tension|fool|up',
    probe: { cls: 'v2-step__mean', text: '가 나', first: 'Noto Sans KR', style: 'normal', weight: '400' },
    faces: [{ style: 'normal', weight: '400', range: 'U+0-10FFFF', status: 'loaded' }],
  };
  const noto = { familyName: 'Noto Sans KR Thin', isCustomFont: true, glyphCount: 3 };
  assert.doesNotThrow(() => assertFontsLoaded([{ ...base, platform: [{ runs: [noto] }] }]));
  assert.throws(() => assertFontsLoaded([{ ...base }]), /platform 없음/);
  assert.throws(() => assertFontsLoaded([{ ...base, platform: [{ runs: [noto, { familyName: 'Malgun Gothic', isCustomFont: false, glyphCount: 2 }] }] }]), /Malgun Gothic\(system\)/);
  assert.throws(() => assertFontsLoaded([{ ...base, platform: [{ runs: [{ familyName: 'Segoe UI', isCustomFont: true, glyphCount: 1 }] }] }]), /Segoe UI/);
  assert.throws(() => assertFontsLoaded([{ ...base, platform: [] }]), /노드 0 ≠ 잰 노드 1/);
});
