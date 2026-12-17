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

export const DEFAULT_TESTS_TIMEOUT_MS = 3600000;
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

/* ★CI-1(0430 §4-3 행 2) — 자식 출력 버퍼 한도. `execSync` 기본 maxBuffer = 1 MiB 인데 TAP 전수 출력이 그걸 넘으면
 *   (CI run 42434410953 · 43533113342: 1,108,076 · 1,137,658 B) 자식이 ENOBUFS 로 죽고 꼬리의 요약 줄이 잘려
 *   「개수 미추출」FAIL 로 읽혔다(시험 실패 0). 기본을 64 MiB 로 올리고, 그래도 넘으면 「출력 한도 초과(판정 불가)」로 가른다.
 *   `LUMI_QA_MAX_BUFFER_BYTES` 는 시험이 작은 한도를 주입해 라벨이 갈리는지 보는 문이다.
 * ⚠️이 판정이 안 보는 것: 한도를 넘긴 판의 시험 결과(잘린 뒤라 모른다) · 64 MiB 가 충분한가(시험 수가 늘면 다시 잰다). */
export const DEFAULT_TESTS_MAX_BUFFER = 64 * 1024 * 1024;
export const MAX_BUFFER_ENV = 'LUMI_QA_MAX_BUFFER_BYTES';

/** maxBuffer(바이트). 환경변수가 있으면 양의 정수여야 한다 — 못 읽으면 기본값으로 채우지 않고 터진다. */
export function testsMaxBuffer(env = {}) {
  const raw = env[MAX_BUFFER_ENV];
  if (raw === undefined || raw === '') return DEFAULT_TESTS_MAX_BUFFER;
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${MAX_BUFFER_ENV}=${JSON.stringify(raw)} — 양의 정수(바이트)가 아니다`);
  return n;
}

/** execSync 가 던진 오류가 버퍼 초과인가 — 실측 `e.code === 'ENOBUFS'`(node 20·24 공통). 상태 코드가 아니라 code 로 본다. */
export function isMaxBufferError(e) {
  return !!e && e.code === 'ENOBUFS';
}

const num = (out, k) => {
  const m = String(out || '').match(new RegExp(`^[\\u2139#]\\s+${k}\\s+(\\d+)\\s*$`, 'm'));
  return m ? +m[1] : null;
};

/**
 * 0356 T3 — `✖ failing tests:` 구역의 **실패 이름 전부**(파일:줄 · 이름 · 개수).
 *   옛 qa-gate 는 FAIL 상세를 `tail()` 15 줄만 남겨 0355 에서 fail 8 중 7 의 이름을 잃었다.
 *   모양(실측 node v24.7.0 · 원문 `tools/measure/fixtures/0356-node-test-*.fixture.txt`): 열 0 `test at <파일>:<줄>:<칸>`
 *   바로 아래 줄 열 0 `✖ <이름> (<ms>ms)`. 부모 취소로 끝난 시험은 `(ms)` 가 **없다** → 그것도 이름이다.
 *   하위 시험(t.test)의 실패 잎도 열 0 에 찍힌다(들여쓰기 없음) — 추출은 잎을 잡는다.
 *   같은 위치·같은 이름이 여러 번 찍히면(루프 안 같은 이름) 접지 않고 `count` 로 센다.
 * ⚠️안 보는 것(출력에도 적는다): 하위 시험(t.test)은 요약 `fail` 이 **부모까지** 세지만 목록은 잎만 찍는다 —
 *   그 꼴은 INVALID 로 드러난다(저장소 사용 0 · 고치지 않음). 형식이 바뀌어도 INVALID 로 드러난다.
 */
export function failNames(out) {
  const re = /^test at (.+?)\r?\n✖ (.+?)(?: \(([\d.]+)ms\))?[ \t]*\r?$/gm;
  const idx = new Map(), names = [];
  for (const m of String(out || '').matchAll(re)) {
    const key = `${m[1]}\u0000${m[2]}`;
    if (idx.has(key)) { idx.get(key).count++; continue; }
    const e = { at: m[1], name: m[2], count: 1 };
    idx.set(key, e);
    names.push(e);
  }
  if (names.length) return names;
  // TAP (Node 20 default when piped, as on CI): `not ok N - name`, then `location:` in the YAML block.
  const tap = /^ *not ok \d+ - (.*)\r?\n(?: +---\r?\n(?: +duration_ms: .*\r?\n)? +location: '([^'\r\n]*)')?/gm;
  for (const m of String(out || '').matchAll(tap)) {
    const at = m[2] ?? '?';
    const key = `${at}\u0000${m[1]}`;
    if (idx.has(key)) { idx.get(key).count++; continue; }
    const e = { at, name: m[1], count: 1 };
    idx.set(key, e);
    names.push(e);
  }
  return names;
}

const sumCount = (names) => names.reduce((a, x) => a + x.count, 0);
const tailN = (s, n) => String(s).trim().split(/\r?\n/).slice(-n).join('\n');

/** INVALID only: raw `✖` lines (plus 3 following lines each, max 60) — CI keeps no other trace of the failure. */
function crossLines(out) {
  const all = String(out || '').split(/\r?\n/);
  const keep = new Set();
  for (let i = 0; i < all.length; i++) {
    if (!all[i].includes('✖')) continue;
    for (let j = i; j < Math.min(all.length, i + 4); j++) keep.add(j);
  }
  return [...keep].slice(0, 60).map((i) => `  | ${all[i].slice(0, 300)}`);
}

/**
 * FAIL 상세 로그 —이름 전부 + 개수 + (기대 수와 어긋나면 INVALID 줄). 기대 = `ℹ fail` + `ℹ cancelled`
 *   (Node 24 는 시간 넘김·부모 취소를 cancelled 로 세고 fail 에 안 넣지만 ✖ 목록에는 찍는다).
 *   이름이 하나도 없고 기대도 0 이면 null(호출부가 tail 폴백).
 */
export function failLog(out, fail, cancelled = 0) {
  const names = failNames(out);
  const got = sumCount(names);
  const expected = (fail ?? 0) + (cancelled ?? 0);
  if (!names.length && !(expected > 0)) return null;
  const lines = [
    `실패 이름 ${got}개 (요약 fail ${fail ?? '?'} + cancelled ${cancelled ?? 0})`,
    ...names.map((x, i) => `${i + 1}. ${x.at} — ${x.name}${x.count > 1 ? ` ×${x.count}` : ''}`),
  ];
  const invalid = fail !== null && fail !== undefined && got !== expected;
  if (invalid) {
    lines.push(`★INVALID: 요약 fail ${fail} + cancelled ${cancelled ?? 0} = ${expected} ≠ 추출한 이름 ${got} — 목록이 요약과 어긋난다. `
      + '안 보는 것: 하위 시험(t.test)은 요약이 부모까지 세고 목록은 잎만 찍는다(그 꼴이면 이 줄이 뜬다) · suite 훅(before/after) 실패는 요약이 어느 칸에도 안 센다 · 리포터 형식 변경. 원문 = _workspace/qa-gate-tests-last.txt');
    lines.push(...crossLines(out));
  }
  return { text: lines.join('\n'), names, invalid, got, expected };
}

/** qa-gate tests 단계의 FAIL 상세 조립(순수). 돌지 않은 판(겹침·TIMEOUT)이거나 이름이 없으면 꼬리 15줄 폴백. */
export function testsFailDetail(out, tv) {
  const fl = tv.ran === false ? null : failLog(out, tv.fail, tv.cancelled);
  return { text: fl ? fl.text + '\n' + tailN(out, 5) : tailN(out, 15), invalid: !!fl?.invalid };
}

/**
 * 0358 T7 — `_workspace/qa-gate-tests-last.txt` 에 이번 판이 무엇을 남기나(순수).
 *   실측 사고: 0356 G‴ 판 A 가 초록이라 파일을 안 썼고, 직전 G″ 의 빨강 원문이 남아 「G‴ 원자료」처럼 보였다.
 *   고른 길 = ② (초록이어도 머리 한 줄을 쓴다). ① 「시작 때 지운다」를 안 고른 까닭: 시작 시점엔 이 판이
 *   겹침·TIMEOUT(ran:false)일지 모른다 — 그 판이 직전 진짜 실패 원문(3a42a75)까지 지워 버리면 증거가 사라진다.
 *   ② 는 판이 실제로 돌았을 때만(ran !== false) 덮으므로 두 요구가 충돌하지 않는다.
 *   · 돌았고 초록 → 한 줄 머리 `# qa-gate tests: PASS (이 판 = 초록) · HEAD · 시각 · 요약` (옛 빨강은 사라진다)
 *   · 돌았고 빨강 → 원문 그대로(기존 동작 · 파일 존재 = 가장 최근 돈 판의 실패)
 *   · 돌지 않음(겹침·TIMEOUT) → write:false — 직전 원문을 그대로 둔다. 이때 파일은 「더 이전에 돈 판」의 것일 수 있다
 *     (머리에 HEAD · 시각이 있는 초록 머리는 그걸 스스로 말한다 · 빨강 원문은 머리가 없으니 mtime 으로 읽는다).
 * ⚠️안 보는 것: 빨강 원문에 HEAD·시각 머리를 붙이지 않았다(원문 바이트 보존 · INVALID 줄이 이 파일을 가리킨다).
 */
export function testsLastFile({ ok, tv, out, head = '?', at = new Date().toISOString() }) {
  if (tv && tv.ran === false) return { write: false, content: null };
  if (!ok) return { write: true, content: String(out ?? '') };
  /* 머리 낱말은 종료 코드가 아니라 축 판정(tv.status)에서 — 종료 0 이어도 0 개 실행이면 축은 FAIL 이다(0358 T7 qa F1). */
  if (tv?.status === 'PASS') return { write: true, content: `# qa-gate tests: PASS (이 판 = 초록 · 실패 원문 없음) · HEAD ${head} · ${at} · ${tv.detail ?? ''}\n` };
  return { write: true, content: `# qa-gate tests: FAIL (종료 0 이지만 축 판정 FAIL · 아래 원문) · HEAD ${head} · ${at} · ${tv?.detail ?? ''}\n${String(out ?? '')}` };
}

/**
 * tests 축 한 줄.
 * @param {{ok:boolean, timedOut?:boolean, out:string, durationMs:number, timeoutMs:number}} r
 * @returns {{status:'PASS'|'FAIL', detail:string, counted:boolean, skip:number|null, timedOut:boolean}}
 *   ★타임아웃 = FAIL(PASS 로 읽히면 안 된다) · 라벨은 「TIMEOUT Ns (판정 불가)」로 「개수 미추출」과 갈린다.
 */
export function testsVerdict({ ok, timedOut = false, bufferExceeded = false, maxBuffer, out, durationMs, timeoutMs }) {
  const dur = ` · duration_ms ${Number.isFinite(durationMs) ? Math.round(durationMs) : '?'}`;
  const n = num(out, 'tests'), pass = num(out, 'pass'), fail = num(out, 'fail'), skip = num(out, 'skipped'), todo = num(out, 'todo');
  if (timedOut) {
    return {
      status: 'FAIL', counted: false, skip: null, timedOut: true, ran: false,
      detail: `TIMEOUT ${Math.round(timeoutMs / 1000)}s (판정 불가) — 상한 안에 러너가 안 끝났다(실패가 아니라 **판정을 못 냈다** · 상한 = ${TESTS_TIMEOUT_ENV})${dur}`,
    };
  }
  if (bufferExceeded) {
    return {
      status: 'FAIL', counted: false, skip: null, timedOut: false, bufferExceeded: true, ran: false,
      detail: `출력 한도 초과 (판정 불가) — 러너 stdout 이 maxBuffer${Number.isFinite(maxBuffer) ? ` ${maxBuffer} B` : ''} 를 넘어 자식이 ENOBUFS 로 죽었다(꼬리의 요약 줄이 잘렸다 · 실패가 아니라 **판정을 못 냈다** · 한도 = ${MAX_BUFFER_ENV})${dur}`,
    };
  }
  // ★겹침(0336 A7) — 잠금 문이 시험 전에 막았다. 시험이 깨진 것도 판정 불가도 아니라 **돌지 않았다**.
  if (!ok && String(out || '').includes(OVERLAP_PHRASE)) {
    return { status: 'FAIL', counted: false, skip: null, timedOut: false, ran: false, detail: `${OVERLAP_PHRASE} — 다른 전수/qa-gate 가 도는 중이라 tests 축을 안 돌렸다(끝난 뒤 다시)${dur}` };
  }
  const counted = n !== null && pass !== null && fail !== null;
  let detail = counted
    ? `${pass}/${n} pass · fail ${fail} · skip ${skip ?? '?'} · todo ${todo ?? '?'}`
    : `${ok ? 'passed' : 'failed'} — ★개수 미추출: 요약 줄(\`ℹ|# tests N\`)이 stdout 에 없다`
      + '(리포터 형식 변경 또는 러너가 요약 없이 종료 — 판정은 종료 코드로만 냈다)';
  // 0개를 돌고 통과한 것은 통과가 아니다 — 모집단이 비면 판정이 아무것도 보장하지 않는다.
  const empty = counted && n === 0;
  if (empty) detail += ' — ★0개 실행: 통과가 아니라 **검사 안 함**이다';
  return { status: ok && !empty ? 'PASS' : 'FAIL', detail: detail + dur, counted, skip, fail, cancelled: num(out, 'cancelled') ?? 0, timedOut: false };
}
