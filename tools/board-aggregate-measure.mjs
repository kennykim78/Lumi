/**
 * **집계 카드 문턱 측정 자(AGG-M)** — 「둘이 … 많이」 카드가 **몇 판에서 서나**를 **기대값 옆에** 놓는다
 * (2026-11-15 · 감독 0433 §4 표 S-2 · 웨이브 F 행 8). **측정값만 낸다 — 문턱을 바꿀지는 감독 0434 의 결정이다.**
 *
 * ★재는 것: 결정론 300 판 × 인원 n 3~10 에서 **「가장 많은 원소의 인원(최다 수 c)」 분포**와 그중 **카드가 서는 판**.
 *   「카드가 선다」 = 엔진 `board.aggregate.shown`(실물을 읽는다). 정의(판정서 · `engine/aggregate.js` 머리말): 가장 많은 원소 그룹이
 *   **둘 이상**이고 그 밖의 사람도 **둘 이상**(어느 쪽으로 읽어도 지목이 안 된다).
 *
 * ★★**기대값 옆에 놓는다**(CLAUDE.md 「비율만으로는 뜻이 안 선다」 · `board-fairness` 규율): 원소가 5 가지 **균등 무작위**로 배정되면
 *   최다 수 분포가 어떻게 나와야 하나를 **정의대로 다시 센다** — 다중항 계수로 합성(`expectedMax`)하고, 시험이 **전수 열거**(`bruteMax`)와
 *   대조한다. **엔진 규칙을 베끼지 않는다**(`aggregateVerdict` 를 부르지 않고 `shownByDefinition` 을 따로 쓴다 ·
 *   엔진 실물과 판마다 어긋나는 수를 `mismatch` 로 센다 — 0 이어야 두 정의가 같다).
 *   예: 4 명 방에서 「둘 이상 같은 원소」는 1 − 5·4·3·2/5⁴ = 80.8% 지만 **카드가 서는 것은 최다 수가 정확히 2 인 판**뿐이다(3 이면 나머지 1 명이 지목).
 *
 * ★재현성: 합성 생일은 `hashSeed("agg-m:<n>:<판>")` 로 결정론 · **비결정 소스 전수 목록**(`NONDET`)을 출력 첫머리에 찍고, 측정 중
 *   `Math.random`·`Date.now` 는 **호출되면 던지는 함정**으로 바꿔 둔다(고정 = 소비 0 을 실제로 확인). 원자료(`raw`) = 판마다
 *   (n · 판 · 원소별 인원 · 엔진 aggregate) — `--raw` 로 파일에 쓰고 시험이 3 회를 **원자료로** 비교한다(요약 줄 비교 금지).
 *
 * ⚠️ **이 도구가 안 보는 것**(관측 대상을 먼저 적는다):
 *   · **실사용 원소 분포를 못 본다** — 합성 생일이라 원소가 균등(각 20%)에 가깝다. 실제 사용자는 가족·친구가 같은 해 출생일 수 있어
 *     쏠린다. 원소 점유율을 출력해 **합성이 균등했는지**만 확인한다(`점유 최소~최대`).
 *   · **문턱이 옳은가를 판정하지 않는다** · **제목 갈래의 글자**(A/B 문구 · 낭독 · 개봉 면)는 안 본다(갈래 **비율**만 낸다) · **문구**를 안 본다.
 *   · n 3~10 밖(11 명 이상)은 안 잰다 · 원소를 일으키는 날짜가 균등한 것(60 갑자 주기)이 기대값의 전제다.
 *   · 기대값은 「원소 균등 독립 배정」 모형이다 — 실제 모임(같은 또래)이 그 모형인지는 **못 본다**.
 *
 *   node tools/board-aggregate-measure.mjs [--boards=300] [--raw=경로] [--out]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { peopleFromRaw } from '../engine/person.js';
import { hashSeed, rng } from '../engine/seed.js';
import { isMain } from './_is-main.mjs';
import { PACK } from './board-selection-diff.mjs';
import { eventStands } from '../web/boardEvent.js';   // FX-G: 14d 가 서는 판 = 웹의 실제 판정 함수(DOM 없이 부른다 · 엔진 aggregateVerdict 를 다시 부른다)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

export const ELEMENTS = Object.freeze(['earth', 'fire', 'metal', 'water', 'wood']);   // 키 오름차순(엔진 동률 규칙과 별개로 원자료 열 순서만)
export const SIZES = Object.freeze([3, 4, 5, 6, 7, 8, 9, 10]);
export const BOARDS = 300;

/** 비결정 소스 전수 목록 — 고정 개수 · 미고정 개수를 출력에 찍는다(「몰랐던 것」이 아니라 「목록에 있었던 것」). */
export const NONDET = Object.freeze([
  { src: 'Math.random', fixed: true, how: '측정 중 호출되면 던지는 함정으로 교체(소비 0 확인)' },
  { src: 'Date.now', fixed: true, how: '측정 중 호출되면 던지는 함정으로 교체(소비 0 확인)' },
  { src: '날짜(오늘)', fixed: true, how: '쓰지 않는다 — 합성 생일은 1960-01-01 + 일수(고정)' },
  { src: 'anonId(Math.random 파생)', fixed: true, how: '멤버 id 를 `m<n>_<판>_<j>` 로 고정 · identity 모듈을 안 부른다' },
  { src: '방 id(ctx)', fixed: true, how: '`agg-m-<n>-<판>` 고정(집계 카드는 ctx 무관이지만 보드 생성에 필요)' },
  { src: '멤버 생일 합성', fixed: true, how: '`hashSeed("agg-m:<n>:<판>")` → mulberry32 · 판마다 독립' },
  { src: '카드 팩(PACK)', fixed: true, how: '`board-selection-diff` 의 최소 팩 상수' },
]);

/** 결정론 합성 멤버 — 판 i · 인원 n. 생일 = 1960-01-01 + [0, 18250) 일(원소가 60 갑자 주기라 균등). */
export function syntheticMembers(n, i) {
  const r = rng(hashSeed(`agg-m:${n}:${i}`));
  return Array.from({ length: n }, (_, j) => {
    const day = Math.floor(r() * 18250);
    const d = new Date(Date.UTC(1960, 0, 1 + day));
    const birth = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    return { id: `m${n}_${i}_${j}`, nickname: `P${j}`, birth };
  });
}

/** 정의대로: 가장 많은 그룹이 둘 이상이고 그 밖도 둘 이상이어야 서는 카드. (엔진 `aggregateVerdict` 를 부르지 않는다.) */
export const shownByDefinition = (c, n) => c >= 2 && n - c >= 2;

/**
 * AGG-W — 정의대로: 제목 A(「많이」) = 카드가 서고 · 가장 큰 무리가 **하나뿐**이고 · 그 수 × 2 ≥ 인원. (엔진 `aggregateCard` 를 부르지 않는다.)
 * @param {number[]} counts 원소별 인원
 */
export const majorityByDefinition = (counts) => {
  const n = counts.reduce((a, b) => a + b, 0);
  const c = Math.max(...counts);
  return shownByDefinition(c, n) && counts.filter((k) => k === c).length === 1 && c * 2 >= n;
};

/** AGG-W 기대값 — 원소 k 가지 균등 독립 배정에서 제목 A 확률(모든 조성을 다중항 확률로 합산 · 정의 `majorityByDefinition`). */
export function expectedMajority(n, elements = 5) {
  const fact = (x) => { let f = 1; for (let i = 2; i <= x; i += 1) f *= i; return f; };
  let p = 0;
  const walk = (left, slots, acc) => {
    if (slots === 1) {
      const counts = [...acc, left];
      if (majorityByDefinition(counts)) p += fact(n) / counts.reduce((a, c) => a * fact(c), 1);
      return;
    }
    for (let x = 0; x <= left; x += 1) walk(left - x, slots - 1, [...acc, x]);
  };
  walk(n, elements, []);
  return p / (elements ** n);
}

/** 전수 열거 대조용(시험 전용 규모) — k^n 개 배정을 하나씩 세어 제목 A 확률을 낸다. 다중항 합산(`expectedMajority`)과 **다른 방법**이다. */
export function bruteMajority(n, elements = 5) {
  const total = elements ** n;
  let hit = 0;
  const counts = new Array(elements);
  for (let code = 0; code < total; code += 1) {
    counts.fill(0);
    let x = code;
    for (let j = 0; j < n; j += 1) { counts[x % elements] += 1; x = Math.floor(x / elements); }
    if (majorityByDefinition(counts)) hit += 1;
  }
  return hit / total;
}

/**
 * 기대값 — 원소 k(=5) 가지가 **균등 독립**일 때 n 명 방의 최다 수 분포(확률).
 * 모든 조성(c1..ck · 합 n)을 열거해 다중항 확률 n!/(∏ci!) / k^n 을 모은다. `elements` 를 바꿔 자기 자신을 울릴 수 있다(시험이 쓴다).
 */
export function expectedMax(n, elements = 5) {
  const fact = (x) => { let f = 1; for (let i = 2; i <= x; i += 1) f *= i; return f; };
  const dist = new Map();
  const walk = (left, slots, acc, ways) => {
    if (slots === 1) {
      const c = Math.max(acc, left);
      const w = ways / fact(left);
      dist.set(c, (dist.get(c) || 0) + w);
      return;
    }
    for (let x = 0; x <= left; x += 1) walk(left - x, slots - 1, Math.max(acc, x), ways / fact(x));
  };
  walk(n, elements, 0, fact(n));
  const total = elements ** n;
  return new Map([...dist.entries()].sort((a, b) => a[0] - b[0]).map(([c, w]) => [c, w / total]));
}

/** 전수 열거 대조용(시험 전용 규모) — k^n 개 배정을 하나씩 세어 최다 수 분포를 낸다. 다중항 합성(`expectedMax`)과 **다른 방법**이다. */
export function bruteMax(n, elements = 5) {
  const total = elements ** n;
  const hist = new Map();
  const counts = new Array(elements);
  for (let code = 0; code < total; code += 1) {
    counts.fill(0);
    let x = code;
    for (let j = 0; j < n; j += 1) { counts[x % elements] += 1; x = Math.floor(x / elements); }
    const c = Math.max(...counts);
    hist.set(c, (hist.get(c) || 0) + 1);
  }
  return new Map([...hist.entries()].sort((a, b) => a[0] - b[0]).map(([c, w]) => [c, w / total]));
}

/** 모형 기대값 → 「카드가 서는 확률」 · 「둘 이상 같은 원소」 확률. */
export function expectedRates(n, elements = 5) {
  const dist = expectedMax(n, elements);
  let shown = 0, ge2 = 0;
  for (const [c, p] of dist) { if (shownByDefinition(c, n)) shown += p; if (c >= 2) ge2 += p; }
  return { dist, shown, ge2 };
}

/** 측정 중 비결정 소스를 막는다 — 호출되면 던진다(소비 0 의 증거). */
export function withTraps(fn) {
  const realRandom = Math.random, realNow = Date.now;
  Math.random = () => { throw new Error('Math.random 호출 — 비결정 소스가 열렸다'); };
  Date.now = () => { throw new Error('Date.now 호출 — 비결정 소스가 열렸다'); };
  try { return fn(); } finally { Math.random = realRandom; Date.now = realNow; }
}

/**
 * 측정 — `board` 를 주입받을 수 있다(기본 = 엔진 `generateBoard`). 시험이 **일부러 어긋난 board** 를 넣어 `mismatch` 가 우는지 본다.
 * @returns {{boards:number, rows:object[], raw:object[]}}
 */
export function measure({ boards = BOARDS, sizes = SIZES, board = generateBoard } = {}) {
  return withTraps(() => {
    const rows = [];
    const raw = [];
    for (const n of sizes) {
      const hist = new Map();
      const shownHist = new Map();
      const share = new Map(ELEMENTS.map((e) => [e, 0]));
      let shown = 0, mismatch = 0, ge2 = 0, major = 0, standNow = 0, standBefore = 0, contradict = 0;
      for (let i = 0; i < boards; i += 1) {
        const rawMembers = syntheticMembers(n, i);
        const people = peopleFromRaw(rawMembers);
        const b = board({ id: `agg-m-${n}-${i}`, members: rawMembers }, PACK, { closeFriends: true });
        const by = new Map();
        for (const p of people) by.set(p.element, (by.get(p.element) || 0) + 1);
        for (const [e, k] of by) share.set(e, (share.get(e) || 0) + k);
        const c = Math.max(...by.values());
        const tops = [...by].filter(([, k]) => k === c).map(([e]) => e);
        const agg = b.aggregate;
        const def = shownByDefinition(c, n);
        const majDef = majorityByDefinition([...by.values()]);
        // 엔진 실물과 정의가 어긋나는 판 — 수(n) · 서는지(shown) · 고른 원소가 최다 그룹 중 하나인지 · 총원
        if (agg.n !== c || agg.shown !== def || !tops.includes(agg.traitKey) || agg.total !== n || agg.majority !== majDef || eventStands(agg) !== majDef) mismatch += 1;   // FX-G: 웹 14d 판정(eventStands)도 정의(제목 A ⇔ 14d)와 같아야 한다 — 판마다 한 번만 센다
        hist.set(c, (hist.get(c) || 0) + 1);
        if (agg.shown) { shown += 1; shownHist.set(c, (shownHist.get(c) || 0) + 1); }
        if (c >= 2) ge2 += 1;
        if (agg.majority === true) major += 1;
        // FX-G 「14d 서는 판」 — 전(HEAD 규칙 = 집계 카드가 서는 판 전부) · 뒤(웹 eventStands). 모순 = 14d 가 서는데 집계 제목이 B(majority 아님)인 판 — 뒤 규칙에서는 0 이어야 한다.
        const stands = eventStands(agg);
        if (agg.shown) standBefore += 1;
        if (stands) standNow += 1;
        if (stands && agg.majority !== true) contradict += 1;
        raw.push({ n, i, stand14d: stands, counts: ELEMENTS.map((e) => by.get(e) || 0), agg: { shown: agg.shown, traitKey: agg.traitKey, n: agg.n, total: agg.total, code: agg.code, majority: agg.majority } });
      }
      const exp = expectedRates(n);
      const shareVals = ELEMENTS.map((e) => share.get(e) / (boards * n));
      rows.push({
        n, boards, shown, ge2, mismatch, major, standNow, standBefore, contradict, expMajorRate: expectedMajority(n),
        hist: [...hist.entries()].sort((a, b) => a[0] - b[0]),
        shownHist: [...shownHist.entries()].sort((a, b) => a[0] - b[0]),
        expShownRate: exp.shown, expGe2Rate: exp.ge2,
        expDist: [...exp.dist.entries()],
        shareMin: Math.min(...shareVals), shareMax: Math.max(...shareVals),
      });
    }
    return { boards, rows, raw };
  });
}

const pct = (x) => `${(x * 100).toFixed(1)}%`;
/** 관측 ÷ 기대(기대 0 이면 「기대 0」). */
const ratioText = (obs, exp) => (exp === 0 ? `비 없음(기대값 0 · 관측 ${obs})` : `${(obs / exp).toFixed(2)}×`);

export function render(r) {
  const lines = [];
  const say = (s) => lines.push(s);
  const fixed = NONDET.filter((x) => x.fixed).length;
  say(`집계 카드 문턱 측정(AGG-M) — 결정론 ${r.boards} 판 × 인원 ${r.rows[0].n}~${r.rows[r.rows.length - 1].n}`);
  say(`  비결정 소스 ${NONDET.length} 종: 고정 ${fixed} · 미고정 ${NONDET.length - fixed}`);
  for (const x of NONDET) say(`    ${x.fixed ? '[고정]' : '[미고정]'} ${x.src} — ${x.how}`);
  say('  정의: 제목 A = 카드가 서고 · 가장 큰 무리가 하나뿐 · 그 수 × 2 ≥ 인원(그 밖 = B) · 기대값은 정의대로 다시 센 값(다중항 · 전수 열거 대조)');
  say('  정의: 카드가 선다 = 가장 많은 원소 그룹 ≥ 2 그리고 그 밖 ≥ 2 · 기대값 = 원소 5 가지 균등 독립 배정(다중항으로 다시 센 값 · 엔진 규칙 복제 아님)');
  say('  ── 인원별: 서는 판 / 전체 · 기대값 옆 ──');
  for (const w of r.rows) {
    const obs = w.shown / w.boards;
    say(`   n=${String(w.n).padStart(2)}  카드 서는 판 ${String(w.shown).padStart(3)}/${w.boards} (${pct(obs)}) · 기대값 ${pct(w.expShownRate)} (${(w.expShownRate * w.boards).toFixed(1)} 판) · 관측÷기대값 ${ratioText(obs, w.expShownRate)}`);
    say(`          「둘 이상 같은 원소」 ${String(w.ge2).padStart(3)}/${w.boards} (${pct(w.ge2 / w.boards)}) · 기대값 ${pct(w.expGe2Rate)} · 관측÷기대값 ${ratioText(w.ge2 / w.boards, w.expGe2Rate)}`);
    const expMaj = w.expMajorRate;
    say(`          제목 A(「많이」) ${String(w.major).padStart(3)}/${w.boards} (${pct(w.major / w.boards)}) · 기대값 ${pct(expMaj)} (${(expMaj * w.boards).toFixed(1)} 판) · 관측÷기대값 ${ratioText(w.major / w.boards, expMaj)} · 서는 카드 중 A ${w.shown === 0 ? '카드 0' : pct(w.major / w.shown)} (기대 ${w.expShownRate === 0 ? '카드 0' : pct(expMaj / w.expShownRate)}) · 나머지 B ${w.shown - w.major}`);
    say(`          14d 서는 판 전(HEAD · 집계 카드가 서는 판 전부) ${String(w.standBefore).padStart(3)}/${w.boards} (${pct(w.standBefore / w.boards)}) → 뒤(majority 에 묶음) ${String(w.standNow).padStart(3)}/${w.boards} (${pct(w.standNow / w.boards)}) · 기대값 ${pct(expMaj)} (${(expMaj * w.boards).toFixed(1)} 판) · 관측÷기대값 ${ratioText(w.standNow / w.boards, expMaj)} · 14d 가 서는데 집계 제목이 B 인 판 전 ${w.shown - w.major} → 뒤 ${w.contradict}`);
    for (const [c, p] of w.expDist) {
      const got = (w.hist.find(([k]) => k === c) || [c, 0])[1];
      const exp = p * w.boards;
      say(`          최다 ${c}명: 관측 ${String(got).padStart(3)} · 기대값 ${exp.toFixed(1).padStart(6)} · 관측÷기대값 ${ratioText(got, exp)}  ${shownByDefinition(c, w.n) ? '← 카드 섬' : '   카드 안 섬'}`);
    }
    for (const [c] of w.hist) if (!w.expDist.some(([k]) => k === c)) say(`          ★최다 ${c}명이 기대 분포에 없다`);
    say(`          합성 원소 점유 최소~최대 ${pct(w.shareMin)}~${pct(w.shareMax)}(균등 20.0%) · 엔진↔정의 어긋남 ${w.mismatch}판`);
  }
  const mm = r.rows.reduce((a, w) => a + w.mismatch, 0);
  say(`  ── 요약(절대수): 판 ${r.rows.length * r.boards} · 엔진↔정의 어긋남 ${mm} · 카드 서는 판 ${r.rows.reduce((a, w) => a + w.shown, 0)} · 제목 A ${r.rows.reduce((a, w) => a + w.major, 0)} · 제목 B ${r.rows.reduce((a, w) => a + w.shown - w.major, 0)} ──`);
  say(`  ── 14d(FX-G · 웹 eventStands): 서는 판 전 ${r.rows.reduce((a, w) => a + w.standBefore, 0)} → 뒤 ${r.rows.reduce((a, w) => a + w.standNow, 0)} (전체 판 중 ${pct(r.rows.reduce((a, w) => a + w.standNow, 0) / (r.rows.length * r.boards))} · 집계 카드가 선 판 중 ${pct(r.rows.reduce((a, w) => a + w.standNow, 0) / r.rows.reduce((a, w) => a + w.standBefore, 0))}) · 14d↔제목 B 모순 전 ${r.rows.reduce((a, w) => a + w.shown - w.major, 0)} → 뒤 ${r.rows.reduce((a, w) => a + w.contradict, 0)} ──`);
  say('  ⚠️ **안 보는 것**: 실사용 원소 분포(합성 균등) · 문턱이 옳은가(판정 0 — 감독 0434) · 제목 갈래의 글자 · 문구 · 11 명 이상.');
  say('  ⚠️ **판정하지 않는다** — 수와 기대값 옆 비율만 낸다. 「카드가 너무 드물다/잦다」는 감독이 정한다.');
  return lines;
}

if (isMain(import.meta.url)) {
  const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
  const boards = arg('boards') ? Number(arg('boards')) : BOARDS;
  const r = measure({ boards });
  const lines = render(r);
  for (const l of lines) console.log(l);
  if (arg('raw')) writeFileSync(arg('raw'), `${JSON.stringify(r.raw)}\n`, 'utf8');
  if (process.argv.includes('--out')) {
    const dir = join(ROOT, '_workspace');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'board-aggregate-measure.txt'), `${lines.join('\n')}\n`, 'utf8');
    console.log('  ▸ `_workspace/board-aggregate-measure.txt`');
  }
}
