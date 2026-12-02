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
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, rmSync, readFileSync } from 'node:fs';
import { spawnSync, execFileSync, spawn } from 'node:child_process';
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

test('S12a — 자동 목록은 동시 수를 붙인다: 최대 3 · Node 기본값 이하 · 하한 1(순수)', async () => {
  const { autoConcurrencyFlag } = await import('./_suite-files.mjs');
  for (const [cores, want] of [[1, 1], [2, 1], [3, 2], [4, 3], [8, 3]]) {
    for (const args of [[], ['--test-only'], ['--test-name-pattern', 'X']]) {
      assert.equal(autoConcurrencyFlag(args, cores, {}), `--test-concurrency=${want}`);
    }
  }
});

test('S12a2 — LUMI_SUITE_CONCURRENCY 는 상한을 바꾸고(코어-1 이 천장) 못 읽는 값은 던진다(순수)', async () => {
  const { autoConcurrencyFlag } = await import('./_suite-files.mjs');
  assert.equal(autoConcurrencyFlag([], 8, { LUMI_SUITE_CONCURRENCY: '2' }), '--test-concurrency=2');
  assert.equal(autoConcurrencyFlag([], 8, { LUMI_SUITE_CONCURRENCY: '1' }), '--test-concurrency=1');
  assert.equal(autoConcurrencyFlag([], 3, { LUMI_SUITE_CONCURRENCY: '7' }), '--test-concurrency=2');
  assert.equal(autoConcurrencyFlag([], 8, { LUMI_SUITE_CONCURRENCY: '' }), '--test-concurrency=3');
  assert.equal(autoConcurrencyFlag([], 8, {}), '--test-concurrency=3');
  assert.equal(autoConcurrencyFlag(['--test-concurrency=5'], 8, { LUMI_SUITE_CONCURRENCY: '2' }), null, '명시한 값이 환경보다 앞선다');
  for (const bad of ['0', '-1', '1.5', 'abc']) {
    assert.throws(() => autoConcurrencyFlag([], 8, { LUMI_SUITE_CONCURRENCY: bad }), /양의 정수/, bad);
  }
});

test('S12b — 사용자 동시 수는 =형·분리형 모두 그대로(순수)', async () => {
  const { autoConcurrencyFlag, splitArgs, VALUE_FLAGS } = await import('./_suite-files.mjs');
  assert.ok(VALUE_FLAGS.has('--test-concurrency'));
  for (const args of [['--test-concurrency=5'], ['--test-concurrency', '5'], ['--test-only', '--test-concurrency', '5']]) {
    assert.deepEqual(splitArgs(args), { flags: args, positional: [] });
    assert.equal(autoConcurrencyFlag(args, 8), null);
  }
  assert.equal(autoConcurrencyFlag(['--test-name-pattern', '--test-concurrency=5'], 8, {}), '--test-concurrency=3','다른 플래그의 값을 사용자 동시 수로 오독했다');
});

test('S12c — 위치 인자가 있으면 동시 수를 붙이지 않는다(순수)', async () => {
  const { autoConcurrencyFlag } = await import('./_suite-files.mjs');
  for (const args of [['a.test.mjs'], ['--test-only', 'tools/*.test.mjs'], ['--', '--weird.test.mjs'], ['--test-concurrency', '5', 'a.test.mjs']]) {
    assert.equal(autoConcurrencyFlag(args, 8), null, JSON.stringify(args));
  }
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

/* ★`0346 §3 T1` — 고아 방지. 0344 G″ 에서 전수를 띄운 래퍼(파이프의 읽는 쪽)가 600 s 한도에 죽었는데,
 *   `suite-run` 은 `stdio:'inherit'` 라 그걸 모르고 잠금을 3 시간 쥔 채 일곱 프로세스가 유휴로 남았다.
 *   바로 위 부모 `cmd.exe` 는 **살아 있었다** → 「바로 위 부모가 죽었나」만 보면 못 잡는다.
 * ★여기서 재는 꼴: 시험 → 래퍼(gp · 파이프를 읽음 · 죽인다) → 중간(mid · cmd.exe 역할 · **끝까지 살려 둔다**) → suite-run
 *   → node --test → 잠자는 fixture 시험. gp 를 PID 로 죽이고 30 s 안에 잠금 파일 0 · suite-run·러너·fixture PID 0 을 본다.
 *   그리고 그 순간 mid 는 **살아 있어야** 한다(바로 위 부모 생존 꼴을 시험이 든다).
 * ★gp → mid 는 `detached: true` 다 — 윈도우의 Node(libuv)는 자식을 「부모가 닫히면 같이 죽는」 작업 객체에 넣는다.
 *   그 꼴이면 gp 를 죽이는 순간 아래가 전부 강제 종료돼 잠금만 남는다(첫 HEAD 판이 그랬다 · `_workspace/0346/T1/red-at-head-nodetach.txt`).
 *   0344 G″ 의 고아 일곱은 살아 남았다 → 래퍼 아래가 그 작업 객체 밖이었다. 그 꼴을 재려고 떼어 낸다.
 * ⚠️안 보는 것: 다시 읽기 창 안에서 죽은 조상(아래 0356 T2 주석) · posix 의 나무 끝내기(이 기계는 윈도우) · 재사용된 PID. */
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const waitFor = async (pred, ms) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (pred()) return true; await new Promise((r) => setTimeout(r, 250)); }
  return pred();
};

/* ★`0356 T2` — S8 은 gp 를 죽이기 **전에** 감시가 자리 잡기를 기다린다(suite-run stderr 의 `ℹ 고아 감시: 조상 N개` · `넓힘` · `★★ 끝내 좁음`).
 *   첫 표 읽기가 실패하면 감시는 잠시 부모 하나로 좁았다가 비동기 다시 읽기로 넓힌다 — 그 창 안에서 죽은 조상은 표에 없어
 *   사슬에 못 든다(도구의 안 보는 것 · `_proc-tree.mjs` 머리). 실제 고아(0344 G″)는 래퍼가 600 s 한도에 죽은 꼴이라 창 밖이다.
 *   ⇒ 자리 잡기 대기는 30 s 정리 판정과 **따로** 센다(정리 30 s 는 그대로). 끝내 좁음이면 그 줄을 들고 빨강.
 * ★gp 가 mid 의 stderr 를 버리지 않고 파일로 남긴다 — 빨강이면 `고아 감시` 줄이 단언 메시지에 붙는다(다음 빨강이 원인을 들고 온다).
 * ★S8n = 시험 손잡이 `LUMI_PROC_TABLE_TIMEOUT_MS=1` 로 첫 읽기를 결정론으로 실패시킨 판 — 다시 읽기가 없으면 「넷 다 살아 있음」으로 운다. */
const { REREAD } = await import('./_proc-tree.mjs');
/* 자리 잡기 대기 = 첫 동기 읽기 한도(15 s) + 다시 읽기 최악(횟수 × (한도 + 간격)) + 여유 30 s — 이 안에 넓힘도 ★도 없으면 도구가 멈춘 것이다. */
const WATCH_SETTLE_MS = 15000 + REREAD.tries * (REREAD.timeoutMs + REREAD.gapMs) + 30000;
const watchLines = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '').split(/\r?\n/).filter((l) => l.includes('고아 감시') || l.includes('조상 표'));
const WATCH_SETTLED = /ℹ 고아 감시: (조상 \d+개|넓힘)|★★ 고아 감시: 끝내 좁음/;

test('S8 — ★래퍼(조부모)가 죽으면 바로 위 부모가 살아 있어도 30 s 안에 잠금 0 · 자식 PID 0', () => orphanCase({}));
test('S8n — ★첫 표 읽기 실패(손잡이)여도 다시 읽어 넓히고, 래퍼가 죽으면 30 s 안에 잠금 0 · 자식 PID 0', () => orphanCase({ LUMI_PROC_TABLE_TIMEOUT_MS: '1' }));

async function orphanCase(extraEnv) {
  const dir = mkdtempSync(join(tmpdir(), 'lumi-suite-orphan-'));
  const lock = join(dir, 'suite.lock');
  const pidsFile = join(dir, 'pids.json');
  const errFile = join(dir, 'suite-stderr.txt');
  const recorded = [];
  writeFileSync(join(dir, 'sleep.test.mjs'),
    `import { writeFileSync } from 'node:fs';\nimport { test } from 'node:test';\n`
    + `test('sleeps', async () => { writeFileSync(${JSON.stringify(pidsFile)}, JSON.stringify({ worker: process.pid, runner: process.ppid })); await new Promise((r) => setTimeout(r, 120000)); });\n`);
  writeFileSync(join(dir, 'mid.mjs'),
    `import { spawn } from 'node:child_process';\nimport { writeFileSync } from 'node:fs';\n`
    + `writeFileSync(${JSON.stringify(join(dir, 'mid.pid'))}, String(process.pid));\n`
    + `const c = spawn(process.execPath, [${JSON.stringify(SUITE)}, 'sleep.test.mjs'], { stdio: 'inherit', cwd: ${JSON.stringify(dir)} });\n`
    + `writeFileSync(${JSON.stringify(join(dir, 'suite.pid'))}, String(c.pid));\n`
    + `setInterval(() => {}, 1000);\n`);   // cmd.exe 처럼 — 자식이 끝나도 스스로는 안 죽는다(시험이 끝에 치운다)
  writeFileSync(join(dir, 'gp.mjs'),
    `import { spawn } from 'node:child_process';\nimport { appendFileSync } from 'node:fs';\n`
    + `const m = spawn(process.execPath, [${JSON.stringify(join(dir, 'mid.mjs'))}], { stdio: ['ignore', 'pipe', 'pipe'], cwd: ${JSON.stringify(dir)}, detached: true, windowsHide: true });\n`
    + `m.stdout.on('data', () => {}); m.stderr.on('data', (d) => appendFileSync(${JSON.stringify(errFile)}, d));\n`
    + `setInterval(() => {}, 1000);\n`);
  const env = { ...childEnv(dir), ...extraEnv };
  const gp = spawn(process.execPath, [join(dir, 'gp.mjs')], { stdio: 'ignore', cwd: dir, env });
  recorded.push(gp.pid);
  const why = () => `\n  고아 감시 줄:\n    ${watchLines(errFile).join('\n    ') || '(없음)'}`;
  try {
    const started = await waitFor(() => existsSync(pidsFile) && existsSync(lock), 30000);
    assert.equal(started, true, `fixture 시험이 안 떴다(측정 환경)${why()}`);
    const { worker, runner } = JSON.parse(readFileSync(pidsFile, 'utf8'));
    const mid = Number(readFileSync(join(dir, 'mid.pid'), 'utf8'));
    const suite = Number(readFileSync(join(dir, 'suite.pid'), 'utf8'));
    recorded.push(mid, suite, runner, worker);
    assert.equal(JSON.parse(readFileSync(lock, 'utf8')).pid, suite, '잠금 주인이 suite-run 이 아니다');
    const settled = await waitFor(() => watchLines(errFile).some((l) => WATCH_SETTLED.test(l)), WATCH_SETTLE_MS);
    assert.equal(settled, true, `★고아 감시가 ${WATCH_SETTLE_MS} ms 안에 자리 잡지 않았다(좁은 채 멈춤)${why()}`);
    assert.equal(watchLines(errFile).some((l) => l.includes('끝내 좁음')), false, `★고아 감시가 끝내 좁다${why()}`);
    process.kill(gp.pid);   // 래퍼를 PID 로 죽인다 — 이 시험이 띄운 프로세스만
    const cleaned = await waitFor(() => !existsSync(lock) && ![suite, runner, worker].some(alive), 30000);
    const left = { lock: existsSync(lock), suite: alive(suite), runner: alive(runner), worker: alive(worker) };
    assert.equal(cleaned, true, `★30 s 안에 안 치워졌다: ${JSON.stringify(left)}${why()}`);
    assert.equal(alive(mid), true, '★바로 위 부모(mid)가 먼저 죽었다 — 이 시험은 「부모 생존 꼴」을 못 들었다');
  } finally {
    for (const pid of recorded.reverse()) { try { process.kill(pid); } catch { /* 이미 없다 */ } }
    await waitFor(() => !recorded.some(alive), 10000);
    /* 치우기 실패가 위의 단언을 덮지 않게 — 첫 HEAD 판에서 EPERM(cwd 핸들)이 빨강의 이유를 가렸다. */
    let rmErr = null;
    await waitFor(() => { try { rmSync(dir, { recursive: true, force: true }); rmErr = null; return true; } catch (e) { rmErr = e; return false; } }, 15000);
    if (rmErr) console.error(`ℹ 임시 폴더를 못 지웠다(${rmErr.code}): ${dir}`);
  }
}

test('S10 — 조상 사슬(순수 · 이름 표): 재사용 PID(부모가 더 늦게 태어남) · 시스템 · 표에 없음 · 순환에서 멈춘다', async () => {
  const { parseProcTable, ancestorChain } = await import('./_proc-tree.mjs');
  const { table, bad } = parseProcTable('10 4 1\r\n20 10 2\r\n30 20 3\r\n40 30 4\r\nxx\r\n50 99 5\r\n60 70 1\r\n70 60 9\r\n80 90 8\r\n90 80 7\r\n');
  assert.equal(bad, 1, '못 읽은 줄을 세지 않았다');
  assert.deepEqual(ancestorChain(table, 40), [30, 20, 10], '보통 사슬 — 시스템(4)에서 멈춘다');
  assert.deepEqual(ancestorChain(table, 50), [], '표에 없는 부모');
  assert.deepEqual(ancestorChain(table, 60), [], '★재사용 PID — 부모(70)가 자식보다 늦게 태어났다');
  assert.deepEqual(ancestorChain(table, 80), [90], '순환 — 90 의 부모 80 은 이미 봤다');
  assert.deepEqual(ancestorChain(table, 40, 2), [30, 20], 'maxDepth');
});

test('S11 — 다시 읽기 결과 판정(순수): 사슬 0 = none · 사슬이 [ppid] 하나 = parentOnly(넓힌 것 0 — 0356 T2 qa GAP-1) · 그 밖 = wide', async () => {
  const mod = await import('./_proc-tree.mjs');
  assert.equal(typeof mod.widenOutcome, 'function', 'widenOutcome 이 없다');
  const { widenOutcome } = mod;
  assert.equal(widenOutcome([], 100), 'none');
  assert.equal(widenOutcome([100], 100), 'parentOnly', '부모 하나뿐인 사슬을 넓힘으로 셌다(좁은 판이 넓은 판처럼 찍힌다)');
  assert.equal(widenOutcome([100, 50], 100), 'wide');
  assert.equal(widenOutcome([200], 100), 'wide', '부모가 아닌 조상 하나는 넓힘이다(첫 판이 지키던 것과 다르다)');
  /* 출력 줄 · 넓힐지 = 순수 rereadReport(값으로 잠근다 · qa 조건 — 분기를 suite-run 에 두면 분기 삭제가 안 걸렸다). */
  const { rereadReport } = mod;
  const none = rereadReport([], 100, 1, 9);
  const parentOnly = rereadReport([100], 100, 2, 9);
  const wide = rereadReport([100, 50], 100, 1, 9);
  assert.deepEqual([none.widen, parentOnly.widen, wide.widen], [false, false, true], '넓힘 여부가 틀렸다(부모 하나뿐을 넓혔다?)');
  for (const r of [none, parentOnly]) {
    assert.ok(r.line.startsWith('★★ 고아 감시: 끝내 좁음'), `좁은 판이 ★★ 가 아니다: ${r.line}`);
    assert.ok(WATCH_SETTLED.test(r.line), `S8 의 자리 잡음 정규식이 이 줄을 못 읽는다: ${r.line}`);
  }
  assert.match(parentOnly.line, /부모 100 하나뿐/);
  assert.ok(wide.line.startsWith('ℹ 고아 감시: 넓힘') && wide.line.includes('조상 2개(100 50)') && WATCH_SETTLED.test(wide.line));
  /* 배선 — suite-run 은 그 줄을 찍고 widen 일 때만 사슬을 바꾼다(다른 길 0). */
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'suite-run.mjs'), 'utf8');
  assert.match(src, /const rep = rereadReport\(chain, process\.ppid, attempt, ms\);\s*console\.error\(rep\.line\);\s*if \(rep\.widen\) ancestors = chain;/, 'suite-run 이 rereadReport 결과대로만 찍고 넓히지 않는다');
  assert.equal(src.indexOf('ancestors = chain'), src.lastIndexOf('ancestors = chain'), 'suite-run 에 rereadReport 를 거치지 않는 넓힘 길이 있다(위 정규식이 하나는 보장한다 · 둘째가 있으면 운다)');
});

test('S9 — 정상 끝 경로: 실패한 시험의 종료 코드를 그대로 넘기고 잠금을 푼다', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lumi-suite-exit-'));
  try {
    writeFileSync(join(dir, 'bad.test.mjs'), `import { test } from 'node:test';\ntest('bad', () => { throw new Error('x'); });\n`);
    const r = runSuite(dir, ['bad.test.mjs']);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(existsSync(join(dir, 'suite.lock')), false, '잠금이 남았다');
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
