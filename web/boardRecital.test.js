/**
 * 옛 파티 보드 「낭독 모드 22c(=14g)」 잠금(0429 §4 행 11 · R4-14g · 같은 플래그 boardQueue — 큐가 설 때만 선다).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 새 ko 키 3 + vi 패리티 · 글자 = 반입본 22c 원문(라벨 · 부연 틀 · 안내 · 「작게 보기」) · 낭독 화면 텍스트에 멤버 이름 0
 *     (5인 판 이름 다섯 각각 부재 · 다른 카드 문장 · 이름 칩 · 1/N 지목 요소 0) · 「1회 = 다음 카드」(마지막이면 닫힘) · 「작게 보기」 = 닫힘 ·
 *     보드 객체 바이트 불변(낭독이 보드에 안 닿는다) · 꺼짐엔 낭독 0 · CSS(46 / 24 / 20 px · 터치 ≥48 · hex 0 · 새 토큰 0).
 *   · ⛔안 본다 — 실브라우저 · 전면 오버레이가 실제로 화면을 덮는지 · 폭 360/390 · 1.5m 가독 · 좌측 가장자리 스와이프 되돌리기(이 커밋에 없다) ·
 *     입장 어포던스의 발견성(컴프에 입장 글자가 없어 집계 카드 탭으로 열린다) · vi 문구(전부 [VI-TODO]).
 *   ★초록을 안전으로 읽지 마라 — 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { installFakeDom, byClass, walk, makeT, PACK, offLabels } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = JSON.parse(read('i18n/vi.json'));
const t = makeT(KO);

installFakeDom();
const { BoardView } = await import('./boardView.js');
const R = await import('./boardRecital.js');
const QM = await import('./boardQueue.js');
beforeEach(() => { QM._resetQueueMemoryForTest(); });   // FX-B(D-B1): 큐 진행 기기 메모리를 시험마다 비운다

const WANT = {
  'board.recital.label': '모임 성향',
  'board.recital.close': '작게 보기',
  'board.recital.hint': '화면 아무 데나 탭 → 다음 카드',
};
const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const roomFive = () => ({
  id: 'r-recital-five',
  members: NAMES.map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })),
});
const boardFive = () => {
  const b = generateBoard(roomFive(), PACK, { closeFriends: false });
  return { ...b, aggregate: { shown: true, traitKey: 'fire', n: 3, total: 5, code: 'ok' } };
};
const labels = () => ({
  ...offLabels(t), queue: true,
  topChemi: { label: t('board.topChemi'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  ranking: { title: t('board.ranking.title'), rankLabel: (n) => `#${n}`, empty: t('board.ranking.empty'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  seating: { title: t('seat.title'), hint: t('seat.hint'), caption: (a, b) => `${a}+${b}`, ariaLabel: t('signal.seating.aria'), nameOf: (id) => NAMES[Number(id.slice(1))] },
});
const flat = (o, p, out = {}) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? flat(v, `${p}.${k}`, out) : (out[`${p}.${k}`] = v)); return out; };
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('R1 ★글자 = 반입본 22c 원문 · 새 ko 키 3 · vi 패리티 [VI-TODO] 3', () => {
  assert.deepEqual(flat(KO.board.recital, 'board.recital'), WANT);
  const vi = flat(VI.board.recital, 'board.recital');
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(WANT).sort());
  assert.equal(Object.values(vi).filter((v) => String(v).startsWith('[VI-TODO]')).length, 3);
  const c = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const s22 = c.slice(c.indexOf('id="22c"'), c.indexOf('id="22d"'));
  for (const s of ['모임 성향', '작게 보기', '화면 아무 데나 탭 → 다음 카드', '비슷한 사람이', '많이 모였어요']) assert.ok(s22.includes(s), `반입본 22c 에 없는 글 — ${s}`);
  assert.equal(t('board.aggregate.title'), '비슷한 사람이 많이 모였어요');
});

test('R2 ★낭독 페이지 = 판 전체 서술만(집계 카드) — 안 보이는 집계 · 이름 있는 카드는 페이지가 아니다', () => {
  const shown = R.recitalPages(boardFive(), t);
  assert.equal(shown.length, 1);
  assert.deepEqual(Object.keys(shown[0]).sort(), ['label', 'line', 'title']);
  assert.equal(shown[0].label, '모임 성향');
  assert.equal(shown[0].title, '비슷한 사람이 많이 모였어요');
  assert.equal(shown[0].line, '셋이 화(火)예요');
  assert.deepEqual(R.recitalPages({ ...boardFive(), aggregate: { shown: false } }, t), []);
  assert.deepEqual(R.recitalPages({ ...boardFive(), aggregate: undefined }, t), []);
  assert.throws(() => R.recitalPages({ ...boardFive(), aggregate: { shown: true, traitKey: 'fire', n: 11 } }, t), /outside 2\.\.10/);
  assert.throws(() => R.recitalPages({ ...boardFive(), aggregate: { shown: true, traitKey: 'x', n: 3 } }, t), /unknown element/);
});

test('R3 ★낭독 화면 텍스트에 멤버 이름 0 — 5인 판 이름 다섯 각각 부재 · 이름 칩 · 1/N 지목 요소 0', () => {
  const board = boardFive();
  const view = BoardView(board, labels(), () => {});
  // 대조군: 일반 보드 DOM 에는 이름이 실제로 나온다(좁은 관측 방지).
  const boardText = walk(view).map((n) => n._text).join('|');
  const control = NAMES.filter((n) => boardText.includes(n));
  assert.ok(control.length >= 1, '대조군 실패 — 보드 본체에도 이름이 안 나온다(시험이 이름을 못 본다)');
  const rec = byClass(view, 'board-recital')[0];
  assert.ok(rec, '낭독 요소가 없다');
  byClass(view, 'board-card--aggregate')[0].click();   // 연 상태에서 읽는다
  assert.equal(rec.hidden, false);
  const text = walk(rec).map((n) => n._text).join('|');
  for (const name of NAMES) assert.equal(text.includes(name), false, `낭독 화면에 이름 ${name}`);
  assert.ok(text.includes('비슷한 사람이 많이 모였어요'));
  const all = walk(rec);
  for (const cls of ['board-hero', 'board-card__main', 'chips', 'board-card__chip']) assert.equal(byClass(rec, cls).length, 0, `낭독에 ${cls}`);
  assert.equal(all.some((n) => /\d+\s*\/\s*\d+명|명 중/.test(n._text)), false, '1/N 지목 글자');
  // 이름이 들어갈 수 있는 모든 속성(aria-label 포함)도 본다.
  for (const n of all) for (const v of Object.keys(n.attrs).map((k) => n.getAttribute(k))) for (const name of NAMES) assert.equal(String(v).includes(name), false);
});

test('R4 ★1회 = 다음 카드 — 한 화면 한 카드 · 마지막에서 한 번 더 = 닫힘 · 「작게 보기」 = 닫힘(탭이 다음으로 새지 않는다)', () => {
  const pages = [
    { label: 'L1', title: 'T1', line: 'S1' }, { label: 'L2', title: 'T2', line: 'S2' }, { label: 'L3', title: 'T3', line: 'S3' },
  ];
  let closed = 0;
  const r = R.createRecital(t, pages, { onClose: () => { closed++; } });
  assert.equal(r.el.hidden, true);
  r.open();
  assert.equal(r.el.hidden, false);
  const shownTitles = () => byClass(r.el, 'board-recital__title').map((n) => n.textContent);
  const tap = () => byClass(r.el, 'board-recital__tap')[0].click();
  const counter = () => byClass(r.el, 'board-recital__count')[0].textContent;
  assert.deepEqual(shownTitles(), ['T1']);
  assert.equal(counter(), '1 / 3');
  tap();
  assert.deepEqual(shownTitles(), ['T2']);
  assert.equal(counter(), '2 / 3');
  byClass(r.el, 'board-recital__close')[0].click();
  assert.equal(r.el.hidden, true, '작게 보기 가 안 닫는다');
  assert.equal(closed, 1);
  r.open();
  assert.deepEqual(shownTitles(), ['T1'], '다시 열면 처음부터');
  tap(); tap();
  assert.equal(r.el.hidden, false);
  assert.deepEqual(shownTitles(), ['T3']);
  tap();
  assert.equal(r.el.hidden, true, '마지막 카드에서 한 번 더 탭 = 닫힘');
  assert.equal(closed, 2);
  const segs = byClass(r.el, 'board-recital__seg');
  assert.equal(segs.length, 3);
  assert.throws(() => R.createRecital(t, [], {}), /no pages/);
});

test('R5 ★입장 = 열린 집계 카드 탭(글자 없는 입장) · 안 열린 카드는 낭독에 안 나온다 · 낭독이 보드에 안 닿는다', () => {
  const board = boardFive();
  const before = JSON.stringify(board);
  const view = BoardView(board, labels(), () => {});
  const rec = byClass(view, 'board-recital')[0];
  const agg = byClass(view, 'board-card--aggregate')[0];
  assert.equal(rec.hidden, true);
  assert.equal(agg.getAttribute('role'), 'button');
  assert.equal(agg.tabIndex, 0);
  assert.equal(agg.getAttribute('aria-label'), undefined, 'D-B3(a): aria-label 이 카드 본문을 가린다(접근 이름 = 보이는 글자)');
  agg.click();
  assert.equal(rec.hidden, false);
  byClass(rec, 'board-recital__close')[0].click();
  assert.equal(rec.hidden, true);
  assert.equal(JSON.stringify(board), before, '낭독이 보드 객체를 바꿨다');
  // 집계가 안 뜨는 판엔 낭독 요소 자체가 없다.
  const none = BoardView({ ...board, aggregate: { shown: false, traitKey: '', n: 0, total: 5, code: 'x' } }, labels(), () => {});
  assert.equal(byClass(none, 'board-recital').length, 0);
});

test('R6 ★꺼짐(queue 없음)엔 낭독 0 · 소스에 한글 리터럴 0 · 엔진 · 서버 · 저장 import 0', () => {
  const off = BoardView(boardFive(), offLabels(t), () => {});
  assert.equal(byClass(off, 'board-recital').length, 0);
  assert.equal(byClass(off, 'board-card--aggregate')[0].getAttribute('role'), undefined);
  const src = read('web/boardRecital.js');
  assert.equal(/[가-힣]/.test(stripComments(src)), false, 'boardRecital.js 에 한글 리터럴');
  assert.equal(/from\s+['"][^'"]*(engine|api|save|storage|fetch)/i.test(src), false);
  assert.equal(/\bfetch\s*\(|localStorage/.test(stripComments(src)), false);
});

test('R7 ★CSS — 46 / 24 / 20 px · 터치 ≥48 · 인라인 hex 0 · 새 토큰 정의 0(px 은 목록 보고)', () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('R4-14g 낭독 시작'); const b = css.indexOf('R4-14g 낭독 끝');
  assert.ok(a > 0 && b > a, 'R4-14g 표지 블록이 없다');
  const blk = css.slice(a, b);
  // LB: 46 / 24 / 20 px 는 토큰 경유 — 값 자체는 boardQueueTokens.test.js 가 컴프 원문과 대조한다.
  assert.match(blk, /\.board-recital__title\s*\{[^}]*font-size:\s*var\(--board-recital-title-size\)/);
  assert.match(blk, /\.board-recital__line\s*\{[^}]*font-size:\s*var\(--board-recital-line-size\)/);
  assert.match(blk, /\.board-recital__label\s*\{[^}]*font-size:\s*var\(--board-recital-label-size\)/);
  assert.match(blk, /\.board-recital__close\s*\{[^}]*min-height:\s*48px/);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(blk), false, '낭독 CSS 에 hex');
  assert.match(blk, /\.board-recital\[hidden\]\s*\{\s*display:\s*none/);
});
