/**
 * `0336 §3 A7` 잠금 — 전수·qa-gate 겹침 막기(결정 10) · 정리/뮤테이션 판정 분리(결정 8) · 고정 이름 CLI 유일화(결정 9).
 * ⚠️못 보는 것: 실제 전수 두 개를 동시에 띄워 보지는 않는다(여기서는 주인을 이 프로세스로 둔 채 CLI 를 띄운다 · 실측은 커밋 본문).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tryAcquire, overlapMessage, OVERLAP_PHRASE, OVERLAP_EXIT, MAX_AGE_MS } from './_suite-lock.mjs';
import { uniqueWorktreePath, runInWorktree } from './_worktree-run.mjs';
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
