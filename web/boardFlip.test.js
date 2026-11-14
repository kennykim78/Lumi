/**
 * 옛 파티 보드 「플립 3박자 + 22a 환호」 잠금(0429 §4 행 9 · R4-14b · 같은 플래그 boardQueue).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 박자 상수(0.6 / 0.4 / 0.5 s = 반입본 숫자) · 박자 진행(주입 스케줄러) · 색종이 6 · reduced-motion 에서 색종이 0 + 박자 유지 ·
 *     BoardView 큐 경로에서 「새로 열린 카드」에만 플립이 걸린다(첫 동기화 0) · 꺼짐(queue 없음)엔 플립 0 · 보드 객체 바이트 불변 ·
 *     CSS 소스(180ms 크로스페이드 · 제목 15px 이상 볼드 · 색종이 6 자리 · 인라인 hex 0 · 화면 가림 0 = pointer-events none) · 새 ko 키 0.
 *   · ⛔안 본다 — 실브라우저 · 실제 애니메이션 프레임 · 색종이가 실제로 화면을 안 가리는지(시각) · 폭 360/390 · 소리.
 *   ★초록을 안전으로 읽지 마라 — 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, byClass, makeT, fixtureBoards, offLabels } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const t = makeT(KO);

installFakeDom();
const { BoardView } = await import('./boardView.js');
const F = await import('./boardFlip.js');
const QM = await import('./boardQueue.js');
beforeEach(() => { QM._resetQueueMemoryForTest(); });   // FX-B(D-B1): 큐 진행 기기 메모리를 시험마다 비운다

const fixture = (name) => fixtureBoards().find((f) => f.name === name).board;
const scheduler = () => {
  const tasks = [];
  return {
    tasks,
    schedule: (fn, ms) => { const h = { fn, ms, cancelled: false }; tasks.push(h); return h; },
    cancel: (h) => { h.cancelled = true; },
    runNext() { const h = tasks.find((x) => !x.ran && !x.cancelled); if (!h) return false; h.ran = true; h.fn(); return true; },
  };
};
const mkEl = () => document.createElement('div');

test('F1 ★박자 상수 = 반입본 숫자 그대로(0.6 / 0.4 / 0.5 s) · 색종이 6 · 반입본 14b · 22a 에 그 숫자가 실제로 있다', () => {
  assert.deepEqual({ ...F.FLIP_BEAT_MS }, { tension: 600, flip: 400, cheer: 500 });
  assert.equal(F.FLIP_CONFETTI, 6);
  const comp = read('_comp-import/live-Yeona-Redesign.dc.html');
  const sect = comp.slice(comp.indexOf('id="14b"'), comp.indexOf('id="14c"'));
  for (const s of ['① 긴장 · 0.6s', '② 뒤집힘 · 0.4s', '③ 환호 · 0.5s', '색종이 6알만 · 화면 가림 없음', '180ms 크로스페이드', '3박자 타이밍(0.6/0.4/0.5s)']) {
    assert.ok(sect.includes(s), `반입본 14b 에 없는 글 — ${s}`);
  }
  const c22 = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const s22 = c22.slice(c22.indexOf('id="22a"'), c22.indexOf('id="22b"'));
  for (const s of ['③ 환호 · 0.5s', '색종이 6알만 · 화면 가림 없음', '180ms 크로스페이드', '15px 이상 볼드', '0.6/0.4/0.5s']) {
    assert.ok(s22.includes(s), `반입본 22a 에 없는 글 — ${s}`);
  }
});

test('F2 ★playFlip: 긴장 → 뒤집힘 → 환호 → 끝 · 지연 600 / 400 / 500 · 색종이 6 은 환호 박자에만 · 끝나면 흔적 0', () => {
  const s = scheduler();
  const el = mkEl();
  F.playFlip(el, { schedule: s.schedule, cancel: s.cancel, reduced: false });
  assert.equal(el.dataset.flip, 'tension');
  assert.equal(byClass(el, 'board-flip__confetti').length, 0);
  s.runNext(); assert.equal(el.dataset.flip, 'flip');
  s.runNext(); assert.equal(el.dataset.flip, 'cheer');
  const box = byClass(el, 'board-flip__confetti');
  assert.equal(box.length, 1);
  assert.equal(box[0].children.length, 6, '색종이는 6 알');
  assert.equal(box[0].getAttribute('aria-hidden'), 'true');
  s.runNext();
  assert.equal(el.dataset.flip, undefined);
  assert.deepEqual(s.tasks.map((x) => x.ms), [600, 400, 500]);
  assert.equal(byClass(el, 'board-flip__dot').length, 0, '끝난 뒤 색종이가 남았다');
});

test('F3 ★reduced-motion: 박자 타이밍 유지 · 색종이 0', () => {
  const s = scheduler();
  const el = mkEl();
  F.playFlip(el, { schedule: s.schedule, cancel: s.cancel, reduced: true });
  do { assert.equal(byClass(el, 'board-flip__confetti').length, 0); } while (s.runNext());
  assert.deepEqual(s.tasks.map((x) => x.ms), [600, 400, 500]);
  assert.equal(el.dataset.flip, undefined);
});

test('F4 ★cancel: 도중에 끊으면 남은 박자가 안 돈다 · 흔적 0', () => {
  const s = scheduler();
  const el = mkEl();
  const stop = F.playFlip(el, { schedule: s.schedule, cancel: s.cancel, reduced: false });
  s.runNext();
  stop();
  assert.equal(el.dataset.flip, undefined);
  assert.equal(s.runNext(), false);
});

const cardsOf = (root) => byClass(root, 'board-queue__item');
const onLabels = (motion) => ({ ...offLabels(t), queue: true, motion });

test('F5 ★BoardView 큐 경로: 첫 동기화엔 플립 0 · 하나 열 때 그 카드 하나에만 플립 · 다음 카드를 열면 앞 카드는 끝난다', () => {
  const s = scheduler();
  const el = BoardView(fixture('six-open'), onLabels({ schedule: s.schedule, cancel: s.cancel, reduced: false }), () => {});
  assert.equal(s.tasks.length, 0, '첫 동기화에 플립이 걸렸다');
  const openBtn = byClass(el, 'board-queue__open')[0];
  openBtn.click();
  const items = cardsOf(el);
  assert.equal(items.filter((c) => c.dataset.flip != null).length, 1);
  assert.equal(items[0].dataset.flip, 'tension');
  openBtn.click();
  assert.equal(items[0].dataset.flip, undefined, '다음 카드를 열었는데 앞 카드 플립이 남았다');
  assert.equal(items[1].dataset.flip, 'tension');
  assert.equal(items.filter((c) => c.dataset.flip != null).length, 1);
});

test('F6 ★꺼짐(queue 키 없음): 플립 0 — 스케줄 호출 0 · data-flip 0', () => {
  const s = scheduler();
  const el = BoardView(fixture('six-open'), { ...offLabels(t), motion: { schedule: s.schedule, cancel: s.cancel } }, () => {});
  assert.equal(byClass(el, 'board-queue').length, 0);
  assert.equal(s.tasks.length, 0);
});

test('F7 ★플립을 돌려도 BoardView 가 받은 board 객체는 한 바이트도 안 바뀐다', () => {
  const s = scheduler();
  const board = fixture('six-open');
  const before = JSON.stringify(board);
  const el = BoardView(board, onLabels({ schedule: s.schedule, cancel: s.cancel, reduced: false }), () => {});
  const openBtn = byClass(el, 'board-queue__open')[0];
  const n = cardsOf(el).length;
  for (let i = 0; i < n; i++) { openBtn.click(); while (s.runNext()); }
  assert.equal(JSON.stringify(board), before);
});

const cssBlock = () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('/* R4-14b 플립 시작 */');
  const b = css.indexOf('/* R4-14b 플립 끝 */');
  assert.ok(a >= 0 && b > a, 'base.css 에 R4-14b 블록 표지가 없다');
  return css.slice(a, b);
};

test('F8 ★CSS: 반입본 값 그대로(scale 1.06 · rotateY 62deg · 180ms) · 제목 15px 이상 볼드 · 색종이 6 자리 · 인라인 hex 0 · 화면 가림 0', () => {
  const blk = cssBlock();
  // LB: 1.06 · 62deg · 180ms 는 토큰 경유 — 값은 boardQueueTokens.test.js 가 컴프 원문과 대조한다.
  assert.match(blk, /scale\(var\(--board-flip-scale\)\)/);
  assert.match(blk, /rotateY\(var\(--board-flip-turn\)\)/);
  assert.match(blk, /prefers-reduced-motion:\s*reduce/);
  assert.match(blk, /var\(--board-flip-fade\)/);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(blk), false, '새 블록에 hex 가 있다');
  assert.match(blk, /\.board-flip__confetti[^{]*\{[^}]*pointer-events:\s*none/);
  assert.equal((blk.match(/\.board-flip__dot:nth-child\(\d\)/g) || []).length, 6, '색종이 자리 6');
  const m = /board-card--aggregate\.board-queue__item \.board-card__line\s*\{([^}]*)\}/.exec(blk);
  assert.ok(m, '집계 카드 제목 규칙이 없다');
  assert.match(m[1], /font-size:\s*var\(--type-body-size\)/);
  assert.match(m[1], /font-weight:\s*700/);
  const tok = read('public/assets/tokens.css') + read('public/assets/base.css');
  for (const v of new Set([...blk.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((x) => x[1]))) {
    assert.ok(new RegExp(`${v}\\s*:`).test(tok), `${v} 선언이 없다`);
  }
});

test('F9 ★새 ko 키 0 · boardFlip.js 한글 리터럴 0 · engine · api 저장 import 0', () => {
  const src = read('web/boardFlip.js');
  assert.equal(/[가-힣]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), false);
  assert.equal(/^import\s.*(engine|api|seed|storage)/im.test(src), false);
  assert.equal(Object.hasOwn(KO.board, 'flip'), false);
});
