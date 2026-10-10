/**
 * `npm run report-check` 잠금 (0350 §3 R1) — 보고 커밋 **전**에 `bridge-round` · `0228-guard` 를 단독·직렬로 돌려 한 줄을 낸다.
 *
 * ★왜 있나: 보고 머리 결함이 세 번(0341 · 0345 · 0349) 났다. 칸(`커밋직후:`)은 커밋 **뒤**에 재므로 빨간 보고가 이미 커밋된다.
 * ★안 보는 것: 두 시험 밖의 보고 결함 · 시험 자체의 옳음. 요약 줄이 없는 하위 실행은 exit 2 (「모르면 터진다」).
 * ★러너 주입: 실제 `node --test` 를 안 돌리고도 종료 코드·출력 꼴을 잠근다. 실물 실행은 R1 뮤테이션 원자료가 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSummary, failNames, runReportCheck, TARGETS } from './report-check.mjs';

const OK = (n) => `✔ x (1ms)\nℹ tests ${n}\nℹ suites 0\nℹ pass ${n}\nℹ fail 0\nℹ cancelled 0\n`;
const BAD = [
  '✔ ok1 (1ms)', '✖ C7 두해시 (2ms)', '✖ C9 해시 (2ms)',
  'ℹ tests 29', 'ℹ pass 27', 'ℹ fail 2', '', '✖ failing tests:', '', '✖ C7 두해시 (2ms)', '  err', '✖ C9 해시 (2ms)',
].join('\n');

test('P1 parseSummary — tests/pass/fail 를 읽고, 요약 줄이 없으면 null (추측 금지)', () => {
  assert.deepEqual(parseSummary(OK(29)), { tests: 29, pass: 29, fail: 0 });
  assert.equal(parseSummary('아무것도 안 찍고 죽음'), null);
  assert.equal(parseSummary('ℹ tests 3\nℹ pass 3\n'), null, 'fail 줄이 없는 반쪽 요약도 null');
});

test('P2 failNames — 요약 앞 최상위 ✖ 줄만, 중복 없이, 개수 = fail 수', () => {
  const names = failNames(BAD);
  assert.deepEqual(names, ['C7 두해시', 'C9 해시']);
  assert.equal(names.length, parseSummary(BAD).fail);
  assert.deepEqual(failNames(OK(4)), []);
});

test('P3 TARGETS — 두 시험이 모두, 이 순서로 (가드 절반 삭제 변이가 여기서 운다)', () => {
  assert.deepEqual(TARGETS.map((t) => t.key), ['bridge', 'guard']);
  assert.match(TARGETS[0].file, /bridge-round\.test\.mjs$/);
  assert.match(TARGETS[1].file, /0228-guard\.test\.mjs$/);
});

test('P4 둘 다 초록이면 한 줄 · exit 0 · 두 시험 모두 실제로 호출됨', () => {
  const called = [];
  const r = runReportCheck({ run: (t) => { called.push(t.key); return { text: OK(t.key === 'bridge' ? 29 : 4), status: 0 }; } });
  assert.deepEqual(called, ['bridge', 'guard']);
  assert.equal(r.exit, 0);
  assert.equal(r.lines[0], 'report-check bridge 29/29 guard 4/4 exit 0');
  assert.equal(r.lines.length, 1);
});

test('P5 하나라도 빨강이면 exit 1 + 다음 줄에 실패 이름 (한쪽만 빨강이어도)', () => {
  const r = runReportCheck({ run: (t) => (t.key === 'bridge' ? { text: BAD, status: 1 } : { text: OK(4), status: 0 }) });
  assert.equal(r.exit, 1);
  assert.equal(r.lines[0], 'report-check bridge 27/29 guard 4/4 exit 1');
  assert.deepEqual(r.lines.slice(1), ['FAIL bridge C7 두해시', 'FAIL bridge C9 해시']);
  const g = runReportCheck({ run: (t) => (t.key === 'guard' ? { text: BAD, status: 1 } : { text: OK(29), status: 0 }) });
  assert.equal(g.exit, 1, '가드만 빨강이어도 1 — 한쪽을 안 보는 변이');
});

test('P6 요약 줄 없이 끝나면 exit 2 — 초록으로 둔갑하지 않는다', () => {
  const r = runReportCheck({ run: () => ({ text: '', status: 0 }) });
  assert.equal(r.exit, 2);
  assert.match(r.lines[0], /^report-check bridge \?\/\? guard \?\/\? exit 2$/);
});

test('P7 종료 코드가 0 이 아닌데 fail 0 이면(요약과 상태 불일치) exit 2', () => {
  const r = runReportCheck({ run: () => ({ text: OK(4), status: 1 }) });
  assert.equal(r.exit, 2);
});
