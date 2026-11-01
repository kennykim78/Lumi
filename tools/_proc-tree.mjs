/**
 * `suite-run` 고아 방지(`0346 §3 T1`)의 손발 — 조상 사슬을 읽고, 자기 자식 나무를 **PID 로** 끝낸다.
 *
 * ★왜 — 0344 G″ 에서 전수를 띄운 래퍼가 600 s 한도에 죽었는데, 바로 위 부모 `cmd.exe` 는 살아 있었다.
 *   그래서 `process.ppid` 하나만 보면 못 잡는다 → 시작할 때 **조상 사슬 전체**를 적어 두고, 그중 하나라도 죽으면 고아로 본다.
 * ★표 읽기 = 시작 시 동기 한 번(실패하면 호출자가 비동기로 다시 읽는다) · 윈도우는 `Get-CimInstance Win32_Process`(약 0.8 s) · 그 밖은 `ps`.
 *   줄 = `pid ppid 생성시각`. 생성시각이 자식보다 늦은 「부모」는 **재사용된 PID** 라 사슬을 거기서 끊는다.
 * ⛔이름으로 죽이기 0 — `killTree` 는 받은 PID(자기가 띄운 자식) 하나를 뿌리로만 끝낸다(윈도우 `taskkill /PID <n> /T /F`).
 *
 * ⚠️안 보는 것: 첫 표 읽기가 실패하면 사슬은 잠시 `process.ppid` 하나로 좁혀진다 — 호출자(`suite-run`)가 비동기로 다시 읽어 넓히고,
 *   끝내 못 읽으면 그 사실을 ★로 찍는다(`0356 T2`) · 다시 읽기 전에 이미 죽은 조상은 표에 없어 사슬에 못 들어간다 ·
 *   감시 중 PID 재사용(살아 있는 척하는 죽은 조상 — 생성시각을 다시 대지 않는다) · posix 의 나무 끝내기는 이 기계에서 안 돌려 봤다.
 */
import { spawnSync, spawn } from 'node:child_process';

/** `pid ppid created` 줄들 → Map(pid → {ppid, created}). 못 읽는 줄은 센다(버리지 않고 개수를 돌려준다). */
export function parseProcTable(text) {
  const table = new Map();
  let bad = 0;
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(' ').filter(Boolean);
    const [pid, ppid, created] = parts.map(Number);
    if (parts.length !== 3 || !Number.isInteger(pid) || !Number.isInteger(ppid) || !Number.isFinite(created)) { bad += 1; continue; }
    table.set(pid, { ppid, created });
  }
  return { table, bad };
}

/** 조상 사슬(가까운 쪽부터). 0·4(시스템) · 표에 없음 · 재사용 PID(부모가 더 늦게 태어남) · 순환 · maxDepth 에서 멈춘다. */
export function ancestorChain(table, pid, maxDepth = 16) {
  const chain = [];
  const seen = new Set([pid]);
  let cur = table.get(pid);
  while (cur && chain.length < maxDepth) {
    const p = cur.ppid;
    if (p <= 4 || seen.has(p)) break;
    const parent = table.get(p);
    if (!parent || parent.created > cur.created) break;
    chain.push(p);
    seen.add(p);
    cur = parent;
  }
  return chain;
}

/**
 * 다시 읽은 사슬의 판정(순수 · 0356 T2 qa GAP-1). 'none' = 사슬 0 · 'parentOnly' = [ppid] 하나 · 'wide' = 그 밖.
 * ★parentOnly 는 넓힘이 아니다 — 첫 판이 이미 지키던 부모 하나와 같다(다시 읽기 창 안에서 그 위 조상이 죽으면 이 꼴이 되고,
 *   그 판은 래퍼가 죽어도 안 운다). 그래서 ℹ 「넓힘」이 아니라 ★ 로 찍는다.
 */
export function widenOutcome(chain, ppid) {
  if (chain.length === 0) return 'none';
  if (chain.length === 1 && chain[0] === ppid) return 'parentOnly';
  return 'wide';
}

/** 조상 사슬 글자(suite-run 출력과 같은 꼴). */
export const chainText = (a) => `조상 ${a.length}개(${a.join(' ')})`;

/**
 * 다시 읽기 한 판의 출력 줄과 넓힐지(순수 · 0356 T2 qa GAP-1 조건). suite-run 은 이 줄을 찍고 widen 일 때만 사슬을 바꾼다 —
 * 분기를 suite-run 에 두면 「분기 삭제」 뮤테이션이 시험에 안 걸렸다(qa mut/GAP1-S11-m-parentOnly-branch-removed-STILL-GREEN).
 */
export function rereadReport(chain, ppid, attempt, ms) {
  const outcome = widenOutcome(chain, ppid);
  const tail = '→ 그 위 래퍼가 죽어도 이 판은 스스로 안 끝나고 잠금을 쥔다';
  if (outcome === 'none') return { outcome, widen: false, line: `★★ 고아 감시: 끝내 좁음 — 다시 읽은 표(${attempt}회째 ${ms} ms)에 조상 사슬이 0 · 부모 ${ppid} 하나만 본다 ${tail}` };
  if (outcome === 'parentOnly') return { outcome, widen: false, line: `★★ 고아 감시: 끝내 좁음 — 다시 읽은 사슬(${attempt}회째 ${ms} ms)이 부모 ${ppid} 하나뿐(넓힌 것 0 · 그 위 조상이 이미 죽었을 수 있다) ${tail}` };
  return { outcome, widen: true, line: `ℹ 고아 감시: 넓힘 — 다시 읽기 ${attempt}회째 ${ms} ms · ${chainText(chain)}` };
}

const PS_TABLE = 'Get-CimInstance Win32_Process | ForEach-Object { "{0} {1} {2}" -f $_.ProcessId,$_.ParentProcessId,$_.CreationDate.ToFileTimeUtc() }';

/** 시작 시 동기 표 읽기 한도(ms). 기본 15,000 · ★시험 손잡이 `LUMI_PROC_TABLE_TIMEOUT_MS`(0356 T2) — 작게 주면 첫 읽기가 결정론으로 실패한다. */
export function procTableTimeoutMs() {
  const n = Number(process.env.LUMI_PROC_TABLE_TIMEOUT_MS);
  return Number.isFinite(n) && n > 0 ? n : 15000;
}

/** 기계의 프로세스 표를 읽는다. 실패하면 던진다(호출자가 좁힌 감시로 내려가며 그 사실을 찍는다). */
export function readProcTable(timeout = procTableTimeoutMs()) {
  const [cmd, args] = tableCommand();
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout, windowsHide: true });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`프로세스 표 읽기 종료 ${r.status}: ${String(r.stderr).slice(0, 200)}`);
  return tableFromStdout(r.stdout);
}

function tableCommand() {
  return process.platform === 'win32'
    ? ['powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS_TABLE]]
    : ['ps', ['-A', '-o', 'pid=,ppid=,etimes=']];
}

function tableFromStdout(stdout) {
  let text = String(stdout);
  if (process.platform !== 'win32') {
    /* etimes = 경과 초 → 생성 순서가 같은 방향(작을수록 먼저)이 되게 음수로 바꾼다. */
    text = text.split('\n').map((l) => { const [a, b, c] = l.trim().split(' ').filter(Boolean); return a ? `${a} ${b} ${-Number(c)}` : ''; }).join('\n');
  }
  const { table, bad } = parseProcTable(text);
  if (table.size === 0) throw new Error(`프로세스 표가 비었다(못 읽은 줄 ${bad})`);
  return table;
}

/**
 * 다시 읽기 상수(`0356 T2` · `suite-run` 이 쓰고 S8 이 자리 잡기 대기 한도를 여기서 계산한다).
 * - timeoutMs 120 s — 첫 동기 읽기(15 s)보다 훨씬 넉넉히. 부하 판 실측: 동기 21.6 s · 비동기 31.9 / 45.8 / 48.1 / 34.2 / 36.1 / 39.3 s
 *   (`_workspace/0356/T2/probe-*.txt` · CPU 100 %). 60 s 한도 판에서 S8 이 200 s 안에 넓힘도 ★도 못 받았다(`suite-run-file-60s-limit-red.txt` · 원인 미확정 — 한도에 잘렸을 가능성).
 *   비동기라 판 시작을 늦추지 않으니 길어도 된다.
 * - tries 3 — 한 번은 일시 부하로 실패할 수 있다고 보고 두 번 더 · 끝없이 PowerShell 을 띄우지 않게 묶는다(최악 약 6 분 · 그 뒤 ★).
 * - gapMs 1 s — 실패 직후 같은 부하를 바로 다시 때리지 않을 만큼만.
 */
export const REREAD = Object.freeze({ tries: 3, timeoutMs: 120000, gapMs: 1000 });

/**
 * 같은 표를 **비동기로** 읽는다(`0356 T2` — 첫 동기 읽기가 실패한 뒤 부모를 지키는 동안 다시 읽는 데 쓴다).
 * 반환 = { promise, cancel }. promise 는 표(Map) 또는 던짐. cancel 은 도는 읽기를 끝낸다(호출자가 종료 시 부른다).
 * ★판을 붙잡지 않는다 — 자식 프로세스·파이프·한도 타이머를 전부 unref 한다(읽기가 남아도 `suite-run` 의 끝을 막지 않게).
 */
export function readProcTableAsync(timeout) {
  const [cmd, args] = tableCommand();
  let child = null;
  let timer = null;
  const promise = new Promise((resolve, reject) => {
    let out = '';
    let err = '';
    let done = false;
    const finish = (fn, v) => { if (done) return; done = true; clearTimeout(timer); fn(v); };
    try { child = spawn(cmd, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { finish(reject, e); return; }
    child.unref();
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { err += d; });
    for (const s of [child.stdout, child.stderr]) s.unref?.();
    child.on('error', (e) => finish(reject, e));
    child.on('close', (code) => {
      if (code !== 0) { finish(reject, new Error(`프로세스 표 읽기 종료 ${code}: ${err.slice(0, 200)}`)); return; }
      try { finish(resolve, tableFromStdout(out)); } catch (e) { finish(reject, e); }
    });
    timer = setTimeout(() => { try { child.kill(); } catch { /* 이미 없다 */ } finish(reject, new Error(`프로세스 표 읽기 한도 ${timeout} ms 초과`)); }, timeout);
    timer.unref();
  });
  const cancel = () => { clearTimeout(timer); try { if (child && child.exitCode === null) child.kill(); } catch { /* 이미 없다 */ } };
  return { promise, cancel };
}

/* 손잡이는 suite-run 첫 읽기만 겨눈다 — 0390 S8n */
const KILL_TABLE_TIMEOUT_MS = 15000;

/** 자기가 띄운 자식 하나를 뿌리로 나무를 끝낸다 — PID 로만. 반환 = 종료 코드(진단용). */
export function killTree(rootPid) {
  if (!Number.isInteger(rootPid) || rootPid <= 4) return -1;
  if (process.platform === 'win32') {
    const r = spawnSync('taskkill', ['/PID', String(rootPid), '/T', '/F'], { encoding: 'utf8', timeout: 15000, windowsHide: true });
    return r.status ?? -1;
  }
  let table = null;
  try { table = readProcTable(KILL_TABLE_TIMEOUT_MS); } catch { /* 표가 없으면 뿌리만 */ }
  const victims = [rootPid];
  if (table) {
    for (let i = 0; i < victims.length; i++) for (const [pid, v] of table) if (v.ppid === victims[i] && !victims.includes(pid)) victims.push(pid);
  }
  for (const pid of victims.reverse()) { try { process.kill(pid, 'SIGKILL'); } catch { /* 이미 없다 */ } }
  return 0;
}
