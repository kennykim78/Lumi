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
 * ★★F176(`0373` · OPEN-1 (176)) — 옛 머리 주석의 「재시도·대기 없음 · 왜 실패했나 안 봄」은 **작성자 선택**이었다
 *   (Kenny 결정 아님 · `KENNY.md:119` ③ 은 「정리를 따로 잠근다」 뿐). D176(`_workspace/0373/D176/00-summary.txt`)이
 *   그 선택의 값을 냈다: 남은 원인 둘 = ⓐ makeWritable 뒤 **R 속성 재부착** ↔ ⓑ′ **남의 디렉터리 핸들**(공유 Delete 없음) 은
 *   remove 출력·남는 목록이 **바이트 꼴로 같아** 사후 표본으로는 원리적으로 못 가른다(`C:\kenny_work` = Google Drive 동기 루트 ·
 *   저장소 안 디렉터리 전부 R). ⇒ 가르는 자리는 **실패 순간의 실물**뿐이고 그건 정리 경로 안에서만 보인다 →
 *   (A′) **단계 처방이 곧 관측**이다. git remove 가 관리 폴더를 남기면:
 *     S0 기존 경로(makeWritable → remove) · makeWritable 이 던진 것은 `mwErr` 로 남긴다(옛 catch 는 삼켰다 = D176 ④-2)
 *     S1 실패 순간 관리 폴더 아래 R 디렉터리 개수(`rAtFail`)
 *     S2 R 풀기(win32 = `attrib -R /D <admin>` + `attrib -R /S /D <admin>\*` — ★`attrib -R /S /D <admin>` 한 줄은 **폴더 자신만** 푼다:
 *        실측 `_workspace/0373/F176/01-attrib-form-probe.txt` 4→3) + 지우기 1 회
 *     S3 그래도 남으면 상한 재시도(`RETRY_MAX` · `RETRY_DELAY_MS`) — `rmSync` 의 maxRetries 는 R 풀기를 다시 안 부르므로 루프를 직접 돈다 ·
 *        시도마다 「지우기 직전 R 개수 → R 풀기 → 지우기 → 오류 코드」를 적는다
 *     끝에 `git worktree prune`.
 *   `cause`(none | R | R-reattach | handle | unknown)는 그 기록에서 **순수 함수**(`classifyCleanupCause`)로 낸다.
 *   대체 경로가 돌았으면 **성공해도 detail 에 찍는다**(조용한 초록 0). 실패면 지금처럼 `ok=false` + 남은 이름.
 *   ⛔대체 지우기는 `<root>/.git/worktrees/` **바로 아래 정확한 경로만**(`adminFallbackTarget` · 밖이면 던진다 · 글롭 금지).
 *   ★F177(OPEN-1 (177)) — 그 가드는 **문자열**만 봤다 → 관리 폴더 자신·안이 재분석 지점이면 대체 경로를 안 돈다(`findReparsePoints` ·
 *   ok=false · 이름) · 시도마다 attrib 뒤 R 개수(`rAfterAttrib`) · 호출자가 말할지는 `cleanupNotice`(`!ok ∨ cause≠none`).
 *
 * ⚠️이 자가 안 보는 것: R·핸들의 **주체**(GoogleDriveFS / Defender / 색인기 — handle.exe·Procmon 없음) ·
 *   사본 폴더(`wt`) 자체의 대체 지우기(관리 폴더만 · 사본 폴더가 남으면 이름으로 보고) ·
 *   `handle` 은 「R 없이 지우기가 실패했다가 뒤에 됐다」의 이름이지 핸들을 **본** 것이 아니다(추론 이름) ·
 *   **상위 정션**(F179 · 0376 §4): `root` · `<root>/.git` · `<root>/.git/worktrees` 자체가 정션인지는 안 본다 — 탐지기는 관리 폴더
 *   자신과 그 아래만 본다(makeWritable · attrib · 지우기 대상도 그 하위 트리 하나라 밖으로 안 번진다고 판단 · 재현 0) ·
 *   **TOCTOU**(F179): 탐지(`findReparse`)와 쓰기(makeWritable · attrib · rm) 사이에 다른 프로세스가 폴더를 정션으로 바꾸는 것은
 *   못 막는다(막을 장치 없음 · 끼어드는 것은 `fn` 뒤 외부 프로세스뿐) — 검사는 그 순간의 사실이다 ·
 *   **`ok` 판의 `s0Skip`**: `cleanupNotice` 가 안 알린다(조건 `!ok ∨ cause≠none`) — `detail` 에만 찍힌다.
 * ★F179(OPEN-1 (179)) — S0 의 makeWritable 도 F177 가드 **앞**에서 같은 탐지기를 돈다(이름이 있거나 던지면 안 돌림 · `s0Skip`).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, chmodSync, statSync, lstatSync, rmSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';

export const WORKTREE_BASE = 'C:/tmp';
/** S3 재시도 상한(S2 의 1 회 뒤에 더 도는 수). */
export const RETRY_MAX = 5;
/** S3 재시도 사이 대기(ms). */
export const RETRY_DELAY_MS = 200;
export const CLEANUP_CAUSES = ['none', 'R', 'R-reattach', 'handle', 'unknown'];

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

/** 도중에 사라진 것(ENOENT)만 「없음」으로 친다 — 그 밖의 오류는 「모른다」다(F177 후속). */
const isGone = (e) => !!e && e.code === 'ENOENT';

/**
 * 관리 폴더와 그 아래 디렉터리 중 R(쓰기 비트 없음)인 것의 개수. 도중에 사라진 것(ENOENT)은 건너뛴다.
 * ★F177 후속(Codex 부차 ①) — 옛 판은 stat 실패를 0 · readdir 실패를 부분합으로 숨겼다 → `rAfterAttrib=0` 이 「R 이 풀렸다」인지
 *   「못 쟀다」인지 안 갈렸다. 이제 ENOENT 밖의 실패는 `onErr(문장)` 로 알린다(수는 **본 만큼만** · 호출자가 「측정 불능」으로 찍는다).
 *   던지지는 않는다 — 이 수는 분류(`classifyCleanupCause`)의 입력이라, 던지면 분류 규칙이 바뀐다(⛔16).
 */
export function countReadonlyDirs(d, onErr = () => {}, { stat = statSync, readdir = (p) => readdirSync(p, { withFileTypes: true }) } = {}) {
  let n = 0;
  let st;
  try { st = stat(d); } catch (e) { if (!isGone(e)) onErr(`stat ${d}: ${errText(e)}`); return 0; }
  if (!st.isDirectory()) return 0;
  if ((st.mode & 0o200) === 0) n += 1;
  let es = [];
  try { es = readdir(d); } catch (e) { if (!isGone(e)) onErr(`readdir ${d}: ${errText(e)}`); return n; }
  for (const e of es) if (e.isDirectory()) n += countReadonlyDirs(join(d, e.name), onErr, { stat, readdir });
  return n;
}

/**
 * ★F177(a · OPEN-1 (177)) — `d` 자신과 그 아래에서 **재분석 지점**(정션·심볼릭 링크)을 찾는다. 링크는 **따라가지 않는다**(lstat ·
 *   Dirent 만 본다). 돌려주는 것 = `d` 기준 상대 이름(`/` 구분 · `d` 자신이면 `.`). 도중에 사라진 것(ENOENT)만 건너뛴다.
 *   왜: `attrib -R /S /D` 는 정션을 따라가 **관리 폴더 밖**의 R 을 푼다(내용 삭제 0 · `C:\tmp\lumi-qaF\raw-4-junction-probe*.txt`) —
 *   경로 문자열 가드(`adminFallbackTarget`)로는 안 보인다.
 * ★F177 후속(Codex 블로킹) — ENOENT 밖의 lstat/readdir 오류(EACCES·EPERM·EBUSY …)는 **던진다**. 옛 판은 삼켜서 「검사 불능」이
 *   「재분석 지점 0」으로 보였고 대체 경로가 그대로 돌았다. 호출부(`runInWorktree`)가 던짐을 `(탐지 실패: …)` 로 받아 거절한다.
 *   fs 는 주입(기본값 = 실제 fs · 시험용).
 */
export function findReparsePoints(d, { lstat = lstatSync, readdir = (p) => readdirSync(p, { withFileTypes: true }) } = {}) {
  const out = [];
  let st;
  try { st = lstat(d); } catch (e) { if (isGone(e)) return out; throw e; }
  if (st.isSymbolicLink()) return ['.'];
  if (!st.isDirectory()) return out;
  const walk = (dir, rel) => {
    let es = [];
    try { es = readdir(dir); } catch (e) { if (isGone(e)) return; throw e; }
    for (const e of es) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isSymbolicLink()) out.push(r);
      else if (e.isDirectory()) walk(join(dir, e.name), r);
    }
  };
  walk(d, '');
  return out;
}

function clearReadonlyTree(d) {
  if (process.platform !== 'win32') { writableTree(d); return ''; }
  const a = (args) => execFileSync('attrib', args, { stdio: 'pipe', encoding: 'utf8' });
  return `${a(['-R', '/D', d])}${a(['-R', '/S', '/D', join(d, '*')])}`.trim();
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

const errText = (e) => `${e && e.code ? `${e.code} ` : ''}${String((e && (e.stderr || e.message)) || e).trim()}`;

/**
 * ⛔안전 가드 — 대체 지우기의 대상은 `<root>/.git/worktrees/<이름>` 정확히 하나. 밖·글롭·빈 이름이면 던진다.
 * @returns {string} 정규화한 절대 경로
 */
export function adminFallbackTarget(root, admin) {
  if (typeof admin !== 'string' || admin === '' || /[*?]/.test(admin)) throw new Error(`대체 지우기 가드: 경로가 아니다(${admin})`);
  const parent = resolve(root, '.git', 'worktrees');
  const target = resolve(admin);
  const fold = (p) => (process.platform === 'win32' ? p.toLowerCase() : p);
  if (fold(dirname(target)) !== fold(parent) || basename(target) === '') {
    throw new Error(`대체 지우기 가드: ${admin} 는 ${parent} 바로 아래가 아니다`);
  }
  return target;
}

/**
 * 정리 기록 → 원인 이름(순수). `attempts[i] = { rBefore, code }`(code null = 그 시도에서 지워짐).
 * - none: 대체 경로가 안 돌았고 정리됐다
 * - unknown: 정리가 안 됐다(재시도 다 실패 · 가드 거부 · 사본 폴더 남음 · 대체 경로 없이 실패)
 * - 첫 대체 시도에서 지워짐: 실패 순간 R 이 있었고 makeWritable 이 던졌으면 R(안 풀렸다) · 안 던졌으면 R-reattach(풀었는데 다시 붙었다) ·
 *   R 이 없었으면 handle(R 없이 git 이 못 지웠다 → 잠깐 뒤 지워짐)
 * - 재시도에서 지워짐: 재시도 직전 R 이 다시 보였으면 R-reattach · 아니면 handle
 *
 * ★F177(b) `R-reattach` 의 정의 — **파생 이름**이다(본 것이 아니다). 아래 두 분기 중 하나면 그렇게 부른다(코드 그대로):
 *   ⓐ 첫 대체 시도(k=0)에서 지워졌고 · 실패 순간 `rAtFail ≥ 1` · `mwErr` 없음(makeWritable 이 오류 없이 끝남) ·
 *      (s0Skip 판에서는 「makeWritable 이 안 돎」도 뜻함 — `mwErr` 없음이 「오류 없이 끝남」만이 아니다)
 *   ⓑ 재시도(k≥1)에서 지워졌고 · 시도 2..k+1 중 하나라도 지우기 직전 `rBefore ≥ 1` — ★이 분기는 `mwErr` 를 **안 본다**
 *      (makeWritable 이 던졌어도 · R 이 attrib 뒤에도 내내 남아 있었어도 같은 이름이다 · F177 후속 Codex 부차 ② 로 주석을 분기에 맞춤).
 *   어느 쪽도 「다시 붙었다」를 **관측**한 것이 아니다 — 「누가 붙였나」 · 「풀린 뒤 다시 생겼나 vs 처음부터 안 풀렸나」는 안 본다
 *   (주체 미관측 · 머리 ⚠️). `handle` 도 같은 꼴의 추론 이름이다. attrib 이 실제로 R 을 줄였는지는 시도 기록의 `rAfterAttrib`
 *   (+ 측정 불능 `probeErrs`)로 따로 남기고 이 함수는 그 칸을 **안 쓴다**(분류 규칙·이름은 F176 그대로 · 가른 뒤에만 바꾼다 · 0375 ⛔16).
 */
export function classifyCleanupCause({ ok, fallbackRan = false, refused = false, mwErr = null, rAtFail = null, attempts = [] } = {}) {
  if (!fallbackRan) return ok ? 'none' : 'unknown';
  if (!ok || refused) return 'unknown';
  const k = attempts.findIndex((a) => a.code === null);
  if (k < 0) return 'unknown';
  if (k === 0) {
    if ((rAtFail ?? 0) > 0) return mwErr ? 'R' : 'R-reattach';
    return 'handle';
  }
  return attempts.slice(1, k + 1).some((a) => (a.rBefore ?? 0) > 0) ? 'R-reattach' : 'handle';
}

/**
 * ★F177(c) — 호출자(CLI)가 정리에 대해 **말해야 하는가**. 조건 = `!ok ∨ cause≠none`: 실패뿐 아니라 대체 경로가 구한 성공 판도
 *   말한다(옛 `!ok` 만으로는 그 판이 두 CLI 에서 조용했다 · 상위 조항). 말할 것이 없으면 null.
 */
export function cleanupNotice(cleanup) {
  if (!cleanup) return '정리 실패(정리 판정 없음)';
  if (cleanup.ok && cleanup.cause === 'none') return null;
  return `${cleanup.ok ? '정리 완료(★대체 경로로)' : '정리 실패'}: ${cleanup.detail}`;
}

/**
 * 사본을 만들고 `fn(wt)` 를 돌리고 치운다.
 * @returns {{value:any, error:any, cleanup:{ok:boolean, detail:string, wt:string, admin:string|null,
 *   cause:string, attempts:{rBefore:number, attrib:string, rAfterAttrib:number, code:string|null}[], rAtFail:number|null, mwErr:string|null, probeErrs:string[],
 *   s0Skip:string|null}}}   `s0Skip` = S0 makeWritable 을 안 돌린 까닭(F179 · 재분석 지점 이름 또는 탐지 실패 · 분류 입력 아님)
 *   `error` = fn 이 던진 것(뮤테이션 판정) · `cleanup` = 정리 판정(별개). 호출자가 둘을 따로 단언한다.
 */
export function runInWorktree(root, fn, {
  tag = 'lumi-wt', wt = uniqueWorktreePath(tag), git = defaultGit(root),
  exists = existsSync, listDir = (d) => readdirSync(d), makeWritable = writableTree,
  probeReadonly = countReadonlyDirs, clearReadonly = clearReadonlyTree, rm = (p) => rmSync(p, { recursive: true, force: true }),
  sleep = sleepSync, findReparse = findReparsePoints,
} = {}) {
  git(['worktree', 'add', '-q', '--detach', wt, 'HEAD']);
  let admin = null;
  try { admin = git(['-C', wt, 'rev-parse', '--absolute-git-dir']).trim(); } catch { /* 관리 폴더를 못 받으면 정리 판정에서 말한다 */ }
  let value;
  let error = null;
  try { value = fn(wt); } catch (e) { error = e; }
  // S0 — R 풀기 + git remove(기존 경로). makeWritable 이 던지면 삼키지 않고 mwErr 로 남긴다.
  // ★F179(OPEN-1 (179)) — makeWritable(readdir 재귀 + chmod)도 관리 폴더 자신이 정션이면 밖의 R 을 푼다 → 같은 탐지기를 먼저 돈다.
  //   이름이 있거나 던지면 makeWritable 0 · 사실은 s0Skip(문장 · detail) — ⛔mwErr 에 넣지 않는다(분류 입력 · 0376 ⛔22).
  let mwErr = null;
  let s0Skip = null;
  if (admin && exists(admin)) {
    let rp0;
    try { rp0 = findReparse(admin); } catch (e) { rp0 = [`(탐지 실패: ${errText(e)})`]; }
    if (rp0.length) s0Skip = `재분석 지점(정션·링크) ${rp0.join(', ')} — makeWritable(readdir 재귀 · chmod)이 따라가 밖의 R 을 푼다 · 안 돌림`;
    else { try { makeWritable(admin); } catch (e) { mwErr = errText(e); } }
  }
  let removeErr = '';
  try { git(['worktree', 'remove', wt, '--force']); } catch (e) { removeErr = String(e.stderr || e.message).trim(); }

  // S1~S3 — 관리 폴더가 남았을 때만(첫 remove 가 다 지웠으면 호출 0).
  let fallbackRan = false;
  let refused = '';
  let rAtFail = null;
  const attempts = [];
  let pruneErr = '';
  // ★F177 후속(Codex 부차 ①) — R 측정이 못 본 것(ENOENT 밖)을 모은다. 수는 본 만큼만이라 이게 있으면 rAfterAttrib=0 은 「풀렸다」가 아니다.
  const probeErrs = [];
  const probe = (t) => probeReadonly(t, (m) => probeErrs.push(m));
  if (admin && exists(admin)) {
    fallbackRan = true;
    let target = null;
    try { target = adminFallbackTarget(root, admin); } catch (e) { refused = errText(e); }
    if (target) {                                                             // ★F177(a) 재분석 지점이면 손 0 · 탐지 실패도 막는다(모르면 멈춘다)
      let rp;
      try { rp = findReparse(target); } catch (e) { rp = [`(탐지 실패: ${errText(e)})`]; }
      if (rp.length) { refused = `재분석 지점(정션·링크) ${rp.join(', ')} — attrib /S 가 따라가 밖의 R 을 푼다 · 손으로 확인 뒤 지운다`; target = null; }
    }
    if (target) {
      rAtFail = probe(target);                                      // S1
      for (let i = 0; i <= RETRY_MAX && exists(admin); i += 1) {            // S2(i=0) · S3(i≥1)
        if (i > 0) sleep(RETRY_DELAY_MS);
        const rBefore = i === 0 ? rAtFail : probe(target);
        let attrib = '';
        try { attrib = String(clearReadonly(target) ?? ''); } catch (e) { attrib = `attrib 실패: ${errText(e)}`; }
        const rAfterAttrib = probe(target);                         // ★F177(b) attrib 이 일을 했나(rBefore 와 비교)
        let code = null;
        try { rm(target); } catch (e) { code = (e && e.code) || errText(e); }
        if (code === null && exists(admin)) code = 'STILL_EXISTS';
        attempts.push({ rBefore, attrib, rAfterAttrib, code });
      }
      try { git(['worktree', 'prune']); } catch (e) { pruneErr = errText(e); }
    }
  }

  const leftAdmin = admin && exists(admin) ? listDir(admin) : null;
  const leftTree = exists(wt);
  const ok = leftAdmin === null && !leftTree;
  const cause = classifyCleanupCause({ ok, fallbackRan, refused: !!refused, mwErr, rAtFail, attempts });
  const trail = attempts.map((a, i) => `#${i + 1} R${a.rBefore}→attrib→R${a.rAfterAttrib}→rm ${a.code === null ? 'ok' : a.code}`).join(' · ');
  const stamp = `cause=${cause} · attempts=${attempts.length} · rAtFail=${rAtFail ?? '-'} · mwErr=${mwErr ?? '-'}`
    + (s0Skip ? ` · ⛔S0 건너뜀: ${s0Skip}` : '')
    + (fallbackRan ? ` · ★대체 경로 돎(git remove: ${removeErr || '(출력 없음)'}${refused ? ` · ⛔가드 거부: ${refused}` : ''}${trail ? ` · 시도: ${trail}` : ''}${probeErrs.length ? ` · ⚠️R 측정 불능 ${probeErrs.length}(${probeErrs.slice(0, 3).join(' | ')}) — R 수는 본 만큼만` : ''}${pruneErr ? ` · prune: ${pruneErr}` : ''})` : '');
  const detail = ok ? `정리 완료${fallbackRan ? '(★대체 경로로)' : ''} · ${stamp}`
    : `★사본 worktree 를 만들고 **다 못 지웠다** — 관리 폴더 ${admin} ${leftAdmin === null ? '없음' : `남음[${leftAdmin.join(', ')}]`}`
      + ` · 사본 폴더 ${leftTree ? '남음' : '없음'} · remove: ${removeErr || '(출력 없음)'} — 치우기: git worktree prune · ${stamp}`;
  return { value, error, cleanup: { ok, detail, wt, admin, cause, attempts, rAtFail, mwErr, probeErrs, s0Skip } };
}
