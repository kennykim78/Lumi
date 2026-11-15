/**
 * AGG-M 자(`tools/board-aggregate-measure.mjs`) 규율 잠금 — **자기 자신을 울리는 뮤턴트가 있는 시험**(0433 행 8).
 *
 * ★기대값 열은 **엔진 규칙을 베끼지 않는다**: 다중항 합성(`expectedMax`)을 **전수 열거**(`bruteMax`)와 대조하고, 같은 합성에
 *   원소 수만 4 로 바꾼 뮤턴트가 **달라 보이는지**(= 대조가 울릴 수 있는지) 따로 본다.
 * ⚠️ 이 시험이 안 보는 것: 실사용 원소 분포 · 문턱이 옳은가(판정 0) · 도구의 출력 문장 표현(숫자 줄 구조만 본다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  measure, render, expectedMax, expectedRates, bruteMax, shownByDefinition, withTraps, syntheticMembers,
  NONDET, SIZES, ELEMENTS,
} from './board-aggregate-measure.mjs';
import { aggregateVerdict } from '../engine/aggregate.js';
import { generateBoard } from '../engine/board.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOL = normalize(join(HERE, 'board-aggregate-measure.mjs'));
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const distOf = (m) => [...m.entries()];

test('A1 ★기대값 = 전수 열거 — n 3~7 에서 최다 수 분포가 다중항 합성과 같다(확률 합 1)', () => {
  for (const n of [3, 4, 5, 6, 7]) {
    const a = expectedMax(n), b = bruteMax(n);
    assert.deepEqual([...a.keys()], [...b.keys()], `n=${n} 최다 수 집합`);
    for (const [c, p] of a) assert.ok(near(p, b.get(c)), `n=${n} c=${c} 합성 ${p} ≠ 열거 ${b.get(c)}`);
    assert.ok(near([...a.values()].reduce((x, y) => x + y, 0), 1), `n=${n} 확률 합`);
  }
});

test('A1b ★대조가 울릴 수 있다 — 원소를 4 가지로 바꾼 뮤턴트(expectedMax(n, 4))는 전수 열거(5 가지)와 다르다(n 3~7 전부)', () => {
  let differs = 0;
  for (const n of [3, 4, 5, 6, 7]) {
    const mut = expectedMax(n, 4), ref = bruteMax(n);
    const same = mut.size === ref.size && [...mut].every(([c, p]) => ref.has(c) && near(p, ref.get(c), 1e-6));
    if (!same) differs += 1;
  }
  assert.equal(differs, 5, '뮤턴트가 안 울린 n 이 있다 — 대조가 원소 수를 못 본다');
});

test('A2 ★닫힌 꼴 — 4 명 방 「둘 이상 같은 원소」 = 1 − 5·4·3·2/5⁴ (80.8%) · 카드는 최다 정확히 2 인 판뿐 · 3 명 방은 카드가 못 선다', () => {
  assert.ok(near(expectedRates(4).ge2, 1 - (5 * 4 * 3 * 2) / 5 ** 4));
  assert.ok(near(expectedRates(4).shown, expectedMax(4).get(2)), '4 명: 서는 확률 = 최다 2 의 확률');
  assert.ok(expectedRates(4).shown < expectedRates(4).ge2, '서는 확률이 「둘 이상」보다 작아야 한다(3 명 최다는 지목)');
  assert.equal(expectedRates(3).shown, 0, '3 명: c=2 면 나머지 1 명');
  assert.ok(near(expectedRates(3).ge2, 1 - (5 * 4 * 3) / 5 ** 3));
});

test('A3 ★정의 대조 — shownByDefinition 이 엔진 aggregateVerdict.ok 와 (n 0~12 × c 0~n) 전 칸 같다(두 정의의 일치를 수로)', () => {
  let cells = 0;
  for (let n = 0; n <= 12; n += 1) for (let c = 0; c <= n; c += 1) {
    cells += 1;
    assert.equal(shownByDefinition(c, n), aggregateVerdict(c, n).ok, `n=${n} c=${c}`);
  }
  assert.equal(cells, 91);
});

const R = measure({ boards: 120 });

test('A4 ★실측 — 엔진 aggregate 와 정의가 어긋나는 판 0 · 인원 8 종 × 120 판 = 960 판 · 원자료 행 수 일치', () => {
  assert.equal(R.rows.length, SIZES.length);
  assert.equal(R.raw.length, 960);
  for (const w of R.rows) assert.equal(w.mismatch, 0, `n=${w.n} 어긋남`);
  assert.equal(R.rows.reduce((a, w) => a + w.hist.reduce((x, [, k]) => x + k, 0), 0), 960);
});

test('A4b ★관측이 기대 모형 안에 있다 — 서는 판 수가 기대값 ± 5σ 이내(결정론 값이라 고정 통과 · 합성이 균등에서 크게 벗어나면 울린다)', () => {
  for (const w of R.rows) {
    const p = w.expShownRate;
    const sigma = Math.sqrt(w.boards * p * (1 - p));
    assert.ok(Math.abs(w.shown - w.boards * p) <= 5 * sigma + 1, `n=${w.n} 서는 판 ${w.shown} · 기대 ${(w.boards * p).toFixed(1)} · σ ${sigma.toFixed(2)}`);
    assert.ok(w.shareMin > 0.12 && w.shareMax < 0.28, `n=${w.n} 합성 원소 점유 ${w.shareMin}~${w.shareMax}`);
  }
});

test('A5 ★뮤턴트 1 — 엔진 수(n) 를 1 올려 돌려주는 board 를 주입하면 어긋남이 모든 판에서 울린다(0 이면 자가 시험 불능)', () => {
  const bad = (room, pack, opt) => { const b = generateBoard(room, pack, opt); return { ...b, aggregate: { ...b.aggregate, n: b.aggregate.n + 1 } }; };
  const r = measure({ boards: 20, sizes: [5, 6], board: bad });
  assert.deepEqual(r.rows.map((w) => w.mismatch), [20, 20]);
});

test('A5b ★뮤턴트 2 — 항상 shown:true 인 board(문턱 제거)는 3 명 방에서 어긋난다 · 항상 false 는 5 명 방에서 어긋난다', () => {
  const always = (v) => (room, pack, opt) => { const b = generateBoard(room, pack, opt); return { ...b, aggregate: { ...b.aggregate, shown: v } }; };
  assert.equal(measure({ boards: 30, sizes: [3], board: always(true) }).rows[0].mismatch, 30);
  assert.ok(measure({ boards: 120, sizes: [5], board: always(false) }).rows[0].mismatch > 100);
});

test('A5c ★뮤턴트 3 — 최다 그룹이 아닌 원소를 고른 board(traitKey)는 어긋남으로 잡힌다', () => {
  const off = (room, pack, opt) => { const b = generateBoard(room, pack, opt); return { ...b, aggregate: { ...b.aggregate, traitKey: 'nonexistent' } }; };
  assert.equal(measure({ boards: 10, sizes: [6], board: off }).rows[0].mismatch, 10);
});

test('A6 ★결정론 — 같은 프로세스 3 회 원자료(판마다 원소별 인원 · aggregate)가 바이트 동일', () => {
  const runs = [1, 2, 3].map(() => JSON.stringify(measure({ boards: 60 }).raw));
  assert.equal(new Set(runs).size, 1, '회차마다 원자료가 다르다');
  assert.ok(runs[0].length > 20000, `원자료가 너무 작다 ${runs[0].length}`);
});

test('A6b ★결정론 — CLI 를 별도 프로세스로 3 회 돌려 --raw 파일이 바이트 동일 · stdout 도 동일(300 판 × 8 크기 = 2400 판)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lumi-aggm-'));
  const files = [];
  try {
    const outs = [];
    for (let i = 0; i < 3; i += 1) {
      const f = join(dir, `raw${i}.json`);
      files.push(f);
      const r = spawnSync(process.execPath, [TOOL, `--raw=${f}`], { encoding: 'utf8' });
      assert.equal(r.status, 0, `종료 코드 ${r.status}\n${r.stderr}`);
      outs.push(r.stdout);
    }
    const raws = files.map((f) => readFileSync(f, 'utf8'));
    assert.equal(JSON.parse(raws[0]).length, 2400);
    assert.equal(new Set(raws).size, 1, '원자료 파일이 프로세스마다 다르다');
    assert.equal(new Set(outs).size, 1, 'stdout 이 프로세스마다 다르다');
  } finally {
    for (const f of files) { try { unlinkSync(f); } catch { /* 없으면 건너뜀 */ } }
    try { rmdirSync(dir); } catch { /* 비어 있지 않으면 남긴다(재귀 삭제 금지) */ }
  }
});

test('A7 ★비결정 함정 — 측정 중 Math.random · Date.now 호출은 던진다 · 끝나면 복원된다 · 전수 목록 고정 7 · 미고정 0', () => {
  const realR = Math.random, realN = Date.now;
  assert.throws(() => withTraps(() => Math.random()), /Math\.random/);
  assert.throws(() => withTraps(() => Date.now()), /Date\.now/);
  assert.equal(Math.random, realR);
  assert.equal(Date.now, realN);
  const leaky = () => { Math.random(); return { aggregate: { n: 0, shown: false, traitKey: '', total: 0 } }; };
  assert.throws(() => measure({ boards: 1, sizes: [3], board: leaky }), /Math\.random/, '엔진이 Math.random 을 부르면 측정이 던져야 한다');
  assert.equal(Math.random, realR, '던진 뒤에도 복원');
  assert.equal(NONDET.length, 7);
  assert.equal(NONDET.filter((x) => x.fixed).length, 7);
  for (const k of ['Math.random', 'Date.now', 'anonId']) assert.ok(NONDET.some((x) => x.src.startsWith(k)), `목록에 ${k} 가 없다`);
});

test('A8 ★출력 규율 — 비율(×)이 찍힌 줄은 전부 기대값을 같은 줄에 둔다 · 안 보는 것 · 판정 안 함 · 고정/미고정 수를 찍는다', () => {
  const lines = render(R);
  const ratio = lines.filter((l) => /\d×/.test(l));
  assert.ok(ratio.length >= 8 * 3, `비율 줄 ${ratio.length}`);
  for (const l of ratio) assert.ok(l.includes('기대값'), `기대값 없는 비율 줄: ${l}`);
  const text = lines.join('\n');
  assert.match(text, /고정 7 · 미고정 0/);
  assert.match(text, /안 보는 것/);
  assert.match(text, /판정하지 않는다/);
  assert.match(text, /엔진↔정의 어긋남 0 /);
});

test('A9 ★합성 멤버 — 같은 (n, 판) 이면 같다 · 다른 판이면 다르다 · 원소 5 종이 모두 나온다 · 이름 고정(anonId 미사용)', () => {
  assert.deepEqual(syntheticMembers(6, 3), syntheticMembers(6, 3));
  assert.notDeepEqual(syntheticMembers(6, 3), syntheticMembers(6, 4));
  assert.equal(ELEMENTS.length, 5);
  const ids = syntheticMembers(4, 7).map((m) => m.id);
  assert.deepEqual(ids, ['m4_7_0', 'm4_7_1', 'm4_7_2', 'm4_7_3']);
  assert.ok(distOf(expectedMax(6)).length >= 4);
});

/* ── AGG-W — 제목 A(「많이」) 비율 · 기대값 열 ─────────────────────────────────────────────── */
import { expectedMajority, bruteMajority, majorityByDefinition } from './board-aggregate-measure.mjs';

test('A10 ★A 기대값 = 전수 열거 — n 3~7 에서 다중항 합산이 5^n 배정 전수 세기와 같다 · 4 가지 뮤턴트는 다르다', () => {
  let differs = 0;
  for (const n of [3, 4, 5, 6, 7]) {
    assert.ok(near(expectedMajority(n), bruteMajority(n)), `n=${n} 합산 ${expectedMajority(n)} ≠ 열거 ${bruteMajority(n)}`);
    if (!near(expectedMajority(n, 4), bruteMajority(n), 1e-6)) differs += 1;
  }
  assert.equal(differs, 4, '원소 4 가지 뮤턴트가 n 4~7 에서 안 울렸다(n=3 은 규칙상 두 쪽 다 0 이라 같다 — 4 칸)');
  assert.ok(expectedMajority(3) === 0, '3 명 방은 카드가 못 서므로 A 확률 0');
});

test('A10b ★정의 칸 — majorityByDefinition 손 칸 6 개(동수 둘 · 절반 · 절반 미만 · 지목 · 4/6)', () => {
  assert.equal(majorityByDefinition([3, 1, 1, 0, 0]), true);
  assert.equal(majorityByDefinition([2, 2, 1, 0, 0]), false);
  assert.equal(majorityByDefinition([2, 1, 1, 1, 0]), false);
  assert.equal(majorityByDefinition([3, 1, 1, 1, 0]), true);
  assert.equal(majorityByDefinition([4, 1, 0, 0, 0]), false, '5 명 중 4 = 나머지 1 명 지목 → 카드 없음');
  assert.equal(majorityByDefinition([4, 2, 0, 0, 0]), true);
});

test('A11 ★실측 열 — 인원마다 제목 A 수가 있고 엔진 majority 와 정의가 어긋나는 판 0 · A ≤ 서는 판 · 원자료에 majority 가 든다', () => {
  for (const w of R.rows) {
    assert.equal(typeof w.major, 'number', `n=${w.n} major`);
    assert.ok(w.major <= w.shown, `n=${w.n} A ${w.major} > 서는 판 ${w.shown}`);
    assert.ok(near(w.expMajorRate, expectedMajority(w.n)));
  }
  assert.ok(R.rows.reduce((a, w) => a + w.major, 0) > 0, '제목 A 가 한 번도 안 나왔다');
  assert.ok(R.raw.every((x) => typeof x.agg.majority === 'boolean'), '원자료 majority 가 불리언이 아니다');
});

test('A11b ★뮤턴트 — majority 를 뒤집은 board 는 모든 판에서 어긋남으로 잡힌다(자가 시험 가능)', () => {
  const flip = (room, pack, opt) => { const b = generateBoard(room, pack, opt); return { ...b, aggregate: { ...b.aggregate, majority: !b.aggregate.majority } }; };
  assert.deepEqual(measure({ boards: 20, sizes: [5, 6], board: flip }).rows.map((w) => w.mismatch), [20, 20]);
});

test('A12 ★출력 — 인원마다 제목 A 줄이 있고 같은 줄에 기대값 · 관측÷기대값을 둔다 · 요약에 A · B 절대수 · 안 보는 것에 글자를 안 본다고 적는다', () => {
  const lines = render(R);
  const aLines = lines.filter((l) => l.includes('제목 A('));
  assert.equal(aLines.length, 8);
  for (const l of aLines) assert.match(l, /기대값 .* 관측÷기대값 /);
  const text = lines.join('\n');
  assert.match(text, /제목 A \d+ · 제목 B \d+ ──/);
  assert.match(text, /제목 갈래의 글자/);
});

test('A13 ★FX-G 「14d 서는 판」 열 — 전 = 집계 카드가 선 판 전부 · 뒤 = 제목 A 판 정확히(웹 eventStands) · 14d↔제목 B 모순 뒤 0 · 원자료에 stand14d · majority 를 항상 참으로 둔 board(뮤턴트)는 어긋남으로 잡힌다', () => {
  for (const w of R.rows) {
    assert.equal(w.standBefore, w.shown, `n=${w.n} 전`);
    assert.equal(w.standNow, w.major, `n=${w.n} 뒤`);
    assert.equal(w.contradict, 0, `n=${w.n} 모순`);
  }
  assert.equal(R.raw.length, 960);
  assert.equal(R.raw.filter((x) => x.stand14d === true).length, R.rows.reduce((a, w) => a + w.major, 0));
  assert.ok(R.raw.every((x) => x.stand14d === (x.agg.majority === true)));
  assert.match(render(R).join('\n'), /14d\(FX-G · 웹 eventStands\): 서는 판 전 \d+ → 뒤 \d+/);
  const always = (room, pack, opt) => { const b = generateBoard(room, pack, opt); return { ...b, aggregate: { ...b.aggregate, majority: true } }; };
  const m = measure({ boards: 20, sizes: [5, 6], board: always });
  assert.ok(m.rows.every((w) => w.mismatch > 0), '항상 참 board 가 어긋남으로 안 잡혔다');
});
