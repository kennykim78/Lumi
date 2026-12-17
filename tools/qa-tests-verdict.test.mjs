/**
 * qa tests 축 타임아웃 판정 잠금(0332 qa-b4b5 진단 — 상한 초과가 「failed — 개수 미추출」로 읽혔다).
 *   T1 오류 모양 → 타임아웃 판별(실측 모양 · 보험 분기 · 상한 전 신호는 실패) ·
 *   T2 TIMEOUT 은 FAIL + 「TIMEOUT Ns (판정 불가)」 — 「개수 미추출」과 갈린다 ·
 *   T3 **실제 execSync** 를 짧은 상한으로 넘겨 끝까지 판정(이 기계 · 이 node 의 진짜 모양) ·
 *   T4 상한 = 3600s 기본 ·`LUMI_QA_TEST_TIMEOUT_MS` · 못 읽으면 터진다 ·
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
import { testsLastFile, isMaxBufferError, testsMaxBuffer, DEFAULT_TESTS_MAX_BUFFER, MAX_BUFFER_ENV, isTimeoutError, testsTimeoutMs, testsVerdict, failLog, testsFailDetail, DEFAULT_TESTS_TIMEOUT_MS, TESTS_TIMEOUT_ENV } from './qa-tests-verdict.mjs';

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

test('T4 상한 = 3600s 기본 · 환경변수 · 못 읽으면 터진다', () => {
  assert.equal(DEFAULT_TESTS_TIMEOUT_MS, 3600000);
  assert.equal(TESTS_TIMEOUT_ENV, 'LUMI_QA_TEST_TIMEOUT_MS');
  assert.equal(testsTimeoutMs({}), 3600000);
  assert.equal(testsTimeoutMs({ LUMI_QA_TEST_TIMEOUT_MS: '' }), 3600000);
  assert.equal(testsTimeoutMs({ LUMI_QA_TEST_TIMEOUT_MS: '900000' }), 900000);
  for (const bad of ['abc', '0', '-5', '1.5', '12s']) {
    assert.throws(() => testsTimeoutMs({ LUMI_QA_TEST_TIMEOUT_MS: bad }), /양의 정수/, `조용히 기본값으로 채웠다: ${bad}`);
  }
});

test('T5 duration_ms 매 판정 · 기존 판정 보존', () => {
  const pass = testsVerdict({ ok: true, out: SUMMARY, durationMs: 263000, timeoutMs: 1200000 });
  assert.deepEqual(pass, { status: 'PASS', detail: '5/5 pass · fail 0 · skip 0 · todo 0 · duration_ms 263000', counted: true, skip: 0, fail: 0, cancelled: 0, timedOut: false });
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
  assert.equal(count('import { isTimeoutError, isMaxBufferError, testsMaxBuffer, testsTimeoutMs, testsVerdict, testsFailDetail, testsLastFile } from "../../../tools/qa-tests-verdict.mjs";'), 1, 'import 줄');
  assert.equal(count('timedOut: isTimeoutError(e, { durationMs, timeoutMs: timeout })'), 1, 'run() 이 타임아웃을 가른다');
  assert.equal(count('const timeoutMs = testsTimeoutMs(process.env);'), 1, '상한을 환경변수에서 읽는다');
  assert.equal(count('const r = run("npm test --silent", ROOT, timeoutMs);'), 1, 'tests 축이 그 상한을 쓴다');
  assert.equal(count('const tv = testsVerdict({ ok: r.ok, timedOut: r.timedOut, bufferExceeded: r.bufferExceeded, maxBuffer: testsMaxBuffer(process.env), out: r.out, durationMs: r.durationMs, timeoutMs });'), 1, '판정 호출');
  assert.equal(count('run("npm test --silent", ROOT, 600000)'), 0, '옛 600s 상한이 남아 있다');
  assert.equal(count('const empty = counted && n === 0;'), 0, '옛 인라인 판정이 남아 있다');
});

/* ── 0356 T3 — 실패 이름 전부(0355 qa-gate 원문 모양 · fail 8) ─────────────────────────────
 *   옛 qa-gate 는 FAIL 상세를 tail 15 줄만 남겨 fail 8 중 7 의 이름을 잃었다. 모양 출처:
 *   `_workspace/0355/G2/npm-test-1.txt:3138-3141`(열 0 `test at 파일:줄:칸` 바로 아래 `✖ 이름 (ms)`).
 *   ⚠️이 시험이 안 보는 것: 들여쓴 하위 시험 실패 — 그 경우는 INVALID 줄로 드러나는지만 본다. */
const N8 = Array.from({ length: 8 }, (_, i) => ({ at: `web\\case${i + 1}.test.js:${100 + i}:1`, name: `시험 이름 ${i + 1} ★` }));
const fixture8 = (extra = '') => [
  ...Array.from({ length: 200 }, (_, i) => `✔ 통과 ${i} (0.1ms)`),
  'ℹ tests 208', 'ℹ suites 0', 'ℹ pass 200', 'ℹ fail 8', 'ℹ cancelled 0', 'ℹ skipped 0', 'ℹ todo 0', '', '✖ failing tests:', '',
  ...N8.flatMap((x) => [`test at ${x.at}`, `✖ ${x.name} (12.5ms)`, '  AssertionError: x', '      at foo (file:///a.js:1:1)', '']),
  extra, 'ℹ 실행 목록 324개', 'ℹ 고아 감시: 조상 8개',
].join('\n');

test('T7 실패 8 개 원문 → 이름 8/8 이 상세에 찍힌다(tail 15 줄이면 1~2 개뿐)', () => {
  const out = fixture8();
  const tail15 = out.trim().split(/\r?\n/).slice(-15).join('\n');
  const inTail = N8.filter((x) => tail15.includes(x.name)).length;
  assert.ok(inTail < 8, `fixture 가 공허하다 — tail 15 줄에 이미 ${inTail}/8`);
  const tv = testsVerdict({ ok: false, out, durationMs: 1, timeoutMs: 1000 });
  assert.equal(tv.fail, 8);
  const fl = failLog(out, tv.fail);
  assert.equal(fl.names.length, 8);
  assert.equal(fl.invalid, false);
  for (const x of N8) assert.ok(fl.text.includes(x.name) && fl.text.includes(x.at), `이름/위치 누락: ${x.name}`);
  assert.match(fl.text, /^실패 이름 8개 \(요약 fail 8 \+ cancelled 0\)/);
});

test('T8 같은 위치+이름은 개수로 · 헤더 `✖ failing tests:` 는 이름 아님 · 기대 ≠ 이름 수면 INVALID', () => {
  const dup = fixture8([`test at ${N8[0].at}`, `✖ ${N8[0].name} (3ms)`].join('\n'));
  assert.equal(failLog(dup, 9).names.length, 8, '항목은 8 · 첫 항목 ×2');
  assert.equal(failLog(dup, 9).got, 9);
  assert.equal(failLog(dup, 9).invalid, false);
  assert.ok(!failLog(dup, 8).names.some((x) => /failing tests/.test(x.name)));
  const bad = failLog(fixture8(), 9);
  assert.equal(bad.invalid, true);
  assert.match(bad.text, /★INVALID: 요약 fail 9 \+ cancelled 0 = 9 ≠ 추출한 이름 8/);
});

test('T8b INVALID prints the raw ✖ lines even when no `test at` entry exists', () => {
  const out = ['✔ a (1ms)', '  ✖ hidden leaf (2ms)', '    Error: boom', 'ℹ fail 1'].join('\n');
  const fl = failLog(out, 1);
  assert.equal(fl.invalid, true);
  assert.match(fl.text, /\| {3}✖ hidden leaf/);
  assert.match(fl.text, /Error: boom/);
});

test('T8c TAP output (Node 20 on CI) — name and location come from `not ok`', () => {
  const out = ['not ok 2807 - H7 race', '  ---', '  duration_ms: 1.5', "  location: '/w/web/a.test.js:190:1'", '  ...', '# fail 1'].join('\n');
  const fl = failLog(out, 1);
  assert.equal(fl.invalid, false);
  assert.match(fl.text, /a\.test\.js:190:1 — H7 race/);
});

test('T9 실패 0 판은 불변 — failLog null · fail 0', () => {
  assert.equal(failLog(SUMMARY, 0), null);
  assert.equal(testsVerdict({ ok: true, out: SUMMARY, durationMs: 5, timeoutMs: 1000 }).fail, 0);
});

/* ── 0356 T3 qa 후속 — 실제 node --test v24 원문(fixture) ─────────────────────────────────
 *   손으로 만든 최상위 쌍은 cancelled · 부모 취소 · 루프 중복 · 하위 시험을 원리적으로 못 본다. */
const FX = (n) => readFileSync(join(ROOT, 'tools/measure/fixtures', `0356-node-test-${n}.fixture.txt`), 'utf8');
const verdictOf = (out) => testsVerdict({ ok: false, out, durationMs: 1, timeoutMs: 1000 });

test('T11 시간 넘김(cancelled) — 기대 = fail + cancelled · 이름 3/3 · INVALID 아님', () => {
  const out = FX('timeout'), tv = verdictOf(out);
  assert.equal(tv.fail, 2); assert.equal(tv.cancelled, 1);
  const fl = failLog(out, tv.fail, tv.cancelled);
  assert.equal(fl.got, 3); assert.equal(fl.invalid, false);
  assert.match(fl.text, /시간 넘김 R/);
});

test('T12 부모 취소로 끝난 시험((ms) 없음)도 이름 3/3 · suite 훅 실패는 요약이 안 세므로 INVALID 로 드러난다', () => {
  const out = FX('hook-cancel'), tv = verdictOf(out);
  const fl = failLog(out, tv.fail, tv.cancelled);
  assert.deepEqual(fl.names.map((x) => x.name), ['훅 뒤 시험1', '훅 뒤 시험2', '훅 실패 묶음']);
  assert.equal(fl.expected, 2, '요약 fail 0 + cancelled 2 — suite 훅 실패 자체는 어느 칸에도 안 센다');
  assert.equal(fl.invalid, true);
  assert.match(fl.text, /suite 훅/);
});

test('T13 같은 위치·이름 루프 — 접지 않고 ×3 으로 센다', () => {
  const out = FX('loop-dup'), tv = verdictOf(out);
  const fl = failLog(out, tv.fail, tv.cancelled);
  assert.equal(tv.fail, 3);
  assert.equal(fl.names.length, 1); assert.equal(fl.names[0].count, 3);
  assert.equal(fl.got, 3); assert.equal(fl.invalid, false);
  assert.match(fl.text, /반복 시험 ×3/);
});

test('T14 하위 시험(t.test) — 잎은 열 0 에 찍혀 전부 잡히고, 부모 집계 차이는 INVALID + 「안 보는 것」 문장으로 드러난다', () => {
  const out = FX('subtest'), tv = verdictOf(out);
  const fl = failLog(out, tv.fail, tv.cancelled);
  for (const leaf of ['자식 A2 실패', '자식 B1 실패', '손자 B2a 실패', '최상위 D 실패']) assert.ok(fl.names.some((x) => x.name === leaf), leaf);
  assert.equal(fl.invalid, true, '부모를 세는 요약 vs 잎만 찍는 목록 — 어긋남을 감추지 않는다');
  assert.match(fl.text, /안 보는 것: 하위 시험\(t\.test\)/);
});

test('T15 testsFailDetail — 이름이 상세 텍스트에 실제로 실린다 · 돌지 않은 판은 꼬리 폴백', () => {
  const out = FX('timeout'), tv = verdictOf(out);
  const d = testsFailDetail(out, tv);
  for (const n of ['최상위 실패 P', '최상위 실패 Q', '시간 넘김 R']) assert.ok(d.text.includes(n), n);
  assert.equal(d.invalid, false);
  const ov = testsVerdict({ ok: false, out: '겹침', durationMs: 1, timeoutMs: 1000, timedOut: true });
  assert.equal(ov.ran, false);
  assert.ok(!testsFailDetail(FX('timeout'), ov).text.startsWith('실패 이름'), 'TIMEOUT 판에 이름 요약을 붙이지 않는다');
});

test('T10 qa-gate 가 이름 로그 + 원문 파일을 실제로 쓴다', () => {
  const src = readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8');
  const count = (s) => src.split(s).length - 1;
  assert.equal(count('testsLog = testsFailDetail(r.out, tv).text;'), 1, '상세 로그 = 조립 함수 값 그대로(이름이 로그에 실린다)');
  assert.equal(count('"qa-gate-tests-last.txt"'), 1);
  assert.equal(count('testsLastFile({ ok: r.ok, tv, out: r.out, head })'), 1, '파일 내용 = 순수 함수 값(겹침·TIMEOUT 은 write:false)');
  assert.equal(count('if (lf.write) {'), 1);
  assert.equal(count('add(tv.status, "tests", tv.detail, testsLog);'), 1);
  assert.equal(count('add(tv.status, "tests", tv.detail, r.ok ? "" : tail(r.out));'), 0, '옛 tail 15 줄 로그가 남아 있다');
});

test('T16 0358 T7 — 초록 판 뒤 옛 빨강 원문이 남지 않는다 · 겹침/TIMEOUT 판은 직전 원문을 지우지 않는다', () => {
  // 모의 판 순서: 빨강 → 초록 → 빨강 → 겹침. 파일 = qa-gate 가 하는 그대로(write:true 일 때만 덮는다).
  let file = null;
  const apply = (r) => { const lf = testsLastFile({ ...r, head: 'abc1234', at: '2026-10-14T00:00:00.000Z' }); if (lf.write) file = lf.content; return lf; };
  const redOut = 'ℹ tests 5\nℹ pass 4\nℹ fail 1\nℹ skipped 0\nℹ todo 0\ntest at x.test.mjs:1:1\n✖ 옛 실패 (1ms)\n';
  apply({ ok: false, tv: verdictOf(redOut), out: redOut });
  assert.equal(file, redOut, '빨강 판 = 원문 그대로');
  const greenOut = SUMMARY + '\n';
  /* 초록 판의 축 판정은 같은 ok 로 낸다(qa-gate 그대로) — verdictOf 는 ok:false 라 초록 출력도 FAIL 로 판정해 모순 입력이 된다(T17 이 드러냄). */
  apply({ ok: true, tv: testsVerdict({ ok: true, out: greenOut, durationMs: 1, timeoutMs: 1000 }), out: greenOut });
  assert.ok(!file.includes('옛 실패'), '초록 판 뒤 옛 빨강 원문이 남았다');
  assert.match(file, /^# qa-gate tests: PASS \(이 판 = 초록/);
  assert.ok(file.includes('HEAD abc1234') && file.includes('2026-10-14T00:00:00.000Z'));
  // 겹침·TIMEOUT 판은 write:false — 파일을 건드리지 않는다.
  apply({ ok: false, tv: verdictOf(redOut), out: redOut });
  const before = file;
  const ov = testsVerdict({ ok: false, out: '겹침', durationMs: 1, timeoutMs: 1000, timedOut: true });
  assert.equal(apply({ ok: false, tv: ov, out: '겹침' }).write, false);
  assert.equal(file, before, '돌지 않은 판이 직전 진짜 실패 원문을 덮었다');
});

test('T17 0358 T7 qa F1 — 종료 0 인데 축 판정이 FAIL(0 개 실행)이면 파일 머리가 PASS 라고 말하지 않는다 · 원문을 같이 남긴다', () => {
  const zeroOut = 'ℹ tests 0\nℹ pass 0\nℹ fail 0\nℹ skipped 0\nℹ todo 0\n';
  const tv = verdictOf(zeroOut);
  assert.equal(tv.status, 'FAIL', '자기 시험 — 0 개 실행 판의 축 판정이 FAIL 이 아니다');
  const lf = testsLastFile({ ok: true, tv, out: zeroOut, head: 'abc1234', at: '2026-10-14T00:00:00.000Z' });
  assert.equal(lf.write, true);
  assert.ok(!/^# qa-gate tests: PASS/.test(lf.content), `축 FAIL 인데 머리가 PASS 다: ${lf.content.split('\n')[0]}`);
  assert.match(lf.content, /^# qa-gate tests: FAIL/);
  assert.ok(lf.content.includes('HEAD abc1234') && lf.content.includes(zeroOut), '머리(HEAD·시각) 뒤에 원문이 없다');
});

/* ── CI-1(0430 §4-3 행 2) — maxBuffer · ENOBUFS 라벨 ─────────────────────────────────────
 *   CI 에서 TAP 출력이 execSync 기본 1 MiB 를 넘어 자식이 ENOBUFS 로 죽고 「개수 미추출」FAIL 로 읽혔다(시험 실패 0).
 *   T18~T21 은 **진짜 자식 프로세스**로 잰다(오류 모양을 손으로 지어내지 않는다).
 *   ⚠️안 보는 것: 64 MiB 가 충분한가(시험 수가 늘면 다시 잰다) · 한도를 넘긴 판의 시험 결과(잘려서 모른다). */
const NODE_Q = `"${process.execPath}"`;
const fakeChild = (bytes) => `${NODE_Q} -e "process.stdout.write('x'.repeat(${bytes}) + '\\n# tests 7\\n# pass 7\\n# fail 0\\n# skipped 0\\n# todo 0\\n')"`;

test('T18 진짜 execSync — 한도 초과는 code ENOBUFS · 한도 안/일반 실패는 아니다(isMaxBufferError 5/5)', () => {
  let n = 0;
  const probe = (cmd, maxBuffer) => { try { execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer }); return null; } catch (e) { return e; } };
  const over = probe(fakeChild(300000), 100000);
  assert.ok(over, '한도를 넘겼는데 execSync 가 안 던졌다'); assert.equal(over.code, 'ENOBUFS', `실측 오류 모양: code=${over.code}`); n++;
  assert.equal(isMaxBufferError(over), true); n++;
  assert.equal(probe(fakeChild(300000), 1000000), null, '한도 안인데 던졌다'); n++;
  const plain = probe(`${NODE_Q} -e "process.exit(3)"`, 100000);
  assert.equal(isMaxBufferError(plain), false, '일반 실패(종료 3)를 버퍼 초과로 읽었다'); n++;
  assert.equal(isMaxBufferError(null) || isMaxBufferError(WIN_TIMEOUT), false);
  console.log(`# T18 커버리지 ${n + 1}/5`);
});

test('T19 ★ENOBUFS → 「출력 한도 초과 (판정 불가)」 · 「개수 미추출」과 갈린다 · 종료 코드만 보는 판과 구별(ok:false 만 주면 옛 라벨)', () => {
  const kinds = [];
  const e = (() => { try { execSync(fakeChild(300000), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 100000 }); } catch (x) { return x; } })();
  const out = `${e.stdout || ''}${e.stderr || ''}`;
  assert.ok(!/^# tests \d+/m.test(out), '잘린 출력에 요약이 남았다 — 시나리오가 재현을 못 한다'); kinds.push('요약 잘림');
  const withFlag = testsVerdict({ ok: false, bufferExceeded: isMaxBufferError(e), maxBuffer: 100000, out, durationMs: 5, timeoutMs: 1000 });
  assert.equal(withFlag.status, 'FAIL'); assert.equal(withFlag.bufferExceeded, true); assert.equal(withFlag.ran, false); assert.equal(withFlag.counted, false);
  assert.match(withFlag.detail, /출력 한도 초과 \(판정 불가\)/); assert.match(withFlag.detail, /100000 B/); assert.ok(!/개수 미추출/.test(withFlag.detail)); kinds.push('ENOBUFS 라벨');
  const exitOnly = testsVerdict({ ok: false, out, durationMs: 5, timeoutMs: 1000 });
  assert.match(exitOnly.detail, /개수 미추출/, '대조군 — 신호를 안 주면 옛 라벨이어야 한다'); assert.notEqual(exitOnly.detail, withFlag.detail); kinds.push('대조군(옛 라벨)');
  const to = testsVerdict({ ok: false, timedOut: true, bufferExceeded: true, out, durationMs: 5, timeoutMs: 1000 });
  assert.match(to.detail, /^TIMEOUT/, 'TIMEOUT 이 버퍼 초과보다 앞선다'); kinds.push('TIMEOUT 우선');
  assert.equal(testsFailDetail(out, withFlag).invalid, false); kinds.push('상세 폴백 INVALID 아님');
  console.log(`# T19 커버리지 ${kinds.length}/5 (${kinds.join(' · ')})`);
});

test('T20 한도 안(큰 출력)이면 개수가 나온다 — 1.2 MB 자식 · 기본 64 MiB 로 7/7 · 한도 주입 환경변수', () => {
  const out = execSync(fakeChild(1200000), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: testsMaxBuffer({}) });
  assert.ok(out.length > 1048576, `출력이 1 MiB 를 못 넘었다(${out.length})`);
  const tv = testsVerdict({ ok: true, out, durationMs: 5, timeoutMs: 1000 });
  assert.equal(tv.status, 'PASS'); assert.equal(tv.counted, true); assert.match(tv.detail, /^7\/7 pass/);
  assert.equal(testsMaxBuffer({}), DEFAULT_TESTS_MAX_BUFFER); assert.equal(DEFAULT_TESTS_MAX_BUFFER, 64 * 1024 * 1024);
  assert.equal(testsMaxBuffer({ [MAX_BUFFER_ENV]: '100000' }), 100000);
  for (const bad of ['0', '-5', '1.5', 'abc']) assert.throws(() => testsMaxBuffer({ [MAX_BUFFER_ENV]: bad }), /양의 정수/, `못 읽는 값 ${bad} 이 기본값으로 채워졌다`);
  console.log(`# T20 커버리지 출력 ${out.length} B · 한도 값 6/6`);
});

test('T21 qa-gate run() 이 maxBuffer 를 주고 ENOBUFS 를 가른다 — 옵션 누락 0(문자열 구조 잠금)', () => {
  const src = readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8');
  const count = (s) => src.split(s).length - 1;
  assert.equal(count('timeout, maxBuffer: testsMaxBuffer(process.env) });'), 1, 'run() 의 execSync 에 maxBuffer 가 없다');
  assert.equal(count('bufferExceeded: isMaxBufferError(e)'), 1, 'run() 이 ENOBUFS 를 안 가른다');
  assert.equal(count('bufferExceeded: r.bufferExceeded'), 1, 'tests 축이 신호를 판정에 안 넘긴다');
  const body = src.slice(src.indexOf('function run('), src.indexOf('const tail = '));
  assert.equal((body.match(/execSync\(/g) || []).length, 1, 'run() 안 execSync 호출이 하나가 아니다(다른 호출은 maxBuffer 를 못 받는다)');
});
