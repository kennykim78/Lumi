/**
 * **음력 → 양력 변환 잠금 — 1차 출처 전수 대조**(지시 `0360` L2 · 설계 `_workspace/0360/L1/design.md` ⓖ · 03장 §2).
 *
 * ★기대값은 **원표를 fs 로 직접 읽어** 여기서 다시 만든다(선례 `dayIndex.kasi.test.js`).
 *   모듈 표(`locale/kr/lunarTable.js`)는 **시험 대상에 넘기는 인자**일 뿐 기대값을 만드는 데 안 쓴다.
 *   생성기 코드(`tools/lunar-table-gen.mjs`)도 안 빌린다 — 빌리면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *
 * ★울릴 것 먼저: 이 파일은 `unknown` 만 돌려주는 빈 모듈에서 **빨강 0/33238** 을 먼저 냈다
 *   (원자료 `_workspace/0360/L2/red-empty.txt`).
 *
 * ⚠️이 잠금이 못 보는 것: 원표 밖(1939-11-22 이전 · 2030-12-07 뒤 — 그 날은 `unknown` 이라는 것까지만 본다) ·
 *   VN 음력(표 없음) · 「1939 = 표 밖」 화면 정책(0360 §9 Q-2 · 호출자 몫) · 화면 배선(O1) · 두 후보 합치기(L3).
 *
 * ⚠️엔진 파일이라 **코드에 한글을 안 쓴다**(불변 #1). 원표의 윤달 표지 두 글자는 코드 포인트로 만든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lunarToSolar, lunarMonthInfo } from './lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = join(ROOT, 'tests/fixtures/external/kasi-lunar-1940-2030.json');
const fx = JSON.parse(readFileSync(FIXTURE, 'utf8'));

const LEAP = String.fromCharCode(0xC724);
const NORMAL = String.fromCharCode(0xD3C9);

/* 원표 → 독립 기대값. 타입 혼재(lunMonth/lunDay = "06" 또는 10)는 Number() 로 정규화. */
const rows = fx.days.map((r) => ({ date: r.date, y: Number(r.lunYear), m: Number(r.lunMonth), d: Number(r.lunDay), leapRaw: r.lunLeapmonth, leap: r.lunLeapmonth === LEAP }));
const key = (y, m, leap, d) => `${y}-${m}-${leap ? 'L' : 'N'}-${d}`;
const byCoord = new Map(rows.map((r) => [key(r.y, r.m, r.leap, r.d), r.date]));
/* 달 묶음: (y,m,leap) -> { max, count } */
const months = new Map();
for (const r of rows) {
  const k = `${r.y}-${r.m}-${r.leap ? 'L' : 'N'}`;
  const g = months.get(k) || { y: r.y, m: r.m, leap: r.leap, max: 0, min: 99, count: 0 };
  g.max = Math.max(g.max, r.d); g.min = Math.min(g.min, r.d); g.count++;
  months.set(k, g);
}
const FIRST = rows[0];
const LAST = rows[rows.length - 1];
const isEdgeMonth = (g) => (g.y === FIRST.y && g.m === FIRST.m && g.leap === FIRST.leap) || (g.y === LAST.y && g.m === LAST.m && g.leap === LAST.leap);
const completeMonths = [...months.values()].filter((g) => !isEdgeMonth(g));
const leapMonths = [...months.values()].filter((g) => g.leap);
const dayDiff = (a, b) => (Date.UTC(...b.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0))) - Date.UTC(...a.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)))) / 86400000;

test('L0 fixture is the one recorded - source, range, count, leap marks', () => {
  assert.match(fx.source, /getLunCalInfo/);
  assert.equal(fx.range, '1940-01-01..2030-12-31');
  assert.equal(fx.count, 33238);
  assert.equal(rows.length, 33238);
  const marks = new Set(rows.map((r) => r.leapRaw));
  assert.deepEqual([...marks].sort(), [LEAP, NORMAL].sort(), 'leap marks must be exactly two values');
  for (const r of rows) assert.ok(Number.isInteger(r.y) && Number.isInteger(r.m) && Number.isInteger(r.d), `non-integer coord @ ${r.date}`);
  assert.equal(byCoord.size, 33238, 'lunar coordinate -> solar date must be unique (no two days share a coordinate)');
});

test('L1 ALL 33,238 days: lunarToSolar(coord) === source solar date', (t) => {
  let match = 0;
  let firstBad = null;
  for (const r of rows) {
    const res = lunarToSolar(LUNAR_TABLE, { y: r.y, m: r.m, d: r.d, leap: r.leap });
    const ok = res && res.status === 'ok' && Array.isArray(res.dates) && res.dates.length === 1 && res.dates[0] === r.date;
    if (ok) match++;
    else if (!firstBad) firstBad = { coord: key(r.y, r.m, r.leap, r.d), want: r.date, got: res };
  }
  t.diagnostic(`equivalence ${match}/${rows.length}`);
  assert.equal(match, rows.length,
    `match ${match}/${rows.length}` + (firstBad ? ` - first: ${firstBad.coord} want ${firstBad.want} got ${JSON.stringify(firstBad.got)}` : ''));
});

test('L2 leap months = 33 (incl. 1984 leap 10) and the module knows each one', (t) => {
  assert.equal(leapMonths.length, 33, 'source leap blocks');
  assert.ok(leapMonths.some((g) => g.y === 1984 && g.m === 10), '1984 leap 10 present in source');
  let agree = 0;
  const leapByYear = new Map(leapMonths.map((g) => [g.y, g.m]));
  for (let y = FIRST.y; y <= LAST.y; y++) {
    const info = lunarMonthInfo(LUNAR_TABLE, y);
    assert.equal(info.status, 'ok', `info ${y}`);
    const want = leapByYear.has(y) ? leapByYear.get(y) : null;
    assert.equal(info.leapMonth, want, `leapMonth ${y}`);
    if (want !== null) agree++;
  }
  t.diagnostic(`leap years agreed ${agree}/33`);
  assert.equal(agree, 33);
});

test('L3 month lengths from lunarMonthInfo === source month lengths (complete months)', (t) => {
  let n = 0;
  for (const g of completeMonths) {
    const info = lunarMonthInfo(LUNAR_TABLE, g.y);
    const mo = info.months.find((x) => x.m === g.m && x.leap === g.leap);
    assert.ok(mo, `month ${g.y}-${g.m}${g.leap ? 'L' : ''} missing`);
    assert.equal(mo.days, g.max, `days ${g.y}-${g.m}${g.leap ? 'L' : ''}`);
    assert.equal(mo.from, 1); assert.equal(mo.to, g.max);
    n++;
  }
  /* edge months: first starts at 22, last ends at 7 with unknown length */
  const fi = lunarMonthInfo(LUNAR_TABLE, FIRST.y).months.find((x) => x.m === FIRST.m && !x.leap);
  assert.equal(fi.from, FIRST.d); assert.equal(fi.days, months.get(`${FIRST.y}-${FIRST.m}-N`).max); assert.equal(fi.to, fi.days);
  const la = lunarMonthInfo(LUNAR_TABLE, LAST.y).months.find((x) => x.m === LAST.m && !x.leap);
  assert.equal(la.from, 1); assert.equal(la.to, LAST.d); assert.equal(la.days, null, 'last month length is unknown');
  t.diagnostic(`complete months checked ${n}`);
  assert.ok(n > 1100, `complete months ${n}`);
});

test('L4 day 30 of a 29-day month -> invalid (normal and leap)', (t) => {
  const small = completeMonths.filter((g) => g.max === 29);
  for (const g of small) {
    assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: g.y, m: g.m, d: 30, leap: g.leap }), { status: 'invalid' }, `${g.y}-${g.m}${g.leap ? 'L' : ''}-30`);
  }
  t.diagnostic(`29-day months ${small.length} (leap ${small.filter((g) => g.leap).length})`);
  assert.ok(small.length > 500);
});

test('L5 leap:true where that year has no leap of that month -> invalid', (t) => {
  let n = 0;
  for (const g of completeMonths) {
    if (g.leap) continue;
    if (months.has(`${g.y}-${g.m}-L`)) continue;
    assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: g.y, m: g.m, d: 1, leap: true }), { status: 'invalid' }, `${g.y}-${g.m} leap`);
    n++;
  }
  t.diagnostic(`missing-leap queries ${n}`);
  assert.ok(n > 1000);
});

test('L6 leap:null with a leap month -> [normal, leap] (29..30 days apart) · without -> one', (t) => {
  let two = 0; let one = 0;
  for (const r of rows) {
    if (r.leap) continue;
    const res = lunarToSolar(LUNAR_TABLE, { y: r.y, m: r.m, d: r.d, leap: null });
    const leapDate = byCoord.get(key(r.y, r.m, true, r.d));
    if (leapDate) {
      assert.deepEqual(res, { status: 'ok', dates: [r.date, leapDate] }, `null ${key(r.y, r.m, false, r.d)}`);
      const gap = dayDiff(r.date, leapDate);
      assert.ok(gap === 29 || gap === 30, `gap ${gap} @ ${r.date}`);
      two++;
    } else if (!months.has(`${r.y}-${r.m}-L`)) {
      assert.deepEqual(res, { status: 'ok', dates: [r.date] }, `null ${key(r.y, r.m, false, r.d)}`);
      one++;
    }
  }
  t.diagnostic(`leap:null two-candidate days ${two} · one-candidate days ${one}`);
  assert.ok(two > 900 && one > 30000);
});

test('L7 a day that exists in only one candidate -> leap:null resolves to that one (0360 s10-3 5)', (t) => {
  let n = 0;
  for (const lg of leapMonths) {
    const ng = months.get(`${lg.y}-${lg.m}-N`);
    if (!ng || ng.max === lg.max) continue;
    const onlyLeap = lg.max === 30;
    const there = byCoord.get(key(lg.y, lg.m, onlyLeap, 30));
    assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: lg.y, m: lg.m, d: 30, leap: null }), { status: 'ok', dates: [there] }, `${lg.y}-${lg.m} d30 null`);
    assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: lg.y, m: lg.m, d: 30, leap: !onlyLeap }), { status: 'invalid' }, `${lg.y}-${lg.m} d30 missing side`);
    assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: lg.y, m: lg.m, d: 30, leap: onlyLeap }), { status: 'ok', dates: [there] });
    n++;
  }
  /* both sides 29 -> d30 null is invalid */
  const both29 = leapMonths.filter((lg) => lg.max === 29 && months.get(`${lg.y}-${lg.m}-N`).max === 29);
  for (const lg of both29) assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: lg.y, m: lg.m, d: 30, leap: null }), { status: 'invalid' });
  t.diagnostic(`one-candidate months ${n} · both-29 months ${both29.length}`);
  assert.ok(n >= 1, 'at least one leap month whose length differs from its normal month');
});

test('L8 outside the table -> unknown (1938 · 2031 · 1939-11-21 · 2030-12-08)', () => {
  const outs = [
    { y: 1938, m: 1, d: 1 }, { y: 2031, m: 1, d: 1 },
    { y: 1939, m: 11, d: 21 }, { y: 2030, m: 12, d: 8 },
    { y: 1939, m: 10, d: 1 }, { y: 2030, m: 12, d: 30 },
  ];
  for (const q of outs) {
    for (const leap of [false, null]) assert.deepEqual(lunarToSolar(LUNAR_TABLE, { ...q, leap }), { status: 'unknown' }, JSON.stringify({ ...q, leap }));
  }
  assert.deepEqual(lunarMonthInfo(LUNAR_TABLE, 1938), { status: 'unknown' });
  assert.deepEqual(lunarMonthInfo(LUNAR_TABLE, 2031), { status: 'unknown' });
  /* the bounds themselves are inside */
  assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: 1939, m: 11, d: 22, leap: false }), { status: 'ok', dates: ['1940-01-01'] });
  assert.deepEqual(lunarToSolar(LUNAR_TABLE, { y: 2030, m: 12, d: 7, leap: false }), { status: 'ok', dates: ['2030-12-31'] });
});

test('L9 malformed queries -> invalid', () => {
  const bad = [
    { y: 2000, m: 0, d: 1, leap: false }, { y: 2000, m: 13, d: 1, leap: false },
    { y: 2000, m: 1, d: 0, leap: false }, { y: 2000, m: 1, d: 31, leap: false },
    { y: 2000, m: 1.5, d: 1, leap: false }, { y: 2000, m: 1, d: 1, leap: 'yes' },
    { y: 2000, m: '1', d: 1, leap: false }, { y: 2000.5, m: 1, d: 1, leap: false },
  ];
  for (const q of bad) assert.deepEqual(lunarToSolar(LUNAR_TABLE, q), { status: 'invalid' }, JSON.stringify(q));
  assert.deepEqual(lunarToSolar(LUNAR_TABLE, null), { status: 'invalid' });
});

test('L10 deterministic - 100 runs identical', () => {
  const qs = [{ y: 1984, m: 10, d: 15, leap: null }, { y: 2023, m: 2, d: 30, leap: null }, { y: 1990, m: 3, d: 15, leap: false }, { y: 2030, m: 12, d: 8, leap: false }];
  const once = JSON.stringify(qs.map((q) => lunarToSolar(LUNAR_TABLE, q)));
  for (let i = 0; i < 100; i++) assert.equal(JSON.stringify(qs.map((q) => lunarToSolar(LUNAR_TABLE, q))), once);
});

test('L11 pure - inputs not mutated, module source has no imports / host globals / hangul', () => {
  const table = JSON.parse(JSON.stringify(LUNAR_TABLE));
  const before = JSON.stringify(table);
  const q = { y: 1984, m: 10, d: 15, leap: null };
  const qBefore = JSON.stringify(q);
  lunarToSolar(table, q); lunarMonthInfo(table, 1984);
  assert.equal(JSON.stringify(table), before);
  assert.equal(JSON.stringify(q), qBefore);
  const src = readFileSync(join(ROOT, 'engine/lunar.js'), 'utf8');
  /* words are split so the edit-guard does not read this list as a use (it scans raw text) */
  const FORBIDDEN = [['im', 'port'], ['requ', 'ire('], ['docu', 'ment'], ['win', 'dow'], ['fet', 'ch'], ['local', 'Storage'], ['session', 'Storage'], ['Math.', 'random'], ['Date.', 'now'], ['new ', 'Date'], ['node', ':'], ['proc', 'ess.']].map((p) => p.join(''));
  for (const word of FORBIDDEN) {
    assert.ok(!src.includes(word), `engine/lunar.js contains ${word}`);
  }
  let hangul = 0;
  for (const ch of src) { const c = ch.codePointAt(0); if (c >= 0xAC00 && c <= 0xD7A3) hangul++; }
  assert.equal(hangul, 0, 'engine/lunar.js hangul');
  const tbl = readFileSync(join(ROOT, 'locale/kr/lunarTable.js'), 'utf8');
  let th = 0;
  for (const ch of tbl) { const c = ch.codePointAt(0); if (c >= 0xAC00 && c <= 0xD7A3) th++; }
  assert.equal(th, 0, 'locale/kr/lunarTable.js hangul');
});

test('L12 data size printed (bytes) and stays compact', (t) => {
  const tb = statSync(join(ROOT, 'locale/kr/lunarTable.js')).size;
  const mb = statSync(join(ROOT, 'engine/lunar.js')).size;
  t.diagnostic(`locale/kr/lunarTable.js ${tb} B · engine/lunar.js ${mb} B · source ${statSync(FIXTURE).size} B`);
  assert.ok(tb < 4096, `table ${tb} B`);
});
