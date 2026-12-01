/**
 * CW-C W-C · C-4 재계산 기억 유닛.
 *
 * 잠그는 것(지시서 ★게이트):
 *   ★ **저장 0** — 모듈에 localStorage/sessionStorage/fetch/indexedDB 참조가 없다(정적 증명)
 *   ★ **거짓 신호 반증** — 과거 7일이 오늘과 **같은 situation** 으로 재계산된다.
 *      칩을 바꿔도 "칩 때문에" 추세가 뒤집히지 않음을 실제 점수로 단정한다.
 *   ★ **결정론** — 같은 (birth, date, situation) 2회 = 같은 추세·같은 문장
 *   ★ **감시 톤 금지** — 팩 recent/why.recent 전 셀에 관찰자 어휘가 0
 *   · 추세 판정 경계(±STEADY_BAND)와 평균 기준
 *   · 비용 — 7일 재계산 실측(회귀 감시용 상한)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { RECENT_WINDOW, STEADY_BAND, recentDates, trendOf, recentTrend } from './recentMemory.js';
import { soloReasonSource } from './reasonSource.js';
import { generateDaily } from '../engine/fortune.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('content/ko/discovery.json'));
const FORTUNE = JSON.parse(read('content/ko/fortune.json'));

const userOf = (birth) => ({ id: `u:${birth}`, birth, mode: 'general' });
const DATE = '2026-07-20';

/* ── ★ 저장 0 (요구사항 — 순수 재계산) ─────────────────────────────────── */

test('★저장 0 — recentMemory 는 저장소·네트워크 API 를 참조하지 않는다', () => {
  // 주석은 제거하고 **실행 코드**만 본다(문서에서 "localStorage 를 쓰지 않는다"고 쓸 수 있어야 한다).
  const code = read('web/recentMemory.js')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  for (const banned of ['localStorage', 'sessionStorage', 'indexedDB', 'fetch(', 'XMLHttpRequest', 'document.cookie']) {
    assert.ok(!code.includes(banned), `저장/네트워크 참조 발견: ${banned}`);
  }
  assert.ok(code.includes('generateDaily'), '스캔이 코드를 통째로 지워버렸다(테스트 무효)');
});

test('★저장 0 — 계산 중 전역 저장소를 건드리지 않는다(런타임 스파이)', () => {
  const touched = [];
  const spy = (name) => new Proxy({}, { get: () => { touched.push(name); return () => {}; } });
  const prev = { l: globalThis.localStorage, s: globalThis.sessionStorage };
  Object.defineProperty(globalThis, 'localStorage', { value: spy('localStorage'), configurable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: spy('sessionStorage'), configurable: true });
  try {
    recentTrend({ user: userOf('1994-03-11'), date: DATE, todayScore: 70, pack: FORTUNE, situation: 'bored' });
  } finally {
    if (prev.l === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { value: prev.l, configurable: true });
    if (prev.s === undefined) delete globalThis.sessionStorage;
    else Object.defineProperty(globalThis, 'sessionStorage', { value: prev.s, configurable: true });
  }
  assert.deepEqual(touched, [], `저장소 접근: ${touched.join(',')}`);
});

/* ── 날짜 창 ───────────────────────────────────────────────────────────── */

test('recentDates — 어제부터 7일(오늘 미포함 · 월 경계)', () => {
  assert.equal(RECENT_WINDOW, 7);
  assert.deepEqual(recentDates('2026-03-03'), [
    '2026-03-02', '2026-03-01', '2026-02-28', '2026-02-27', '2026-02-26', '2026-02-25', '2026-02-24',
  ]);
  assert.ok(!recentDates(DATE).includes(DATE), '오늘이 표본에 들어가면 자기 자신과 비교하게 된다');
});

/* ── 추세 판정 ─────────────────────────────────────────────────────────── */

test('trendOf — 평균 대비 ±STEADY_BAND 경계', () => {
  const past = [50, 50, 50, 50, 50, 50, 50];
  assert.equal(trendOf(50 + STEADY_BAND + 1, past).trend, 'rising');
  assert.equal(trendOf(50 - STEADY_BAND - 1, past).trend, 'falling');
  assert.equal(trendOf(50 + STEADY_BAND, past).trend, 'steady', '경계값은 steady(정체 편향 = 과잉 신호 억제)');
  assert.equal(trendOf(50 - STEADY_BAND, past).trend, 'steady');
  assert.equal(trendOf(70, past).average, 50);
  assert.equal(trendOf(70, past).delta, 20);
});

test('trendOf — 표본 없으면 null(블록 생략) · NaN 표본은 제외', () => {
  assert.equal(trendOf(70, []), null);
  assert.equal(trendOf(NaN, [50]), null);
  assert.equal(trendOf(70, [50, NaN, 50]).samples, 2);
});

test('trendOf — 어제 한 날이 아니라 7일 평균과 비교한다', () => {
  // 어제만 보면 rising(30→50), 평균(70)으로 보면 falling. 주 단위 기억이므로 평균이 맞다.
  const past = [30, 80, 80, 80, 80, 80, 80];
  assert.equal(trendOf(50, past).trend, 'falling');
});

/* ── ★ 거짓 신호 반증 (사과-사과 규칙) ─────────────────────────────────── */

test('★거짓 신호 반증 — 과거 7일이 오늘과 같은 situation 으로 재계산된다', () => {
  const user = userOf('1994-03-11');
  const situations = [undefined, 'bored', 'work', 'party'];
  for (const sit of situations) {
    const todayScore = generateDaily(user, DATE, FORTUNE, undefined, sit).scores.overall;
    const got = recentTrend({ user, date: DATE, todayScore, pack: FORTUNE, situation: sit });
    // 같은 situation 으로 직접 계산한 기준값과 **점수 배열이 바이트 단위로 일치**해야 한다.
    const expect = recentDates(DATE).map(
      (d) => generateDaily(user, d, FORTUNE, undefined, sit).scores.overall
    );
    assert.deepEqual(got.scores, expect, `situation=${sit} 과거 점수가 오늘 상황과 다른 축으로 계산됐다`);
  }
});

test('★거짓 신호 반증 — 칩을 바꿔도 "무상황 과거 vs 상황 오늘" 비교가 생기지 않는다', () => {
  // 실패 시나리오 재현: 오늘만 칩(bored)으로 계산하고 과거는 무상황으로 두면 어떻게 되는가.
  const user = userOf('1988-06-30');
  const todayBored = generateDaily(user, DATE, FORTUNE, undefined, 'bored').scores.overall;
  const naive = trendOf(
    todayBored,
    recentDates(DATE).map((d) => generateDaily(user, d, FORTUNE, undefined, undefined).scores.overall)
  );
  const correct = recentTrend({ user, date: DATE, todayScore: todayBored, pack: FORTUNE, situation: 'bored' });
  // 두 계산이 실제로 다른 표본을 본다는 것 자체를 단정(같다면 이 테스트가 무의미해진 것).
  assert.notDeepEqual(naive.average, correct.average, '표본이 같다면 사과-사과 규칙이 검증되지 않는다');
  // 구현이 쓰는 쪽은 언제나 correct(= 오늘과 같은 상황) 이어야 한다.
  assert.equal(correct.samples, RECENT_WINDOW);
});

test('★거짓 신호 반증 — 상황이 다르면 추세가 아니라 "표본 전체"가 함께 이동한다', () => {
  // 칩은 오늘·과거 양쪽 점수를 같은 방향으로 움직인다 → 칩 자체가 추세를 만들지 못한다.
  const user = userOf('2001-11-23');
  const of = (sit) => {
    const todayScore = generateDaily(user, DATE, FORTUNE, undefined, sit).scores.overall;
    return recentTrend({ user, date: DATE, todayScore, pack: FORTUNE, situation: sit });
  };
  const a = of('bored');
  const b = of('work');
  assert.notDeepEqual(a.scores, b.scores, '상황이 다르면 과거 표본도 달라져야 한다(오늘만 바뀌면 거짓 신호)');
  assert.equal(a.samples, b.samples);
});

/* ── ★ 결정론 ──────────────────────────────────────────────────────────── */

test('★결정론 — 같은 (birth, date, situation) 2회 = 동일 결과', () => {
  for (const birth of ['1994-03-11', '1993-01-02', '1979-05-07']) {
    for (const sit of [undefined, 'bored', 'work']) {
      const user = userOf(birth);
      const todayScore = generateDaily(user, DATE, FORTUNE, undefined, sit).scores.overall;
      const a = recentTrend({ user, date: DATE, todayScore, pack: FORTUNE, situation: sit });
      const b = recentTrend({ user, date: DATE, todayScore, pack: FORTUNE, situation: sit });
      assert.deepEqual(a, b, `${birth}/${sit}`);
    }
  }
});

/* ── ★ 감시 톤 금지 (지시서 v7 C-4) ────────────────────────────────────── */

/** 사용자를 "지켜보다 보고하는" 관찰자 어휘. R6 카피 계약은 앞선 일주일 평균과 오늘을 나란히 두는 비교 화법. */
const SURVEILLANCE = [
  { id: 'recently', re: /최근에는/, why: '관찰자 시점 도입어' },
  { id: 'watch', re: /지켜보|들여다보|살펴보|눈여겨/, why: '감시 동사' },
  { id: 'observe', re: /관찰|추적|모니터/, why: '관측 용어' },
  { id: 'record', re: /기록(을|이|에|해|한)|데이터|로그를/, why: '기록 보관 암시' },
  { id: 'pattern', re: /패턴|분석해\s*보|통계/, why: '분석 보고 톤' },
  { id: 'ndays', re: /며칠째|줄곧\s*보|계속\s*지켜/, why: '지속 관찰 암시' },
];

/** R6 승인: 앞선 일주일 평균이라는 계산 기간/점수 개념은 설명한다. 점수 숫자·기간 계수 노출 금지는 유지한다. */
const QUANTITY = [
  { id: 'digit', re: /\d/, why: '수치 노출' },
  { id: 'period', re: /지난\s*\d+\s*(일|주|주간|개월|달)|이번\s*주\s*평균/, why: '기간 계수 노출' },
  { id: 'points', re: /점(수|이|을|은)?\b|\/\s*100|퍼센트|%/, why: '점수 노출' },
];

const recentCells = () => [
  ...Object.entries(KO.recent).flatMap(([trend, pool]) => pool.map((c) => ({ at: `recent.${trend}`, ...c }))),
  ...['saw', 'read'].flatMap((k) =>
    (KO.why.recent[k] || []).map((c) => ({ at: `why.recent.${k}`, ...c }))
  ),
];

test('★감시 톤 금지 — recent·why.recent 전 셀에 관찰자 어휘가 0', () => {
  const cells = recentCells();
  assert.ok(cells.length >= 40, `스캔 표본이 너무 적다(${cells.length})`);
  for (const c of cells) {
    for (const p of SURVEILLANCE) {
      assert.ok(!p.re.test(c.text), `감시 톤(${p.id}: ${p.why}) — ${c.at} ${c.id}: "${c.text}"`);
    }
  }
});

test('★C-4 톤 — 수치·기간 계수가 없다("지난주보다" 비교 화법은 허용)', () => {
  for (const c of recentCells()) {
    for (const p of QUANTITY) {
      assert.ok(!p.re.test(c.text), `${p.why} — ${c.at} ${c.id}: "${c.text}"`);
    }
  }
});

/**
 * C-4 는 **기억**이지 오늘의 조언이 아니다. 셀마다 과거를 가리키는 지점이 하나는 있어야
 * "지난주보다~"로 읽힌다(없으면 행동 팁으로 읽혀 이 블록의 존재 이유가 사라진다 — 실측:
 * "속도가 붙는 자리라 미뤄둔 것부터 꺼내 보세요." 가 그렇게 렌더됐다).
 */
const TIME_ANCHOR =
  /앞선 일주일|지난주|며칠 전|평소보다|평소라면|지금까지|그동안|쌓아둔|낮았던|높았던|지나왔|지나는|오늘까지|이어|한동안|앞에 있었|뒤집|아래에서|오르내림|한결같|오래 유지|크지 않아|잔잔|일정해서|적어서|고르게|아니에요|아닙니다|하강|내림|알아차|이미|아무 일도|이런 구간|이런 날/;

test('★C-4 프레이밍 — recent 전 셀이 과거를 가리키는 지점을 갖는다(조언 아님)', () => {
  for (const [trend, pool] of Object.entries(KO.recent)) {
    for (const c of pool) {
      assert.ok(TIME_ANCHOR.test(c.text), `비교 지점 없음(조언으로 읽힘) — recent.${trend} ${c.id}: "${c.text}"`);
    }
  }
  // R6: 달력상의 지난주 대신 실제 계산 창인 앞선 일주일 평균을 명시한다.
  for (const [trend, pool] of Object.entries(KO.recent)) {
    assert.ok(pool.some((c) => /앞선 일주일(?:의)? 평균/.test(c.text)), `recent.${trend} 에 "앞선 일주일 평균" 명시 셀이 없다`);
  }
});

test('recent 풀 — 3추세 전부 실셀 보유(빈 풀이면 블록이 통째로 사라진다)', () => {
  for (const trend of ['rising', 'steady', 'falling']) {
    const pool = KO.recent[trend];
    assert.ok(Array.isArray(pool) && pool.length >= 10, `recent.${trend} 풀이 얕다(${pool && pool.length})`);
    for (const c of pool) assert.equal(c.reason, 'recent', `${c.id} reason 미표기`);
  }
});

/* ── ★ W-B 근거의 실계산 승격 ──────────────────────────────────────────── */

test('★승격 — 추세가 꺾인 날에만 recent 가 근거가 된다(steady 는 신호 아님)', () => {
  const base = { index: null, heroText: '', personalDay: 5 };
  assert.equal(soloReasonSource({ ...base, recentTrend: 'rising' }), 'recent');
  assert.equal(soloReasonSource({ ...base, recentTrend: 'falling' }), 'recent');
  assert.equal(soloReasonSource({ ...base, recentTrend: 'steady' }), 'numerology', 'steady 는 근거가 못 된다');
});

test('★승격 — W-B 회귀 0: recentTrend 미전달이면 기존 우선순위 그대로', () => {
  const base = { index: null, heroText: '', personalDay: 5, timelineSlot: 'morning' };
  assert.equal(soloReasonSource(base), 'numerology');
  assert.equal(soloReasonSource({ ...base, hasContext: true, recentTrend: 'rising' }), 'context', '칩이 추세보다 우선');
  assert.equal(soloReasonSource({ index: null, heroText: '', recentTrend: 'rising', timelineSlot: 'noon' }), 'recent');
});

/* ── 비용 ──────────────────────────────────────────────────────────────── */

/**
 * ★★**절대 ms 를 버렸다**(2026-09-14 · 지시 `0236` 조건 2-c).
 *
 * ⚠️**왜** — 옛 잠금은 「7일 재계산 < 9ms」였고, `0235` 의 전수에서 **21.7ms 로 빨개졌다**.
 *   단독으로 다시 재면 6.2·11.7·7.2ms 로 **3/3 통과**였다 ⇒ 움직인 것은 **대상이 아니라 부하**다.
 *   ★**「사람이 정상적으로 일할 때 넘는 수」는 잠금이 아니라 상태를 잠근 것**이다(`count-locks` 기준) —
 *   시험을 더할수록 넘으니 그 수는 **우리가 일하는 것을 벌한다**.
 *
 * ★**대신 대조군 대비로 잰다** — 대조군은 이 함수가 **속으로 하는 일 그 자체**다
 *   (같은 7일 · 같은 팩의 `generateDaily` 일곱 번). 둘을 **같은 판에서** 재므로 부하가 같이 실리고
 *   **비율은 부하에 안 흔들린다**(실측: 절대값은 3배 움직여도 비율은 1.0~2.2 안).
 *   그리고 **최솟값**을 쓴다 — 부하는 언제나 **느리게만** 만들기 때문이다.
 *
 * ★**무는 것을 먼저 보인다** — 창의 네 배로 만든 **가짜 느린 구현**을 같은 술어에 대면 **넘는다**(실측 3.5~7.1).
 */
const RATIO_MAX = 3;

/**
 * ★0338 T3-d — **라운드마다 대조군·대상을 이웃해서 재고, 비율의 중앙값**을 쓴다.
 * 옛 방식은 대조군 최솟값과 대상 최솟값을 **서로 다른 시각**에 따로 뽑아 나눴다 — 부하 지터가
 * 한쪽 최솟값에만 실리면 비율이 어긋난다(전수 3 판 중 1 판 빨강). 이제 한 라운드 안의 두 블록은
 * 같은 틱에 붙어 있고(순서는 라운드마다 번갈아 편향을 지운다), 튄 라운드는 중앙값이 버린다.
 */
function pairedMedianRatio(baselineFn, subjectFn, { rounds = 15, n = 40, warmup = 20, now = () => Number(process.hrtime.bigint()) / 1e6 } = {}) {
  for (let i = 0; i < warmup; i += 1) { baselineFn(); subjectFn(); }
  const block = (fn) => { const t0 = now(); for (let i = 0; i < n; i += 1) fn(); return now() - t0; };
  const ratios = [];
  for (let r = 0; r < rounds; r += 1) {
    let b; let s;
    if (r % 2 === 0) { b = block(baselineFn); s = block(subjectFn); } else { s = block(subjectFn); b = block(baselineFn); }
    ratios.push(s / b);
  }
  const sorted = [...ratios].sort((x, y) => x - y);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return { median, ratios };
}

test('비용 잣대 — 한 라운드가 튀어도 중앙값 비율은 안 흔들린다(0338 T3-d · 가설: 같은 틱 섞임)', () => {
  // 가짜 시계: 함수가 호출될 때마다 정해진 비용만큼 시계를 민다. 시계는 대조군·대상이 공유한다.
  let clock = 0;
  const now = () => clock;
  let subjectCalls = 0;
  const baseline = () => { clock += 1; };
  const subject = () => { subjectCalls += 1; clock += subjectCalls > 10 && subjectCalls <= 20 ? 50 : 2; }; // 한 라운드만 25배
  const r = pairedMedianRatio(baseline, subject, { rounds: 5, n: 10, warmup: 0, now });
  assert.equal(r.ratios.length, 5, '라운드 수만큼 비율이 나온다');
  assert.equal(Math.max(...r.ratios) > 10, true, '튄 라운드가 실제로 비율에 들어 있다(공허 방지)');
  assert.equal(r.median, 2, `중앙값 ${r.median} — 튄 한 라운드(${r.ratios.map((x) => x.toFixed(2)).join(',')})에 끌려갔다`);
});

/* ★0340 L1 ⓓ — 위 시험은 중앙값(2)이 **최솟값(2)과 같아서** 「중앙값→최솟값」 변이가 살아남았다(0338 qa-t3-d).
 *   여기서는 라운드 비율을 전부 다르게 만들어 median ≠ min ≠ mean ≠ max 로 세운다: 라운드 비용 [3,2,4,5,9] → 비율 정렬 [2,3,4,5,9]. */
test('비용 잣대 — 중앙값은 최솟값·평균·최댓값과 갈리는 자리에서 중앙값이다(0340 L1 ⓓ · 중앙값→최솟값 변이 사살)', () => {
  let clock = 0;
  const now = () => clock;
  const costs = [3, 2, 4, 5, 9];
  let call = 0;
  const baseline = () => { clock += 1; };
  const subject = () => { clock += costs[call]; call += 1; };
  const r = pairedMedianRatio(baseline, subject, { rounds: 5, n: 1, warmup: 0, now });
  const sorted = [...r.ratios].sort((a, b) => a - b);
  assert.deepEqual(sorted, [2, 3, 4, 5, 9], '재료 비율이 의도와 다르다(자리 잠금)');
  assert.equal(r.median, 4, `중앙값 ${r.median}`);
  assert.notEqual(r.median, sorted[0], '중앙값이 최솟값과 같으면 이 시험은 최솟값 변이를 못 잡는다');
  assert.notEqual(r.median, sorted.reduce((a, b) => a + b, 0) / sorted.length, '중앙값이 평균과 같다');
  assert.notEqual(r.median, sorted[sorted.length - 1], '중앙값이 최댓값과 같다');
});

test('비용 — 7일 재계산이 **대조군(같은 7일 직접 계산) 대비** 안에 있다 ⛔절대 ms 안 쓴다', (t) => {
  const user = userOf('1994-03-11');
  const days = recentDates(DATE);
  assert.equal(days.length, RECENT_WINDOW, '대조군이 창과 다른 날수를 돈다');

  const baseline = () => { for (const d of days) generateDaily(user, d, FORTUNE, undefined, 'bored'); };
  const subject = () => recentTrend({ user, date: DATE, todayScore: 70, pack: FORTUNE, situation: 'bored' });

  const measured = pairedMedianRatio(baseline, subject);
  const ratio = measured.median;
  // 잘리지 않게 전부 찍는다(0338 T3-d): 라운드별 비율 전체 + 중앙값 + 상한.
  const line = `[recentMemory 비용비율] median=${ratio} rounds=${measured.ratios.length} `
    + `ratios=[${measured.ratios.join(', ')}] RATIO_MAX=${RATIO_MAX}`;
  t.diagnostic(line);
  assert.ok(ratio <= RATIO_MAX,
    `재계산이 대조군의 ${ratio.toFixed(2)}배 — ${RATIO_MAX}배를 넘었다(라운드 중앙값 · ${line})`);
  assert.ok(ratio > 0.2,
    `재계산이 대조군의 ${ratio.toFixed(2)}배 — 너무 싸다. 일을 안 하고 있는지 본다(잣대가 공허해진다)`);

  /* ★**양성 대조** — 느리게 만든 가짜는 **같은 술어에서 걸려야** 한다. 안 걸리면 이 잠금은 잣대가 아니다.
   *
   * ⚠️★★**배수를 4 로 못 박았다가 부하 아래서 2.99 배로 빠져나갔다**(2026-09-14 · 전수 중 실측).
   *   원인은 문턱이 아니라 **대조의 설계**다: 실측 비율이 0.7 이면 4 배 가짜도 2.8 이라
   *   **문턱 3 을 못 넘는다** — ★**고정 배수는 「실측 비율이 얼마든」을 가정한 것**이었다.
   *   ⇒ ⛔문턱(`RATIO_MAX`)은 **그대로 두고**, **배수를 실측 비율에서 뽑는다**(문턱의 두 배를 넘게).
   *   ★이것은 자를 넓힌 것이 아니다 — 자는 그대로고 **양성 대조가 제 일을 하게** 고친 것이다. */
  const mult = Math.max(4, Math.ceil((RATIO_MAX * 2) / Math.max(ratio, 0.2)));
  const slow = () => { for (let i = 0; i < mult; i += 1) subject(); };
  // ★0338 T3-d 2차: 양성 대조도 **같은 자(라운드 짝 중앙값)** 로 잰다. 옛 코드는 여기만 최솟값/최솟값이라
  //   중앙값 ratio 와 **종류가 다른 두 수를 비교**했다(전수 2 판째 1.80배로 빨강 · 중앙값 ratio 는 2.14 로 멀쩡했다).
  const slowMeasured = pairedMedianRatio(baseline, slow);
  const slowRatio = slowMeasured.median;
  t.diagnostic(`[recentMemory 양성대조] median=${slowRatio} mult=${mult} ratios=[${slowMeasured.ratios.join(', ')}]`);
  assert.ok(slowRatio > RATIO_MAX,
    `★느린 가짜(창의 ${mult}배)가 ${slowRatio.toFixed(2)}배로 안 걸렸다 — 문턱이 너무 헐겁다`
    + `(실측 비율 ${ratio.toFixed(2)} 에서 뽑은 배수다)`);
  // ★그리고 **잣대가 반응한다** — 가짜는 진짜보다 확실히 비싸야 한다(배수와 무관한 축).
  assert.ok(slowRatio > ratio * 2,
    `★가짜가 진짜의 ${(slowRatio / ratio).toFixed(2)}배뿐이다 — 이 하네스가 비용 변화에 반응하지 않는다`);
});

test('W4 기간 탐지: 새 표현 허용, 비교 없는 조언 거부; 수치·감시 검출 유지',()=>{
 assert.ok(TIME_ANCHOR.test('앞선 일주일의 평균보다 높아요.'));
 assert.ok(!TIME_ANCHOR.test('오늘 할 일을 정해 봐요.'));
 for(const s of ['지난 7일','100점','50%'])assert.ok(QUANTITY.some(p=>p.re.test(s)));
 for(const s of ['기록을 보면','지켜보니','패턴을 보니'])assert.ok(SURVEILLANCE.some(p=>p.re.test(s)));
});
