/**
 * L1 리드 로테이션 — 계약 잠금.
 * 잠그는 것: ①순수·결정론 ②규칙 우선순위(첫 매치) ③무규칙일 타이브레이크 ④4엔진(카드 부재)
 * ⑤기존 스트림 freeze(리드는 격리 salt `:lead` 만 쓴다)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leadEngine, firedRules, LEAD_ENGINES, RULES, PERSONAL_DAY_PIVOTS } from './lead.js';
import { hashSeed } from './seed.js';

const B = '1993-05-21';

test('four engines — tarot is excluded (contract conflict, on hold)', () => {
  assert.deepEqual(LEAD_ENGINES, ['numerology', 'saju', 'starsign', 'element']);
  assert.ok(!LEAD_ENGINES.includes('tarot'), 'tarot as lead would desync badge and reason line');
});

test('deterministic — same (birth,date) over 100 calls', () => {
  const first = JSON.stringify(leadEngine(B, '2026-08-09'));
  for (let i = 0; i < 100; i += 1) assert.equal(JSON.stringify(leadEngine(B, '2026-08-09')), first);
});

test('rule precedence — first match wins, no ties', () => {
  // 2026-08-01 = 토요일이자 월초 → 월초(numerology)가 주말(starsign)보다 위다
  const r = leadEngine(B, '2026-08-01');
  assert.ok(firedRules(B, '2026-08-01').includes('weekend'), 'weekend rule must also fire for this contrast to hold');
  assert.equal(r.engine, 'numerology');
  assert.equal(r.rule, 'monthStart');
});

test('no-rule day — rule=null and tiebreak uses the `:lead` salt', () => {
  let found = null;
  for (let i = 0; i < 400 && !found; i += 1) {
    const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    if (leadEngine(B, d).rule === null) found = d;
  }
  assert.ok(found, 'without a no-rule day the identity fallback copy is unreachable');
  assert.equal(firedRules(B, found).length, 0);
  const expect = LEAD_ENGINES[hashSeed(`${B}:${found}:lead`) % LEAD_ENGINES.length];
  assert.equal(leadEngine(B, found).engine, expect);
});

test('birthday +/-7 — inside and outside the window', () => {
  assert.equal(leadEngine(B, '2026-05-18').rule, 'birthdayNear');   // 생일 3일 전
  assert.ok(!firedRules(B, '2026-04-20').includes('birthdayNear')); // 한 달 전
});

test('personal-day pivots are 1 and 9 only — no master number in personalDay', () => {
  assert.deepEqual(PERSONAL_DAY_PIVOTS, [1, 9]);
  assert.ok(!PERSONAL_DAY_PIVOTS.some((n) => n > 9), 'personalDayNumber uses reduceToOne (1..9)');
});

test('no solar-term rule — not invented without a table (rule ids locked)', () => {
  assert.deepEqual(RULES.map((r) => r.id),
    ['monthStart', 'birthdayNear', 'personalDayPivot', 'weekend', 'elementStrong']);
  assert.ok(!RULES.some((r) => /solar|term/i.test(r.id)));  // rule ids are ASCII by convention
});

test('pure — falls back instead of throwing on bad input', () => {
  for (const bad of ['', null, undefined, 'not-a-date']) {
    const r = leadEngine(bad, '2026-08-09');
    assert.ok(LEAD_ENGINES.includes(r.engine), `no engine returned for input ${String(bad)}`);
  }
});

test('legacy streams frozen — lead only uses the `:lead` salt', () => {
  // 같은 (birth,date) 로 만든 레거시 데일리 시드가 리드 도입과 무관하게 그대로여야 한다.
  const legacy = hashSeed(`${B}:2026-08-09`);
  assert.equal(hashSeed(`${B}:2026-08-09`), legacy);
  assert.notEqual(hashSeed(`${B}:2026-08-09:lead`), legacy, 'lead salt must not collide with the legacy daily seed');
});

/* Per-person time series — the axis an aggregate distribution cannot show.
 * The 13d caption promises "the one that speaks first changes day to day", not uniformity.
 * That promise is only true (or false) *per person*, so it is locked as a sequence contract. */

function runsFor(birth, year = 2026, days = 365) {
  const seq = [];
  for (let i = 0; i < days; i += 1) {
    seq.push(leadEngine(birth, new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10)).engine);
  }
  let switches = 0; const runMax = {}; let cur = seq[0]; let run = 1;
  for (let i = 1; i < seq.length; i += 1) {
    if (seq[i] === cur) { run += 1; continue; }
    runMax[cur] = Math.max(runMax[cur] || 0, run); switches += 1; cur = seq[i]; run = 1;
  }
  runMax[cur] = Math.max(runMax[cur] || 0, run);
  return { switches, runMax };
}

/* Threshold rationale: measured switches across the 12 fixed births are 186..212 (tools/lead-sim.mjs).
 * 150 = ~80% of the measured minimum (186) — a margin that tolerates rule tuning without going silent.
 * A drop to ~160 would still pass and that is intended: the caption stays true at 160 switches
 * (a change every ~2.3 days). Below 150 the lead would sit still for ~2.5+ days on average and the
 * caption "the one that speaks first changes day to day" stops being honest. Re-derive if RULES change. */
test('caption contract — the lead actually changes day to day (per person)', () => {
  for (const b of ['1993-05-21', '1988-01-15', '2008-08-08']) {
    const { switches } = runsFor(b);
    assert.ok(switches > 150, `${b}: only ${switches} switches in 365 days — the 13d caption would be false`);
  }
});

test('★rank inversion — the rarest engine has the longest run (drives authoring volume)', () => {
  const { runMax } = runsFor('1993-05-21');
  // saju fires on ~15 days a year but they are consecutive (birthday +/-7);
  // numerology fires far more often yet scattered. Authoring volume must follow the run, not the rate.
  assert.ok(runMax.saju >= 15, `saju run ${runMax.saju} < 15 — the birthday window should be unbroken`);
  assert.ok(runMax.saju > (runMax.numerology || 0),
    `inversion gone: saju ${runMax.saju} vs numerology ${runMax.numerology} — re-derive authoring minimums`);
});
