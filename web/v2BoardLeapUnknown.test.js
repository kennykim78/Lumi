/**
 * v2 보드 × 윤달 「몰라요」 ∧ 두 후보인 나 — **평달로 조용히 채우지 않는다** 잠금(판정 `0364 §2-2` L5 B1 · 03장 §2 · L4 `judgeCouple` 꼴).
 *
 * 앞 판: 보드가 `people[0] = {birth, hour}` 로 후보 · 달력 칸을 버려 평달 후보 하나의 양력 결과가 노트 없이 섰다.
 *
 * 자(화면 go 핸들러가 부르는 `boardMe` → `allPairs` → `boardLensTexts` 를 노드에서 잰다 · DOM 0):
 *   BL1 ★표본 ≥ 30 쌍 × 보드 6(2인 3 · 3인 3) — 내가 낀 쌍의 relation 이 평달 후보 단독 값과 같은 셀 = 0 ·
 *       나 쪽 방향(`directional.bToA`) 전부 null · 던짐 0. 대조: 평달 후보 한 벌(앞 판 꼴)이면 샘 > 0(자가 실제로 무는지).
 *   BL2 ★양력 · 윤달 확정(예/아니요) · 한 후보 날 — `boardMe` = 앞 판 `{birth, hour}`(표본 ≥ 100 셀, 출력 바이트 동일).
 *   BL3 ★배선 — 화면 파일의 코드 줄(주석 뺀)에서 `people` 첫째가 `boardMe(person)` 이고 `{ birth: person.birth, hour: person.hour }` 가 0.
 *
 * ⚠️★**이 자가 못 보는 것**: DOM(렌더) · 959 쌍 전수(원자료 `_workspace/0364/L5/` sweep) · 시 있는 판 · vi · 다른 날 ·
 *   ★리포트(B2)는 이 자가 안 본다 — 합친 트레이스를 `reportTexts` 가 못 받아 이 회차에 안 고쳤다(`_workspace/0364/L5/probe-report.txt`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE } from '../locale/kr/lunarTable.js';
import { judgeInputOf } from './lunarJudgeInput.js';
import { allPairs, boardLensTexts, boardMe } from './screens/v2-board-lenses.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (n) => JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2', n), 'utf8'));
const STEP = rd('step.json');
const BOARD = rd('board.json');
const WHEN = '2026-10-15';
const J = (x) => JSON.stringify(x);
const pad = (n) => String(n).padStart(2, '0');

const P = [{ birth: '1990-05-15' }, { birth: '1985-12-24' }, { birth: '2000-01-01' }];
const BOARDS = [[P[0]], [P[1]], [P[2]], [P[0], P[1]], [P[0], P[2]], [P[1], P[2]]];

/* 윤달 달 전수(0360 L3 · 0362 L4 와 같은 집합) → 두 후보 날 959. */
const TWO = [];
const ONE = [];
const first = LUNAR_TABLE.firstYear;
for (let y = first; y < first + LUNAR_TABLE.years.length; y += 1) {
  const info = lunarMonthInfo(LUNAR_TABLE, y);
  if (info.status !== 'ok' || info.leapMonth === null) continue;
  for (let d = 1; d <= 30; d += 1) {
    const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
    if (r.status !== 'ok') continue;
    (r.dates.length === 2 ? TWO : ONE).push({ lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates });
  }
}
const personOf = (row, leap, hour) => {
  const cal = { cal: 'lunar', lunar: row.lunar, leap };
  const birth = leap === true ? row.dates[1] : row.dates[0];
  return { ...judgeInputOf({ birth, hour, cal }, LUNAR_TABLE), cal };
};
const boardOf = (me, others) => {
  const pairs = allPairs([me, ...others.map((o) => ({ birth: o.birth }))], WHEN);
  return { pairs, texts: boardLensTexts(STEP, pairs, BOARD) };
};
const mine = (b) => J(b.pairs.filter((p) => p.i === 0).map((p) => p.relation));

test('BL0 fixture — 959 쌍 · 25 한 후보 날(0360 L3 · 0362 L4 와 같은 집합)', () => {
  assert.equal(TWO.length, 959);
  assert.equal(ONE.length, 25);
});

test('BL1 ★두 후보인 나 — 평달 후보 단독과 같은 셀 0 · 나 쪽 방향 null (표본 ≥ 30 쌍 × 보드 6)', () => {
  const sample = TWO.filter((_, i) => i % 30 === 0);
  assert.ok(sample.length >= 30, `표본 ${sample.length}`);
  let cells = 0;
  let ctlLeak = 0;
  for (const row of sample) {
    const me = personOf(row, null);
    assert.ok(Array.isArray(me.birthCandidates));
    for (const others of BOARDS) {
      const got = boardOf(boardMe(me), others);
      const nor = boardOf({ birth: row.dates[0] }, others);
      const lp = boardOf({ birth: row.dates[1] }, others);
      assert.ok(got.pairs.filter((p) => p.i === 0).every((p) => p.relation.directional.bToA === null), '★나 쪽 일주(평달 후보)를 읽는 방향이 섰다');
      if (mine(nor) !== mine(lp)) {
        assert.notEqual(mine(got), mine(nor), `★평달 후보 단독 값과 같다 — ${row.lunar} ${J(others)}`);
        cells += 1;
      }
      // 대조 — 앞 판 꼴(평달 후보 한 벌)을 같은 자로 재면 샌다
      const old = boardOf({ birth: me.birth, hour: me.hour }, others);
      if (mine(nor) !== mine(lp) && mine(old) === mine(nor)) ctlLeak += 1;
    }
  }
  assert.ok(cells >= 30, `비교된 셀 ${cells}`);
  assert.ok(ctlLeak > 0, '대조가 무너졌다 — 앞 판 꼴도 안 샌다(자가 안 문다)');
});

test('BL2 ★양력 · 윤달 확정 · 한 후보 날 — boardMe = 앞 판 {birth, hour} 바이트 동일 (표본 ≥ 100)', () => {
  const people = [];
  for (const row of TWO.filter((_, i) => i % 40 === 0)) {
    people.push({ birth: row.dates[1] }, { birth: row.dates[1], hour: 7 });
    for (const leap of [false, true]) for (const hour of [undefined, 7]) people.push(personOf(row, leap, hour));
  }
  for (const row of ONE) people.push(personOf(row, null), personOf(row, null, 7));
  assert.ok(people.length >= 100, `표본 ${people.length}`);
  for (const person of people) {
    assert.equal(person.birthCandidates, undefined);
    assert.equal(J(boardMe(person)), J({ birth: person.birth, hour: person.hour }), `me 가 달라졌다 — ${J(person)}`);
    const others = BOARDS[3];
    assert.equal(J(boardOf(boardMe(person), others)), J(boardOf({ birth: person.birth, hour: person.hour }, others)));
  }
});

test('BL3 ★배선 — people 첫째는 boardMe(person) 통째 · 옛 {birth, hour} 꼴 0', () => {
  const src = readFileSync(join(ROOT, 'web/screens/v2-board-lenses.js'), 'utf8');
  const code = src.split('\n').filter((l) => {
    const s = l.trim();
    return !(s.startsWith('*') || s.startsWith('/*') || s.startsWith('//'));
  });
  const peopleLines = code.filter((l) => /const people = \[/.test(l));
  assert.equal(peopleLines.length, 1);
  assert.ok(peopleLines[0].includes('boardMe(person)'), '★보드가 나를 boardMe 로 안 만든다');
  assert.equal(code.filter((l) => l.includes('{ birth: person.birth, hour: person.hour }') && !l.includes('const me')).length, 0);
});
