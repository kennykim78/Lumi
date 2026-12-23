import {beforeKennyCopy} from '../tools/measure/0548-kenny-copy.mjs'; // 0548 is reversed first
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 옛 파티 보드 「Event 카드 14d(=22f) + Event 3종 14j(=22g)」 잠금(0430 §4-3 행 6 · R6b · 0411 §4 행 5 · 0415 N5).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 플래그 boardEvent 등록(기본 false · KR · VN 설정 미기재) · 꺼짐 = 보드 DOM 직렬화 sha(boardQueue.test.js 의 OFF_SHA_HEAD 와 같은 값) ·
 *     호출부 두 곳이 꺼짐이면 labels 에 event 키를 아예 안 넣는다(소스 구조) · 새 ko 키 13 + vi 패리티 · 글자 = 반입본 22f · 22g 원문 ·
 *     14d = 집계가 뜬 「목(나무)」 판에서만(컴프에 글자가 있는 원소는 나무뿐) · 14j = 같은 틀 3장(시각 변형 클래스 0) ·
 *     **판 전체 서술만**: 5인 방 이름 다섯 각각이 Event 화면에 부재 · 이름 칩 · 1/N 지목 요소 0 · 보드 객체 바이트 불변 ·
 *     「계속하기」 = 14d 만 닫음 · 「이 결과 저장」 = 호출부가 준 onSave 한 번(요청 · 저장은 이 모듈이 안 한다) ·
 *     큐가 서 있으면 마무리 막에서야 보임 · CSS(토큰만 · hex 0 · 터치 ≥48 · 새 토큰 정의 0).
 *   · spicy 게이트 처분(0415 SP N5 「14a 게이트 · 14j Event = 새 항목 0」 + 반입본 22g 주석 「세 카드 모두 매운맛 게이트 밖(일반)」) = 게이트 적용 0 ·
 *     그래서 이 파일은 spicy 분기를 시험하지 않는다.
 *   · ⛔안 본다 — 실브라우저 · CSS 렌더(그라데이션 대신 단색 · 폭 360/390 · 3열 균등 · 줄바꿈) · 포커스 이동 · 스크롤 ·
 *     컴프 색 8값이 토큰에 없어 기존 토큰으로 대신한 것의 눈 비교 · 접근성 트리 · vi 문구(전부 [VI-TODO]) ·
 *     「이 결과 저장」이 이미 자동 저장된 히스토리를 다시 쓸 뿐이라는 제품 의미(컴프에 저장 대상 · 완료 상태 없음).
 *   ★초록을 안전으로 읽지 마라 — 이 파일은 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import {afterW13Copy,w13Rows} from '../tools/measure/0451-w13-copy.mjs';
import {beforeW10BoardDOM,afterW10Copy,w10Rows} from '../tools/measure/0451-w10-copy.mjs';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { strictKeys } from '../tools/_strict-keys.mjs';
import {
  installFakeDom, byClass, walk, serialize, sha, fixtureBoards, offLabels, renderBoardOff, PACK, makeT, dumpAll,
} from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = beforeKennyCopy('i18n/ko.json', JSON.parse(read('i18n/ko.json')));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const t = makeT(KO);

installFakeDom();
const { BoardView } = await import('./boardView.js');
const Q = await import('./boardQueue.js');
const { flag, _resetFlags, _setFlagsForTest } = await import('./flags.js');
beforeEach(() => { Q._resetQueueMemoryForTest(); });

/** boardQueue.test.js 의 OFF_SHA_HEAD 와 같은 값이어야 한다(E3 가 그 파일에서 읽어 대조한다). */
const OFF_SHA_HEAD = '2c7eb486742c8505bd5c37346e196ef1801524c1a7d1c84096aa669831de1a8f';

const WANT = {
  'board.event.badge': '이번 모임 구성',
  // EV5(반입본 RC37-Z 22f · 감독 0434 §6-3): 구성 줄 + 제목 다섯 — 옛 count · caption · 단일 title 은 삭제(전용 잠금 = boardEventElements.test.js)
  'board.event.composition': '{total}명 중 {n}명이에요',
  'board.event.title.wood': '오늘은 앞장서는\n사람이 많은 날',
  'board.event.title.fire': '오늘은 분위기를 밝히는\n사람이 많은 날',
  'board.event.title.earth': '오늘은 든든히 챙기는\n사람이 많은 날',
  'board.event.title.metal': '오늘은 깔끔히 정리하는\n사람이 많은 날',
  'board.event.title.water': '오늘은 마음을 잘 읽는\n사람이 많은 날',
  'board.event.save': '이 결과 저장',
  'board.event.continue': '계속하기',
  'board.event.tag': '이벤트',
  'board.event.rounds.1.title': '돌아가며\n한마디',
  'board.event.rounds.1.caption': '오늘 제일 웃겼던 순간 하나씩',
  'board.event.rounds.2.title': '다 같이\n손 들기',
  'board.event.rounds.2.caption': '같은 답을 든 사람 찾기',
  'board.event.rounds.3.title': '옆 사람\n칭찬 한마디',
  'board.event.rounds.3.caption': '오른쪽 사람부터 한 바퀴',
  // FX-D(0431 §3 ⓔ · 감독 새 문구 2 — 컴프 글자 밖이다. 이 둘이 board.event 아래 새 키의 전부다)
  'board.event.kept': '남겨 뒀어요',
  'board.event.keepFull': '더 남겨 둘 수 없어요',
};
const RAW_WANT = {...Object.fromEntries(Object.entries(WANT).map(([key,value])=>[key,afterW10Copy('i18n/ko.json',key,value)])), ...Object.fromEntries(w10Rows.filter(r=>r.key.startsWith('board.event.')&&r.before===null).map(r=>[r.key,afterW13Copy(r.key,r.after)])), ...Object.fromEntries(w13Rows.filter(r=>r.key.startsWith('board.event.')&&r.before===null).map(r=>[r.key,r.after]))};
const CURRENT_WANT = strictKeys(RAW_WANT, Object.keys(RAW_WANT), 'boardEvent.CURRENT_WANT');
const flat = (o, p, out = {}) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? flat(v, `${p}.${k}`, out) : (out[`${p}.${k}`] = v)); return out; };

const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const roomFive = () => ({
  id: 'r-event-five',
  members: NAMES.map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })),
});
const boardFive = (agg = { shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok', majority: true }) => ({   // FX-G: 합법 판 · 엔진 객체처럼 majority 를 든다(옛 {4,5} 는 엔진이 못 내는 판)
  ...generateBoard(roomFive(), PACK, { closeFriends: false }), aggregate: agg,
});
const labels = (extra = {}) => ({
  ...offLabels(t),
  topChemi: { label: t('board.topChemi'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  ranking: { title: t('board.ranking.title'), rankLabel: (n) => `#${n}`, empty: t('board.ranking.empty'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  seating: { title: t('seat.title'), hint: t('seat.hint'), caption: (a, b) => `${a}+${b}`, ariaLabel: t('signal.seating.aria'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  ...extra,
});
const withEvent = (onSave = () => {}) => labels({ event: { onSave } });
const render = (board, lb) => BoardView(board, lb, () => {});
const textOf = (n) => walk(n).map((x) => x._text).join('|');

/* ── 플래그 · 꺼짐 ───────────────────────────────────────────────────── */
test('E1 ★플래그 boardEvent — 기본 false · KR 켬(true) · VN 은 키 0', () => {
  _resetFlags();
  assert.equal(flag('boardEvent'), false);
  _setFlagsForTest({});
  assert.equal(flag('boardEvent'), false);
  /* ★G-open 가지(0436): kr 설정만 true · vn 은 키 0 · 코드 기본값은 false 그대로. */
  assert.equal(JSON.parse(read('locale/kr/config.json')).features.boardEvent, true, 'kr 설정에 boardEvent: true 가 없다');
  assert.equal(Object.hasOwn(JSON.parse(read('locale/vn/config.json')).features || {}, 'boardEvent'), false, 'vn 설정에 boardEvent 가 들어왔다');
  const src = read('web/flags.js');
  assert.match(src, /boardEvent:\s*false,/);
  assert.equal(/boardEvent:\s*true/.test(src), false);
  _resetFlags();
});

test('E2 ★꺼짐: 호출부 두 곳은 플래그가 꺼지면 labels 에 event 키를 아예 안 넣는다(소스 구조)', () => {
  for (const f of ['web/app.js', 'web/join.js']) {
    const src = read(f);
    assert.match(src, /flag\('boardEvent'\)/, `${f} 이 플래그를 안 읽는다`);
    assert.match(src, /\.\.\.\(flag\('boardEvent'\)\s*\?\s*\{\s*event:\s*\{\s*onSave:/, `${f}: 꺼짐 때 event 키가 남는 꼴이다`);
  }
});

test('E3 ★꺼짐(event 키 없음 · undefined · false) 보드 DOM 직렬화 = OFF_SHA_HEAD(boardQueue.test.js 와 같은 값)', async () => {
  assert.ok(read('web/boardQueue.test.js').includes(`OFF_SHA_HEAD = '${OFF_SHA_HEAD}'`), 'boardQueue.test.js 의 sha 와 어긋났다');
  const off = await renderBoardOff(pathToFileURL(join(ROOT, 'web/boardView.js')).href, KO);
  assert.equal(await sha(beforeW10BoardDOM(off)), OFF_SHA_HEAD);
  for (const e of [undefined, false, null]) {
    const same = JSON.stringify(fixtureBoards().map(({ name, board }) => ({
      name, dom: serialize(BoardView(board, { ...offLabels(t), event: e }, () => {})),
    })));
    assert.equal(await sha(beforeW10BoardDOM(same)), OFF_SHA_HEAD, `event=${e} 이 꺼짐과 다르다`);
  }
  assert.equal(byClass(render(boardFive(), labels()), 'board-event').length, 0);
});

/* ── 글자 ───────────────────────────────────────────────────────────── */
test('E4 ★글자 = 22f(RC37-Z 구성 줄 · 제목 다섯 + RC32-V 배지 · 버튼) · 22g 원문 + 감독 문구 2(FX-D) · vi 패리티 [VI-TODO] 18', () => {
  assert.deepEqual(flat(KO.board.event, 'board.event'), CURRENT_WANT);
  const vi = flat(VI.board.event, 'board.event');
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(CURRENT_WANT).sort());
  assert.equal(Object.values(vi).filter((v) => String(v).startsWith('[VI-TODO]')).length, 20);
  const c = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const f = c.slice(c.indexOf('id="22f"'), c.indexOf('id="22g"'));
  const g = c.slice(c.indexOf('id="22g"'), c.indexOf('id="22h"'));
  for (const s of ['이번 모임 구성', '이 결과 저장', '계속하기']) {
    assert.ok(f.includes(s), `반입본 22f 에 없는 글 — ${s}`);
  }
  for (const s of ['이벤트', '돌아가며<br>한마디', '오늘 제일 웃겼던 순간 하나씩', '다 같이<br>손 들기', '같은 답을 든 사람 찾기', '옆 사람<br>칭찬 한마디', '오른쪽 사람부터 한 바퀴']) {
    assert.ok(g.includes(s), `반입본 22g 에 없는 글 — ${s}`);
  }
  // 새 글자 키가 이 18(배지 1 + 구성 줄 1 + 제목 5 + 저장 · 남겨 뒀어요 · 가득 · 계속하기 · 이벤트 태그 5 + 3종 6) 말고 board.event 아래에 더 없다.
  assert.equal(Object.keys(flat(KO.board.event, 'board.event')).length, 20);
});

/* ── 14d ────────────────────────────────────────────────────────────── */
test('E5 ★14d: 집계가 뜬 나무 판에서 카드 1장 — 글자 = 22f · n 은 숫자로만 들어간다', () => {
  const view = render(boardFive(), withEvent());
  const ev = byClass(view, 'board-event');
  assert.equal(ev.length, 1);
  assert.equal(byClass(ev[0], 'board-event__badge')[0]._text, '이번 모임 구성');
  assert.equal(byClass(ev[0], 'board-event__count')[0]._text, '5명 중 3명이에요');
  assert.equal(byClass(ev[0], 'board-event__title')[0]._text, CURRENT_WANT['board.event.title.wood']);
  assert.equal(byClass(ev[0], 'board-event__caption').length, 0, '캡션 줄이 남았다(EV5 삭제)');
  assert.equal(byClass(ev[0], 'board-event__save')[0]._text, '이 결과 저장');
  assert.equal(byClass(ev[0], 'board-event__continue')[0]._text, '계속하기');
  // F2(FX-G): 엔진이 못 내는 판(여집합 1 명 · reverse_pointing) 은 majority 가 참이라고 적혀 있어도 14d 0 — 웹이 엔진 aggregateVerdict 를 다시 부른다
  const n4 = render(boardFive({ shown: true, traitKey: 'wood', n: 4, total: 5, code: 'ok', majority: true }), withEvent());
  assert.equal(byClass(n4, 'board-event').length, 0, '{4,5} 에 14d 가 섰다');
});

test('E6 ★14d 는 원소 다섯 전부 · 집계가 뜬 판에서만(EV5) — 그 밖(안 뜸 · 없음 · 모르는 원소 · n<2)은 카드 0', async () => {
  for (const traitKey of ['wood', 'fire', 'earth', 'metal', 'water']) {
    assert.equal(byClass(render(boardFive({ shown: true, traitKey, n: 3, total: 5, code: 'ok', majority: true }), withEvent()), 'board-event').length, 1, `${traitKey} 에 카드가 안 선다`);
  }
  assert.equal(byClass(render(boardFive({ shown: false, traitKey: 'wood', n: 4, total: 5, code: 'x' }), withEvent()), 'board-event').length, 0);
  assert.equal(byClass(render({ ...boardFive(), aggregate: undefined }, withEvent()), 'board-event').length, 0);
  // n 이 2 미만 · 정수가 아니면 카드 모듈이 null(기존 집계 카드는 그 범위에서 스스로 터지므로 모듈을 직접 부른다).
  const EV = await import('./boardEvent.js');
  for (const n of [1, 0, 2.5, undefined]) assert.equal(EV.createEventCard(t, { shown: true, traitKey: 'wood', n, total: 5, majority: true }), null, `n=${n}`);
  assert.equal(EV.createEventCard(t, { shown: true, traitKey: 'wind', n: 3, total: 5, majority: true }), null, '모르는 원소');
});

/* ── 14j ────────────────────────────────────────────────────────────── */
/** 3종 글자(반입본 22g) — 판 seed 로 하나가 고른다(FX-D · 0431 §3 ⓖ). */
const ROUND_WANT = [1, 2, 3].map((i) => [CURRENT_WANT[`board.event.rounds.${i}.title`], CURRENT_WANT[`board.event.rounds.${i}.caption`]]);

test('E7 ★14j(FX-D ⓖ): 한 장 — 14d 가 선 판에서만 · 「계속하기」 뒤에야 보인다 · 3종 중 판 seed 로 하나(seed % 3) · 글자 = 22g · 배지 「이벤트」 · 시각 변형 클래스 0', () => {
  const board = boardFive();
  const view = render(board, withEvent());
  const row = byClass(view, 'board-event-rounds');
  assert.equal(row.length, 1);
  assert.equal(row[0].hidden, true, '14j 가 계속하기 전에 보인다');
  const cards = byClass(row[0], 'board-event-round');
  assert.equal(cards.length, 1, '3종이 한꺼번에 서 있다(한 장이어야 한다)');
  assert.ok(Number.isInteger(board.seed), '대조군 실패 — 보드에 seed 가 없다');
  const i = ((board.seed % 3) + 3) % 3;
  const c = cards[0];
  assert.equal(byClass(c, 'board-event-round__badge')[0]._text, '이벤트');
  assert.equal(byClass(c, 'board-event-round__title')[0]._text, ROUND_WANT[i][0], '판 seed 로 고른 장이 아니다');
  assert.equal(byClass(c, 'board-event-round__caption')[0]._text, ROUND_WANT[i][1]);
  assert.equal(c.className, 'board-event-round', '카드에 변형 클래스가 붙었다');
  byClass(view, 'board-event__continue')[0].click();
  assert.equal(row[0].hidden, false, '계속하기 뒤에도 14j 가 안 보인다');
});

test('E13 ★14j 노출 = 14d 가 선 판에서만(0411 §4 행 5 「14d+14j 한 몸」) — 14d 안 선 판(집계 안 뜸 · 집계 없음) → 14j DOM 0', () => {
  for (const [name, agg] of [
    ['안 뜸', { shown: false, traitKey: '', n: 0, total: 5, code: 'x' }],
    ['없음', null],
  ]) {
    const view = render(boardFive(agg), withEvent());
    assert.equal(byClass(view, 'board-event').length, 0, `${name}: 14d 가 섰다(대조군 실패)`);
    assert.equal(byClass(view, 'board-event-rounds').length, 0, `${name}: 14d 없는 판에 14j 래퍼가 있다`);
    assert.equal(byClass(view, 'board-event-round').length, 0, `${name}: 14d 없는 판에 14j 카드가 있다`);
  }
});

test('E14 ★14j 장 선택은 판 seed 의 결정론 함수다 — 같은 seed 같은 장 · seed 0 · 1 · 2 가 세 장을 하나씩 · seed 가 정수가 아니면 장 0(추측으로 채우지 않는다)', async () => {
  const EV = await import('./boardEvent.js');
  const titleOf = (node) => byClass(node, 'board-event-round__title')[0]._text;
  const seen = [0, 1, 2, 3, 4, 5].map((seed) => titleOf(EV.createEventRound(t, { seed })));
  assert.deepEqual(seen, [0, 1, 2, 0, 1, 2].map((i) => ROUND_WANT[i][0]));
  assert.equal(titleOf(EV.createEventRound(t, { seed: 7 })), titleOf(EV.createEventRound(t, { seed: 7 })));
  for (const bad of [undefined, null, 1.5, '1', NaN]) assert.equal(EV.createEventRound(t, { seed: bad }), null, `seed=${bad}`);
  assert.equal(EV.createEventRound(t, null), null);
});

/* ── 이름 누출 ──────────────────────────────────────────────────────── */
test('E8 ★이름 누출 0 — 5인 방 이름 다섯 각각이 Event 화면(14d · 14j)에 부재 · 이름 칩 · 1/N 지목 0 · 대조군 있음', () => {
  const view = render(boardFive(), withEvent());
  const control = NAMES.filter((n) => textOf(view).includes(n));
  assert.ok(control.length >= 1, '대조군 실패 — 보드 본체에도 이름이 안 나온다(시험이 이름을 못 본다)');
  const nodes = [...byClass(view, 'board-event'), ...byClass(view, 'board-event-rounds')];
  assert.equal(nodes.length, 2);
  for (const root of nodes) {
    const all = walk(root);
    const text = all.map((n) => n._text).join('|');
    for (const name of NAMES) {
      assert.equal(text.includes(name), false, `Event 화면에 이름 ${name}`);
      for (const n of all) for (const k of Object.keys(n.attrs)) assert.equal(String(n.getAttribute(k)).includes(name), false, `속성 ${k} 에 이름 ${name}`);
    }
    for (const name of NAMES) assert.equal(dumpAll(root).includes(name), false, `Event 노드 덤프(속성 · 직접 프로퍼티 포함)에 이름 ${name}`);   // FX-C(G-1)
    for (const cls of ['chips', 'board-card__chip', 'board-card__main', 'board-hero']) assert.equal(byClass(root, cls).length, 0, `Event 에 ${cls}`);
    // EV5: 구성 줄 「{total}명 중 {n}명이에요」 는 판 전체 서술이라 「명 중」 은 더는 지목 글자가 아니다(0434 §6-3) — 「1/N」 꼴 · 자리표시자만 막는다.
    assert.equal(all.some((n) => /\d+\s*\/\s*\d+|{[A-Z]}/.test(n._text)), false, '1/N 지목 글자');
  }
});

test('E9 ★엔진 산출 불변 — Event 를 세워도 board 객체 바이트가 같고 generateBoard 는 같은 입력에 같은 바이트다', () => {
  const board = boardFive();
  const before = JSON.stringify(board);
  render(board, withEvent());
  assert.equal(JSON.stringify(board), before, 'Event 렌더가 보드를 바꿨다');
  const a = JSON.stringify(generateBoard(roomFive(), PACK, { closeFriends: false }));
  const b = JSON.stringify(generateBoard(roomFive(), PACK, { closeFriends: false }));
  assert.equal(a, b);
  const src = read('web/boardView.js');
  const s0 = src.indexOf('R6b 이벤트 시작');
  const s1 = src.indexOf('R6b 이벤트 끝');
  assert.ok(s0 >= 0 && s1 > s0, 'boardView.js 에 Event 표지 블록이 없다');
  for (const bad of [/Math\.random/, /generateBoard/, /seed/i]) assert.equal(bad.test(src.slice(s0, s1)), false, `Event 블록이 ${bad} 를 건드린다`);
});

/* ── 동작 ───────────────────────────────────────────────────────────── */
test('E10 ★「계속하기」 = 14d 만 닫는다(14j 는 남는다) · 「이 결과 저장」 = onSave 정확히 1번 · 눌린 뒤 비활성', () => {
  let saved = 0;
  const view = render(boardFive(), withEvent(() => { saved += 1; }));
  const ev = byClass(view, 'board-event')[0];
  assert.equal(ev.hidden, false);
  byClass(ev, 'board-event__save')[0].click();
  assert.equal(saved, 1);
  assert.equal(byClass(ev, 'board-event__save')[0].disabled, true);
  byClass(ev, 'board-event__save')[0].click();
  assert.equal(saved, 1, '비활성 뒤 다시 저장했다');
  byClass(ev, 'board-event__continue')[0].click();
  assert.equal(ev.hidden, true);
  assert.equal(byClass(view, 'board-event-round').filter((n) => n.hidden).length, 0, '14j 가 같이 닫혔다');
});

test('E11 ★큐가 서 있으면(boardQueue 도 켠 판) 14d 는 마무리 막에서야 보인다 · 14j 는 마무리 막에서도 「계속하기」 뒤에야 보인다(FX-D ⓖ)', () => {
  const view = render(boardFive(), { ...withEvent(), queue: true });
  const nodes = [...byClass(view, 'board-event'), ...byClass(view, 'board-event-rounds')];
  assert.equal(nodes.length, 2);
  assert.ok(nodes.every((n) => n.hidden === true), '큐 첫 막에서 Event 가 보인다');
  const openBtn = byClass(view, 'board-queue__open')[0];
  let guard = 0;
  while (!byClass(view, 'board-queue__stack')[0].hidden && guard++ < 40) openBtn.click();
  assert.equal(nodes[0].hidden, false, '마무리 막에 14d 가 안 선다');
  assert.equal(nodes[1].hidden, true, '마무리 막이라고 14j 가 계속하기 전에 보인다');
  byClass(nodes[0], 'board-event__continue')[0].click();
  assert.equal(nodes[0].hidden, true);
  assert.equal(nodes[1].hidden, false, '계속하기 뒤에도 14j 가 안 보인다');
});

/* ── CSS ────────────────────────────────────────────────────────────── */
test('E12 ★CSS(R6b 표지 블록) — 토큰만 · hex 0 · 새 토큰 정의 0 · 줄바꿈 보존 · 버튼 터치 ≥48', () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('/* R6b 이벤트 시작 */');
  const b = css.indexOf('/* R6b 이벤트 끝 */');
  assert.ok(a >= 0 && b > a, '표지 블록이 없다');
  const block = css.slice(a, b);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(block), false, 'hex 가 있다');
  assert.equal(/--[\w-]+\s*:/.test(block), false, '새 토큰을 정의했다');
  for (const v of new Set([...block.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))) {
    assert.ok(read('public/assets/tokens.css').includes(`${v}:`), `정의 없는 변수 ${v}`);
  }
  for (const sel of ['.board-event__title', '.board-event-round__title']) {
    const rule = new RegExp(`${sel.replace(/\./g, '\\.')}\\s*\\{[^}]*\\}`).exec(block);
    assert.ok(rule && /white-space:\s*pre-line/.test(rule[0]), `${sel} 에 줄바꿈 보존(pre-line)이 없다`);
  }
  assert.match(block, /\.board-event__save[\s\S]*?min-height:\s*48px/);
});
