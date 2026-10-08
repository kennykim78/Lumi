/**
 * qa tests 축 판정(순수 · `.claude/skills/lumi-qa/qa-gate.mjs` 의 tests 축이 부른다).
 *
 * ★왜 따로 뺐나(0332 qa-b4b5 진단): 옛 `run()` 은 타임아웃과 실패를 가르지 않았다 — `npm test` 가 600s 상한에
 *   닿으면 `{ ok:false }` 만 돌아와 tests 축이 「failed — ★개수 미추출」을 찍었다. 스위트 시간은 기계 부하에 따라
 *   263s~787s 로 흔들리는데(테스트 수는 거의 같다) 그 문구는 **「시험이 깨졌다」로 읽힌다** — 판정을 못 낸 것과
 *   실패한 것은 다른 사건이다(「모른다」≠「실패」). qa-gate 는 실행하면 전 검사를 도는 스크립트라 시험이 그 자리를
 *   직접 부를 수 없다 ⇒ 판정만 여기로 뺐다(`qa-skip-verdict.mjs` 선례 · `.claude/` 는 `node --test` 기본 순회 밖).
 *
 * 타임아웃 오류 모양(Windows · node v24.7.0 실측 · `_workspace/0332/qa-timeout/probe-timeout.raw.txt`):
 *   `execSync(..., { timeout })` 초과 → `e.code === 'ETIMEDOUT'` · `e.signal === 'SIGTERM'` · `e.status === null` ·
 *   `e.errno === -4039` · message `spawnSync C:\WINDOWS\system32\cmd.exe ETIMEDOUT` · 그때까지의 stdout 은 남는다.
 *   일반 실패 → `code` 없음 · `signal === null` · `status === <종료 코드>`.
 *
 * ⚠️이 판정이 안 보는 것: 타임아웃이 **왜** 났나(느림인가 멈춤인가) — 둘 다 「판정 불가」다. 손자 프로세스가
 *   남는가(Windows 는 cmd.exe 만 죽인다) · 시험 내용.
 */

import { OVERLAP_PHRASE } from './_suite-lock.mjs';

export const DEFAULT_TESTS_TIMEOUT_MS = 1200000;
export const TESTS_TIMEOUT_ENV = 'LUMI_QA_TEST_TIMEOUT_MS';

/** 상한(ms). 환경변수가 있으면 양의 정수여야 한다 — 못 읽으면 기본값으로 채우지 않고 터진다(「모르면 터진다」). */
export function testsTimeoutMs(env = {}) {
  const raw = env[TESTS_TIMEOUT_ENV];
  if (raw === undefined || raw === '') return DEFAULT_TESTS_TIMEOUT_MS;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${TESTS_TIMEOUT_ENV}=${JSON.stringify(raw)} — 양의 정수(ms)가 아니다`);
  return n;
}

/**
 * execSync 가 던진 오류가 타임아웃인가.
 *   1차 = `code === 'ETIMEDOUT'`(실측 모양). 2차 = 신호로 죽었고(`signal` 있음 · `status` null) 경과가 상한 이상
 *   — 플랫폼이 code 를 안 붙이는 경우의 보험. 상한 전 신호 종료는 타임아웃이 아니라 실패다.
 */
export function isTimeoutError(e, { durationMs, timeoutMs } = {}) {
  if (!e) return false;
  if (e.code === 'ETIMEDOUT') return true;
  return !!e.signal && (e.status === null || e.status === undefined)
    && Number.isFinite(durationMs) && Number.isFinite(timeoutMs) && durationMs >= timeoutMs;
}

const num = (out, k) => {
  const m = String(out || '').match(new RegExp(`^[\\u2139#]\\s+${k}\\s+(\\d+)\\s*$`, 'm'));
  return m ? +m[1] : null;
};

/**
 * tests 축 한 줄.
 * @param {{ok:boolean, timedOut?:boolean, out:string, durationMs:number, timeoutMs:number}} r
 * @returns {{status:'PASS'|'FAIL', detail:string, counted:boolean, skip:number|null, timedOut:boolean}}
 *   ★타임아웃 = FAIL(PASS 로 읽히면 안 된다) · 라벨은 「TIMEOUT Ns (판정 불가)」로 「개수 미추출」과 갈린다.
 */
export function testsVerdict({ ok, timedOut = false, out, durationMs, timeoutMs }) {
  const dur = ` · duration_ms ${Number.isFinite(durationMs) ? Math.round(durationMs) : '?'}`;
  const n = num(out, 'tests'), pass = num(out, 'pass'), fail = num(out, 'fail'), skip = num(out, 'skipped'), todo = num(out, 'todo');
  if (timedOut) {
    return {
      status: 'FAIL', counted: false, skip: null, timedOut: true,
      detail: `TIMEOUT ${Math.round(timeoutMs / 1000)}s (판정 불가) — 상한 안에 러너가 안 끝났다(실패가 아니라 **판정을 못 냈다** · 상한 = ${TESTS_TIMEOUT_ENV})${dur}`,
    };
  }
  // ★겹침(0336 A7) — 잠금 문이 시험 전에 막았다. 시험이 깨진 것도 판정 불가도 아니라 **돌지 않았다**.
  if (!ok && String(out || '').includes(OVERLAP_PHRASE)) {
    return { status: 'FAIL', counted: false, skip: null, timedOut: false, detail: `${OVERLAP_PHRASE} — 다른 전수/qa-gate 가 도는 중이라 tests 축을 안 돌렸다(끝난 뒤 다시)${dur}` };
  }
  const counted = n !== null && pass !== null && fail !== null;
  let detail = counted
    ? `${pass}/${n} pass · fail ${fail} · skip ${skip ?? '?'} · todo ${todo ?? '?'}`
    : `${ok ? 'passed' : 'failed'} — ★개수 미추출: 요약 줄(\`ℹ|# tests N\`)이 stdout 에 없다`
      + '(리포터 형식 변경 또는 러너가 요약 없이 종료 — 판정은 종료 코드로만 냈다)';
  // 0개를 돌고 통과한 것은 통과가 아니다 — 모집단이 비면 판정이 아무것도 보장하지 않는다.
  const empty = counted && n === 0;
  if (empty) detail += ' — ★0개 실행: 통과가 아니라 **검사 안 함**이다';
  return { status: ok && !empty ? 'PASS' : 'FAIL', detail: detail + dur, counted, skip, timedOut: false };
}
