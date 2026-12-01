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
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { stripStrings, stripComments } from '../strip-strings.mjs';
import { mismatches } from './0224-name-mismatch.mjs';
import { audit, loadBaseline, loadLocks, lockErrors, readDocuments } from '../copy-plain.mjs';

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
  assert.deepEqual(rows.map((row) => row.name), ['copy plain']);
  assert.ok(rows[0].detail.includes('미확인:'));
  return rows[0];
}

function materialize(name, mutate = () => {}, missingChecker = false) {
  const root = join(WORK, name);
  const f = structuredClone(FIXTURE);
  // 대상 파일 동시 삭제를 strict/위반 항목과 독립적으로 재현한다.
  f.documents['content/ko/target.json'] = { copy: '확인해요.' };
  f.baseline.files['content/ko/target.json'] = { '/copy': 'sentence' };
  const required = { version: 1, files: Object.keys(f.baseline.files), strict: structuredClone(f.baseline.strict) };
  const ceilings = { version: 1, violations: structuredClone(f.baseline.violations) };
  mutate(f);
  for (const [file, value] of Object.entries(f.documents)) {
    const p = join(root, file);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, JSON.stringify(value, null, 2) + '\n');
  }
  mkdirSync(join(root, 'tools'), { recursive: true });
  writeFileSync(join(root, 'tools/copy-plain.baseline.json'), JSON.stringify(f.baseline, null, 2) + '\n');
  mkdirSync(join(root, 'tools/measure/fixtures'), { recursive: true });
  for (const [name, data] of Object.entries({ required, ceilings })) {
    writeFileSync(join(root, `tools/measure/fixtures/0451-copy-plain-${name}.json`), JSON.stringify(data, null, 2) + '\n');
  }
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
    'tools/measure/fixtures/0451-copy-plain-required.json',
    'tools/measure/fixtures/0451-copy-plain-ceilings.json',
    'tools/measure/fixtures/0451-copy-plain-gate.json']) {
    assert.equal(readFileSync(join(ROOT, file)).includes(13), false, file);
  }
});

test('G8 r11 strict 비우기와 주소 축소는 독립 잠금으로 exit 1 / FAIL', () => {
  for (const mode of ['empty', 'narrow']) {
    const root = materialize('strict-' + mode, (f) => {
      f.documents['content/ko/example.json'].strict = '친구·동료와 이야기해요.';
      if (mode === 'empty') f.baseline.strict = [];
      else f.baseline.strict = [{ file: 'i18n/ko.json', keyPrefix: '/copy', exact: true }];
    });
    const row = actual(root, 1, 'FAIL');
    assert.ok(row.log.includes('필수 strict 누락'));
  }
});

test('G9 r11 같은 행 count 증가와 새 파일·키·규칙 허용 추가는 exit 1 / FAIL', () => {
  for (const mode of ['count', 'file', 'key', 'rule']) {
    const root = materialize('allowance-' + mode, (f) => {
      if (mode === 'count') {
        f.documents['content/ko/example.json'].copy = '친구·동료·가족과 이야기해요.';
        f.baseline.violations[0].count++;
      } else {
        const row = { ...f.baseline.violations[0] };
        if (mode === 'file') row.file = 'i18n/ko.json';
        if (mode === 'key') {
          row.key = '/other';
          f.baseline.files[row.file][row.key] = 'sentence';
          f.documents[row.file].other = '확인해요.';
        }
        if (mode === 'rule') row.rule = 'arrow';
        f.baseline.violations.push(row);
      }
    });
    assert.ok(actual(root, 1, 'FAIL').log.includes('허용 횟수 잠금 상한 초과'));
  }
});

test('G10 대상 파일과 기준선 목록 동시 삭제는 exit 1 / FAIL', () => {
  const root = materialize('target-removed', (f) => {
    delete f.documents['content/ko/target.json'];
    delete f.baseline.files['content/ko/target.json'];
  });
  assert.ok(actual(root, 1, 'FAIL').log.includes('필수 대상 파일 누락'));
});

test('G11 strict 추가·순서 변경과 허용 항목 감소는 PASS', () => {
  const root = materialize('monotonic', (f) => {
    f.baseline.strict.unshift({ file: 'i18n/ko.json', keyPrefix: '/copy', exact: true });
    f.baseline.violations = [];
    f.documents['content/ko/example.json'].copy = '확인해요.';
  });
  actual(root, 0, 'PASS');
});

test('G12 독립 잠금 손상·누락은 exit 2 / FAIL', () => {
  for (const name of ['required', 'ceilings']) {
    const root = materialize('lock-broken-' + name);
    writeFileSync(join(root, `tools/measure/fixtures/0451-copy-plain-${name}.json`), '{}\n');
    assert.ok(actual(root, 2, 'FAIL').log.includes('독립 잠금 형식 오류'));
    const absent = materialize('lock-missing-' + name);
    const path = join(absent, `tools/measure/fixtures/0451-copy-plain-${name}.json`);
    renameSync(path, path + '.missing');
    actual(absent, 2, 'FAIL');
  }
});

test('G13 실제 기준선: 각 필수 strict 삭제, report 1→2, 각 대상 파일 동시 삭제를 거부', () => {
  const baseline = loadBaseline(), locks = loadLocks(), documents = readDocuments();
  assert.equal(audit(documents, baseline, locks).ok, true);
  // 모든 필수 주소를 한 번씩 제거하되 문구 판정과 분리해 잠금 오류를 확인한다.
  for (const scope of locks.required.strict) {
    const changed = { ...baseline, strict: baseline.strict.filter((s) =>
      !(s.file === scope.file && s.keyPrefix === scope.keyPrefix && (s.exact === true) === (scope.exact === true))) };
    assert.ok(lockErrors(changed, locks).some((e) => e.error === '필수 strict 누락'), JSON.stringify(scope));
  }
  const increased = structuredClone(baseline);
  const row = increased.violations.find((v) => v.file === 'content/ko/_v2/report.json' && v.key === '/report.r_final.open' && v.rule === 'dot');
  assert.ok(row);
  row.count++;
  const changedDocs = structuredClone(documents);
  changedDocs.find((d) => d.file === row.file).value['report.r_final.open'] += '·';
  assert.ok(audit(changedDocs, increased, locks).errors.some((e) => e.error === '허용 횟수 잠금 상한 초과'));
  for (const file of locks.required.files) {
    const changed = structuredClone(baseline);
    delete changed.files[file];
    changed.strict = changed.strict.filter((s) => s.file !== file);
    changed.violations = changed.violations.filter((v) => v.file !== file);
    assert.ok(audit(documents.filter((d) => d.file !== file), changed, locks).errors.some((e) => e.file === file && e.error === '필수 대상 파일 누락'), file);
  }
});

test('G14 실제 허용 횟수 감소·행 순서 변경 통과, 빈 필수 잠금 거부', () => {
  const baseline = loadBaseline(), locks = loadLocks();
  const row = baseline.violations.find((v) => v.count > 1);
  assert.ok(row, '횟수 감소의 양성 대조가 필요하다');
  row.count--;
  baseline.violations.reverse();
  baseline.strict.reverse();
  assert.deepEqual(lockErrors(baseline, locks), []);
  for (const field of ['files', 'strict']) {
    const broken = structuredClone(locks);
    broken.required[field] = [];
    assert.throws(() => lockErrors(baseline, broken), /독립 잠금 형식 오류/);
  }
});
