/**
 * `suite-run` 고아 방지(`0346 §3 T1`)의 손발 — 조상 사슬을 읽고, 자기 자식 나무를 **PID 로** 끝낸다.
 *
 * ★왜 — 0344 G″ 에서 전수를 띄운 래퍼가 600 s 한도에 죽었는데, 바로 위 부모 `cmd.exe` 는 살아 있었다.
 *   그래서 `process.ppid` 하나만 보면 못 잡는다 → 시작할 때 **조상 사슬 전체**를 적어 두고, 그중 하나라도 죽으면 고아로 본다.
 * ★표 읽기 = 한 번(시작 시) · 윈도우는 `Get-CimInstance Win32_Process`(약 0.8 s) · 그 밖은 `ps`.
 *   줄 = `pid ppid 생성시각`. 생성시각이 자식보다 늦은 「부모」는 **재사용된 PID** 라 사슬을 거기서 끊는다.
 * ⛔이름으로 죽이기 0 — `killTree` 는 받은 PID(자기가 띄운 자식) 하나를 뿌리로만 끝낸다(윈도우 `taskkill /PID <n> /T /F`).
 *
 * ⚠️안 보는 것: 표를 못 읽으면 사슬은 `process.ppid` 하나로 좁혀진다(호출자가 그 사실을 출력에 찍는다) ·
 *   감시 중 PID 재사용(살아 있는 척하는 죽은 조상 — 생성시각을 다시 대지 않는다) · posix 의 나무 끝내기는 이 기계에서 안 돌려 봤다.
 */
import { spawnSync } from 'node:child_process';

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

const PS_TABLE = 'Get-CimInstance Win32_Process | ForEach-Object { "{0} {1} {2}" -f $_.ProcessId,$_.ParentProcessId,$_.CreationDate.ToFileTimeUtc() }';

/** 기계의 프로세스 표를 읽는다. 실패하면 던진다(호출자가 좁힌 감시로 내려가며 그 사실을 찍는다). */
export function readProcTable() {
  const r = process.platform === 'win32'
    ? spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS_TABLE], { encoding: 'utf8', timeout: 15000, windowsHide: true })
    : spawnSync('ps', ['-A', '-o', 'pid=,ppid=,etimes='], { encoding: 'utf8', timeout: 15000 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`프로세스 표 읽기 종료 ${r.status}: ${String(r.stderr).slice(0, 200)}`);
  let text = r.stdout;
  if (process.platform !== 'win32') {
    /* etimes = 경과 초 → 생성 순서가 같은 방향(작을수록 먼저)이 되게 음수로 바꾼다. */
    text = text.split('\n').map((l) => { const [a, b, c] = l.trim().split(' ').filter(Boolean); return a ? `${a} ${b} ${-Number(c)}` : ''; }).join('\n');
  }
  const { table, bad } = parseProcTable(text);
  if (table.size === 0) throw new Error(`프로세스 표가 비었다(못 읽은 줄 ${bad})`);
  return table;
}

/** 자기가 띄운 자식 하나를 뿌리로 나무를 끝낸다 — PID 로만. 반환 = 종료 코드(진단용). */
export function killTree(rootPid) {
  if (!Number.isInteger(rootPid) || rootPid <= 4) return -1;
  if (process.platform === 'win32') {
    const r = spawnSync('taskkill', ['/PID', String(rootPid), '/T', '/F'], { encoding: 'utf8', timeout: 15000, windowsHide: true });
    return r.status ?? -1;
  }
  let table = null;
  try { table = readProcTable(); } catch { /* 표가 없으면 뿌리만 */ }
  const victims = [rootPid];
  if (table) {
    for (let i = 0; i < victims.length; i++) for (const [pid, v] of table) if (v.ppid === victims[i] && !victims.includes(pid)) victims.push(pid);
  }
  for (const pid of victims.reverse()) { try { process.kill(pid, 'SIGKILL'); } catch { /* 이미 없다 */ } }
  return 0;
}
