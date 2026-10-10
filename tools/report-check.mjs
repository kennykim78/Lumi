/**
 * `npm run report-check` — 보고 커밋 **전** 확인 (0350 §3 R1).
 *
 * `bridge-round.test` 와 `measure/0228-guard.test` 를 **단독 · 직렬**로 돌리고 **한 줄**을 낸다:
 *   report-check bridge <pass>/<tests> guard <pass>/<tests> exit <n>
 * 실패가 있으면 다음 줄들에 `FAIL <키> <이름>`.
 *
 * 종료 코드: 0 = 둘 다 초록 · 1 = 하나라도 실패 · 2 = 요약 줄 없음 또는 요약↔종료 상태 불일치(「모르면 터진다」).
 *
 * ★읽는 곳: 이 파일이 있는 저장소의 **디스크 판**(`import.meta.url` 기준) — 커밋 전 미커밋 초안도 본다.
 * ★안 보는 것: 두 시험 밖의 결함 · 미커밋 지시서를 C12 가 「진행 중」으로 세는 것(기대값) · 시험 자체의 옳음.
 */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './_is-main.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export const TARGETS = Object.freeze([
  Object.freeze({ key: 'bridge', file: 'tools/bridge-round.test.mjs' }),
  Object.freeze({ key: 'guard', file: 'tools/measure/0228-guard.test.mjs' }),
]);

/** spec 리포터 요약 → {tests,pass,fail}. 세 줄 중 하나라도 없으면 null (추측 금지). */
export function parseSummary(text) {
  const pick = (k) => {
    const m = String(text).match(new RegExp(`^ℹ ${k} (\\d+)\\s*$`, 'm'));
    return m ? Number(m[1]) : null;
  };
  const tests = pick('tests');
  const pass = pick('pass');
  const fail = pick('fail');
  if (tests === null || pass === null || fail === null) return null;
  return { tests, pass, fail };
}

/** 요약 앞쪽의 최상위 `✖ 이름 (Nms)` 줄 — 뒤의 `failing tests:` 재인쇄는 건너뛰고 중복은 제거한다. */
export function failNames(text) {
  const cut = String(text).indexOf('✖ failing tests:');
  const head = cut === -1 ? String(text) : String(text).slice(0, cut);
  const names = [];
  for (const line of head.split(/\r?\n/)) {
    const m = line.match(/^✖ (.+?) \(\d+(?:\.\d+)?ms\)\s*$/);
    if (m && !names.includes(m[1])) names.push(m[1]);
  }
  return names;
}

function defaultRun(t) {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', t.file], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
  });
  return { text: `${r.stdout || ''}\n${r.stderr || ''}`, status: r.status };
}

/** 직렬 실행(`TARGETS` 순서) · 결과 줄과 종료 코드를 돌려준다. `run` 은 시험용 주입. */
export function runReportCheck({ run = defaultRun } = {}) {
  const parts = [];
  const fails = [];
  let exit = 0;
  for (const t of TARGETS) {
    const { text, status } = run(t);
    const s = parseSummary(text);
    if (!s) { parts.push(`${t.key} ?/?`); exit = Math.max(exit, 2); continue; }
    parts.push(`${t.key} ${s.pass}/${s.tests}`);
    const bad = s.fail > 0 || status !== 0;
    if (bad && s.fail === 0) { exit = Math.max(exit, 2); continue; } // 상태는 빨강인데 요약은 0 — 믿지 않는다
    if (s.fail > 0) {
      exit = Math.max(exit, 1);
      for (const n of failNames(text)) fails.push(`FAIL ${t.key} ${n}`);
    }
  }
  // 종료 코드 2 가 1 을 덮는다(모르는 쪽이 더 나쁘다).
  const head = `report-check ${parts.join(' ')} exit ${exit}`;
  return { exit, lines: [head, ...fails] };
}

if (isMain(import.meta.url)) {
  const r = runReportCheck();
  console.log(r.lines.join('\n'));
  process.exit(r.exit);
}
