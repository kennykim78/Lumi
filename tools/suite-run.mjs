#!/usr/bin/env node
/**
 * `npm test` 의 실체 — 잠금(`_suite-lock.mjs`)을 잡고 `node --test` 를 돌린다(`0336 §3 A7`).
 * qa-gate 의 tests 축도 `npm test` 를 부르므로 **같은 문**을 지난다. 겹치면 「겹침」을 찍고 종료 75.
 * 위치 인자(파일)가 없으면 — 플래그만 와도 — git 이 아는 시험 파일 목록을 플래그 뒤에 붙여 넘기고(ignored 제외 · 개수·이름 출력), 위치 인자가 있으면 그대로 넘긴다. 환경변수 `LUMI_SUITE_LOCK_KIND` 로 주인 이름을 적는다(기본 `suite`).
 * 조상(래퍼) 하나라도 죽으면 자기 자식 나무를 PID 로 끝내고 잠금을 풀고 종료 76(`0346 §3 T1` · `tools/_proc-tree.mjs`).
 */
import { spawn } from 'node:child_process';
import { tryAcquire, overlapMessage, OVERLAP_EXIT, lockFile, pidAlive } from './_suite-lock.mjs';
import { readProcTable, readProcTableAsync, ancestorChain, widenOutcome, killTree, REREAD } from './_proc-tree.mjs';
import { suiteFiles, splitArgs, unknownFlagValueSuspects } from './_suite-files.mjs';

const kind = process.env.LUMI_SUITE_LOCK_KIND || 'suite';
const lock = tryAcquire({ kind });
if (!lock.ok) {
  console.error(overlapMessage(lock.holder, lockFile()));
  process.exit(OVERLAP_EXIT);
}
if (lock.tookStale) console.error(`ℹ 묵은 잠금을 빼앗았다(주인 pid ${lock.tookStale.pid} 가 없다/오래됐다)`);

let released = false;
const release = () => { if (!released) { released = true; lock.release(); } };
process.on('exit', release);
for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.on(s, () => { release(); process.exit(130); });

/* ★`0336 Kenny 결정 · A7/B4` — 인자가 없으면 **git 이 아는 시험 파일만** 명시해 넘긴다(`tools/_suite-files.mjs`).
 *   Node 24 기본 탐색은 `.gitignore` 를 몰라 `_workspace` 증거 사본을 돌렸다(가짜 빨강 RB1~RB5).
 *   제외한 ignored 매치는 **세고 이름을 찍는다**. 위치 인자가 있으면 그대로 넘긴다(`0338 T3-b`: 플래그만 오면 목록을 합친다).
 *   ⛔명령줄 길이: 윈도우 한도(32,767자)에 가까우면 **던진다**(조용히 잘리지 않게). */
/* ★`0338 §3 T3-b` — **플래그만** 와도(위치 인자 0) 같은 목록을 만들어 플래그 뒤에 붙인다.
 *   옛 동작은 인자가 하나라도 있으면 그대로 넘겨, `npm test -- --test-name-pattern=X` 가 ignored 사본을 다시 돌렸다.
 *   위치 인자(파일·글롭)가 하나라도 있으면 사용자가 목록을 정한 것이니 그대로 넘기고, 그 개수를 찍는다. */
const argv = process.argv.slice(2);
const { flags, positional } = splitArgs(argv);
/* ★`0340 §3 L1 ⓑ` 모르면 터진다 — VALUE_FLAGS 밖 플래그 뒤의 비파일 값은 위치 인자로 읽지 않고 던진다. */
const suspects = unknownFlagValueSuspects(argv);
if (suspects.length > 0) {
  release();
  console.error(`★모르는 값 플래그 후보 ${suspects.length}개 — 값을 위치 인자(파일)로 읽어 ignored 사본을 다시 돌릴 수 있어 멈춘다:`);
  for (const s of suspects) console.error(`   - ${s.flag} ${s.value}`);
  console.error('   → 값 받는 플래그면 tools/_suite-files.mjs VALUE_FLAGS 에 더하거나 `--flag=값` 형으로 줘라.');
  process.exit(1);
}
let args = argv;
if (positional.length > 0) {
  console.error(`ℹ 위치 인자 ${positional.length}개 — 목록을 만들지 않고 그대로 넘긴다`);
} else {
  let listed;
  try { listed = suiteFiles(process.cwd()); } catch (e) { release(); console.error(`★시험 목록을 못 만들었다(git ls-files): ${e.message}`); process.exit(1); }
  const { files, ignored } = listed;
  console.error(`ℹ 실행 목록 ${files.length}개(git ls-files --cached --others --exclude-standard · Node 기본 패턴)`);
  console.error(`ℹ 제외한 ignored 매치 ${ignored.length}개${ignored.length ? ':' : ''}`);
  for (const f of ignored) console.error(`   - ${f}`);
  const len = files.reduce((n, f) => n + f.length + 3, 0);
  if (len > 30000) { release(); console.error(`★명령줄이 너무 길다(${len}자) — 목록을 나눠 돌리는 길이 필요하다`); process.exit(1); }
  if (files.length === 0) { release(); console.error('★돌릴 시험이 0개다 — 조용히 통과하지 않는다'); process.exit(1); }
  args = [...flags, ...files];
}

/* ★`0346 §3 T1` 고아 방지 — 0344 G″ 에서 래퍼(파이프의 읽는 쪽)가 600 s 한도에 죽었는데 바로 위 부모 `cmd.exe` 는 살아 있어서,
 *   이 판은 그걸 모르고 잠금을 쥔 채 일곱 프로세스가 유휴로 남았다(`stdio:'inherit'` 라 파이프가 닫힌 것도 모른다).
 *   ⇒ 시작할 때 **조상 사슬 전체**를 적고, 하나라도 죽으면 자기 자식 나무를 **PID 로** 끝내고 잠금을 푼다(이름으로 죽이기 0 · 남의 node 0).
 *   `LUMI_SUITE_ORPHAN_WATCH=0` 이면 끈다(찍는다).
 * ★`0356 T2` 첫 표 읽기가 실패해도 부모 하나로 **눌러앉지 않는다**. 옛 판은 한도(15 s)를 넘기면 감시를 `process.ppid` 하나로
 *   좁힌 채 끝까지 갔다 — 부하 아래서 표 읽기가 늦으면(실측 21.6 s · `_workspace/0356/T2/`) 바로 위 부모(cmd.exe)는 살아 있으니
 *   감시가 영원히 안 울고 0344 G″ 와 같은 고아가 남는다(S8 빨강 「넷 다 살아 있음」 = 이 꼴). ⇒ 부모 하나를 지키는 **동안**
 *   표를 비동기로 다시 읽어 읽히면 넓힌다. 끝내 못 읽으면 ★로 크게 찍는다(던지지 않는다 — 느린 기계에서 전수를 죽이지 않는다). */
const ORPHAN_EXIT = 76;
const WATCH_MS = Number(process.env.LUMI_SUITE_WATCH_MS) || 2000;
const { tries: REREAD_TRIES, timeoutMs: REREAD_TIMEOUT_MS, gapMs: REREAD_GAP_MS } = REREAD;   // 까닭은 `_proc-tree.mjs` REREAD 주석
for (const s of [process.stdout, process.stderr]) s.on('error', () => { /* 읽는 쪽이 죽은 파이프(EPIPE) — 정리 전에 터지지 않게 */ });
let ancestors = [];
let cancelReread = null;
process.on('exit', () => { if (cancelReread) cancelReread(); });
const chainText = (a) => `조상 ${a.length}개(${a.join(' ')})`;

/** 첫 읽기 실패 뒤 — 부모 하나를 지키는 동안 표를 비동기로 다시 읽어 넓힌다. 판의 끝을 막지 않는다(_proc-tree 가 unref). */
function rereadAndWiden(attempt = 1) {
  const t0 = Date.now();
  const r = readProcTableAsync(REREAD_TIMEOUT_MS);
  cancelReread = r.cancel;
  r.promise.then((table) => {
    cancelReread = null;
    const ms = Date.now() - t0;
    const chain = ancestorChain(table, process.pid);
    const outcome = widenOutcome(chain, process.ppid);
    if (outcome === 'none') {
      console.error(`★★ 고아 감시: 끝내 좁음 — 다시 읽은 표(${attempt}회째 ${ms} ms)에 조상 사슬이 0 · 부모 ${process.ppid} 하나만 본다 → 그 위 래퍼가 죽어도 이 판은 스스로 안 끝나고 잠금을 쥔다`);
      return;
    }
    if (outcome === 'parentOnly') {
      /* 넓힌 것 0 — 다시 읽기 창 안에서 그 위 조상이 죽었을 수 있다(0356 T2 qa GAP-1 · e1b run 3). 감시는 부모 하나 그대로. */
      console.error(`★★ 고아 감시: 끝내 좁음 — 다시 읽은 사슬(${attempt}회째 ${ms} ms)이 부모 ${process.ppid} 하나뿐(넓힌 것 0 · 그 위 조상이 이미 죽었을 수 있다) → 그 위 래퍼가 죽어도 이 판은 스스로 안 끝나고 잠금을 쥔다`);
      return;
    }
    ancestors = chain;
    console.error(`ℹ 고아 감시: 넓힘 — 다시 읽기 ${attempt}회째 ${ms} ms · ${chainText(ancestors)}`);
  }, (e) => {
    cancelReread = null;
    const ms = Date.now() - t0;
    if (attempt < REREAD_TRIES) { setTimeout(() => rereadAndWiden(attempt + 1), REREAD_GAP_MS).unref(); return; }
    console.error(`★★ 고아 감시: 끝내 좁음 — 표 다시 읽기 ${attempt}회 모두 실패(마지막 ${ms} ms · ${e.message}) · 부모 ${process.ppid} 하나만 본다 → 그 위 래퍼가 죽어도 이 판은 스스로 안 끝나고 잠금을 쥔다`);
  });
}

if (process.env.LUMI_SUITE_ORPHAN_WATCH === '0') {
  console.error('ℹ 고아 감시 꺼짐(LUMI_SUITE_ORPHAN_WATCH=0) — 래퍼가 죽어도 이 판은 스스로 안 끝난다');
} else {
  const t0 = Date.now();
  let firstErr = null;
  try { ancestors = ancestorChain(readProcTable(), process.pid); } catch (e) { firstErr = e; }
  const ms = Date.now() - t0;
  if (ancestors.length === 0) ancestors = [process.ppid];
  if (firstErr) {
    console.error(`ℹ 고아 감시: 좁음(잠시) — 첫 표 읽기 실패 ${ms} ms(${firstErr.message}) · 부모 ${process.ppid} 하나를 지키며 표를 비동기로 다시 읽는다(최대 ${REREAD_TRIES}회 · 회당 ${REREAD_TIMEOUT_MS} ms) · ${WATCH_MS} ms 간격`);
    rereadAndWiden();
  } else {
    console.error(`ℹ 고아 감시: ${chainText(ancestors)} · 표 읽기 ${ms} ms · ${WATCH_MS} ms 간격 — 하나라도 죽으면 자식 나무를 PID 로 끝내고 잠금을 푼다`);
  }
}

const child = spawn(process.execPath, ['--test', ...args], { stdio: 'inherit' });
if (ancestors.length > 0) {
  const timer = setInterval(() => {
    const dead = ancestors.find((p) => !pidAlive(p));
    if (dead === undefined) return;
    clearInterval(timer);
    console.error(`⛔ 고아 — 조상 pid ${dead} 가 죽었다 · 자식 나무(pid ${child.pid})를 PID 로 끝내고 잠금을 푼다(종료 ${ORPHAN_EXIT})`);
    killTree(child.pid);
    release();
    process.exit(ORPHAN_EXIT);
  }, WATCH_MS);
  timer.unref();
}
child.on('exit', (code, signal) => { release(); process.exit(code ?? (signal ? 1 : 0)); });
child.on('error', (e) => { release(); console.error(e); process.exit(1); });
