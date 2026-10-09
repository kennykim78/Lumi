/**
 * `0336 Kenny 결정 · A7/B4` — 전수(`npm test` → `tools/suite-run.mjs`)는 **ignored 파일을 돌지 않는다**.
 *
 * ★왜 — 인자 없는 `node --test` 의 기본 탐색(Node 24)은 `.gitignore` 를 **모른다**. 그래서 `_workspace` 에 남긴
 *   증거 사본(`_workspace/0336/qa-fix-a8rb2/old-runbook-test.mjs` · 지금은 `.txt`)이 전수에 끼어 **가짜 빨강 5개**
 *   (RB1~RB5)를 냈다. ⇒ 인자가 없으면 `git ls-files --cached --others --exclude-standard` 로 목록을 만들어 넘긴다.
 *
 * ★여기서 재는 것: 임시 git 저장소에서 **ignored 폴더의 `x-test.mjs` 가 실제로 안 도는가**(표식 파일로 본다 —
 *   목록을 베끼지 않는다) · 제외를 **세고 이름을 찍는가** · 인자가 있으면 그대로 넘기는가.
 * ⚠️안 보는 것: 진짜 저장소 전수(무겁다 · 커밋 본문) · 값 받는 플래그 표(`VALUE_FLAGS`)에 없는 플래그의 **분리형 값**(`splitArgs` 는 위치 인자로 읽는다 — 0340 L1 ⓑ 부터 `unknownFlagValueSuspects` 가 파일·글롭이 아닌 값을 먼저 걸러 던진다. 값이 우연히 실제 파일명/글롭 글자면 못 거른다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { spawnSync, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SUITE = join(ROOT, 'tools/suite-run.mjs');

/** 표식을 남기는 가짜 시험 — 돌았는지는 표식 파일로 본다. */
const marker = (name) => `import { writeFileSync } from 'node:fs';\nimport { test } from 'node:test';\ntest('${name}', () => { writeFileSync(${JSON.stringify(name + '.ran')}, ''); });\n`;

function fakeRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'lumi-suite-files-'));
  execFileSync('git', ['init', '-q'], { cwd: dir });
  writeFileSync(join(dir, '.gitignore'), 'ign/\n*.ran\n');
  mkdirSync(join(dir, 'ign'));
  writeFileSync(join(dir, 'ign', 'x-test.mjs'), marker('ignored'));   // ignored — 돌면 안 된다
  writeFileSync(join(dir, 'ok.test.mjs'), marker('tracked'));          // 미추적·비무시 — 돌아야 한다
  execFileSync('git', ['add', 'ok.test.mjs', '.gitignore'], { cwd: dir });
  writeFileSync(join(dir, 'new-test.mjs'), marker('untracked'));       // --others — 돌아야 한다
  return dir;
}

/* ★`NODE_TEST_CONTEXT` 를 지운다 — 바깥 `node --test` 가 물려준 그 값이 있으면 안쪽 `node --test` 가 **자식 모드**로
 *   돌아 시험을 안 돌린다(처음에 그 때문에 S1·S3 이 「안 돌았다」로 빨갰다 — 결함이 아니라 측정 환경). */
const childEnv = (cwd) => {
  const env = { ...process.env, LUMI_SUITE_LOCK_FILE: join(cwd, 'suite.lock') };
  delete env.NODE_TEST_CONTEXT;
  return env;
};
const runSuite = (cwd, args = []) => spawnSync(process.execPath, [SUITE, ...args], {
  cwd, encoding: 'utf8', timeout: 60000, env: childEnv(cwd),
});

test('S1 — ★인자 없음: ignored 폴더의 x-test.mjs 는 **돌지 않는다**(추적·미추적 비무시는 돈다)', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir);
    assert.equal(r.status, 0, `전수가 실패했다:\n${r.stdout}\n${r.stderr}`);
    assert.equal(existsSync(join(dir, 'tracked.ran')), true, '추적된 시험이 안 돌았다');
    assert.equal(existsSync(join(dir, 'untracked.ran')), true, '미추적(비무시) 시험이 안 돌았다');
    assert.equal(existsSync(join(dir, 'ignored.ran')), false, '★ignored 폴더의 x-test.mjs 가 돌았다(가짜 빨강의 근원)');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S2 — 제외한 ignored 매치를 **세고 이름을 찍는다**', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir);
    const out = r.stdout + r.stderr;
    assert.match(out, /제외한 ignored 매치 1개/, '★제외 개수가 안 찍혔다');
    assert.match(out, /ign\/x-test\.mjs/, '★제외한 이름이 안 찍혔다');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S3 — 위치 인자(파일)가 있으면 **그대로** 넘긴다(목록을 안 만든다)', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir, ['ok.test.mjs']);
    assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
    assert.equal(existsSync(join(dir, 'tracked.ran')), true);
    assert.equal(existsSync(join(dir, 'untracked.ran')), false, '인자로 준 파일만 돌아야 한다');
    assert.doesNotMatch(r.stdout + r.stderr, /제외한 ignored 매치/, '인자가 있는데 목록을 만들었다');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ★`0338 §3 T3-b` — 플래그만 와도 목록을 합친다. 옛 동작: 인자가 하나라도 있으면 그대로 넘겨 Node 기본 탐색이
 *   ignored 사본(`ign/x-test.mjs`)을 다시 돌렸다. `--test-name-pattern=.` 는 모든 이름에 걸리니 ignored 도 걸린다 → 합치지
 *   않으면 `ignored.ran` 이 생긴다(= 이 시험이 빨개지는 길). */
test('S5 — ★플래그만(=형): ignored 는 안 돌고, 실행 목록 개수·제외 이름이 찍힌다', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir, ['--test-name-pattern=.']);
    const out = r.stdout + r.stderr;
    assert.equal(r.status, 0, out);
    assert.equal(existsSync(join(dir, 'tracked.ran')), true);
    assert.equal(existsSync(join(dir, 'untracked.ran')), true);
    assert.equal(existsSync(join(dir, 'ignored.ran')), false, '★플래그만 줬더니 ignored 사본이 돌았다');
    assert.match(out, /실행 목록 2개/, '★실행 목록 개수가 안 찍혔다');
    assert.match(out, /제외한 ignored 매치 1개/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S5b — ★플래그만(분리형 값): `--test-name-pattern untracked` 의 값을 파일로 오독하지 않는다', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir, ['--test-name-pattern', 'untracked']);
    const out = r.stdout + r.stderr;
    assert.equal(r.status, 0, out);
    assert.equal(existsSync(join(dir, 'untracked.ran')), true);
    assert.equal(existsSync(join(dir, 'tracked.ran')), false, '이름 필터가 안 먹었다');
    assert.equal(existsSync(join(dir, 'ignored.ran')), false);
    assert.match(out, /실행 목록 2개/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S5c — 플래그 + 파일이 같이 오면 그 파일만(합치지 않는다)', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir, ['--test-name-pattern=.', 'ok.test.mjs']);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(existsSync(join(dir, 'tracked.ran')), true);
    assert.equal(existsSync(join(dir, 'untracked.ran')), false);
    assert.doesNotMatch(r.stdout + r.stderr, /제외한 ignored 매치/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S6 — splitArgs 이름 표(순수): 값 받는 플래그의 분리형 값은 위치 인자가 아니다', async () => {
  const { splitArgs } = await import('./_suite-files.mjs');
  const rows = [
    [[], [], []],
    [['--test-name-pattern=X'], ['--test-name-pattern=X'], []],
    [['--test-name-pattern', 'X'], ['--test-name-pattern', 'X'], []],
    [['--test-reporter', 'spec', '--test-only'], ['--test-reporter', 'spec', '--test-only'], []],
    [['--test-name-pattern', 'X', 'a.test.mjs'], ['--test-name-pattern', 'X'], ['a.test.mjs']],
    [['a.test.mjs', '--test-only'], ['--test-only'], ['a.test.mjs']],
    [['--', '--weird.test.mjs'], [], ['--weird.test.mjs']],
  ];
  for (const [inp, f, p] of rows) assert.deepEqual(splitArgs(inp), { flags: f, positional: p }, JSON.stringify(inp));
});

/* ★`0340 §3 L1 ⓑ` — 「모르면 터진다」: VALUE_FLAGS 밖 플래그 뒤에 파일도 글롭도 아닌 값이 오면, 그 값은 위치 인자(목록)가 아니라
 *   모르는 플래그의 값일 가능성이 크다 → 조용히 위치 인자로 읽어 ignored 사본을 다시 돌리지 않고 **던진다**(0338 qa-t3-b gap). */
test('S7 — ★모르는 값 플래그: 플래그 뒤 값이 파일·글롭이 아니면 후보로 잡는다(순수)', async () => {
  const mod = await import('./_suite-files.mjs');
  assert.equal(typeof mod.unknownFlagValueSuspects, 'function', 'unknownFlagValueSuspects 가 없다');
  const exists = (p) => p === 'a.test.mjs';
  const f = (args) => mod.unknownFlagValueSuspects(args, exists);
  assert.deepEqual(f(['--test-mystery', 'untracked']), [{ flag: '--test-mystery', value: 'untracked' }], '모르는 플래그 + 값');
  assert.deepEqual(f(['--test-mystery', 'a.test.mjs']), [], '뒤가 실제 파일이면 목록이다');
  assert.deepEqual(f(['--test-mystery', 'tools/*.test.mjs']), [], '글롭이면 목록이다');
  assert.deepEqual(f(['--test-mystery=x']), [], '= 형은 안전');
  assert.deepEqual(f(['--test-name-pattern', 'untracked']), [], '아는 값 플래그');
  assert.deepEqual(f(['--test-only']), [], '값 없는 플래그');
  assert.deepEqual(f(['--test-mystery', '--test-only']), [], '뒤가 플래그');
  assert.deepEqual(f(['--', '--test-mystery', 'zzz']), [], '-- 이후는 전부 위치 인자');
  assert.deepEqual(f(['--a', 'v1', '--b', 'v2']), [{ flag: '--a', value: 'v1' }, { flag: '--b', value: 'v2' }], '둘 다 센다');
});

test('S7b — ★모르는 값 플래그를 실제로 주면 던진다(종료 1 · 이름이 찍히고 · 시험은 안 돈다)', () => {
  const dir = fakeRepo();
  try {
    const r = runSuite(dir, ['--test-mystery', 'untracked']);
    const out = r.stdout + r.stderr;
    assert.equal(r.status, 1, `종료 코드 ${r.status}\n${out}`);
    assert.match(out, /모르는 값 플래그 후보 1개/);
    assert.match(out, /--test-mystery untracked/);
    assert.equal(existsSync(join(dir, 'tracked.ran')), false, '던졌는데 시험이 돌았다');
    assert.equal(existsSync(join(dir, 'ignored.ran')), false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S4 — 패턴은 Node 기본 탐색과 같다(순수 함수 · 이름 표)', async () => {
  const { isDefaultTestFile } = await import('./_suite-files.mjs');
  const yes = ['a.test.mjs', 'd/a.test.js', 'a.test.cjs', 'x-test.mjs', 'x_test.js', 'test-x.mjs', 'test.js', 'd/test/h.mjs', 'test/a/b.cjs'];
  const no = ['a.mjs', 'atest.mjs', 'x-test.txt', 'd/test.json', 'contest.mjs', 'node_modules/p/a.test.js', 'tests/e2e/run.mjs',
    '.claude/s/a.test.mjs', 'd/.h/b.test.mjs', '.d.test.mjs'];   // 점 경로 = Node 도 안 돈다
  assert.deepEqual(yes.filter((f) => !isDefaultTestFile(f)), [], '들어가야 할 것이 빠졌다');
  assert.deepEqual(no.filter((f) => isDefaultTestFile(f)), [], '빠져야 할 것이 들어갔다');
});
