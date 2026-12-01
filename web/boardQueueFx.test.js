/**
 * 옛 파티 보드 큐 FX-B 잠금(0430 판정서 §3-1 · 웨이브 C 행 3 · D-B1 · D-B2 · D-B3(a) · D-B4 앞 넷 — 같은 플래그 boardQueue · 켜기 0).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — D-B1: 같은 방 · 같은 시드로 BoardView 를 다시 세우면(= `#/share` → `#/board` 라우트 재진입) 열린 카드 · 게이트 선택 · 막이 그대로이고
 *     플립이 다시 안 걸린다 · 다른 방 / 다른 시드는 처음부터 · 저장소 쓰기 0.
 *     D-B2: 이탈(`disposeQueue`)하면 Echo 타이머가 취소된다 · 떨어진 노드에서 발화하면 「판마다 1」을 소진하지 않는다 · 복귀하면 Echo 가 다시 걸린다.
 *     D-B3(a): 낭독 입구(열린 집계 카드)가 `aria-label` 로 본문을 덮지 않는다(이름 = 보이는 글자 · 제목 + 부연).
 *     D-B4: 낭독을 열면 포커스가 dialog 안으로 · Esc 로 닫힘 · 배경(형제 · 조상의 형제)이 inert · 닫으면 입구로 포커스 복귀 · 전면 탭 버튼에 접근 가능한 이름.
 *   · ⛔안 본다 — 실브라우저 · **포커스 실동작**(대역 DOM 은 `focus()` 호출을 기록할 뿐이다) · inert 가 실제로 입력을 막는지 · 스크린리더가 읽는 이름
 *     (이름은 aria-label → 자식 글자 순의 **단순 대역 계산**이다) · 새로고침(= 처음부터는 **알려진 한계**다 · 기기 메모리라 저장 0) · 실제 타이머 ·
 *     마지막 쪽의 「다음 카드」 문구(디자인 필요 B-2) · 입구 발견성(D-B3(b) · 디자인 필요).
 *   ★초록을 안전으로 읽지 마라 — 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { installFakeDom, byClass, walk, makeT, PACK, fixtureBoards, offLabels, FakeNode } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const t = makeT(KO);

installFakeDom();
const { BoardView } = await import('./boardView.js');
const Q = await import('./boardQueue.js');
const E = await import('./boardEcho.js');

beforeEach(() => { Q._resetQueueMemoryForTest(); E._resetEchoForTest(); installFakeDom(); });

const fixture = (name) => fixtureBoards().find((f) => f.name === name).board;
const scheduler = () => {
  const tasks = [];
  return {
    tasks,
    schedule: (fn, ms) => { const h = { fn, ms, cancelled: false }; tasks.push(h); return h; },
    cancel: (h) => { h.cancelled = true; },
    runNext(pred = () => true) { const h = tasks.find((x) => !x.ran && !x.cancelled && pred(x)); if (!h) return false; h.ran = true; h.fn(); return true; },
    pending: (pred = () => true) => tasks.filter((x) => !x.ran && !x.cancelled && pred(x)),
  };
};
const isEchoTask = (x) => x.ms >= 3000 && x.ms <= 5000;
const labelsOf = (motion) => ({ ...offLabels(t), queue: true, ...(motion ? { motion } : {}) });
const cardsOf = (el) => byClass(el, 'board-queue__item');
const shownCount = (el) => cardsOf(el).filter((c) => c.hidden !== true).length;
const openN = (el, n) => { const b = byClass(el, 'board-queue__open')[0]; for (let i = 0; i < n; i++) b.click(); };
const stepText = (el) => byClass(el, 'board-queue__step')[0]._text;

/* ── D-B1 ───────────────────────────────────────────────────────────── */
test('FX1 ★D-B1 라우트 재진입(공유 갔다 옴): 같은 방 · 같은 시드면 열린 카드 · 막 · 남은 수가 그대로 · 플립은 다시 안 걸린다 (새로고침 = 처음부터는 알려진 한계)', () => {
  const board = fixture('six-open');
  const s1 = scheduler();
  const a = BoardView(board, labelsOf({ schedule: s1.schedule, cancel: s1.cancel }), () => {});
  const total = cardsOf(a).length;
  openN(a, 2);
  assert.equal(shownCount(a), 2);
  // `#/share` 로 나갔다 `#/board` 로 돌아옴 = 같은 보드로 BoardView 를 새로 만든다.
  const s2 = scheduler();
  const b = BoardView(board, labelsOf({ schedule: s2.schedule, cancel: s2.cancel }), () => {});
  assert.equal(shownCount(b), 2, '돌아왔더니 열었던 카드가 다시 덮였다');
  assert.deepEqual(cardsOf(b).map((c) => c.hidden !== true), cardsOf(a).map((c) => c.hidden !== true), '열린 자리가 달라졌다');
  assert.equal(stepText(b), t('board.queue.step', { n: 2 }));
  assert.equal(byClass(b, 'board-queue__remaining')[0]._text, t('board.queue.remaining', { count: total - 2 }));
  assert.equal(s2.tasks.filter((x) => !isEchoTask(x)).length, 0, '복원된 카드에 플립이 다시 걸렸다');
  openN(b, 1);                                   // 이어서 셋째 장이 열린다(처음 장이 아니라)
  assert.equal(cardsOf(b)[2].hidden, false);
  assert.equal(shownCount(b), 3);
});

test('FX2 ★D-B1 다 열고 나간 판도 마무리 막 그대로 · 게이트 선택(넘길게요)도 그대로', () => {
  const six = fixture('six-open');
  const a = BoardView(six, labelsOf(), () => {});
  openN(a, 20);
  assert.equal(stepText(a), t('board.queue.step', { n: 3 }));
  const b = BoardView(six, labelsOf(), () => {});
  assert.equal(stepText(b), t('board.queue.step', { n: 3 }), '마무리 막이 처음으로 돌아갔다');
  assert.ok(byClass(b, 'board-queue__wrap').every((n) => n.hidden === false));

  const four = fixture('four-cf');
  const c = BoardView(four, labelsOf(), () => {});
  const [skip] = byClass(c, 'board-queue__gate-btn');
  skip.click();
  openN(c, 1);
  const d = BoardView(four, labelsOf(), () => {});
  const [skipD, acceptD] = byClass(d, 'board-queue__gate-btn');
  assert.equal(skipD.getAttribute('aria-pressed'), 'true', '게이트 선택이 초기화됐다');
  assert.equal(acceptD.getAttribute('aria-pressed'), 'false');
  assert.equal(shownCount(d), 1);
});

test('FX3 ★D-B1 방이 다르거나 시드가 다르면 복원하지 않는다 · 보드 객체 불변 · 저장소 쓰기 0(기기 메모리뿐)', () => {
  const board = fixture('six-open');
  const before = JSON.stringify(board);
  const a = BoardView(board, labelsOf(), () => {});
  openN(a, 3);
  const otherRoom = BoardView({ ...board, roomId: 'r-other-room' }, labelsOf(), () => {});
  assert.equal(shownCount(otherRoom), 0, '다른 방에 열림이 샜다');
  const otherSeed = BoardView({ ...board, seed: board.seed + 1 }, labelsOf(), () => {});
  assert.equal(shownCount(otherSeed), 0, '다른 시드(= 새 판)에 열림이 샜다');
  assert.equal(JSON.stringify(board), before);
  const calls = [];
  const realLs = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const realSs = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  const spy = (name) => ({ configurable: true, value: new Proxy({}, { get: (_, k) => (k === 'getItem' ? () => null : (...x) => { calls.push([name, k, x[0]]); }) }) });
  Object.defineProperty(globalThis, 'localStorage', spy('ls'));
  Object.defineProperty(globalThis, 'sessionStorage', spy('ss'));
  try {
    const x = BoardView(board, labelsOf(), () => {});
    openN(x, 2);
    BoardView(board, labelsOf(), () => {});
  } finally {
    if (realLs) Object.defineProperty(globalThis, 'localStorage', realLs); else delete globalThis.localStorage;
    if (realSs) Object.defineProperty(globalThis, 'sessionStorage', realSs); else delete globalThis.sessionStorage;
  }
  assert.deepEqual(calls, [], `저장소를 건드렸다 — ${JSON.stringify(calls)}`);
  assert.equal(/sessionStorage|localStorage/.test(read('web/boardQueue.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), false);
  // 보드가 방 id · 시드를 못 내면(추측 금지) 복원도 안 한다.
  const noKey = { ...board }; delete noKey.seed;
  const n1 = BoardView(noKey, labelsOf(), () => {});
  openN(n1, 2);
  assert.equal(shownCount(BoardView(noKey, labelsOf(), () => {})), 0);
});

/* ── D-B2 ───────────────────────────────────────────────────────────── */
test('FX4 ★D-B2 3 s 안에 이탈하면 타이머가 취소되고(disposeQueue) · 복귀하면 Echo 가 다시 걸려 뜬다 — 「판마다 1」이 소진되지 않았다', () => {
  const board = fixture('six-open');
  const s1 = scheduler();
  const a = BoardView(board, labelsOf({ schedule: s1.schedule, cancel: s1.cancel }), () => {});
  openN(a, 1);
  assert.equal(s1.pending(isEchoTask).length, 1, '열었는데 Echo 타이머가 안 걸렸다');
  assert.equal(typeof a.disposeQueue, 'function', '이탈 정리 훅이 없다');
  a.disposeQueue();                                                   // 라우트 이탈
  assert.equal(s1.pending(isEchoTask).length, 0, '이탈했는데 타이머가 살아 있다');
  // 복귀
  const s2 = scheduler();
  const b = BoardView(board, labelsOf({ schedule: s2.schedule, cancel: s2.cancel }), () => {});
  assert.equal(s2.pending(isEchoTask).length, 1, '복귀했는데 Echo 가 다시 안 걸렸다(소진됨)');
  const echo = byClass(b, 'board-echo')[0];
  assert.equal(echo.hidden, true);
  s2.runNext(isEchoTask);
  assert.equal(echo.hidden, false, '복귀 뒤 Echo 가 안 떴다');
});

test('FX5 ★D-B2 떨어진 노드에서 타이머가 발화해도 소진 표시 0 · 보이지도 않는다 — 붙은 노드에 실제로 보였을 때만 소진', () => {
  const board = fixture('six-open');
  const s1 = scheduler();
  const a = BoardView(board, labelsOf({ schedule: s1.schedule, cancel: s1.cancel }), () => {});
  openN(a, 1);
  const echoA = byClass(a, 'board-echo')[0];
  echoA.isConnected = false;                                          // 라우트가 컨테이너를 비웠다(훅이 못 불린 경우의 안전망)
  s1.runNext(isEchoTask);
  assert.equal(echoA.hidden, true, '떨어진 노드가 떴다');
  const s2 = scheduler();
  const b = BoardView(board, labelsOf({ schedule: s2.schedule, cancel: s2.cancel }), () => {});
  assert.equal(s2.pending(isEchoTask).length, 1, '안 보인 Echo 가 소진 처리됐다');
  s2.runNext(isEchoTask);
  assert.equal(byClass(b, 'board-echo')[0].hidden, false);
  // 한 번 실제로 뜬 뒤엔 다시 안 뜬다(판마다 1 은 그대로).
  const s3 = scheduler();
  BoardView(board, labelsOf({ schedule: s3.schedule, cancel: s3.cancel }), () => {});
  assert.equal(s3.pending(isEchoTask).length, 0, '이미 뜬 판에 또 걸렸다');
});

test('FX6 ★D-B2 호출부 배선(소스 구조): 호스트 라우트가 보드 이탈 때 disposeQueue 를 정리 체인에 건다', () => {
  const src = read('web/app.js');
  assert.match(src, /chainCleanup\(\s*\(\)\s*=>\s*boardEl\.disposeQueue\(\)\s*\)|chainCleanup\(\s*boardEl\.disposeQueue\s*\)/, 'app.js 가 disposeQueue 를 정리 체인에 안 건다');
});

/* ── D-B3(a) · D-B4 ─────────────────────────────────────────────────── */
const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const boardFive = () => {
  const room = { id: 'r-fx-five', members: NAMES.map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })) };
  const b = generateBoard(room, PACK, { closeFriends: false });
  return { ...b, aggregate: { shown: true, traitKey: 'fire', n: 3, total: 5, code: 'ok', majority: true } };   // FX-G: 엔진 객체처럼 majority 를 든다(없으면 「모르면 B」)
};
/** 대역 접근 이름 계산(단순): aria-label → 자식 글자. 실제 접근성 트리가 아니다. */
const nameOf = (n) => (n.getAttribute('aria-label') != null ? n.getAttribute('aria-label') : n.textContent);

test('FX7 ★D-B3(a) → DS-1 낭독 입구: 열린 집계 카드 안 실제 버튼 · 접근 이름 = 「모임 성향, 큰 글씨로 함께 읽기」 · 카드 자체는 버튼이 아니다(본문 이름을 덮지 않는다)', () => {
  const view = BoardView(boardFive(), labelsOf(), () => {});
  const agg = byClass(view, 'board-card--aggregate')[0];
  assert.equal(agg.getAttribute('role'), undefined, '카드가 role=button 이다(지어낸 입구)');
  assert.equal(agg.tabIndex, undefined);
  assert.equal(agg.getAttribute('aria-label'), undefined, 'aria-label 이 본문 글자를 가린다');
  assert.equal(agg.getAttribute('aria-labelledby'), undefined);
  const name = nameOf(agg);
  assert.ok(name.includes(t('board.aggregate.title')), `이름에 제목이 없다 — ${name}`);
  assert.ok(name.includes('셋이 분위기를 밝히는 편이에요'), `이름에 부연이 없다 — ${name}`);
  const entry = byClass(agg, 'board-recital__entry')[0];
  assert.equal(entry.tag, 'button');
  assert.equal(nameOf(entry), '모임 성향, 큰 글씨로 함께 읽기');
  entry.click();
  assert.equal(byClass(view, 'board-recital')[0].hidden, false);
});

const openRecital = () => {
  const view = BoardView(boardFive(), labelsOf(), () => {});
  const agg = byClass(byClass(view, 'board-card--aggregate')[0], 'board-recital__entry')[0];   // DS-1: 입구 = 집계 카드 안 실제 버튼(변수명 agg 는 옛 이름 그대로 — 포커스 복귀 대상)
  const rec = byClass(view, 'board-recital')[0];
  const key = (el, k) => { for (const fn of el.listeners.keydown || []) fn({ type: 'keydown', key: k, preventDefault() {} }); };
  return { view, agg, rec, key };
};
const insideOf = (root, node) => walk(root).includes(node);

test('FX8 ★D-B4(1) 열면 포커스가 dialog 안으로 · 닫으면 입구(집계 카드)로 돌아온다', () => {
  const { agg, rec } = openRecital();
  agg.focus();
  agg.click();
  assert.equal(rec.hidden, false);
  const active = document.activeElement;
  assert.ok(active && insideOf(rec, active), '열었는데 포커스가 dialog 안이 아니다');
  byClass(rec, 'board-recital__close')[0].click();
  assert.equal(rec.hidden, true);
  assert.equal(document.activeElement, agg, '닫았는데 포커스가 입구로 안 돌아왔다');
});

test('FX9 ★D-B4(2) Esc = 닫기(입구로 복귀) · 다른 키는 안 닫는다 · 닫힌 뒤 Esc 는 무해', () => {
  const { agg, rec, key } = openRecital();
  agg.focus();
  agg.click();
  key(rec, 'a');
  assert.equal(rec.hidden, false, 'Esc 가 아닌 키가 닫았다');
  key(rec, 'Escape');
  assert.equal(rec.hidden, true, 'Esc 로 안 닫힌다');
  assert.equal(document.activeElement, agg);
  key(rec, 'Escape');
  assert.equal(rec.hidden, true);
});

test('FX10 ★D-B4(3) 배경 inert — 열려 있는 동안 dialog 가 아닌 형제(조상의 형제까지)가 inert · 닫으면 원래대로', () => {
  const { view, agg, rec } = openRecital();
  const others = view.children.filter((n) => n !== rec);
  assert.ok(others.length >= 3, '배경 형제가 너무 적다(시험이 좁다)');
  assert.ok(others.every((n) => n.inert !== true), '열기 전에 이미 inert 다');
  agg.click();
  assert.equal(rec.inert, false, 'dialog 자신이 inert 다');
  const notInert = others.filter((n) => n.inert !== true);
  assert.equal(notInert.length, 0, `inert 가 아닌 배경 ${notInert.length} 개`);
  byClass(rec, 'board-recital__close')[0].click();
  assert.ok(others.every((n) => n.inert !== true), '닫았는데 inert 가 남았다');
  // 이미 inert 였던 것은 닫아도 inert 로 둔다(남의 상태를 풀지 않는다).
  others[0].inert = true;
  agg.click();
  byClass(rec, 'board-recital__close')[0].click();
  assert.equal(others[0].inert, true, '원래 inert 였던 것을 풀어 버렸다');
});

test('FX10b ★LK(qa-E I5) 배경 inert 는 **조상의 형제**까지 건다 — 뷰를 두 겹 래퍼에 넣고 각 층의 형제를 따로 센다 · 닫으면 원래대로 · 원래 inert 는 안 푼다', () => {
  /* FX10 은 view.children(직속)만 센다 — 시험 이름의 「조상의 형제」를 단언하지 않았다(qa-E 뮤턴트 I5: 직속 형제만으로 좁혀도 초록).
   *   여기서는 뷰를 wrap1 > wrap2 > view 로 감싸 **조상 두 층의 형제**를 만들고 각 층을 센다. 대역 DOM 은 inert 를 기록할 뿐이다(실브라우저 RB-R 이 실측). */
  const { view, agg, rec } = openRecital();
  const wrap2 = new FakeNode('div');
  const wrap1 = new FakeNode('div');
  const root = new FakeNode('div');
  const sib2 = new FakeNode('div');   // wrap2 안 view 의 형제(직속 형제 층)
  const sib1 = new FakeNode('div');   // wrap2 의 형제(조상 1 층 위)
  const sib0 = new FakeNode('div');   // wrap1 의 형제(조상 2 층 위)
  wrap2.append(view, sib2);
  wrap1.append(wrap2, sib1);
  root.append(wrap1, sib0);
  const ancestorSibs = [sib2, sib1, sib0];
  assert.ok(ancestorSibs.every((n) => n.inert !== true), '열기 전에 이미 inert 다');
  agg.click();
  assert.equal(rec.inert, false, 'dialog 자신이 inert 다');
  assert.deepEqual(ancestorSibs.map((n) => n.inert), [true, true, true], '조상 층의 형제가 inert 가 아니다(각 층 sib2 · sib1 · sib0)');
  for (const n of [wrap1, wrap2, view]) assert.notEqual(n.inert, true, '조상 자신을 inert 로 걸면 dialog 가 같이 막힌다');
  byClass(rec, 'board-recital__close')[0].click();
  assert.deepEqual(ancestorSibs.map((n) => n.inert), [false, false, false], '닫았는데 조상 층의 inert 가 남았다');
  sib1.inert = true;
  agg.click();
  byClass(rec, 'board-recital__close')[0].click();
  assert.equal(sib1.inert, true, '원래 inert 였던 조상 형제를 풀어 버렸다');
});

test('FX11 ★D-B4(4) → DS-1 낭독 dialog 의 이름 · 이름 없는 버튼 0 · board.recital 키 6(새 4 · hint 삭제) · 전면 탭 버튼 0', () => {
  const { rec } = openRecital();
  assert.equal(byClass(rec, 'board-recital__tap').length, 0, '전면 탭 면이 남았다');
  assert.equal(nameOf(rec), '모임 성향, 큰 글씨로 함께 읽기');
  const buttons = walk(rec).filter((n) => n.tag === 'button');
  assert.equal(buttons.length, 2, '낭독 안 버튼은 「작게 보기」 · 「보드로 돌아가기」 둘뿐이다');
  for (const b of buttons) assert.ok(nameOf(b).trim() !== '', `이름 없는 버튼 ${b.className}`);
  assert.deepEqual(Object.keys(KO.board.recital).sort(), ['back', 'close', 'end', 'enter', 'enterName', 'help', 'label'], 'board.recital 키가 다르다');
});

test('FX11b ★DS-1 「보드로 돌아가기」도 입구로 포커스를 돌려준다 · 열면 포커스가 dialog 안 첫 버튼(작게 보기)', () => {
  const { agg, rec } = openRecital();
  agg.focus();
  agg.click();
  assert.equal(document.activeElement, byClass(rec, 'board-recital__close')[0], '열었는데 포커스가 「작게 보기」가 아니다');
  byClass(rec, 'board-recital__back')[0].click();
  assert.equal(rec.hidden, true);
  assert.equal(document.activeElement, agg, '돌아가기로 닫았는데 포커스가 입구로 안 돌아왔다');
});
