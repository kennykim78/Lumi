/**
 * FX-G ⓐ(0435 §3 · §4 행 F1 · F2) — 14d 는 `majority === true` 일 때만 선다 · 카드 사이 불변식(G1~G4 · 저장 길 G5~G11 은 ⓑ 커밋이 이 파일을 넓힌다).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — ① 카드 사이 불변식: 같은 집계 값에서 14d 가 서면 집계 카드 제목 = A · 집계 제목이 B 면 14d 0
 *     (n 2~12 × 원소 조성 전수 · 정의대로 다시 계산 — 엔진 `aggregateCard` 도 같은 값을 내는지 따로 대조) ② F2: 14d 는 엔진 `aggregateVerdict` 를
 *     다시 불러 여집합(reverse_pointing)을 거른다(`{4,5}` · 합법 판 `{3,5}`) ③ 저장 길: `snap.agg` 에 `total` · `majority` ·
 *     14e 타일 · 22i 행 제목 · 모르면(옛 기록) B · 14d 0 ④ 22h 개봉 `:806` · 부르는 곳 목록 절대수(라이브는 엔진 객체를 그대로 받는다).
 *   · ⛔안 본다 — 실브라우저 · CSS · 14d 가 서는 비율(→ `tools/board-aggregate-measure.mjs` 열) · 꺼짐 sha(→ boardEvent.test.js E3) · vi 문구.
 *   ★초록을 안전으로 읽지 마라 — 이 파일은 대역 DOM 이다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, makeT } from './boardQueueHarness.js';
import { aggregateCard, topElementTally } from '../engine/aggregate.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const t = makeT(KO);
installFakeDom();
const EV = await import('./boardEvent.js');
const { createEventCard } = EV;
const eventStands = EV.eventStands || (() => undefined);   // HEAD 에는 없다 — 없으면 단언이 빨갛게 운다(TypeError 가 아니라)
const { aggregateTexts } = await import('./boardAggregateText.js');

const T_A = KO.board.aggregate.title;
const T_B = KO.board.aggregate.titleMixed;
const FIVE = ['wood', 'fire', 'earth', 'metal', 'water'];

/** 정의대로(엔진을 베끼지 않는다) — 판의 집계 값. counts = 원소 다섯의 인원. */
const compositions = (total) => {
  const out = [];
  const go = (i, left, acc) => { if (i === 4) { out.push([...acc, left]); return; } for (let x = 0; x <= left; x++) go(i + 1, left - x, [...acc, x]); };
  go(0, total, []);
  return out;
};
const byDefinition = (counts) => {
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts);
  const shown = max >= 2 && total - max >= 2;
  const idx = counts.findIndex((c) => c === max);   // 동률이면 앞(키 순서가 아니라 FIVE 순서 — 엔진은 키 오름차순이라 traitKey 는 대조하지 않는다)
  const majority = shown && counts.filter((c) => c === max).length === 1 && max * 2 >= total;
  return { shown, majority, total, max, idx };
};

test('G1 ★카드 사이 불변식 — n 2~12 × 원소 조성 전수(6182 칸) · 14d 가 서면 집계 제목 A · 집계 제목이 B 면 14d 0 · 정의 = 엔진 aggregateCard', () => {
  let cells = 0, shown = 0, stands = 0, bOnly = 0;
  const counter = [];
  for (let total = 2; total <= 12; total++) {
    for (const counts of compositions(total)) {
      cells += 1;
      const def = byDefinition(counts);
      const members = counts.flatMap((c, i) => Array.from({ length: c }, () => ({ element: FIVE[i] })));
      const agg = aggregateCard(topElementTally(members), total);
      assert.equal(agg.shown, def.shown, `엔진 shown ≠ 정의 counts=${counts}`);
      assert.equal(agg.majority, def.majority, `엔진 majority ≠ 정의 counts=${counts}`);
      if (!agg.shown) { assert.equal(createEventCard(t, agg), null, `집계가 안 선 판에 14d counts=${counts}`); continue; }
      shown += 1;
      const title = aggregateTexts(agg, t).title;
      const card = createEventCard(t, agg);
      if (card) {
        stands += 1;
        if (title !== T_A) counter.push(counts.join('·'));
      } else if (title === T_B) bOnly += 1;
      assert.equal(!!card, def.majority, `14d ⇔ majority 가 아니다 counts=${counts}`);
    }
  }
  assert.equal(cells, 6182);
  assert.equal(counter.length, 0, `14d 가 서는데 집계 제목이 A 가 아닌 판 ${counter.length}개 — 예: ${counter.slice(0, 5).join(' / ')}`);
  assert.ok(stands > 0 && bOnly > 0, `한쪽이 안 나왔다 stands=${stands} bOnly=${bOnly}`);
  assert.equal(stands + bOnly, shown, '서는 판은 둘 중 하나다');
});

test('G2 ★F1 반례 — 2·2·2·2·2(10명)는 집계 B · 14d 0 · 한 무리 6명(10명)은 집계 A · 14d 섬 · 무리 둘 동률(3·3·2·1·1 · 10명)도 B · 14d 0', () => {
  const mk = (counts) => aggregateCard(topElementTally(counts.flatMap((c, i) => Array.from({ length: c }, () => ({ element: FIVE[i] })))), counts.reduce((a, b) => a + b, 0));
  const flat = mk([2, 2, 2, 2, 2]);
  assert.equal(flat.shown, true);
  assert.equal(aggregateTexts(flat, t).title, T_B);
  assert.equal(createEventCard(t, flat), null, '2·2·2·2·2 에 「많은 날」 14d 가 섰다');
  const six = mk([6, 1, 1, 1, 1]);
  assert.equal(aggregateTexts(six, t).title, T_A);
  assert.ok(createEventCard(t, six));
  const tie = mk([3, 3, 2, 1, 1]);
  assert.equal(aggregateTexts(tie, t).title, T_B);
  assert.equal(createEventCard(t, tie), null);
});

test('G3 ★F2 — 14d 는 엔진 aggregateVerdict 를 다시 불러 여집합을 거른다: {n:4,total:5,majority:true} = null · 합법 {3,5} = 카드 · (n,total) 0..12 전수에서 서는 판 = 양쪽 ≥ 2 ∧ majority 뿐', () => {
  const base = { shown: true, traitKey: 'wood', code: 'ok', majority: true };
  assert.equal(createEventCard(t, { ...base, n: 4, total: 5 }), null, '여집합 1 명 판에 14d 가 섰다(reverse_pointing)');
  assert.ok(createEventCard(t, { ...base, n: 3, total: 5 }));
  let stood = 0, grid = 0;
  for (let total = 0; total <= 12; total++) {
    for (let n = 0; n <= total; n++) {
      grid += 1;
      const want = Math.min(n, total - n) >= 2;
      const got = !!createEventCard(t, { ...base, n, total });
      assert.equal(got, want, `n=${n} total=${total}`);
      assert.equal(eventStands({ ...base, n, total }), want, `eventStands n=${n} total=${total}`);
      if (got) stood += 1;
    }
  }
  assert.equal(grid, 91);
  assert.ok(stood > 0);
});

test('G4 ★majority 가 참/거짓이 아니면 14d 0(모르면 지어내지 않는다) — 없음 · false · "true" 문자열 · 1', () => {
  const base = { shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok' };
  for (const m of [undefined, false, null, 'true', 1]) assert.equal(createEventCard(t, { ...base, majority: m }), null, `majority=${String(m)}`);
  assert.ok(createEventCard(t, { ...base, majority: true }));
});
