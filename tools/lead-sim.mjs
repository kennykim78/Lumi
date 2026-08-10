/**
 * `LEAD_WEIGHT` 발동률 시뮬레이션 (DW-2R R1 · 2026-08-09).
 *
 * ★**판정 재현성 ≠ 측정값 재현성.** 이 도구는 **수를 낸다** — 그 수가 보고서에 인용되므로
 *   **고정 격자 · 난수 0 · N회 원자료 동일**이어야 한다. 격자는 아래에 박혀 있고 인자를 안 받는다.
 *
 * ⚠️ **이 검사가 못 보는 것(일회성검증이므로 _출력에_ 적는다):**
 *   · 격자는 **고정 생일 12 × 고정 날짜 365** 다. 실제 사용자 분포가 아니다.
 *   · **절기 규칙은 애초에 없다**(표 부재 · `engine/lead.js` 헤더) — 0 이 아니라 **미구현**이다.
 *   · **연출 리듬(7일 연속 방문)은 표시 계층 격리분**이라 이 시뮬레이션 밖이다.
 * ⚠️ **잘못 셀 수 있는 것:** 규칙은 **첫 매치**만 픽에 쓰이므로 `발동` 합 > 365 다.
 *   `픽` 과 `발동` 은 다른 축이다 — 둘 다 찍는다.
 *
 *   node tools/lead-sim.mjs
 */
import { leadEngine, firedRules, LEAD_ENGINES, RULES } from '../engine/lead.js';
import { sep } from 'node:path';

/** 고정 격자 — 바꾸면 과거 인용 수치가 무효가 된다. 바꿀 땐 사유를 여기 적는다. */
export const BIRTHS = Object.freeze([
  '1988-01-15', '1990-03-03', '1991-07-29', '1993-05-21', '1995-11-08', '1997-02-14',
  '1999-09-30', '2000-12-25', '2002-04-06', '2004-06-18', '2006-10-11', '2008-08-08',
]);
export const YEAR = 2026;

/**
 * **개인 시계열** — 집계 분포가 못 보는 축.
 * `13d` 캡션이 약속한 것은 균등이 아니라 **"그날그날 먼저 말을 거는 쪽이 달라져요"** 다.
 * 그게 **개인에게** 참인지는 비율이 아니라 **연속 길이·전환 횟수**로만 알 수 있다.
 * ★ 집필량 기준은 발동률이 아니라 **연속 노출 최대 길이**다 — 몰려 나오는 엔진이 반복을 만든다.
 */
export function sequence(birth, year = YEAR, days = 365) {
  const seq = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10);
    seq.push(leadEngine(birth, d).engine);
  }
  let switches = 0;
  const runMax = Object.fromEntries(LEAD_ENGINES.map((e) => [e, 0]));
  let cur = seq[0], run = 1;
  for (let i = 1; i < seq.length; i += 1) {
    if (seq[i] === cur) { run += 1; continue; }
    runMax[cur] = Math.max(runMax[cur], run);
    switches += 1; cur = seq[i]; run = 1;
  }
  runMax[cur] = Math.max(runMax[cur], run);
  return { seq, switches, runMax, longest: Math.max(...Object.values(runMax)) };
}

export function simulate() {
  const pick = Object.fromEntries(LEAD_ENGINES.map((e) => [e, 0]));
  const fired = Object.fromEntries(RULES.map((r) => [r.id, 0]));
  let noRule = 0, days = 0;
  for (const b of BIRTHS) {
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(Date.UTC(YEAR, 0, 1 + i)).toISOString().slice(0, 10);
      const r = leadEngine(b, d);
      pick[r.engine] += 1; days += 1;
      if (r.rule === null) noRule += 1;
      for (const id of firedRules(b, d)) fired[id] += 1;
    }
  }
  return { pick, fired, noRule, days, births: BIRTHS.length };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replaceAll(sep, '/')}`) {
  const s = simulate();
  const pct = (n) => `${((n / s.days) * 100).toFixed(1)}%`;
  console.log(`격자 고정 — 생일 ${s.births} × ${YEAR}년 365일 = ${s.days} 표본 (난수 0)\n`);
  console.log('  픽(첫 매치 1개)');
  for (const e of LEAD_ENGINES) console.log(`    ${e.padEnd(11)} ${String(s.pick[e]).padStart(5)}  ${pct(s.pick[e])}`);
  console.log(`    ${'무규칙일'.padEnd(9)} ${String(s.noRule).padStart(5)}  ${pct(s.noRule)}  ← 이유 = 엔진 정체성 폴백`);
  console.log('\n  발동(중복 포함 · 픽과 다른 축)');
  for (const r of RULES) console.log(`    ${r.id.padEnd(18)} ${String(s.fired[r.id]).padStart(5)}  ${pct(s.fired[r.id])}`);
  console.log('\n  개인 시계열(생일별 · 365일) — **집계 분포가 못 보는 축**');
  console.log(`    ${'생일'.padEnd(12)}전환  최장  ${LEAD_ENGINES.map((e) => e.slice(0, 5).padStart(7)).join('')}`);
  const maxRun = Object.fromEntries(LEAD_ENGINES.map((e) => [e, 0]));
  for (const b of BIRTHS) {
    const q = sequence(b);
    for (const e of LEAD_ENGINES) maxRun[e] = Math.max(maxRun[e], q.runMax[e]);
    console.log(`    ${b.padEnd(12)}${String(q.switches).padStart(4)}  ${String(q.longest).padStart(4)}  `
      + LEAD_ENGINES.map((e) => String(q.runMax[e]).padStart(7)).join(''));
  }
  console.log('\n  ★**엔진별 연속 노출 최대** = 최소 집필량 하한(발동률이 아니라 이 수를 덮어야 한다)');
  for (const e of LEAD_ENGINES) console.log(`    ${e.padEnd(11)} ${String(maxRun[e]).padStart(3)}일 연속`);
  console.log('\n⚠️ 격자는 고정 12생일 × 365일 — 실제 사용자 분포가 아니다.');
  console.log('⚠️ 절기 규칙은 0이 아니라 **미구현**이다(절기표 부재).');
  console.log('⚠️ 연출 리듬(7일 연속 방문)은 표시 계층 격리분이라 이 수 밖이다.');
}
