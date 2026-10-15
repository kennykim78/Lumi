/**
 * `web/lunarJudgeInput.js` 잠금 — 음력 메타 → 판정 입력 하나(판정 `0360` §11-5 · Q-4).
 *
 *   I1 메타 없음 · 양력 메타 → `{birth, hour}` 그대로 · 그 입력의 트레이스 = 옛 호출과 바이트 동일.
 *   I2 「몰라요」 ∧ 두 후보 959 → `birthCandidates[평달, 윤달]` · 트레이스 한 벌(`natal: {}`).
 *   I3 「몰라요」 ∧ 그 날이 한 달에만(25) → 있는 쪽 값으로 확정 · `confirmed` · `birthCandidates` 없음.
 *   I4 윤달 없는 해의 「몰라요」 → `leapMonth:false` 확정(03장 §2 첫 줄).
 *   I5 모르면 터진다 — 표 밖 · 없는 날 · 저장 양력과 안 맞는 메타 · 모르는 꼴.
 *   I6 `planFor` 가 이 입력을 그대로 먹는다(959 · 결정론).
 * ⚠️안 보는 것: `lumi:selfBirthCal` 읽기(O1) · 화면 배선(O1) · VN 표(없다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeInputOf } from './lunarJudgeInput.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { judgeToday, LEAP_REASON } from '../engine/judge.js';
import { planFor } from '../engine/plan.js';
import { DAEUN_REASON } from './v2StepKeys.js';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);
const pad = (n) => String(n).padStart(2, '0');

function leapMonthDays() {
  const two = [];
  const one = [];
  const first = LUNAR_TABLE.firstYear;
  for (let y = first; y < first + LUNAR_TABLE.years.length; y++) {
    const info = lunarMonthInfo(LUNAR_TABLE, y);
    if (info.status !== 'ok' || info.leapMonth === null) continue;
    for (let d = 1; d <= 30; d++) {
      const normal = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: false });
      const leap = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: true });
      const row = { lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, normal, leap };
      if (normal.status === 'ok' && leap.status === 'ok') two.push(row);
      else if (normal.status === 'ok' || leap.status === 'ok') one.push(row);
    }
  }
  return { two, one };
}
const DAYS = leapMonthDays();

test('I1 no meta / solar meta -> the current input, and its trace is byte-identical to the old call', () => {
  for (const who of [{ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }]) {
    for (const cal of [undefined, null, { cal: 'solar' }]) {
      const inp = judgeInputOf({ ...who, cal });
      assert.deepEqual(inp, { birth: who.birth, hour: who.hour });
      assert.equal(J(judgeToday({ ...inp, when: WHEN }, {})), J(judgeToday({ birth: who.birth, hour: who.hour, when: WHEN }, {})));
    }
  }
});

test('I2 unknown leap with two candidates -> birthCandidates [normal, leap] and one merged trace (959)', () => {
  assert.equal(DAYS.two.length, 959);
  for (const row of DAYS.two) {
    const birth = row.normal.dates[0];
    const inp = judgeInputOf({ birth, cal: { cal: 'lunar', lunar: row.lunar, leap: null } }, LUNAR_TABLE);
    assert.deepEqual(inp.birthCandidates, [row.normal.dates[0], row.leap.dates[0]]);
    assert.equal(inp.leapMonth, null);
    assert.equal(inp.lunarDate, row.lunar);
    const t = judgeToday({ ...inp, when: WHEN });
    assert.deepEqual(t.natal, {});
    assert.equal(t.input.birthDate, null);
    assert.equal(t.input.confidence.calendar, 'partial');
  }
});

test('I3 unknown leap but the day exists in one month only -> confirmed with the side that exists (25)', () => {
  assert.equal(DAYS.one.length, 25);
  for (const row of DAYS.one) {
    const side = row.leap.status === 'ok';
    const birth = side ? row.leap.dates[0] : row.normal.dates[0];
    const inp = judgeInputOf({ birth, cal: { cal: 'lunar', lunar: row.lunar, leap: null } }, LUNAR_TABLE);
    assert.equal(inp.leapMonth, side, row.lunar);
    assert.equal('birthCandidates' in inp, false);
    const t = judgeToday({ ...inp, when: WHEN });
    assert.equal(t.input.confidence.calendar, 'confirmed');
    assert.equal(t.input.birthDate, birth);
    assert.equal(typeof t.natal.dayStem, 'number');
  }
});

test('I4 unknown leap in a year without that leap month -> leapMonth false, confirmed', () => {
  const r = lunarToSolar(LUNAR_TABLE, { y: 1990, m: 3, d: 15, leap: false });
  const inp = judgeInputOf({ birth: r.dates[0], cal: { cal: 'lunar', lunar: '1990-03-15', leap: null } }, LUNAR_TABLE);
  assert.deepEqual(inp, { birth: r.dates[0], hour: undefined, calendar: 'lunar', leapMonth: false, lunarDate: '1990-03-15' });
  assert.equal(judgeToday({ ...inp, when: WHEN }).input.confidence.calendar, 'confirmed');
});

test('I5 unknowns throw — out of table, no such day, stored birth mismatch, unknown shapes', () => {
  const row = DAYS.two[0];
  const bad = [
    [{ birth: '1930-01-01', cal: { cal: 'lunar', lunar: '1930-01-01', leap: false } }],
    [{ birth: '1990-04-10', cal: { cal: 'lunar', lunar: '1990-02-30', leap: false } }],
    [{ birth: row.leap.dates[0], cal: { cal: 'lunar', lunar: row.lunar, leap: null } }],
    [{ birth: '1990-05-17', cal: { cal: 'lunar', lunar: '1990-03-15', leap: false } }],
    [{ birth: '1990-05-17', cal: { cal: 'moon' } }],
    [{ birth: '1990-05-17', cal: { cal: 'lunar', lunar: '1990-03-15', leap: 'no' } }],
    [{ birth: '1990-05-17', cal: 'lunar' }],
  ];
  for (const [who] of bad) assert.throws(() => judgeInputOf(who, LUNAR_TABLE), TypeError, J(who));
});

test('I7 the new currentReason has no pack sentence yet — the report renderer THROWS on it (0360 s11-4 · no landing)', () => {
  const row = DAYS.two[0];
  const t = judgeToday({ ...judgeInputOf({ birth: row.normal.dates[0], cal: { cal: 'lunar', lunar: row.lunar, leap: null } }, LUNAR_TABLE), when: WHEN });
  assert.equal(t.flow.daeun.currentReason, LEAP_REASON);
  assert.equal(Object.prototype.hasOwnProperty.call(DAEUN_REASON, LEAP_REASON), false,
    'leap-unknown landed in DAEUN_REASON — that landing belongs to the report-door wave (09 branch 8 -> 9 · 12 golden)');
  /* 렌더러의 이유 함수는 내보내지 않는다 — 소스에서 그 함수 하나를 떼어 **그대로 실행**한다(던지기 전 줄만 돈다).
     ⛔못 떼면 터진다(빈 문자열로 통과 0). */
  const src = readFileSync(join(ROOT, 'web/screens/v2-report-sections.js'), 'utf8');
  const head = 'function daeunReason(';
  const at = src.indexOf(head);
  assert.ok(at >= 0, 'daeunReason not found in the report renderer');
  const end = src.indexOf('\n}\n', at);
  assert.ok(end > at, 'daeunReason body end not found');
  const fn = new Function('DAEUN_REASON', `${src.slice(at, end + 2)}\nreturn daeunReason;`)(DAEUN_REASON);
  assert.throws(() => fn(LEAP_REASON, {}), /unknown daeun currentReason 'leap-unknown'/);
});

test('I6 planFor eats the helper output as is — no throw, deterministic (959)', () => {
  for (const row of DAYS.two) {
    const inp = judgeInputOf({ birth: row.normal.dates[0], cal: { cal: 'lunar', lunar: row.lunar, leap: null } }, LUNAR_TABLE);
    assert.equal(J(planFor(inp, WHEN)), J(planFor(inp, WHEN)));
  }
});
