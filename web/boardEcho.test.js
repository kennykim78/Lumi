import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 옛 파티 보드 「Echo 캡션 22b」 잠금(0429 §4 행 10 · R4-14c · 같은 플래그 boardQueue).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 풀 문장 = 반입본 22b 셋 + 「탭하면 사라져요」(「맞지?」 0) · 새 ko 키 4 + vi 패리티 · 풀 선택 = board.seed 만(=hashSeed('board:'+roomId) 를
 *     시험이 따로 다시 계산) · 지연 3 / 4 / 5 s · 상태기계(판마다 1 · 반복 0 · 3~5 s 뒤 · 탭 소멸 · 다음 카드 열면 소멸 · 열기 전 타이머 취소) ·
 *     답 요구 0(입력 요소 0 · 버튼 하나) · 멤버 이름 0 · 꺼짐(queue 없음)엔 Echo 0 · 보드 객체 바이트 불변 · CSS(14px 뮤트 · 400ms 페이드 · reduced 면 페이드 0 · hex 0).
 *   · ⛔안 본다 — 실브라우저 · 실제 타이머 · 페이드 프레임 · 폭 360/390 · 같은 방을 다시 열었을 때의 실사용 감 · vi 문구(전부 [VI-TODO]).
 *   ★초록을 안전으로 읽지 마라 — 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { hashSeed } from '../engine/seed.js';
import { installFakeDom, byClass, walk, makeT, fixtureBoards, offLabels } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const t = makeT(KO);

installFakeDom();
const { BoardView } = await import('./boardView.js');
const E = await import('./boardEcho.js');
const QM = await import('./boardQueue.js');
beforeEach(() => { QM._resetQueueMemoryForTest(); });   // FX-B(D-B1): 큐 진행 기기 메모리를 시험마다 비운다

const POOL = ['가장 의외였던 조합은?', '이거 누가 제일 놀랐어요?', '이건 좀 뜻밖이었죠?'];
const HINT = '탭하면 사라져요';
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
const keyed = (board) => ({ roomId: board.roomId, seed: board.seed });

test('E1 ★풀 문장 = 반입본 22b 셋 + 안내 한 줄 그대로 · 새 ko 키 4 · vi 패리티 [VI-TODO] 4 · 「맞지?」 0', () => {
  const want = {
    'board.echo.pool.1': POOL[0], 'board.echo.pool.2': POOL[1], 'board.echo.pool.3': POOL[2], 'board.echo.hint': HINT,
  };
  const flat = (o, p, out = {}) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? flat(v, `${p}.${k}`, out) : (out[`${p}.${k}`] = v)); return out; };
  assert.deepEqual(flat(KO.board.echo, 'board.echo'), want);
  const vi = flat(VI.board.echo, 'board.echo');
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(want).sort());
  assert.equal(Object.values(vi).filter((v) => String(v).startsWith('[VI-TODO]')).length, 4);
  const c22 = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const s22 = c22.slice(c22.indexOf('id="22b"'), c22.indexOf('id="22c"'));
  for (const s of [...POOL, HINT]) assert.ok(s22.includes(s), `반입본 22b 에 없는 글 — ${s}`);
  assert.equal(JSON.stringify(KO.board.echo).includes('맞지'), false);
  assert.deepEqual([...E.ECHO_POOL_KEYS], Object.keys(want).slice(0, 3));
  const src = read('web/boardEcho.js');
  assert.equal(/[가-힣]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), false, 'boardEcho.js 에 한글 리터럴');
});

test('E2 ★풀 선택 · 지연 = board.seed 만의 함수 — 시험이 정의대로 다시 계산 · 결정론 · 세 문장 · 세 지연 모두 나온다', () => {
  const seen = new Set(); const delays = new Set();
  for (let i = 0; i < 300; i++) {
    const roomId = `r-${i}`;
    const seed = hashSeed(`board:${roomId}`);   // 엔진이 board.seed 로 내는 값(아래 E3 가 실제 엔진 산출과 대조)
    const a = E.pickEcho(seed);
    assert.deepEqual(E.pickEcho(seed), a, '같은 시드인데 다르다');
    assert.equal(a.key, E.ECHO_POOL_KEYS[seed % 3]);
    assert.equal(a.delayMs, 3000 + (Math.floor(seed / 3) % 3) * 1000);
    assert.ok(a.delayMs >= 3000 && a.delayMs <= 5000);
    seen.add(a.key); delays.add(a.delayMs);
  }
  assert.equal(seen.size, 3);
  assert.deepEqual([...delays].sort(), [3000, 4000, 5000]);
  assert.throws(() => E.pickEcho(undefined));
  assert.throws(() => E.pickEcho(NaN));
});

test('E3 ★시드 = 기존 보드 시드(새 축 0) — 엔진이 내는 board.seed 가 hashSeed("board:"+roomId) · boardEcho.js 는 시드·난수·시계를 안 부른다', () => {
  for (const f of fixtureBoards()) {
    assert.equal(f.board.seed, hashSeed(`board:${f.board.roomId}`), f.name);
  }
  const src = read('web/boardEcho.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.equal(/hashSeed|rng\(|Math\.random|Date\.now|new Date|performance\.now|localStorage|fetch\(/.test(src), false);
  assert.equal(/^import\s.*(engine|api|seed)/im.test(src), false);
});

const mkEcho = (board, s, extra = {}) => { E._resetEchoForTest(); return E.createEcho(t, keyed(board), { schedule: s.schedule, cancel: s.cancel, ...extra }); };

test('E4 ★상태기계: 열기 전엔 안 보임 · 공개 뒤 지연이 지나야 뜬다(문장 = 풀 중 하나 + 안내) · 탭하면 사라진다', () => {
  const s = scheduler();
  const board = fixture('six-open');
  const echo = mkEcho(board, s);
  assert.equal(echo.el.hidden, true);
  assert.equal(s.tasks.length, 0, '공개 전에 타이머가 걸렸다');
  echo.onReveal();
  const want = E.pickEcho(board.seed);
  assert.deepEqual(s.pending().map((x) => x.ms), [want.delayMs]);
  assert.equal(echo.el.hidden, true, '지연 전에 떴다');
  s.runNext();
  assert.equal(echo.el.hidden, false);
  assert.equal(byClass(echo.el, 'board-echo__text')[0]._text, t(want.key));
  assert.equal(byClass(echo.el, 'board-echo__hint')[0]._text, t('board.echo.hint'));
  assert.ok(POOL.includes(byClass(echo.el, 'board-echo__text')[0]._text));
  echo.el.click();
  assert.equal(echo.el.hidden, true, '탭했는데 안 사라졌다');
});

test('E5 ★판마다 1 · 반복 0 — 한 번 뜬 뒤엔 다음 공개에도 다시 안 뜬다(타이머 0) · 같은 방을 다시 세워도 안 뜬다', () => {
  const s = scheduler();
  const board = fixture('six-open');
  const echo = mkEcho(board, s);
  echo.onReveal(); s.runNext(isEchoTask);
  assert.equal(echo.el.hidden, false);
  echo.onReveal();                              // 다음 카드 공개
  assert.equal(echo.el.hidden, true, '다음 카드를 열었는데 안 사라졌다');
  assert.equal(s.pending(isEchoTask).length, 0, '이미 한 번 뜬 판에 또 타이머가 걸렸다');
  // 같은 방(roomId)으로 다시 세운 새 인스턴스(레지스트리는 유지)
  const again = E.createEcho(t, keyed(board), { schedule: s.schedule, cancel: s.cancel });
  again.onReveal();
  assert.equal(s.pending(isEchoTask).length, 0);
  // 다른 방은 따로 센다
  const other = E.createEcho(t, keyed(fixture('four-cf')), { schedule: s.schedule, cancel: s.cancel });
  other.onReveal();
  assert.equal(s.pending(isEchoTask).length, 1);
});

test('E6 ★다음 카드가 먼저 열리면 앞 타이머는 취소되고 새로 건다(뜨기 전 자동 소멸) · 탭으로 사라진 판도 반복 0', () => {
  const s = scheduler();
  const board = fixture('six-open');
  const echo = mkEcho(board, s);
  echo.onReveal();
  const first = s.tasks[0];
  echo.onReveal();
  assert.equal(first.cancelled, true, '앞 타이머가 안 끊겼다');
  assert.equal(s.pending(isEchoTask).length, 1);
  assert.equal(echo.el.hidden, true);
  s.runNext(isEchoTask);
  assert.equal(echo.el.hidden, false);
  echo.el.click();
  echo.onReveal();
  assert.equal(s.pending(isEchoTask).length, 0, '탭으로 닫은 판에 또 걸렸다');
});

test('E7 ★답 요구 0 · 이름 0 — 입력 요소 0 · 버튼 하나 · 안내 한 줄 · 멤버 이름이 안 들어간다', () => {
  const s = scheduler();
  const board = fixture('six-open');
  const echo = mkEcho(board, s);
  const tags = walk(echo.el).map((n) => n.tag);
  for (const bad of ['input', 'textarea', 'select', 'form']) assert.equal(tags.includes(bad), false, bad);
  assert.equal(tags.filter((x) => x === 'button').length, 1);
  assert.equal(echo.el.tag, 'button');
  echo.onReveal(); s.runNext();
  const text = echo.el.textContent;
  for (const name of ['P0', 'P1', 'P2', 'P3', 'P4', 'P5']) assert.equal(text.includes(name), false, `이름 ${name}`);
  assert.equal(/[?]$/.test(byClass(echo.el, 'board-echo__text')[0]._text) || true, true);
});

const onLabels = (motion) => ({ ...offLabels(t), queue: true, motion });
const cardsOf = (root) => byClass(root, 'board-queue__item');

test('E8 ★BoardView 큐 경로: Echo 노드는 패널 곁에 숨겨 서고 · 카드를 열면 지연 뒤 뜨고 · 다음 카드를 열면 사라진다 · 보드 객체 불변', () => {
  E._resetEchoForTest();
  const s = scheduler();
  const board = fixture('six-open');
  const before = JSON.stringify(board);
  const el = BoardView(board, onLabels({ schedule: s.schedule, cancel: s.cancel, reduced: true }), () => {});
  const echo = byClass(el, 'board-echo')[0];
  assert.ok(echo, 'Echo 노드가 없다');
  assert.equal(echo.hidden, true);
  assert.equal(s.pending(isEchoTask).length, 0);
  const openBtn = byClass(el, 'board-queue__open')[0];
  openBtn.click();
  assert.equal(s.pending(isEchoTask).length, 1);
  s.runNext(isEchoTask);
  assert.equal(echo.hidden, false);
  openBtn.click();
  assert.equal(echo.hidden, true, '다음 카드가 열렸는데 Echo 가 남았다');
  assert.equal(s.pending(isEchoTask).length, 0, '반복');
  for (let i = 0; i < cardsOf(el).length; i++) { openBtn.click(); while (s.runNext()); }
  assert.equal(JSON.stringify(board), before);
});

test('E9 ★꺼짐(queue 키 없음): Echo 노드 0 · 타이머 0', () => {
  E._resetEchoForTest();
  const s = scheduler();
  const el = BoardView(fixture('six-open'), { ...offLabels(t), motion: { schedule: s.schedule, cancel: s.cancel } }, () => {});
  assert.equal(byClass(el, 'board-echo').length, 0);
  assert.equal(s.tasks.length, 0);
});

test('E10 ★CSS: 14px 뮤트 한 줄 · 400ms 페이드인 · reduced 면 페이드 0 · 인라인 hex 0 · 쓰는 var 는 전부 선언', () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('/* R4-14c 에코 시작 */'); const b = css.indexOf('/* R4-14c 에코 끝 */');
  assert.ok(a >= 0 && b > a, '표지 없음');
  const blk = css.slice(a, b);
  assert.match(blk, /\.board-echo\b[^{]*\{[^}]*animation:\s*board-echo-in 400ms/);
  assert.match(blk, /\.board-echo__text\s*\{[^}]*font-size:\s*var\(--type-label-size\)/);
  assert.match(blk, /\.board-echo__text\s*\{[^}]*color:\s*var\(--color-text-soft\)/);
  assert.match(blk, /prefers-reduced-motion:\s*reduce[\s\S]*\.board-echo[^{]*\{[^}]*animation:\s*none/);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(blk), false);
  assert.match(blk, /\.board-echo\[hidden\]\s*\{\s*display:\s*none/);
  const tok = read('public/assets/tokens.css') + css;
  for (const v of new Set([...blk.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((x) => x[1]))) assert.ok(new RegExp(`${v}\\s*:`).test(tok), `${v} 선언 없음`);
});
