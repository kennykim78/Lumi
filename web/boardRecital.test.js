import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 옛 파티 보드 「낭독 모드 22c(=14g)」 잠금(0429 §4 행 11 · R4-14g · 같은 플래그 boardQueue — 큐가 설 때만 선다).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다(DS-1 · 0432 §4 ① 개정) — ko 키 6(새 4: enter · enterName · end · back) + vi 패리티 · 글자 = 반입본 RC36-Z r3 22c 원문 · 낭독 화면 텍스트에 멤버 이름 0
 *     (5인 판 이름 다섯 각각 부재 · 다른 카드 문장 · 이름 칩 · 1/N 지목 요소 0) · 낭독 = **한 장**(쪽 번호 · 막대 · 다음 카드 안내 · 전면 탭 면 0 · 본문 탭 무동작 ·
 *     제스처 리스너 0) · 「작게 보기」 · 「보드로 돌아가기」 = 닫힘 · 입구 = 집계 카드 안 실제 버튼(카드 탭 입구 삭제) · 보드 객체 바이트 불변 · 꺼짐엔 낭독 0 ·
 *     CSS(46 / 24 / 20 px · 터치 ≥48 · hex 0 · 새 토큰 0).
 *   · ⛔안 본다 — 실브라우저 · 전면 오버레이가 실제로 화면을 덮는지 · 폭 360/390 · 1.5m 가독 · 실제 스와이프(리스너 부재만 본다) · vi 문구(전부 [VI-TODO]).
 *   ★초록을 안전으로 읽지 마라 — 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import test, { beforeEach } from 'node:test';
import {w10Rows} from '../tools/measure/0451-w10-copy.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { installFakeDom, byClass, walk, makeT, PACK, offLabels } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const t = makeT(KO);

installFakeDom();
const { BoardView } = await import('./boardView.js');
const R = await import('./boardRecital.js');
const QM = await import('./boardQueue.js');
beforeEach(() => { QM._resetQueueMemoryForTest(); });   // FX-B(D-B1): 큐 진행 기기 메모리를 시험마다 비운다

/** DS-1(0432 §4 ①) — 반입본 RC36-Z r3 22c 의 글자. `hint`(「화면 아무 데나 탭 → 다음 카드」)는 낭독이 한 장이 되며 지웠다(소비 0). */
const WANT = {
  'board.recital.label': '모임 성향',
  'board.recital.close': '작게 보기',
  'board.recital.enter': '큰 글씨로 함께 읽기',
  'board.recital.enterName': '모임 성향, 큰 글씨로 함께 읽기',
  'board.recital.end': '함께 읽을 이야기는 여기까지예요',
  'board.recital.back': '보드로 돌아가기',
};
/** 입구 = 열린 집계 카드 안의 실제 `<button>`(카드 자체는 버튼이 아니다). */
const entryOf = (view) => byClass(byClass(view, 'board-card--aggregate')[0], 'board-recital__entry')[0];
const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const roomFive = () => ({
  id: 'r-recital-five',
  members: NAMES.map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })),
});
const boardFive = () => {
  const b = generateBoard(roomFive(), PACK, { closeFriends: false });
  return { ...b, aggregate: { shown: true, traitKey: 'fire', n: 3, total: 5, code: 'ok', majority: true } };   // FX-G: 엔진 객체처럼 majority 를 든다(없으면 「모르면 B」)
};
const labels = () => ({
  ...offLabels(t), queue: true,
  topChemi: { label: t('board.topChemi'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  ranking: { title: t('board.ranking.title'), rankLabel: (n) => `#${n}`, empty: t('board.ranking.empty'), nameOf: (id) => NAMES[Number(id.slice(1))] },
  seating: { title: t('seat.title'), hint: t('seat.hint'), caption: (a, b) => `${a}+${b}`, ariaLabel: t('signal.seating.aria'), nameOf: (id) => NAMES[Number(id.slice(1))] },
});
const flat = (o, p, out = {}) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? flat(v, `${p}.${k}`, out) : (out[`${p}.${k}`] = v)); return out; };
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

test('R1 ★글자 = 반입본 RC36-Z r3 22c 원문 · ko 6 키(새 4 · hint 삭제) · vi 패리티 [VI-TODO] 6', () => {
  assert.deepEqual(flat(KO.board.recital, 'board.recital'), {...WANT,'board.recital.help':w10Rows.find(r=>r.key==='board.recital.help').after});
  const vi = flat(VI.board.recital, 'board.recital');
  assert.deepEqual(Object.keys(vi).sort(), [...Object.keys(WANT),'board.recital.help'].sort());
  assert.equal(Object.values(vi).filter((v) => String(v).startsWith('[VI-TODO]')).length, 7);
  const c = read('_comp-import/incoming/RC36-Z-codex-r3.dc.html');
  const a = c.indexOf('data-screen-label="22c"'); const b = c.indexOf('data-screen-label="22d"');
  assert.ok(a > 0 && b > a, '반입본 22c 구간을 못 찾았다');
  const s22 = c.slice(a, b);
  for (const s of ['모임 성향', '작게 보기', '큰 글씨로 함께 읽기', 'aria-label="모임 성향, 큰 글씨로 함께 읽기"', '함께 읽을 이야기는 여기까지예요', '보드로 돌아가기', '비슷한 사람이', '많이 모였어요']) assert.ok(s22.includes(s), `반입본 22c 에 없는 글 — ${s}`);
  for (const gone of ['화면 아무 데나 탭', '다음 카드', ' / 1', 'recital-count', 'recital-seg']) assert.equal(s22.includes(gone), false, `반입본 22c 에 있어선 안 되는 것 — ${gone}`);
  assert.equal(t('board.aggregate.title'), '비슷한 사람이 많이 모였어요');
});

test('R2 ★낭독 페이지 = 판 전체 서술만(집계 카드) — 안 보이는 집계 · 이름 있는 카드는 페이지가 아니다', () => {
  const shown = R.recitalPages(boardFive(), t);
  assert.equal(shown.length, 1);
  assert.deepEqual(Object.keys(shown[0]).sort(), ['label', 'line', 'title']);
  assert.equal(shown[0].label, '모임 성향');
  assert.equal(shown[0].title, '비슷한 사람이 많이 모였어요');
  assert.equal(shown[0].line, '셋이 분위기를 밝히는 편이에요');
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
  entryOf(view).click();   // 연 상태에서 읽는다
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

test('R4 ★한 장 — 쪽 번호 · 진행 막대 · 「다음 카드」 안내 · 전면 탭 면 0 · 본문 탭 무동작 · 「작게 보기」 · 「보드로 돌아가기」 = 닫힘 · 끝 안내 글자', () => {
  const pages = [{ label: 'L1', title: 'T1', line: 'S1' }];
  let closed = 0;
  const r = R.createRecital(t, pages, { onClose: () => { closed++; } });
  assert.equal(r.el.hidden, true);
  r.open();
  assert.equal(r.el.hidden, false);
  assert.deepEqual(byClass(r.el, 'board-recital__title').map((n) => n.textContent), ['T1']);
  // 지운 것 — 컴프 22c 개정(0431 §3-1 · 0432 ①): 한 장이라 쪽 번호 · 막대 · 다음 카드 안내가 없다.
  for (const cls of ['board-recital__tap', 'board-recital__count', 'board-recital__seg', 'board-recital__segs', 'board-recital__hint']) assert.equal(byClass(r.el, cls).length, 0, `낭독에 ${cls} 가 남았다`);
  const text = walk(r.el).map((n) => n._text).join('|');
  assert.equal(/\d+\s*\/\s*\d+/.test(text), false, '쪽 번호 글자');
  assert.equal(text.includes('다음 카드'), false);
  assert.equal(text.includes('탭'), false);
  // 끝 안내 · 두 닫기 버튼
  assert.equal(byClass(r.el, 'board-recital__end')[0].textContent, '함께 읽을 이야기는 여기까지예요');
  assert.equal(byClass(r.el, 'board-recital__close')[0].textContent, '작게 보기');
  assert.equal(byClass(r.el, 'board-recital__back')[0].textContent, '보드로 돌아가기');
  // 본문 탭 = 무동작 · 좌측 스와이프 가로채기 0(요소에 click/touch/pointer 리스너가 하나도 없다)
  for (const cls of ['board-recital__body', 'board-recital__title', 'board-recital__line', 'board-recital__label']) {
    const n = byClass(r.el, cls)[0];
    n.click();
    assert.equal(r.el.hidden, false, `${cls} 탭이 닫았다`);
  }
  for (const n of walk(r.el)) for (const k of Object.keys(n.listeners || {})) assert.equal(/touch|pointer|swipe|mouse/.test(k), false, `제스처 리스너 ${k}`);
  assert.equal(Object.keys(r.el.listeners).sort().join(), 'keydown', '낭독 루트의 리스너는 Esc(keydown) 하나뿐이다');
  byClass(r.el, 'board-recital__close')[0].click();
  assert.equal(r.el.hidden, true, '작게 보기 가 안 닫는다');
  assert.equal(closed, 1);
  r.open();
  assert.equal(r.el.hidden, false);
  byClass(r.el, 'board-recital__back')[0].click();
  assert.equal(r.el.hidden, true, '보드로 돌아가기 가 안 닫는다');
  assert.equal(closed, 2);
  assert.throws(() => R.createRecital(t, [], {}), /no pages/);
  assert.throws(() => R.createRecital(t, [pages[0], pages[0]], {}), /one page/);
});

test('R5 ★입장 = 열린 집계 카드 안 실제 버튼(카드 탭 아님) · 접근 이름 = 「모임 성향, 큰 글씨로 함께 읽기」 · 책 아이콘 aria-hidden · 낭독이 보드에 안 닿는다', () => {
  const board = boardFive();
  const before = JSON.stringify(board);
  const view = BoardView(board, labels(), () => {});
  const rec = byClass(view, 'board-recital')[0];
  const agg = byClass(view, 'board-card--aggregate')[0];
  assert.equal(rec.hidden, true);
  // 지어낸 입구(카드 탭 = 입장)는 지웠다 — 카드는 버튼이 아니고 클릭이 열지 않는다.
  assert.equal(agg.getAttribute('role'), undefined, '카드가 아직 role=button 이다(지어낸 입구)');
  assert.equal(agg.tabIndex, undefined);
  assert.equal((agg.listeners.click || []).length, 0, '카드 자체에 클릭 리스너');
  agg.click();
  assert.equal(rec.hidden, true, '카드 탭이 낭독을 연다');
  const entry = entryOf(view);
  assert.ok(entry, '집계 카드 안에 입구 버튼이 없다');
  assert.equal(entry.tag, 'button');
  assert.equal(entry.type, 'button');
  assert.equal(entry.getAttribute('aria-label'), '모임 성향, 큰 글씨로 함께 읽기');
  assert.equal(entry.getAttribute('aria-haspopup'), 'dialog');
  const icon = walk(entry).find((n) => n.tag === 'svg' || n.className.includes('board-recital__entry-icon'));
  assert.ok(icon, '책 아이콘이 없다');
  assert.equal(icon.getAttribute('aria-hidden'), 'true');
  assert.equal(entry.textContent.includes('큰 글씨로 함께 읽기'), true, '보이는 글자');
  assert.equal(rec.getAttribute('aria-label'), '모임 성향, 큰 글씨로 함께 읽기');
  entry.click();
  assert.equal(rec.hidden, false);
  byClass(rec, 'board-recital__close')[0].click();
  assert.equal(rec.hidden, true);
  assert.equal(JSON.stringify(board), before, '낭독이 보드 객체를 바꿨다');
  // 집계가 안 뜨는 판엔 낭독 요소 자체가 없다.
  const none = BoardView({ ...board, aggregate: { shown: false, traitKey: '', n: 0, total: 5, code: 'x' } }, labels(), () => {});
  assert.equal(byClass(none, 'board-recital').length, 0);
  assert.equal(byClass(none, 'board-recital__entry').length, 0);
});

test('R5b ★입구가 선 집계 카드만 한 줄 전폭 클래스를 얻는다(꺼짐 · 입구 없는 카드는 그대로) · CSS 는 2열 그리드를 가로지른다', () => {
  const on = BoardView(boardFive(), labels(), () => {});
  assert.ok(byClass(on, 'board-card--aggregate')[0].className.includes('board-card--aggregate-enter'));
  const off = BoardView(boardFive(), offLabels(t), () => {});
  assert.equal(byClass(off, 'board-card--aggregate-enter').length, 0, '꺼짐인데 입구 클래스가 붙었다');
  assert.match(read('public/assets/base.css'), /\.board-card--aggregate-enter\s*\{[^}]*grid-column:\s*1\s*\/\s*-1/);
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
  assert.match(blk, /\.board-recital__close,\s*\.board-recital__back\s*\{[^}]*min-height:\s*48px/);
  assert.match(blk, /\.board-recital__end\s*\{[^}]*color:\s*var\(--board-recital-soft\)/);
  assert.match(blk, /\.board-recital__entry\s*\{[^}]*min-height:\s*48px/);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(blk), false, '낭독 CSS 에 hex');
  assert.match(blk, /\.board-recital\[hidden\]\s*\{\s*display:\s*none/);
});
