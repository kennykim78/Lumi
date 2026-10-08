#!/usr/bin/env node
/**
 * `npm test` 의 실체 — 잠금(`_suite-lock.mjs`)을 잡고 `node --test` 를 돌린다(`0336 §3 A7`).
 * qa-gate 의 tests 축도 `npm test` 를 부르므로 **같은 문**을 지난다. 겹치면 「겹침」을 찍고 종료 75.
 * 인자가 없으면 git 이 아는 시험 파일 목록을 넘기고(ignored 제외 · 개수·이름 출력), 인자가 있으면 그대로 넘긴다. 환경변수 `LUMI_SUITE_LOCK_KIND` 로 주인 이름을 적는다(기본 `suite`).
 */
import { spawn } from 'node:child_process';
import { tryAcquire, overlapMessage, OVERLAP_EXIT, lockFile } from './_suite-lock.mjs';
import { suiteFiles } from './_suite-files.mjs';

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
 *   제외한 ignored 매치는 **세고 이름을 찍는다**. 인자가 있으면 그대로 넘긴다(플래그만 줘도 목록은 안 만든다).
 *   ⛔명령줄 길이: 윈도우 한도(32,767자)에 가까우면 **던진다**(조용히 잘리지 않게). */
let args = process.argv.slice(2);
if (args.length === 0) {
  let listed;
  try { listed = suiteFiles(process.cwd()); } catch (e) { release(); console.error(`★시험 목록을 못 만들었다(git ls-files): ${e.message}`); process.exit(1); }
  const { files, ignored } = listed;
  console.error(`ℹ 실행 목록 ${files.length}개(git ls-files --cached --others --exclude-standard · Node 기본 패턴)`);
  console.error(`ℹ 제외한 ignored 매치 ${ignored.length}개${ignored.length ? ':' : ''}`);
  for (const f of ignored) console.error(`   - ${f}`);
  const len = files.reduce((n, f) => n + f.length + 3, 0);
  if (len > 30000) { release(); console.error(`★명령줄이 너무 길다(${len}자) — 목록을 나눠 돌리는 길이 필요하다`); process.exit(1); }
  if (files.length === 0) { release(); console.error('★돌릴 시험이 0개다 — 조용히 통과하지 않는다'); process.exit(1); }
  args = files;
}

const child = spawn(process.execPath, ['--test', ...args], { stdio: 'inherit' });
child.on('exit', (code, signal) => { release(); process.exit(code ?? (signal ? 1 : 0)); });
child.on('error', (e) => { release(); console.error(e); process.exit(1); });
