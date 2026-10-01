/**
 * qa tests 축 타임아웃 판정 잠금(0332 qa-b4b5 진단 — 상한 초과가 「failed — 개수 미추출」로 읽혔다).
 *   T1 오류 모양 → 타임아웃 판별(실측 모양 · 보험 분기 · 상한 전 신호는 실패) ·
 *   T2 TIMEOUT 은 FAIL + 「TIMEOUT Ns (판정 불가)」 — 「개수 미추출」과 갈린다 ·
 *   T3 **실제 execSync** 를 짧은 상한으로 넘겨 끝까지 판정(이 기계 · 이 node 의 진짜 모양) ·
 *   T4 상한 = 1200s 기본 · `LUMI_QA_TEST_TIMEOUT_MS` · 못 읽으면 터진다 ·
 *   T5 duration_ms 는 매 판정에 찍힌다 · 기존 PASS/0개/개수 미추출 판정 보존 ·
 *   T6 qa-gate 가 이 판정을 실제로 부른다(옛 인라인 판정 · 600000 상한이 남아 있지 않다).
 * 오류 모양 원자료: `_workspace/0332/qa-timeout/probe-timeout.raw.txt`(node v24.7.0 · win32).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isTimeoutError, testsTimeoutMs, testsVerdict, DEFAULT_TESTS_TIMEOUT_MS, TESTS_TIMEOUT_ENV } from './qa-tests-verdict.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// 실측 모양(probe-timeout.raw.txt 에서 옮김)
const WIN_TIMEOUT = { code: 'ETIMEDOUT', signal: 'SIGTERM', status: null, errno: -4039 };
const PLAIN_FAIL = { signal: null, status: 3 };
const SUMMARY = ['ℹ tests 5', 'ℹ pass 5', 'ℹ fail 0', 'ℹ skipped 0', 'ℹ todo 0'].join('\n');

test('T1 오류 모양 → 타임아웃 판별', () => {
  assert.equal(isTimeoutError(WIN_TIMEOUT, { durationMs: 10, timeoutMs: 1000 }), true, '실측 모양(code ETIMEDOUT)은 경과와 무관하게 타임아웃');
  assert.equal(isTimeoutError(PLAIN_FAIL, { durationMs: 5000, timeoutMs: 1000 }), false, '종료 코드 실패는 타임아웃이 아니다');
  assert.equal(isTimeoutError({ signal: 'SIGTERM', status: null }, { durationMs: 1000, timeoutMs: 1000 }), true, '보험: code 없이 신호 + 상한 도달');
  assert.equal(isTimeoutError({ signal: 'SIGTERM', status: null }, { durationMs: 999, timeoutMs: 1000 }), false, '상한 전 신호 종료는 실패');
  assert.equal(isTimeoutError(null), false);
});

test('T2 TIMEOUT → FAIL · 「TIMEOUT Ns (판정 불가)」 · 「개수 미추출」 아님', () => {
  const v = testsVerdict({ ok: false, timedOut: true, out: 'partial', durationMs: 1200123, timeoutMs: 1200000 });
  assert.equal(v.status, 'FAIL', 'TIMEOUT 이 PASS 로 읽히면 안 된다');
  assert.equal(v.timedOut, true);
  assert.equal(v.counted, false);
  assert.match(v.detail, /^TIMEOUT 1200s \(판정 불가\)/);
  assert.doesNotMatch(v.detail, /개수 미추출/, '옛 결함 재발 — 타임아웃이 개수 미추출로 읽힌다');
  assert.match(v.detail, /duration_ms 1200123$/);
  // 요약 줄이 있어도(러너가 거의 끝나고 잘렸어도) 타임아웃이면 PASS 가 아니다
  assert.equal(testsVerdict({ ok: false, timedOut: true, out: SUMMARY, durationMs: 1, timeoutMs: 1000 }).status, 'FAIL');
});

test('T3 ★실제 execSync 상한 초과 → TIMEOUT 판정(이 기계의 진짜 오류 모양)', () => {
  const timeoutMs = 1500;
  const t0 = Date.now();
  let err = null;
  try {
    execSync(`node -e "console.log('partial');setTimeout(()=>{},5000)"`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs });
  } catch (e) { err = e; }
  const durationMs = Date.now() - t0;
  assert.ok(err, '상한을 넘겼는데 오류가 안 났다');
  const timedOut = isTimeoutError(err, { durationMs, timeoutMs });
  assert.equal(timedOut, true, `타임아웃을 못 알아봤다 — code=${err.code} signal=${err.signal} status=${err.status}`);
  const v = testsVerdict({ ok: false, timedOut, out: `${err.stdout || ''}${err.stderr || ''}`, durationMs, timeoutMs });
  assert.equal(v.status, 'FAIL');
  assert.match(v.detail, /^TIMEOUT 2s \(판정 불가\)/);
});

test('T4 상한 = 1200s 기본 · 환경변수 · 못 읽으면 터진다', () => {
  assert.equal(DEFAULT_TESTS_TIMEOUT_MS, 1200000);
  assert.equal(TESTS_TIMEOUT_ENV, 'LUMI_QA_TEST_TIMEOUT_MS');
  assert.equal(testsTimeoutMs({}), 1200000);
  assert.equal(testsTimeoutMs({ LUMI_QA_TEST_TIMEOUT_MS: '' }), 1200000);
  assert.equal(testsTimeoutMs({ LUMI_QA_TEST_TIMEOUT_MS: '900000' }), 900000);
  for (const bad of ['abc', '0', '-5', '1.5', '12s']) {
    assert.throws(() => testsTimeoutMs({ LUMI_QA_TEST_TIMEOUT_MS: bad }), /양의 정수/, `조용히 기본값으로 채웠다: ${bad}`);
  }
});

test('T5 duration_ms 매 판정 · 기존 판정 보존', () => {
  const pass = testsVerdict({ ok: true, out: SUMMARY, durationMs: 263000, timeoutMs: 1200000 });
  assert.deepEqual(pass, { status: 'PASS', detail: '5/5 pass · fail 0 · skip 0 · todo 0 · duration_ms 263000', counted: true, skip: 0, timedOut: false });
  const miss = testsVerdict({ ok: false, out: 'boom', durationMs: 42, timeoutMs: 1200000 });
  assert.equal(miss.status, 'FAIL');
  assert.match(miss.detail, /^failed — ★개수 미추출/);
  assert.doesNotMatch(miss.detail, /TIMEOUT/);
  assert.match(miss.detail, /duration_ms 42$/);
  const empty = testsVerdict({ ok: true, out: 'ℹ tests 0\nℹ pass 0\nℹ fail 0', durationMs: 1, timeoutMs: 1 });
  assert.equal(empty.status, 'FAIL');
  assert.match(empty.detail, /0개 실행/);
});

test('T6 qa-gate 가 이 판정을 부른다 — 옛 인라인 판정 · 600000 상한 0', () => {
  const src = readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8');
  const count = (s) => src.split(s).length - 1;
  assert.equal(count('import { isTimeoutError, testsTimeoutMs, testsVerdict } from "../../../tools/qa-tests-verdict.mjs";'), 1, 'import 줄');
  assert.equal(count('timedOut: isTimeoutError(e, { durationMs, timeoutMs: timeout })'), 1, 'run() 이 타임아웃을 가른다');
  assert.equal(count('const timeoutMs = testsTimeoutMs(process.env);'), 1, '상한을 환경변수에서 읽는다');
  assert.equal(count('const r = run("npm test --silent", ROOT, timeoutMs);'), 1, 'tests 축이 그 상한을 쓴다');
  assert.equal(count('const tv = testsVerdict({ ok: r.ok, timedOut: r.timedOut, out: r.out, durationMs: r.durationMs, timeoutMs });'), 1, '판정 호출');
  assert.equal(count('run("npm test --silent", ROOT, 600000)'), 0, '옛 600s 상한이 남아 있다');
  assert.equal(count('const empty = counted && n === 0;'), 0, '옛 인라인 판정이 남아 있다');
});
