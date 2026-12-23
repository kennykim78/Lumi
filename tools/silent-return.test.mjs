/**
 * **입력이 없으면 조용히 `return` 하는 시험 전수** (0338 §3 T3-c · 보고 0337 §5-7).
 *
 * 깨끗한 사본에서 `_workspace`·`_comp-import` 가 없으면 시험이 `return` 으로 끝나 **pass 로 센다** —
 * 안 본 것이 본 것과 같은 줄에 선다. 정직한 길은 `t.skip(...)`/`{ skip }` 이라 skipped 에 세는 것이다.
 *
 * ⚠️ 이 시험이 보는 것: `*.test.{js,mjs,cjs}` 의 **한 줄짜리** `if (<existsSync | skip | MISSING 을 말하는 조건>) … return;`.
 *    안 보는 것: 조건과 `return` 이 여러 줄에 걸친 꼴 · 조건이 다른 낱말인 입력 부재 · `.test` 가 아닌 파일.
 * 잠금: 아래 OPEN 은 **알고도 둔 목록**(개수·이름이 출력에 찍힌다). 새 꼴이 생기면 여기서 빨개진다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative, sep } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SELF = fileURLToPath(import.meta.url); // 뮤테이션 재료 문자열이 자기를 잡지 않게 — 제외 1 파일(이 파일)
const SKIP_DIRS = new Set(['node_modules', '_workspace', '.git', '_comp-import', 'worktrees']); // worktrees = other checkouts (.claude/worktrees), not this tree
const GUARD = /if\s*\(([^\n]*?(?:existsSync|\bskip\b|MISSING)[^\n]*?)\)\s*(?:\{[^\n]*)?\breturn;/;

/** 한 파일의 본문에서 「입력 부재 → 조용한 return」 줄 번호 목록. `t.skip(` 가 같은 줄에 있으면 정직한 꼴이라 뺀다. */
export function silentReturns(src) {
  const hits = [];
  src.split('\n').forEach((line, i) => {
    if (line.includes('t.skip(')) return;
    if (GUARD.test(line)) hits.push(i + 1);
  });
  return hits;
}

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(join(dir, e.name), out); continue; }
    if (/\.test\.(?:js|mjs|cjs)$/.test(e.name) && join(dir, e.name) !== SELF) out.push(join(dir, e.name));
  }
  return out;
}

/** 알고도 둔 나머지(0338 T3-c 전수) — S3′ 과 comp-arrival 뮤테이션 A(0340 L1 ⓒ)는 `t.skip` 으로 고쳐 여기 없다. */
const OPEN = [
  'tools/value-slots.test.mjs',
];
const OPEN_COUNT = 3; // value-slots 3 (V2 · V4 · V5)

test('SR1 ★입력 부재 → 조용한 return 전수 — S3′ 은 t.skip 이라 없다 · 남은 꼴은 목록과 같다', () => {
  const found = new Map();
  for (const f of walk(ROOT)) {
    const hits = silentReturns(readFileSync(f, 'utf8'));
    if (hits.length) found.set(relative(ROOT, f).split(sep).join('/'), hits);
  }
  const total = [...found.values()].reduce((n, h) => n + h.length, 0);
  console.log(`# SR 조용한 return ${total} 곳 / ${found.size} 파일: ${[...found].map(([f, h]) => `${f}:${h.join(',')}`).join(' | ')}`);
  assert.deepEqual([...found.keys()].sort(), [...OPEN].sort(), '목록 밖 파일 — S3′ 꼴이 새로 생겼거나 고쳐졌다');
  assert.equal(total, OPEN_COUNT, `곳 수 ${total} ≠ ${OPEN_COUNT}`);
});

test('SR2 ★S3′ 은 t.skip 으로 센다(깨끗한 사본 skipped +1)', () => {
  const src = readFileSync(join(ROOT, 'web/v2CoupleCompLiterals.test.js'), 'utf8');
  assert.match(src, /test\('S3′[^\n]*\(t\) => \{\n\s*if \(!existsSync\(join\(ROOT, LIST_REL\)\)\) \{[^\n]*t\.skip\(/, 'S3′ 가 t.skip 이 아니다');
});

test('SR4 ★comp-arrival 뮤테이션 A 의 「옛 사본 부재」는 t.skip 으로 센다(깨끗한 사본 skipped +1 · 0340 L1 ⓒ)', () => {
  const src = readFileSync(join(ROOT, 'tools/comp-arrival.test.mjs'), 'utf8');
  assert.match(src, /뮤테이션 A[^\n]*\{ skip: MISSING \}, \(t\) => \{\n\s*if \(!existsSync\(join\(ROOT, OLD\)\)\) \{[^\n]*t\.skip\(/, '옛 사본 부재가 t.skip 이 아니다');
});

test('SR3 ★뮤테이션 — 탐지기가 꼴을 잡고 정직한 꼴·무관한 꼴은 안 잡는다', () => {
  assert.deepEqual(silentReturns("  if (!existsSync(p)) { t.diagnostic('없음'); return; }"), [1]);
  assert.deepEqual(silentReturns('  if (skip) return;'), [1]);
  assert.deepEqual(silentReturns('  if (z.skip) return;   // 주석'), [1]);
  assert.deepEqual(silentReturns("  if (!existsSync(p)) { t.skip('없음'); return; }"), [], 't.skip 은 정직한 꼴');
  assert.deepEqual(silentReturns('  if (!existsSync(p)) return { ok: false };'), [], '값을 돌려주는 목 아님');
  assert.deepEqual(silentReturns("  if (sessionStorage.getItem('x')) return;"), [], '입력 부재 아님');
});
