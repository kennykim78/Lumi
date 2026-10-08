/**
 * `git worktree` 사본에서 한 일을 돌리고 **치운다** — 판정과 정리를 따로 낸다(`0336 §3 A7` · 결정 8·9).
 *
 * ★왜 따로 뺐나 — `0232-coverage.test` V4 는 사본에서 하네스를 죽여 보는 **뮤테이션 판정**과, 사본을 지우는
 *   **정리**를 한 단언에 묶었다. 전수 부하 때 `.git/worktrees/<id>` 가 `Permission denied` 로 안 지워지면
 *   (원자료 `_workspace/0321/leak-cause.txt`) **뮤테이션은 맞았는데 시험이 빨개졌다**. 정리 실패는 사실이지만
 *   「하네스가 죽은 자를 센다」의 반증이 아니다 → 두 판정을 갈라 낸다. 정리 실패는 **숨기지 않는다**
 *   (`cleanup.ok=false` + 남은 것의 이름 · 호출자가 출력한다) — 다만 뮤테이션 판정을 빨갛게 하지 않는다.
 *
 * ★이름은 실행마다 유일(`<tag>-<pid>-<시각>-<난수>`) — 고정 이름은 동시 실행끼리 `already exists` 로 부딪쳤고,
 *   앞 판의 「먼저 지우기」는 **남의 실행 중인 사본**을 지웠다. 그래서 선제 remove 는 없다(내 이름은 새것이다).
 *
 * ⚠️이 자가 안 보는 것: 정리가 **왜** 실패했나(R 속성인지 남의 핸들인지) — 이름과 remove 출력만 적는다.
 *   재시도·대기 없음(치우기는 `git worktree prune`).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

export const WORKTREE_BASE = 'C:/tmp';

/** 실행마다 유일한 사본 경로. 같은 입력이면 같은 출력이라 시험이 든다(주입). */
export function uniqueWorktreePath(tag, { base = WORKTREE_BASE, pid = process.pid, now = Date.now(), rand = Math.random() } = {}) {
  return `${base}/${tag}-${pid}-${now.toString(36)}-${rand.toString(36).slice(2, 8)}`;
}

function defaultGit(root) {
  return (a) => execFileSync('git', a, { cwd: root, stdio: 'pipe', encoding: 'utf8' });
}

function writableTree(d) {
  chmodSync(d, 0o777);
  for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) writableTree(join(d, e.name));
}

/**
 * 사본을 만들고 `fn(wt)` 를 돌리고 치운다.
 * @returns {{value:any, error:any, cleanup:{ok:boolean, detail:string, wt:string, admin:string|null}}}
 *   `error` = fn 이 던진 것(뮤테이션 판정) · `cleanup` = 정리 판정(별개). 호출자가 둘을 따로 단언한다.
 */
export function runInWorktree(root, fn, {
  tag = 'lumi-wt', wt = uniqueWorktreePath(tag), git = defaultGit(root),
  exists = existsSync, listDir = (d) => readdirSync(d), makeWritable = writableTree,
} = {}) {
  git(['worktree', 'add', '-q', '--detach', wt, 'HEAD']);
  let admin = null;
  try { admin = git(['-C', wt, 'rev-parse', '--absolute-git-dir']).trim(); } catch { /* 관리 폴더를 못 받으면 정리 판정에서 말한다 */ }
  let value;
  let error = null;
  try { value = fn(wt); } catch (e) { error = e; }
  // ① R 풀기 — 내가 만든 관리 폴더와 그 아래만(아는 원인). 못 풀어도 ② 로 간다.
  try { if (admin && exists(admin)) makeWritable(admin); } catch { /* 아래 확인이 말한다 */ }
  let removeErr = '';
  try { git(['worktree', 'remove', wt, '--force']); } catch (e) { removeErr = String(e.stderr || e.message).trim(); }
  const leftAdmin = admin && exists(admin) ? listDir(admin) : null;
  const leftTree = exists(wt);
  const ok = leftAdmin === null && !leftTree;
  const detail = ok ? '정리 완료'
    : `★사본 worktree 를 만들고 **다 못 지웠다** — 관리 폴더 ${admin} ${leftAdmin === null ? '없음' : `남음[${leftAdmin.join(', ')}]`}`
      + ` · 사본 폴더 ${leftTree ? '남음' : '없음'} · remove: ${removeErr || '(출력 없음)'} — 치우기: git worktree prune`;
  return { value, error, cleanup: { ok, detail, wt, admin } };
}
