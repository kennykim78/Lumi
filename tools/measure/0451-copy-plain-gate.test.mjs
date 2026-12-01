/**
 * copy plain 차단 축 잠금. 실행: node --test tools/measure/0451-copy-plain-gate.test.mjs
 * 원자료: stdout TAP + _workspace/0451-copy 아래 w5-axis- 접두 폴더의 사본/실행 JSON.
 * 보는 것: qa-gate의 표시된 실제 블록을 VM에서 실행, 실제 검사기 사본의 종료 코드와 축 판정.
 * 못 보는 것: 게이트 전체 실행/다른 축/화면/실제 문구 의미. 검사기와 제품 원본은 읽기만 한다.
 * 임시 사본은 _workspace/0451-copy 안에만 만들고 재검토 증거로 남긴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { stripStrings, stripComments } from '../strip-strings.mjs';
import { mismatches } from './0224-name-mismatch.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const GATE = '.claude/skills/lumi-qa/qa-gate.mjs';
const SOURCE = readFileSync(join(ROOT, GATE), 'utf8');
const CHECKER = readFileSync(join(ROOT, 'tools/copy-plain.mjs'));
const FIXTURE = JSON.parse(readFileSync(new URL('./fixtures/0451-copy-plain-gate.json', import.meta.url), 'utf8'));
const START = '// COPY_PLAIN_AXIS_BEGIN';
const END = '// COPY_PLAIN_AXIS_END';

function axisBlock(source) {
  assert.equal(source.split(START).length, 2, '시작 표시가 정확히 하나여야 한다');
  assert.equal(source.split(END).length, 2, '끝 표시가 정확히 하나여야 한다');
  const start = source.indexOf(START) + START.length;
  const end = source.indexOf(END);
  assert.ok(end > start, '축 구간이 뒤집혔다');
  return source.slice(start, end);
}
const BLOCK = axisBlock(SOURCE);
const BASE = join(ROOT, '_workspace/0451-copy');
mkdirSync(BASE, { recursive: true });
const WORK = mkdtempSync(join(BASE, 'w5-axis-'));
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
writeFileSync(join(WORK, 'source.json'), JSON.stringify({
  checkerSha256: sha256(CHECKER), gateSha256: sha256(SOURCE),
  observed: '표시된 실제 게이트 블록 + 실제 검사기 사본, 게이트 전체/화면 미확인',
}, null, 2) + '\n');

function runAxis(root, launch, fast = false) {
  const rows = [];
  runInNewContext(BLOCK, {
    ROOT: root, FAST: fast, process: { execPath: process.execPath }, join,
    spawnSync: launch,
    add: (status, name, detail, log) => rows.push({ status, name, detail, log }),
    tail: (s, n = 15) => s.trim().split(/\r?\n/).slice(-n).join('\n'),
  }, { timeout: 35000 });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'copy plain');
  assert.ok(rows[0].detail.includes('미확인:'));
  return rows[0];
}

function materialize(name, mutate = () => {}, missingChecker = false) {
  const root = join(WORK, name);
  const f = structuredClone(FIXTURE);
  mutate(f);
  for (const [file, value] of Object.entries(f.documents)) {
    const p = join(root, file);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
  }
  mkdirSync(join(root, 'tools'), { recursive: true });
  writeFileSync(join(root, 'tools/copy-plain.baseline.json'), JSON.stringify(f.baseline, null, 2) + '\n');
  if (!missingChecker) writeFileSync(join(root, 'tools/copy-plain.mjs'), CHECKER);
  return root;
}

function actual(root, expectedExit, expectedStatus, fast = false) {
  let child;
  const row = runAxis(root, (exe, args, options) => {
    assert.equal(exe, process.execPath);
    assert.deepEqual(Array.from(args), [join(root, 'tools/copy-plain.mjs')]);
    assert.equal(options.cwd, root);
    assert.equal(options.shell, undefined);
    assert.ok(options.timeout > 0 && options.timeout <= 30000);
    child = spawnSync(exe, Array.from(args), { ...options });
    return child;
  }, fast);
  assert.ok(child, '실제 검사기가 호출되지 않았다');
  writeFileSync(join(root, 'execution.json'), JSON.stringify({
    exit: child.status, signal: child.signal, error: child.error?.message,
    stdout: child.stdout, stderr: child.stderr, row,
  }, null, 2) + '\n');
  assert.equal(child.status, expectedExit, child.stderr);
  assert.equal(row.status, expectedStatus, JSON.stringify(row));
  return row;
}

test('G1 정상 사본은 PASS, fast에서도 같은 검사를 실행한다', () => {
  const root = materialize('clean');
  actual(root, 0, 'PASS');
  actual(root, 0, 'PASS', true);
  assert.equal(sha256(readFileSync(join(root, 'tools/copy-plain.mjs'))), sha256(CHECKER));
});

test('G2 기준선 초과 사본은 exit 1 / FAIL, 정상으로 복구하면 PASS', () => {
  const root = materialize('baseline-over', (f) => {
    f.documents['content/ko/example.json'].copy = '친구·동료·가족과 이야기해요.';
  });
  const row = actual(root, 1, 'FAIL');
  assert.ok(row.log.includes('"strict":false'));
  assert.ok(row.log.includes('"rule":"dot"'));
  assert.ok(row.log.includes('"count":2'));
  const restored = materialize('baseline-restored');
  actual(restored, 0, 'PASS');
});

test('G3 strict 위반은 기준선 허용 수 안이어도 exit 1 / FAIL', () => {
  const root = materialize('strict-over', (f) => {
    f.documents['content/ko/example.json'].strict = '친구·동료와 이야기해요.';
  });
  const row = actual(root, 1, 'FAIL', true);
  assert.ok(row.log.includes('"strict":true'));
  assert.ok(row.log.includes('"count":1'));
});

test('G4 손상 입력과 검사기 부재도 FAIL이며 SKIP하지 않는다', () => {
  const broken = materialize('broken-json');
  writeFileSync(join(broken, 'i18n/ko.json'), '{\n');
  const row = actual(broken, 2, 'FAIL');
  assert.ok(row.detail.includes('검사 불가'));
  assert.ok(row.log.includes('JSON 읽기/구조 해석 실패'));
  const missing = materialize('missing-checker', () => {}, true);
  actual(missing, 1, 'FAIL');
});

test('G5 판정은 종료 코드: 거짓 출력, 미종료, 실행 오류, 신호, 예외를 구분한다', () => {
  const outcomes = [
    { status: 0, stdout: 'FAIL', stderr: '', expected: 'PASS' },
    { status: 1, stdout: 'PASS', stderr: '', expected: 'FAIL' },
    { status: 2, stdout: 'PASS', stderr: '', expected: 'FAIL' },
    { status: 9, stdout: 'PASS', stderr: '', expected: 'FAIL' },
    { status: null, stdout: 'PASS', stderr: '', expected: 'FAIL' },
    { status: 0, signal: 'SIGTERM', expected: 'FAIL' },
    { status: 0, error: new Error('ENOENT'), expected: 'FAIL' },
    { status: null, error: new Error('ETIMEDOUT'), expected: 'FAIL' },
    { status: null, error: new Error('ENOBUFS'), expected: 'FAIL' },
  ];
  for (const result of outcomes) {
    const row = runAxis(ROOT, () => result);
    assert.equal(row.status, result.expected, JSON.stringify(result));
  }
  const thrown = runAxis(ROOT, () => { throw new Error('실행 불가'); });
  assert.equal(thrown.status, 'FAIL');
  assert.equal(thrown.log, '실행 불가');
});

test('G6 축 구간 누락/중복은 시험 실패, 실제 import와 최종 차단 배선 유지', () => {
  assert.throws(() => axisBlock(''));
  assert.throws(() => axisBlock(SOURCE + START));
  assert.throws(() => axisBlock(SOURCE + END));
  assert.throws(() => axisBlock(END + START));
  const code = stripComments(SOURCE);
  assert.ok(code.includes('import { execSync, spawnSync } from "node:child_process";'));
  assert.ok(code.includes('process.exit(counts.FAIL ? 1 : 0);'));
  assert.ok(!stripComments(BLOCK).includes('FAST'));
});

test('G7 이름 어긋남과 strip-strings 호환, 새 시험/고정 입력 LF', () => {
  for (const file of [GATE, 'tools/copy-plain.mjs', 'tools/check-inventory.mjs',
    'tools/measure/0451-copy-plain-gate.test.mjs']) {
    const src = readFileSync(join(ROOT, file), 'utf8');
    assert.deepEqual(mismatches(src, file), [], file);
    assert.equal(typeof stripStrings(src), 'string', file);
    assert.equal(stripComments(src, file).length, src.length, file);
  }
  for (const file of ['tools/measure/0451-copy-plain-gate.test.mjs',
    'tools/measure/fixtures/0451-copy-plain-gate.json']) {
    assert.equal(readFileSync(join(ROOT, file)).includes(13), false, file);
  }
});
