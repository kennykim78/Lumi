/**
 * `0336 §3 A7` 잠금 — 전수·qa-gate 겹침 막기(결정 10) · 정리/뮤테이션 판정 분리(결정 8) · 고정 이름 CLI 유일화(결정 9).
 * ⚠️못 보는 것: 실제 전수 두 개를 동시에 띄워 보지는 않는다(여기서는 주인을 이 프로세스로 둔 채 CLI 를 띄운다 · 실측은 커밋 본문).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync, mkdirSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tryAcquire, overlapMessage, OVERLAP_PHRASE, OVERLAP_EXIT, MAX_AGE_MS } from './_suite-lock.mjs';
import { uniqueWorktreePath, runInWorktree } from './_worktree-run.mjs';
import * as WR from './_worktree-run.mjs';   // F176 새 이름 — 없으면 링크 오류가 아니라 시험 이름으로 빨개지게 이름공간으로 받는다

const RETRY_MAX = WR.RETRY_MAX ?? 5;
const RETRY_DELAY_MS = WR.RETRY_DELAY_MS ?? 200;
import { testsVerdict } from './qa-tests-verdict.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = () => join(mkdtempSync(join(tmpdir(), 'lumi-lock-test-')), 'suite.lock');

test('L1 — 첫 판은 잡고, 산 주인이 있으면 둘째는 못 잡는다(겹침)', () => {
  const file = tmp();
  const a = tryAcquire({ file, kind: 'suite' });
  assert.equal(a.ok, true);
  const b = tryAcquire({ file, kind: 'qa-gate' });
  assert.equal(b.ok, false, '★산 주인이 있는데 둘째가 잡았다');
  assert.equal(b.holder.pid, process.pid);
  assert.match(overlapMessage(b.holder, file), new RegExp(OVERLAP_PHRASE));
  a.release();
  assert.equal(existsSync(file), false, '놓으면 파일이 없어야 한다');
  const c = tryAcquire({ file });
  assert.equal(c.ok, true, '놓은 뒤에는 잡힌다');
  c.release();
});

test('L2 — 묵은 잠금(주인 pid 죽음 · 나이 초과)은 빼앗는다', () => {
  const file = tmp();
  writeFileSync(file, JSON.stringify({ pid: 999999, kind: 'suite', startedAt: Date.now(), cwd: '/x' }));
  const dead = tryAcquire({ file, alive: () => false });
  assert.equal(dead.ok, true, '죽은 주인의 잠금을 못 빼앗았다');
  assert.equal(dead.tookStale.pid, 999999);
  dead.release();
  writeFileSync(file, JSON.stringify({ pid: process.pid, kind: 'suite', startedAt: Date.now() - MAX_AGE_MS - 1, cwd: '/x' }));
  const old = tryAcquire({ file, alive: () => true });
  assert.equal(old.ok, true, '나이 초과 잠금을 못 빼앗았다(pid 재사용 방어)');
  old.release();
  writeFileSync(file, 'not json');
  const junk = tryAcquire({ file });
  assert.equal(junk.ok, true, '깨진 잠금 파일은 묵은 것이다');
  junk.release();
});

test('L3 — 남의 잠금을 내가 지우지 않는다(release 는 내 pid 일 때만)', () => {
  const file = tmp();
  const a = tryAcquire({ file, pid: 111, alive: () => true });
  assert.equal(a.ok, true);
  writeFileSync(file, JSON.stringify({ pid: 222, kind: 'x', startedAt: Date.now(), cwd: '/' }));
  a.release();
  assert.equal(existsSync(file), true, '★남의 잠금을 지웠다');
  rmSync(file);
});

test('L4 — ★CLI: 산 주인이 있으면 suite-run 이 「겹침」을 찍고 75 로 멈춘다(node --test 는 안 뜬다)', () => {
  const file = tmp();
  const a = tryAcquire({ file, kind: 'qa-gate' });
  const r = spawnSync(process.execPath, [join(ROOT, 'tools/suite-run.mjs'), 'tools/_is-main.test.mjs'], {   // 인자 = 잠금이 새도 전수가 아니라 한 파일만 돈다(뮤테이션 사본 안전)
    cwd: ROOT,
    encoding: 'utf8', env: { ...process.env, LUMI_SUITE_LOCK_FILE: file }, timeout: 30000,
  });
  a.release();
  assert.equal(r.status, OVERLAP_EXIT);
  assert.match(r.stderr, new RegExp(OVERLAP_PHRASE));
  assert.doesNotMatch(r.stdout + r.stderr, /^[ℹ#]\s+tests\s+\d+/m, '★겹쳤는데 테스트가 돌았다');
});

test('L5 — qa-gate tests 축: 겹침으로 멈춘 판은 「개수 미추출」이 아니라 겹침으로 FAIL', () => {
  const v = testsVerdict({ ok: false, out: overlapMessage(null), durationMs: 5, timeoutMs: 1000 });
  assert.equal(v.status, 'FAIL');
  assert.match(v.detail, new RegExp(OVERLAP_PHRASE));
  assert.doesNotMatch(v.detail, /개수 미추출/);
});

test('L6 — npm test 가 잠금 문(suite-run)을 지난다 · qa-gate 도 npm test 를 부른다', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.test, 'node tools/suite-run.mjs');
  assert.match(readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8'), /run\("npm test --silent"/);
});

test('W1 — 사본 경로는 실행마다 유일하다', () => {
  const a = uniqueWorktreePath('lumi-x');
  const b = uniqueWorktreePath('lumi-x');
  assert.notEqual(a, b);
  assert.match(a, new RegExp(`^C:/tmp/lumi-x-${process.pid}-`));
});

const fakeGit = (calls, { removeFails = false } = {}) => (a) => {
  calls.push(a.join(' '));
  if (a[0] === 'worktree' && a[1] === 'remove' && removeFails) throw Object.assign(new Error('x'), { stderr: 'Permission denied' });
  if (a.includes('rev-parse')) return 'C:/fake/.git/worktrees/w\n';
  return '';
};

test('W2 — ★정리 실패는 뮤테이션 판정을 빨갛게 하지 않고(error null) 따로 나온다(cleanup.ok=false · 남은 이름)', () => {
  const calls = [];
  const r = runInWorktree('/r', () => 'mut-ok', {
    wt: 'C:/tmp/fake-wt', git: fakeGit(calls, { removeFails: true }),
    exists: () => true, listDir: () => ['ORIG_HEAD', 'logs'], makeWritable: () => {},
  });
  assert.equal(r.error, null, '★정리 실패가 뮤테이션 판정으로 새었다');
  assert.equal(r.value, 'mut-ok');
  assert.equal(r.cleanup.ok, false);
  assert.match(r.cleanup.detail, /ORIG_HEAD, logs/);
  assert.match(r.cleanup.detail, /Permission denied/);
});

test('W3 — 뮤테이션 쪽이 던지면 error 로 나오고 정리는 그래도 돈다(ok)', () => {
  const calls = [];
  let gone = false;
  const r = runInWorktree('/r', () => { throw new Error('mutation-wrong'); }, {
    wt: 'C:/tmp/fake-wt', git: (a) => { if (a[1] === 'remove') gone = true; return fakeGit(calls)(a); },
    exists: () => !gone, listDir: () => [], makeWritable: () => {},
  });
  assert.match(String(r.error), /mutation-wrong/);
  assert.equal(r.cleanup.ok, true);
  assert.equal(calls.filter((c) => /worktree add/.test(c)).length, 1);
  assert.equal(calls.filter((c) => /worktree remove/.test(c)).length, 1, '선제 remove 가 있으면 둘이다');
});

test('W4 — 고정 이름 CLI 둘: 고정 경로·선제 remove 가 없다(결정 9)', () => {
  for (const f of ['tools/measure/0228-cli-sweep.mjs', 'tools/measure/0232-gate-audit.mjs']) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    assert.doesNotMatch(src, /C:\/tmp\/lumi-sweep|C:\/tmp\/lumi-gate/, `${f}: 고정 이름이 남았다`);
    assert.doesNotMatch(src, /없으면 그만/, `${f}: 선제 remove(남의 사본을 지운다)가 남았다`);
    assert.match(src, /runInWorktree|uniqueWorktreePath/, `${f}: 유일 이름 도우미를 안 쓴다`);
  }
});

test('W5 — V4(0232-coverage)는 뮤테이션 판정과 정리 판정을 따로 단언한다', () => {
  const src = readFileSync(join(ROOT, 'tools/measure/0232-coverage.test.mjs'), 'utf8');
  assert.match(src, /runInWorktree/);
  assert.match(src, /cleanup\.ok/);
  assert.doesNotMatch(src, /assert\.ok\(leftAdmin === null/, '정리 실패가 아직 V4 를 빨갛게 한다');
});

/* ★F176(`0373` · OPEN-1 (176) · D176 `_workspace/0373/D176/00-summary.txt`) — git remove 가 관리 폴더를 못 지운 판.
 *   주입으로 세운다: 관리 폴더 = `/r/.git/worktrees/w`(root `/r` 바로 아래 · 안전 가드 안) · 사본 폴더는 git 이 지웠다 ·
 *   남은 이름 = D176 실물 꼴(ORIG_HEAD · logs · refs). `rSeq` = probeReadonly 가 차례로 돌려줄 R 디렉터리 개수
 *   (첫 값 = 실패 순간 rAtFail · 그다음 = 시도마다 지우기 직전) · `rmResults` = 시도마다 rm 결과(null = 성공 · 문자열 = 오류 코드). */
const F176_ADMIN = '/r/.git/worktrees/w';
function f176Env({ removeFails = true, rSeq = [], rmResults = [], mwThrows = false, admin = F176_ADMIN } = {}) {
  const log = [];
  let gone = false;
  const opts = {
    wt: 'C:/tmp/fake-wt',
    git: (a) => {
      log.push(`git ${a.join(' ')}`);
      if (a.includes('rev-parse')) return `${admin}\n`;
      if (a[0] === 'worktree' && a[1] === 'remove') {
        if (removeFails) throw Object.assign(new Error('x'), { stderr: `error: failed to delete '${admin}': Permission denied` });
        gone = true;
      }
      return '';
    },
    exists: (p) => (p === admin ? !gone : false),
    listDir: () => ['ORIG_HEAD', 'logs', 'refs'],
    makeWritable: () => { log.push('makeWritable'); if (mwThrows) throw Object.assign(new Error('mw boom'), { code: 'EPERM' }); },
    probeReadonly: () => { log.push('probe'); return rSeq.length ? rSeq.shift() : 0; },
    clearReadonly: (p) => { log.push(`clear ${p}`); return ''; },
    rm: (p) => {
      log.push(`rm ${p}`);
      const r = rmResults.length ? rmResults.shift() : 'EPERM';
      if (r) throw Object.assign(new Error(`${r}: fake`), { code: r });
      gone = true;
    },
    sleep: (ms) => log.push(`sleep ${ms}`),
  };
  return { log, opts };
}
const FALLBACK_CALL = /^(probe|clear |rm |sleep |git worktree prune)/;

test('W6 — ★F176 git remove 실패 + 관리 폴더 남음 + 대체 지우기 성공 → ok=true · 대체 경로는 숨기지 않는다', () => {
  const { log, opts } = f176Env({ rSeq: [3, 3], rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', opts);
  assert.equal(r.error, null);
  assert.equal(r.cleanup.ok, true, `★대체 지우기가 성공했는데 정리 실패로 남았다: ${r.cleanup.detail}`);
  assert.ok(log.includes(`clear ${F176_ADMIN}`) || log.some((l) => l.startsWith('clear ') && l.endsWith('w')), 'R 풀기(attrib)를 안 불렀다');
  assert.equal(log.filter((l) => l.startsWith('rm ')).length, 1, '첫 대체 지우기에서 끝나야 한다');
  assert.ok(log.includes('git worktree prune'), '끝에 git worktree prune 이 없다');
  assert.equal(r.cleanup.attempts.length, 1);
  assert.equal(r.cleanup.rAtFail, 3);
  assert.equal(r.cleanup.cause, 'R-reattach', 'makeWritable 이 던지지 않았는데 실패 순간 R 이 있다 = 다시 붙었다');
  assert.match(r.cleanup.detail, /대체 경로/, '★성공해도 대체 경로가 돌았다는 사실을 detail 에 찍어야 한다(조용한 초록 0)');
  assert.match(r.cleanup.detail, /cause=R-reattach/);
  assert.match(r.cleanup.detail, /rAtFail=3/);
});

test('W7 — ★F176 대조(a): 대체 수단도 전부 실패하면 여전히 ok=false · 이름이 남는다', () => {
  const { log, opts } = f176Env({ rSeq: [2, 2, 0, 0, 0, 0, 0, 0, 0, 0], rmResults: [] });   // rm = 전부 EPERM
  const r = runInWorktree('/r', () => 'mut-ok', opts);
  assert.equal(r.error, null);
  assert.equal(r.cleanup.ok, false, '★다 실패했는데 ok=true(조용한 초록)');
  assert.match(r.cleanup.detail, /ORIG_HEAD, logs, refs/);
  assert.match(r.cleanup.detail, /Permission denied/);
  assert.equal(r.cleanup.cause, 'unknown');
  assert.equal(log.filter((l) => l.startsWith('rm ')).length, 1 + RETRY_MAX, '시도 수 = 1(attrib 뒤) + RETRY_MAX');
  assert.equal(log.filter((l) => l.startsWith('sleep ')).length, RETRY_MAX);
  assert.ok(log.filter((l) => l.startsWith('sleep ')).every((l) => l === `sleep ${RETRY_DELAY_MS}`));
  assert.equal(r.cleanup.attempts.length, 1 + RETRY_MAX);
  assert.ok(r.cleanup.attempts.every((a) => a.code === 'EPERM' && typeof a.rBefore === 'number'), '시도마다 R 개수·오류 코드를 적어야 한다');
  assert.ok(log.includes('git worktree prune'));
});

test('W8 — ★F176 대조(b): 첫 remove 가 성공하면 대체 경로 호출 0 · cause=none', () => {
  const { log, opts } = f176Env({ removeFails: false });
  const r = runInWorktree('/r', () => 'mut-ok', opts);
  assert.equal(r.cleanup.ok, true);
  assert.deepEqual(log.filter((l) => FALLBACK_CALL.test(l)), [], '★remove 가 성공했는데 대체 경로를 불렀다');
  assert.equal(r.cleanup.cause, 'none');
  assert.deepEqual(r.cleanup.attempts, []);
  assert.equal(r.cleanup.rAtFail, null);
  assert.equal(r.cleanup.mwErr, null);
});

test('W9 — ★F176 makeWritable 이 던진 것은 mwErr 로 남는다(삼키지 않는다) · 그 판의 R 은 「안 풀렸다」 = cause R', () => {
  const { opts } = f176Env({ mwThrows: true, rSeq: [4, 4], rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', opts);
  assert.match(String(r.cleanup.mwErr), /mw boom/);
  assert.equal(r.cleanup.ok, true);
  assert.equal(r.cleanup.cause, 'R');
  assert.match(r.cleanup.detail, /mwErr=.*mw boom/);
});

test('W10 — ★F176 안전: 대체 지우기는 `<root>/.git/worktrees/` 바로 아래 정확한 경로만 · 밖이면 던지고 아무것도 안 지운다', () => {
  for (const bad of ['/r/.git/worktrees', '/r/.git/worktrees/a/b', '/r/.git/other/w', '/x/.git/worktrees/w', '/r/.git/worktrees/*', '/r/.git/worktrees/../w', '', null]) {
    assert.throws(() => WR.adminFallbackTarget('/r', bad), `가드가 ${bad} 를 통과시켰다`);
  }
  assert.ok(WR.adminFallbackTarget('/r', F176_ADMIN));
  const { log, opts } = f176Env({ admin: '/r/.git/elsewhere/w', rSeq: [3, 3], rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', opts);
  assert.equal(log.filter((l) => /^(rm|clear) /.test(l)).length, 0, '★가드 밖 경로를 지우려 했다');
  assert.equal(r.cleanup.ok, false);
  assert.equal(r.cleanup.cause, 'unknown');
  assert.match(r.cleanup.detail, /가드/);
});

test('W11 — ★F176 cause 는 기록에서 파생되는 순수 함수다(표)', () => {
  const at = (...xs) => xs.map(([rBefore, code]) => ({ rBefore, code }));
  const rows = [
    [{ ok: true, fallbackRan: false }, 'none'],
    [{ ok: false, fallbackRan: false }, 'unknown'],
    [{ ok: false, fallbackRan: true, refused: true, attempts: [] }, 'unknown'],
    [{ ok: true, fallbackRan: true, mwErr: 'EPERM x', rAtFail: 3, attempts: at([3, null]) }, 'R'],
    [{ ok: true, fallbackRan: true, mwErr: null, rAtFail: 3, attempts: at([3, null]) }, 'R-reattach'],
    [{ ok: true, fallbackRan: true, mwErr: null, rAtFail: 0, attempts: at([0, null]) }, 'handle'],
    [{ ok: true, fallbackRan: true, mwErr: null, rAtFail: 0, attempts: at([0, 'EPERM'], [2, null]) }, 'R-reattach'],
    [{ ok: true, fallbackRan: true, mwErr: null, rAtFail: 2, attempts: at([2, 'EBUSY'], [0, 'EBUSY'], [0, null]) }, 'handle'],
    [{ ok: false, fallbackRan: true, mwErr: null, rAtFail: 2, attempts: at([2, 'EPERM'], [1, 'EPERM']) }, 'unknown'],
    [{ ok: false, fallbackRan: true, mwErr: null, rAtFail: 2, attempts: at([2, null]) }, 'unknown'],   // 관리 폴더는 지웠어도 사본 폴더가 남음
  ];
  for (const [rec, want] of rows) assert.equal(WR.classifyCleanupCause(rec), want, JSON.stringify(rec));
  assert.deepEqual(WR.CLEANUP_CAUSES, ['none', 'R', 'R-reattach', 'handle', 'unknown']);
});

/* ★F177(`0375 §6-1` · OPEN-1 (177) a~c) — F176 꼬리. 가드가 문자열만 보던 것 · attrib 뒤 R 을 안 찍던 것 ·
 *   두 CLI 가 `!ok` 때만 말하던 것. 셋 다 주입으로 세운다(실 fs 는 W12b 의 임시 폴더만). */
test('W12 — ★F177(a) 관리 폴더 안(또는 자체)이 재분석 지점이면 대체 경로를 안 돈다 · ok=false · 이름이 남는다', () => {
  const { log, opts } = f176Env({ rSeq: [3, 3], rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', { ...opts, findReparse: () => ['logs'] });
  assert.equal(r.error, null);
  assert.equal(log.filter((l) => /^(rm|clear) /.test(l)).length, 0, '★정션이 있는데 attrib·지우기를 불렀다(밖의 R 을 푼다)');
  assert.equal(r.cleanup.ok, false, '★정션 때문에 안 지웠는데 ok=true');
  assert.equal(r.cleanup.cause, 'unknown');
  assert.match(r.cleanup.detail, /재분석 지점/);
  assert.match(r.cleanup.detail, /logs/);
});

test('W12b — ★F177(a) 실물 탐지기: 정션을 따라가지 않고 이름으로 낸다(안 · 자체 · 없음)', () => {
  const base = mkdtempSync(join(tmpdir(), 'lumi-f177-rp-'));
  try {
    const outside = join(base, 'outside');
    mkdirSync(join(outside, 'sub'), { recursive: true });
    const adm = join(base, 'adm');
    mkdirSync(join(adm, 'logs', 'refs'), { recursive: true });
    symlinkSync(outside, join(adm, 'logs', 'link'), 'junction');
    assert.deepEqual(WR.findReparsePoints(adm), ['logs/link'], '관리 폴더 안 정션을 못 찾았다');
    const adm2 = join(base, 'adm2');
    symlinkSync(outside, adm2, 'junction');
    assert.deepEqual(WR.findReparsePoints(adm2), ['.'], '관리 폴더 자체가 정션인데 못 찾았다');
    const clean = join(base, 'clean');
    mkdirSync(join(clean, 'a', 'b'), { recursive: true });
    assert.deepEqual(WR.findReparsePoints(clean), [], '정션 없는 폴더에서 무엇을 찾았다');
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
});

/* ★F177 후속(Codex 블로킹 · PM 확인) — 탐지기가 lstat/readdir 오류를 삼키면 「검사 불능」이 「재분석 지점 0」으로 보여
 *   대체 경로(attrib /S)가 그대로 돈다. 원칙 = 모르면 터진다: ENOENT(도중에 사라짐)만 건너뛰고 나머지는 던진다. fs 는 주입. */
const fsErr = (code) => Object.assign(new Error(`${code}: fake`), { code });
const fakeDirent = (name, kind) => ({ name, isSymbolicLink: () => kind === 'link', isDirectory: () => kind === 'dir' });
const fakeStat = (kind) => ({ isSymbolicLink: () => kind === 'link', isDirectory: () => kind === 'dir' });

test('W15 — ★F177 후속 탐지기: lstat EPERM · readdir EACCES 는 던지고 · ENOENT 만 건너뛴다', () => {
  assert.throws(() => WR.findReparsePoints('/x/adm', { lstat: () => { throw fsErr('EPERM'); } }), /EPERM/, '★lstat EPERM 을 삼켰다(검사 불능이 「0」으로 보인다)');
  assert.throws(() => WR.findReparsePoints('/x/adm', {
    lstat: () => fakeStat('dir'),
    readdir: (p) => { if (p.endsWith('logs')) throw fsErr('EACCES'); return [fakeDirent('logs', 'dir')]; },
  }), /EACCES/, '★readdir EACCES 를 삼켰다(그 아래 정션을 못 보고 지나간다)');
  // 대조 — ENOENT 는 「도중에 사라짐」이라 건너뛴다(자체 · 하위 둘 다)
  assert.deepEqual(WR.findReparsePoints('/x/adm', { lstat: () => { throw fsErr('ENOENT'); } }), []);
  assert.deepEqual(WR.findReparsePoints('/x/adm', {
    lstat: () => fakeStat('dir'),
    readdir: (p) => {
      if (p.endsWith('gone')) throw fsErr('ENOENT');
      if (p.endsWith('adm')) return [fakeDirent('gone', 'dir'), fakeDirent('j', 'link')];
      return [];
    },
  }), ['j'], 'ENOENT 하위는 건너뛰고 나머지는 그대로 낸다');
});

test('W16 — ★F177 후속 통합: 탐지기가 던지면 runInWorktree 는 attrib 0 · rm 0 · ok=false · cause=unknown 으로 거절한다', () => {
  const { log, opts } = f176Env({ rSeq: [3, 3], rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', {
    ...opts,
    findReparse: (p) => WR.findReparsePoints(p, { lstat: () => fakeStat('dir'), readdir: () => { throw fsErr('EACCES'); } }),
  });
  assert.equal(log.filter((l) => /^(rm|clear) /.test(l)).length, 0, '★검사 불능인데 attrib·지우기를 불렀다');
  assert.equal(r.cleanup.ok, false);
  assert.equal(r.cleanup.cause, 'unknown');
  assert.match(r.cleanup.detail, /탐지 실패/);
  assert.match(r.cleanup.detail, /EACCES/);
});

test('W17 — ★F177 후속 R 측정: stat·readdir 실패를 0/부분합으로 숨기지 않고 「측정 불능」으로 남긴다(ENOENT 제외)', () => {
  const errs = [];
  const n = WR.countReadonlyDirs('/x/adm', (e) => errs.push(e), {
    stat: (p) => {
      if (p.endsWith('gone')) throw fsErr('ENOENT');                       // 도중에 사라짐 = 건너뜀(측정 불능 아님)
      return { isDirectory: () => true, mode: p.endsWith('sub') ? 0o555 : 0o777 };
    },
    readdir: (p) => {
      if (p.endsWith('sub')) throw fsErr('EACCES');
      if (p.endsWith('adm')) return [fakeDirent('sub', 'dir'), fakeDirent('gone', 'dir')];
      return [];
    },
  });
  assert.equal(n, 1, 'sub 는 R 이다(본 만큼은 센다)');
  assert.equal(errs.length, 1, '★sub 아래를 못 읽었는데 측정 불능이 안 남았다');
  assert.match(errs[0], /EACCES/);
  // ★qa-F177 후속(M09b) — stat 자체가 EACCES(ENOENT 아님)면 그것도 측정 불능이다(0 으로 숨기지 않는다)
  const errs2 = [];
  const n2 = WR.countReadonlyDirs('/x/adm', (e) => errs2.push(e), {
    stat: (p) => { if (p.endsWith('locked')) throw fsErr('EACCES'); return { isDirectory: () => true, mode: 0o777 }; },
    readdir: (p) => (p.endsWith('adm') ? [fakeDirent('locked', 'dir')] : []),
  });
  assert.equal(n2, 0);
  assert.equal(errs2.length, 1, '★stat EACCES 를 0 으로 삼켰다(측정 불능이 안 남았다)');
  assert.match(errs2[0], /^stat .*EACCES/);
  // 통합: 측정 불능이 있으면 detail 에 찍힌다 — rAfterAttrib=0 을 「R 이 풀렸다」로 읽지 않게
  const { opts } = f176Env({ rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', { ...opts, probeReadonly: (d, onErr) => { if (onErr) onErr('EACCES: fake'); return 0; } });
  assert.match(r.cleanup.detail, /R 측정 불능/);
  assert.ok(Array.isArray(r.cleanup.probeErrs) && r.cleanup.probeErrs.length >= 1);
});

test('W13 — ★F177(b) 시도마다 attrib 뒤 R 개수(rAfterAttrib)를 적고 detail 에 찍는다', () => {
  const { log, opts } = f176Env({ rSeq: [3, 1], rmResults: [null] });
  const r = runInWorktree('/r', () => 'mut-ok', opts);
  assert.equal(r.cleanup.ok, true);
  assert.equal(r.cleanup.attempts.length, 1);
  // 순서: 실패 순간 R(probe) → attrib(clear) → attrib 뒤 R(probe) → 지우기(rm 정확히 관리 폴더) — 측정을 attrib 앞으로 옮기면 운다
  const seq = log.filter((l) => /^(probe|clear |rm )/.test(l));
  assert.deepEqual(seq.map((l) => l.split(' ')[0]), ['probe', 'clear', 'probe', 'rm'], '★측정·attrib·지우기 순서가 다르다');
  assert.equal(seq[3].slice(3), seq[1].slice(6), '★attrib 과 지우기 대상이 다르다');
  assert.ok(/[\\/]r[\\/]\.git[\\/]worktrees[\\/]w$/.test(seq[3].slice(3)), `★지우기 대상이 관리 폴더가 아니다: ${seq[3]}`);
  assert.equal(r.cleanup.attempts[0].rAfterAttrib, 1, '★attrib 뒤 R 개수가 기록에 없다');
  assert.match(r.cleanup.detail, /R3→attrib→R1→rm ok/);
  const { opts: o7 } = f176Env({ rSeq: [2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0], rmResults: [] });
  const r7 = runInWorktree('/r', () => 'mut-ok', o7);
  assert.equal(r7.cleanup.attempts.length, 1 + RETRY_MAX);
  assert.ok(r7.cleanup.attempts.every((a) => typeof a.rAfterAttrib === 'number'), '시도마다 rAfterAttrib 이 있어야 한다');
});

test('W14 — ★F177(c) 두 CLI 는 대체 경로가 돈 성공 판도 말한다(조건 !ok ∨ cause≠none)', async () => {
  /* ★qa-F177 후속 — 소스 정규식만으로는 「cleanupNotice 를 부르기만 하고 출력 조건을 되돌린」 꼴(M04c `if (notice && !r.cleanup.ok)` ·
   *   M04d `if (false && notice)`)이 살아남았다. ⇒ 두 CLI 의 **실제 정리-보고 경로**(sweepWithRunner · auditInWorktree)를
   *   가짜 runner · 가짜 write 로 불러 **출력이 실제로 나가는지** 행동으로 단언한다(worktree 를 만들지 않는다).
   * ⚠️안 잠그는 것: 출력 **바이트** · **기본 sink** · **메인 배선** — qa-0376 X1 · X2 생존. */
  const sweepMod = await import('./measure/0228-cli-sweep.mjs');
  const auditMod = await import('./measure/0232-gate-audit.mjs');
  const cases = [
    [{ ok: true, cause: 'none', detail: 'D-NONE' }, 0, null],
    [{ ok: true, cause: 'R-reattach', detail: 'D-SAVED' }, 1, /D-SAVED/],
    [{ ok: false, cause: 'unknown', detail: 'D-FAIL' }, 1, /정리 실패.*D-FAIL/],
  ];
  const callers = [
    ['0228-cli-sweep', (cleanup, write) => sweepMod.sweepWithRunner(undefined, { runner: () => ({ value: { rows: [], dirty: 0 }, error: null, cleanup }), write })],
    ['0232-gate-audit', (cleanup, write) => auditMod.auditInWorktree('qa-out', '', { runner: () => ({ value: { rows: [] }, error: null, cleanup }), write })],
  ];
  for (const [name, call] of callers) {
    for (const [cleanup, want, re] of cases) {
      const lines = [];
      call(cleanup, (s) => lines.push(String(s)));
      assert.equal(lines.length, want, `★${name}: cause=${cleanup.cause} ok=${cleanup.ok} 인데 출력 ${lines.length} 줄(기대 ${want})`);
      if (re) assert.match(lines[0], re, `★${name}: 출력에 detail 이 없다`);
      if (want) assert.match(lines[0], new RegExp(`\\[${name}\\]`), `★${name}: 출력에 자기 이름이 없다`);
    }
  }

  assert.equal(WR.cleanupNotice({ ok: true, cause: 'none', detail: '정리 완료' }), null, '평범한 성공은 조용해야 한다');
  const saved = WR.cleanupNotice({ ok: true, cause: 'R-reattach', detail: 'D-대체' });
  assert.ok(saved && saved.includes('D-대체'), '★대체 경로가 구한 판이 조용하다');
  const failed = WR.cleanupNotice({ ok: false, cause: 'unknown', detail: 'E-실패' });
  assert.ok(failed && failed.includes('E-실패') && failed.includes('정리 실패'));
  for (const f of ['tools/measure/0228-cli-sweep.mjs', 'tools/measure/0232-gate-audit.mjs']) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    assert.doesNotMatch(src, /if \(!(r|run)\.cleanup\.ok\)/, `${f}: 아직 !ok 때만 말한다`);
    assert.match(src, /cleanupNotice\((r|run)\.cleanup\)/, `${f}: cleanupNotice 를 안 쓴다`);
  }
});

/* ★F179(`0376 §4 S0` · OPEN-1 (179)) — S0 의 `makeWritable(admin)`(= writableTree · readdirSync 재귀 + chmodSync)은 F177 가드보다
 *   **먼저** 돈다 → 관리 폴더 자신이 정션이면 밖의 R 을 푼다(qa `C:\tmp\lumi-qaF177\raw-7-s0-junction-admin.txt` R/R/R → R/-/-).
 *   고침 = makeWritable 앞에 같은 탐지기(findReparse(admin)) · 이름이 있거나 던지면 makeWritable 0 + `s0Skip`(문장 · detail).
 *   ⛔`mwErr` 에 넣지 않는다 — mwErr 는 분류(classifyCleanupCause)의 입력이라 넣으면 분류 규칙이 바뀐다(0375 ⛔16 · 0376 ⛔22).
 *   fs 는 가짜(lstat · readdir 주입) — 실 정션 재연은 `_workspace/0376/F179/` 탐침. */
test('W18 — ★F179 S0: 관리 폴더 자체가 링크이거나 탐지가 던지면 makeWritable 을 안 돌고 s0Skip 에 이름을 남긴다(mwErr 아님)', () => {
  const mwCalls = (log) => log.filter((l) => l === 'makeWritable').length;
  // ① admin lstat = 링크(가짜 fs) → 탐지기가 ['.'] → makeWritable 0
  const a = f176Env({ removeFails: false });
  const ra = runInWorktree('/r', () => 'mut-ok', { ...a.opts, findReparse: (p) => WR.findReparsePoints(p, { lstat: () => fakeStat('link') }) });
  assert.equal(mwCalls(a.log), 0, '★관리 폴더가 링크인데 makeWritable 을 불렀다(밖의 R 을 푼다)');
  assert.equal(typeof ra.cleanup.s0Skip, 'string', '★s0Skip 칸이 없다');
  assert.match(ra.cleanup.s0Skip, /재분석 지점/);
  assert.match(ra.cleanup.s0Skip, /\./, 's0Skip 에 이름(.)이 없다');
  assert.match(ra.cleanup.detail, /S0 건너뜀/, '★s0Skip 이 detail 에 안 찍혔다(조용한 건너뜀)');
  assert.equal(ra.cleanup.mwErr, null, '⛔s0Skip 을 mwErr 에 넣었다(분류 입력이 바뀐다)');
  // ② 탐지가 던짐(lstat EPERM) → makeWritable 0 · s0Skip = 탐지 실패
  const b = f176Env({ removeFails: false });
  const rb = runInWorktree('/r', () => 'mut-ok', { ...b.opts, findReparse: (p) => WR.findReparsePoints(p, { lstat: () => { throw fsErr('EPERM'); } }) });
  assert.equal(mwCalls(b.log), 0, '★탐지가 던졌는데 makeWritable 을 불렀다(모르면 멈춘다)');
  assert.match(String(rb.cleanup.s0Skip), /탐지 실패.*EPERM/);
  assert.equal(rb.cleanup.mwErr, null);
  // ③ 대조 — 빈 배열이면 지금 그대로(makeWritable 1 · s0Skip null · detail 에 S0 문구 없음)
  const c = f176Env({ removeFails: false });
  const rc = runInWorktree('/r', () => 'mut-ok', { ...c.opts, findReparse: () => [] });
  assert.equal(mwCalls(c.log), 1, '탐지가 비었는데 makeWritable 을 안 불렀다');
  assert.equal(rc.cleanup.s0Skip, null);
  assert.doesNotMatch(rc.cleanup.detail, /S0 건너뜀/);
  assert.equal(rc.cleanup.cause, 'none');
});
