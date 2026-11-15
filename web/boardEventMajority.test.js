/**
 * FX-G(0435 §3 · §4 행 F1 · F2 · ③ · F8) — 14d 는 `majority === true` 일 때만 선다 · 카드 사이 불변식 · 저장 기록 길 · 모르면 B.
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
import { installFakeDom, byClass, offLabels, makeT, fixtureBoards, walk } from './boardQueueHarness.js';
import { aggregateCard, topElementTally } from '../engine/aggregate.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const t = makeT(KO);
installFakeDom();
const { BoardView } = await import('./boardView.js');
const EV = await import('./boardEvent.js');
const { createEventCard } = EV;
const eventStands = EV.eventStands || (() => undefined);   // HEAD 에는 없다 — 없으면 단언이 빨갛게 운다(TypeError 가 아니라)
const { aggregateTexts } = await import('./boardAggregateText.js');
const R = await import('./boardReplay.js');
const H = await import('./history.js');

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

test('G5 ★F8 — aggregateTexts: majority 참 = A · 거짓 · 없음 = B(옛 「없음 = A」 를 뒤집는다) · 줄은 갈래와 무관', () => {
  const b = { traitKey: 'wood', n: 3 };
  assert.equal(aggregateTexts({ ...b, majority: true }, t).title, T_A);
  assert.equal(aggregateTexts({ ...b, majority: false }, t).title, T_B);
  assert.equal(aggregateTexts(b, t).title, T_B, '값이 없는데 「많이」 를 말했다');
  assert.equal(aggregateTexts(b, t).line, aggregateTexts({ ...b, majority: true }, t).line);
  // ★Q10(0435 · qa-G 생존 뮤턴트) — 참이 **불리언 true 일 때만** A. 참같은 값('true' · 1 · 'yes' · {})과 null 은 B(모르면 B · G4 가 14d 에 한 것과 같은 꼴).
  //   저장소 조작(손으로 고친 기록)에서만 닿는 입력이라 라이브 등가지만, `=== true` 를 참같음 검사로 바꾼 회귀를 이 줄이 잡는다.
  for (const m of ['true', 1, 'yes', {}, [], null]) assert.equal(aggregateTexts({ ...b, majority: m }, t).title, T_B, `majority=${JSON.stringify(m)} 는 B 여야 한다(참같은 값을 A 로 읽었다)`);
  assert.equal(aggregateTexts({ ...b, majority: 0 }, t).title, T_B);
});

const NAMES = ['Q', 'R', 'T', 'U', 'V', 'W'];
const room = (k = 5) => ({ id: 'r-fxg', members: NAMES.slice(0, k).map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })) });
const boardOf = (agg) => ({ pairScores: { 'm0-m1': 88 }, aggregate: agg });
const snapOpts = { date: '2026-11-14', closeFriends: false, anonymousLabel: 'anon', replay: true, openedAt: 1234 };
const tilesOf = (card) => byClass(card, 'board-replay__tile');
const labelOf = (tile) => byClass(tile, 'board-replay__tile-label')[0]._text;
const textOfTile = (tile) => byClass(tile, 'board-replay__tile-text')[0]._text;
const snapWith = (agg, k = 5) => ({ roomId: 'r1', date: '2026-11-13', memberNicknames: NAMES.slice(0, k), topPairs: [], closeFriends: false, openedAt: new Date('2026-11-13T22:07:00').getTime(), agg });

test('G6 ★저장 길 ① — buildSnapshot(replay) agg = {traitKey, n, total, majority} 정확히(키 4) · A 판 · B 판 모두 · 이름 · id 0', () => {
  const a = H.buildSnapshot(room(), boardOf({ shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok', majority: true }), snapOpts);
  assert.deepEqual(a.agg, { traitKey: 'wood', n: 3, total: 5, majority: true });
  const b = H.buildSnapshot(room(), boardOf({ shown: true, traitKey: 'fire', n: 2, total: 5, code: 'ok', majority: false }), snapOpts);
  assert.deepEqual(b.agg, { traitKey: 'fire', n: 2, total: 5, majority: false });
  const none = H.buildSnapshot(room(), boardOf({ shown: false, traitKey: '', n: 0, total: 5, code: 'x', majority: false }), snapOpts);
  assert.equal(Object.hasOwn(none, 'agg'), false);
  const off = H.buildSnapshot(room(), boardOf({ shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok', majority: true }), { ...snapOpts, replay: false });
  assert.equal(Object.hasOwn(off, 'agg'), false, '꺼짐 스냅숏에 agg 가 샜다');
  // ★Q5(0435 · qa-G 생존 뮤턴트) — 방 인원 ≠ 보드 total(늦게 들어온 멤버가 있는 판): 저장 total 은 **보드가 계산한 값**이지 방 인원이 아니다.
  //   위 세 판은 방 5 · total 5 라 「방 인원에서 파생」 도 같은 값이었다 — 이 판은 방 6 · total 5 로 둘을 가른다(정의: 보드 `aggregate.total` 그대로).
  const late = H.buildSnapshot(room(6), boardOf({ shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok', majority: true }), snapOpts);
  assert.equal(late.memberNicknames.length, 6, '전제 — 방은 6 명');
  assert.equal(late.agg.total, 5, '저장 total 이 방 인원(6)에서 파생됐다 — 보드 total(5)이어야 한다');
  assert.deepEqual(late.agg, { traitKey: 'wood', n: 3, total: 5, majority: true });
  const lateB = H.buildSnapshot(room(6), boardOf({ shown: true, traitKey: 'fire', n: 2, total: 4, code: 'ok', majority: false }), snapOpts);
  assert.deepEqual(lateB.agg, { traitKey: 'fire', n: 2, total: 4, majority: false }, '방 6 · 보드 total 4');
});

test('G7 ★저장 길 ② 14e — total 은 저장된 값(닉네임 수 아님) · 14d 타일은 majority 참일 때만 · {n:4} + 닉네임 5 = 14d 타일 0 · 모르면(옛 기록) 집계 제목 B + 14d 0', () => {
  const comp = (card) => tilesOf(card).filter((x) => labelOf(x) === t('board.event.badge'));
  const agg = (card) => tilesOf(card).filter((x) => labelOf(x) === t('board.recital.label'));
  // A 판: 닉네임 6 명이어도 구성 줄 = 저장 total(5)
  const a = R.createReplayCard(t, snapWith({ traitKey: 'wood', n: 3, total: 5, majority: true }, 6), {});
  assert.equal(comp(a).length, 1);
  assert.equal(textOfTile(comp(a)[0]), t('board.event.composition', { total: 5, n: 3 }), '닉네임 수에서 파생했다');
  assert.equal(textOfTile(agg(a)[0]), T_A);
  // B 판
  const b = R.createReplayCard(t, snapWith({ traitKey: 'fire', n: 2, total: 5, majority: false }), {});
  assert.equal(comp(b).length, 0);
  assert.equal(textOfTile(agg(b)[0]), T_B);
  // F2: 불법 판 {4,5}
  const bad = R.createReplayCard(t, snapWith({ traitKey: 'wood', n: 4, total: 5, majority: true }), {});
  assert.equal(comp(bad).length, 0, '여집합 1 명 판에 14d 타일이 섰다');
  // 옛 기록 = {traitKey, n} (닉네임 5)
  const old = R.createReplayCard(t, snapWith({ traitKey: 'wood', n: 4 }), {});
  assert.equal(comp(old).length, 0, '옛 기록에 14d 타일(total 추측)');
  assert.equal(textOfTile(agg(old)[0]), T_B, '옛 기록이 「많이」 를 말했다');
});

test('G8 ★저장 길 ③ 22i 행 — 14d 가 선 판 = 14d 제목 · B 판 = 집계 B 제목 · 옛 기록 = 집계 B 제목 · 범위 밖 = 「{n}명 모임」', () => {
  const titleOf = (agg, k = 4) => byClass(R.createReplayList(t, [{ ...snapWith(agg, k), memberNicknames: NAMES.slice(0, k) }], { dateLabel: (d) => d }), 'board-replay-row__title')[0]._text;
  assert.equal(titleOf({ traitKey: 'wood', n: 3, total: 5, majority: true }), t('board.event.title.wood'));
  assert.equal(titleOf({ traitKey: 'metal', n: 3, total: 6, majority: true }), t('board.event.title.metal'));
  assert.equal(titleOf({ traitKey: 'fire', n: 2, total: 5, majority: false }), T_B);
  assert.equal(titleOf({ traitKey: 'wood', n: 4 }), T_B, '옛 기록');
  assert.equal(titleOf({ traitKey: 'wood', n: 4, total: 5, majority: true }), T_A, '불법 판은 14d 가 아니라 집계 제목(A — 저장값 그대로)');
  assert.equal(titleOf({ traitKey: 'wood', n: 99 }), t('history.memberCountTitle', { count: 4 }));
  assert.equal(titleOf(undefined), t('history.memberCountTitle', { count: 4 }));
});

test('G9 ★B 판 저장 → 다시 그리기 B(저장 → 14e · 22i 한 바퀴) · A 판은 A + 14d', () => {
  for (const [majority, n, want, d14] of [[false, 2, T_B, false], [true, 3, T_A, true]]) {
    const snap = H.buildSnapshot(room(), boardOf({ shown: true, traitKey: 'wood', n, total: 5, code: 'ok', majority }), snapOpts);
    const card = R.createReplayCard(t, snap, {});
    const tiles = tilesOf(card);
    assert.equal(textOfTile(tiles.find((x) => labelOf(x) === t('board.recital.label'))), want);
    assert.equal(tiles.some((x) => labelOf(x) === t('board.event.badge')), d14);
    const row = byClass(R.createReplayList(t, [snap], { dateLabel: (d) => d }), 'board-replay-row__title')[0]._text;
    assert.equal(row, d14 ? t('board.event.title.wood') : T_B);
  }
});

test('G10 ★22h 개봉(boardView) — released.agg 의 majority 를 그대로 따른다: 거짓 · 없음 = B · 참 = A · 호출부(app.js)는 majority · total 을 같이 넘긴다', () => {
  const board = fixtureBoards().find((f) => f.name === 'six-open').board;
  const show = (agg) => {
    const lb = { ...offLabels(t), queue: true, seal: { sealed: false, onSeal() {}, onUnseal() {}, last: { nameOf: () => '' }, released: { agg, onOpen() {} } } };
    const rel = byClass(BoardView(board, lb, () => {}), 'board-seal--released')[0];
    return rel ? byClass(rel, 'board-seal__released-card')[0] : null;
  };
  const title = (agg) => { const txt = walk(show(agg)).map((x) => x._text).join('|'); return txt.includes(T_B) ? T_B : (txt.includes(T_A) ? T_A : txt); };
  assert.equal(title({ traitKey: 'wood', n: 3, total: 6, majority: false }), T_B);
  assert.equal(title({ traitKey: 'wood', n: 3 }), T_B, '옛 기록');
  assert.equal(title({ traitKey: 'wood', n: 3, total: 6, majority: true }), T_A);
  const app = read('web/app.js');
  assert.match(app, /released:\s*\{\s*agg:\s*\{\s*traitKey:\s*releasedSealRec\.agg\.traitKey,\s*n:\s*releasedSealRec\.agg\.n,\s*total:\s*releasedSealRec\.agg\.total,\s*majority:\s*releasedSealRec\.agg\.majority\s*\}/, '호출부가 majority · total 을 안 넘긴다');
});

test('G11 ★부르는 곳 목록(절대수) — 라이브는 엔진 객체를 그대로 받는다: aggregateTexts 호출 4(boardView 1 · boardRecital 1 · boardReplay 2) · 14d 판정은 eventStands 한 곳 · 엔진 diff 는 이 시험이 못 본다(보고에 git diff 로)', () => {
  const calls = (f) => (read(f).match(/aggregateTexts\(/g) || []).length;
  assert.equal(calls('web/boardView.js'), 1);
  assert.equal(calls('web/boardRecital.js'), 1);
  assert.equal(calls('web/boardReplay.js'), 2);
  const view = read('web/boardView.js');
  assert.equal((view.match(/renderAggregateCard\(/g) || []).length, 3, '정의 1 + 부르는 곳 2(집계 카드 · 22h 개봉)');
  assert.match(view, /renderAggregateCard\(agg, t\)/);
  assert.match(view, /majority:\s*rel\.agg\.majority/);
  assert.match(read('web/boardEvent.js'), /aggregateVerdict/);
  assert.match(read('web/boardEvent.js'), /from '\.\.\/engine\/aggregate\.js'/);
  assert.equal(/aggregateVerdict|MIN_EITHER_SIDE/.test(read('web/boardReplay.js')), false, '14e · 22i 는 문턱을 따로 안 든다(eventStands 한 곳)');
});

