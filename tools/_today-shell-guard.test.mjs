/**
 * `_today-shell-guard` 잠금(판정 `0323` §6-B ②) — 뮤테이션: v2 껍질을 **주입**하면 v1 자는 던진다.
 *
 * 가짜 page = `evaluate(fn, arg)` 가 가짜 `document` 로 `fn` 을 그대로 돌린다(판정 식을 베끼지 않는다).
 * ★안 보는 것: 실브라우저 렌더(그건 도구를 돌린 원자료 `_workspace/0326/b2/` 몫).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { expectShell, ShellMismatch, V2_TODAY_MARK } from './_today-shell-guard.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** kids = #app 자식 수 · marks = v2 표식 수(없으면 #app 없음) */
function fakePage(kids, marks, { noApp = false } = {}) {
  const app = noApp ? null : {
    childElementCount: kids,
    getElementsByClassName: (c) => ({ length: c === V2_TODAY_MARK ? marks : 0 }),
  };
  return {
    evaluate: async (fn, arg) => {
      const prev = globalThis.document;
      globalThis.document = { getElementById: (id) => (id === 'app' ? app : null) };
      try { return fn(arg); } finally { globalThis.document = prev; }
    },
    waitForTimeout: async () => {},
  };
}

test('G1 — v1 자에 v2 껍질을 주입하면 던진다(뮤테이션) · 없으면 통과', async () => {
  await assert.rejects(expectShell(fakePage(3, 1), 'v1', 'probe'), /probe: #\/today 가 v2 오늘 면을 그렸다/);
  assert.equal(await expectShell(fakePage(3, 0), 'v1', 'probe'), 0);
  // 도구가 try/catch 로 삼키는 자리에서 가려 다시 던질 수 있게 이름이 붙어 있다
  await assert.rejects(expectShell(fakePage(3, 1), 'v1', 'probe'), (e) => e instanceof ShellMismatch);
});

test('G2 — v2 로 다시 쓴 자는 표식이 없으면 던진다 · 있으면 통과', async () => {
  await assert.rejects(expectShell(fakePage(3, 0), 'v2', 'sweep'), /sweep: v2 오늘 면 표식/);
  assert.equal(await expectShell(fakePage(3, 2), 'v2', 'sweep'), 2);
});

test('G3 — 화면이 안 섰으면(자식 0 · #app 없음) 「0」을 공허하게 받지 않고 던진다', async () => {
  await assert.rejects(expectShell(fakePage(0, 0), 'v1', 'empty', { timeoutMs: 20, stepMs: 10 }), /안 섰다/);
  await assert.rejects(expectShell(fakePage(0, 0, { noApp: true }), 'v1', 'none', { timeoutMs: 20, stepMs: 10 }), /안 섰다/);
  await assert.rejects(expectShell(fakePage(1, 0), 'v3', 'x'), /want 는 v1\|v2/);
});

test('G4 — 표식이 제품 소스에 실제로 있다(개명되면 v1 판정이 조용히 통과한다)', () => {
  const src = readFileSync(join(ROOT, 'web/screens/v2-today-steps.js'), 'utf8');
  assert.ok(src.includes('className = ' + "'v2-step " + V2_TODAY_MARK + "'"),
    'v2 오늘 면 걸음 ① 표식이 소스에 없다 — 표식 이름을 다시 대라');
});
