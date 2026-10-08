/**
 * 전수(`npm test` → `tools/suite-run.mjs`)와 `qa-gate` tests 축이 **겹쳐 돌지 않게** 하는 잠금(`0336 §3 A7` · 결정 10).
 *
 * ★왜 — 두 판이 겹치면 기계 부하로 시간초과·FAIL 이 나는데(실측 263s~787s) 그 FAIL 은 코드 결함이 아니다.
 *   그 판의 FAIL 을 근거로 쓰는 일을 **기계가** 막는다(RULES 13 · 줄 추가 없음).
 * ★잠금 파일 = 한 기계에 하나(`os.tmpdir()/lumi-suite.lock`) — worktree 사본에서 도는 전수도 같은 부하라 같은 잠금을 본다.
 *   내용 = JSON `{pid, kind, startedAt, cwd}`.
 * ★묵은 잠금: 주인 pid 가 죽었거나(ESRCH) 잠금이 MAX_AGE 를 넘으면(윈도우는 pid 를 재사용한다) 빼앗는다.
 *   빼앗기도 `wx`(배타 생성)라서 둘이 동시에 빼앗으면 하나만 이긴다.
 *
 * ⚠️안 보는 것: **단독으로 도는 개별 `node --test <파일>`** 은 잠금 밖이다(전수가 아니다). 잠금 밖 부하(브라우저·다른 에이전트)도.
 */
import { openSync, writeSync, closeSync, readFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const OVERLAP_PHRASE = '겹침 · 이 판의 FAIL 은 근거 아님';
export const OVERLAP_EXIT = 75;
export const MAX_AGE_MS = 3 * 60 * 60 * 1000;

export const lockFile = (env = process.env) => env.LUMI_SUITE_LOCK_FILE || join(tmpdir(), 'lumi-suite.lock');

export function pidAlive(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; }
}

function readHolder(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

/**
 * 잠금을 잡는다.
 * @returns {{ok:true, release:()=>void, tookStale:object|null} | {ok:false, holder:object|null}}
 */
export function tryAcquire({ file = lockFile(), kind = 'suite', pid = process.pid, now = Date.now(), alive = pidAlive, maxAgeMs = MAX_AGE_MS } = {}) {
  const body = JSON.stringify({ pid, kind, startedAt: now, cwd: process.cwd() });
  let tookStale = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(file, 'wx');
      try { writeSync(fd, body); } finally { closeSync(fd); }
      const release = () => {
        const h = readHolder(file);
        if (h && h.pid === pid) { try { unlinkSync(file); } catch { /* 이미 없다 */ } }
      };
      return { ok: true, release, tookStale };
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      const h = readHolder(file);
      const stale = !h || !Number.isInteger(h.pid) || !alive(h.pid) || !(now - h.startedAt < maxAgeMs);
      if (!stale || attempt === 1) return { ok: false, holder: h };
      tookStale = h;
      try { unlinkSync(file); } catch { /* 남이 먼저 지웠다 — 다시 wx 로 겨룬다 */ }
    }
  }
  return { ok: false, holder: readHolder(file) };
}

export function overlapMessage(holder, file = lockFile()) {
  const who = holder ? `pid ${holder.pid} · ${holder.kind} · ${new Date(holder.startedAt).toISOString()} · ${holder.cwd}` : '(주인 불명)';
  return `⛔ ${OVERLAP_PHRASE} — 다른 전수/qa-gate 가 도는 중이다: ${who} · 잠금 ${file}`
    + ' · 이 판은 돌지 않는다(끝난 뒤 다시). 묵은 잠금이면 주인 pid 가 죽은 것이라 자동으로 빼앗는다.';
}
