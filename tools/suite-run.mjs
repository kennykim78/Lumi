#!/usr/bin/env node
/**
 * `npm test` 의 실체 — 잠금(`_suite-lock.mjs`)을 잡고 `node --test` 를 돌린다(`0336 §3 A7`).
 * qa-gate 의 tests 축도 `npm test` 를 부르므로 **같은 문**을 지난다. 겹치면 「겹침」을 찍고 종료 75.
 * 인자는 그대로 `node --test` 에 넘긴다. 환경변수 `LUMI_SUITE_LOCK_KIND` 로 주인 이름을 적는다(기본 `suite`).
 */
import { spawn } from 'node:child_process';
import { tryAcquire, overlapMessage, OVERLAP_EXIT, lockFile } from './_suite-lock.mjs';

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

const child = spawn(process.execPath, ['--test', ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', (code, signal) => { release(); process.exit(code ?? (signal ? 1 : 0)); });
child.on('error', (e) => { release(); console.error(e); process.exit(1); });
