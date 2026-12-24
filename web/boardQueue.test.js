import {beforeKennyCopy} from '../tools/measure/0548-kenny-copy.mjs'; // 0548 is reversed first
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 옛 파티 보드 「3막 · 프로그레스 · Secret Queue · 게이트」 잠금(0429 §4 행 8 · R4-14a · 0415 §2-1).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 플래그 등록(기본 false · 국가 설정 미기재) · 꺼짐 = 보드 DOM 직렬화 sha(HEAD 사본에서 잰 값) ·
 *     큐 상태기계(게이트 · 열기 순서 · 막) · 큐 DOM(덮음 · 열기 · 마무리 · 게이트 · 개수) · 큐 상태가
 *     `computeBoard` · `generateBoard` 산출에 **안 닿는다**(상태 두 값 바이트 동일) · 요청 0 · 저장 0 · 새 ko 키 13 + vi 패리티.
 *   · ⛔안 본다 — 실브라우저 · CSS(막대 비율 · 색 · 폭 360/390) · 포커스 이동 · 스크롤 · 소리 · 게이트가 가리는 카드가
 *     `villain` 하나뿐이라는 사실(엔진 카드에 tone 이 없다 — 미션 카드의 spicy 템플릿은 못 가른다) · 실제 모임 · vi 문구(전부 [VI-TODO]).
 *   ★초록을 안전으로 읽지 마라 — 이 파일은 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import { afterW8Copy } from '../tools/measure/0451-w8-copy.mjs';
import {beforeW10BoardDOM,afterW10Copy,w10Rows} from '../tools/measure/0451-w10-copy.mjs';
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import {
  installFakeDom, byClass, walk, serialize, sha, roomOf, PACK, makeT, fixtureBoards, offLabels, renderBoardOff,
} from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = beforeKennyCopy('i18n/ko.json', JSON.parse(read('i18n/ko.json')));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const t = makeT(KO);

installFakeDom();
const { BoardView, computeBoard } = await import('./boardView.js');
const Q = await import('./boardQueue.js');
const { flag, _resetFlags, _setFlagsForTest } = await import('./flags.js');
const { invalidate } = await import('./engineCache.js');
/* FX-B(D-B1): 큐 진행은 같은 방 · 같은 시드로 다시 서면 이어진다(기기 메모리) — 시험끼리 서로의 진행을 물려받지 않게 매번 비운다. */
beforeEach(() => { Q._resetQueueMemoryForTest(); });

/** HEAD(3596276) 사본에서 `_workspace/0429/scratch/off-sha.mjs` 로 잰 꺼짐 직렬화 sha. 이 R4 커밋들이 보드 DOM 을 일부러 바꾸면 같은 도구로 다시 재서 갱신한다. */
/* ★의도된 델타 1건(0430 · 총괄 15:55 라이브 결함 수정): 옛 sha b071b2b0…5763 → 새 sha 4efdc3ca…584d. 차이 = fixture four-cf 의 집계 빈 자리 카드 머리 라벨 1 노드 «최고의 케미» → «»(빈 라벨). 새 직렬화에 그 1 노드만 되넣으면 옛 sha 가 복원된다(실측) — 다른 델타 0. */
/* ★의도된 델타 2번째(0431 행 1 AGG-L · 라이브 결함 잔여 · §3 ⓘ): 옛 sha 4efdc3ca…584d → 새 sha d43f9972…de81. 새 직렬화를 JSON 으로 파싱해 세니 델타 = **2 fixture · 4 노드 변화**, 다른 델타 0:
 *   ① six-open(채워진 집계 카드) — 머리 행 `board-card__head`(div) + 라벨 `board-card__label`(span «모임 성향») 2 노드가 제목 위에 **추가**(아이콘 0).
 *   ② four-cf(집계 빈 자리 카드) — 머리 행의 점 아이콘 `board-card__emoji «·»` 1 노드 **제거** + 라벨 글자 «» → «모임 성향» 1 노드.
 *   그 노드만 옛 값으로 되돌리면(①의 두 노드 삭제 · ②의 점 아이콘 복원 + 라벨 비움) 옛 sha 4efdc3ca…584d 가 복원된다(실측 · `_workspace/0431/agg/sha-delta.mjs`). */
/* ★의도된 델타 3번째(2026-11-15 · 감독 0434 AGG-W ② · 라이브 글자 변경): 옛 sha d43f9972…de81 → 새 sha 2c7eb486…1a8f. 옛·새 직렬화를 JSON 으로 파싱해 세니 델타 = **1 fixture · 1 노드**:
 *   six-open(채워진 집계 카드)의 부연 글자 «셋이 목(木)이에요» → «셋이 앞장서는 편이에요»(오행 이름 제거 · 0434 §6-3). 제목은 fixture 의 aggregate 에 `majority` 가 없어 옛 제목 A 그대로(변화 0).
 *   옛 sha 는 HEAD 워크트리에서 같은 직렬화로 다시 재서 d43f9972…de81 임을 확인했다(측정기 동일). 다른 노드 변화 0. */
const OFF_SHA_HEAD = '2c7eb486742c8505bd5c37346e196ef1801524c1a7d1c84096aa669831de1a8f';

const onLabels = (extra = {}) => ({ ...offLabels(t), queue: true, ...extra });
const render = (board, labels) => BoardView(board, labels, () => {});
const fixture = (name) => fixtureBoards().find((f) => f.name === name).board;

/* ── 플래그 ─────────────────────────────────────────────────────────── */
test('Q1 ★플래그 boardQueue — 기본 false · KR 켬(true) · VN 은 키 0 · 오버라이드 없이는 꺼짐', () => {
  _resetFlags();
  assert.equal(flag('boardQueue'), false);
  _setFlagsForTest({});
  assert.equal(flag('boardQueue'), false);
  /* ★G-open 가지(0436): kr 설정만 true · vn 은 키 0 · 코드 기본값은 false 그대로. */
  assert.equal(JSON.parse(read('locale/kr/config.json')).features.boardQueue, true, 'kr 설정에 boardQueue: true 가 없다');
  assert.equal(Object.hasOwn(JSON.parse(read('locale/vn/config.json')).features || {}, 'boardQueue'), false, 'vn 설정에 boardQueue 가 들어왔다');
  const src = read('web/flags.js');
  assert.match(src, /boardQueue:\s*false,/, 'DEFAULT_FLAGS 에 boardQueue: false 가 없다');
  assert.equal(/boardQueue:\s*true/.test(src), false);
  _resetFlags();
});

/* ── 꺼짐 = 바이트 동일 ───────────────────────────────────────────────── */
test('Q2 ★꺼짐(queue 키 없음) 보드 DOM 직렬화 = HEAD 사본의 sha · queue 가 false/undefined 여도 같다', async () => {
  const off = await renderBoardOff(pathToFileURL(join(ROOT, 'web/boardView.js')).href, KO);
  assert.equal(await sha(beforeW10BoardDOM(off)), OFF_SHA_HEAD, '꺼짐 보드가 HEAD 와 바이트가 다르다');
  // 이 고정 보드가 분기를 실제로 지난다(좁은 관측 방지): 집계 카드 · 빈 자리 · villain · 좌석 · 랭킹 · 공유.
  for (const needle of ['board-card--aggregate', 'board-card--empty', 'villain', 'seating-ring', 'today-card__lucky-row', 'btn--primary']) {
    assert.ok(off.includes(needle), `고정 보드가 ${needle} 를 지나지 않는다`);
  }
  for (const q of [undefined, false, null]) {
    const same = JSON.stringify(fixtureBoards().map(({ name, board }) => ({
      name, dom: serialize(BoardView(board, { ...offLabels(t), queue: q }, () => {})),
    })));
    assert.equal(await sha(beforeW10BoardDOM(same)), OFF_SHA_HEAD, `queue=${q} 이 꺼짐과 다르다`);
  }
});

test('Q3 ★꺼짐: 호출부 두 곳은 플래그가 꺼지면 labels 에 queue 키를 아예 안 넣는다(소스 구조)', () => {
  for (const f of ['web/app.js', 'web/join.js']) {
    const src = read(f);
    assert.match(src, /flag\('boardQueue'\)/, `${f} 이 플래그를 안 읽는다`);
    assert.match(src, /\.\.\.\(flag\('boardQueue'\)\s*\?\s*\{\s*queue:\s*true\s*\}\s*:\s*\{\}\)/, `${f}: 꺼짐 때 queue 키가 남는 꼴이다`);
  }
});

/* ── 상태기계 ───────────────────────────────────────────────────────── */
const items = (n, spicyAt = -1) => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, spicy: i === spicyAt }));

test('Q4 ★큐 상태기계: 게이트 없음 — 열기 = 덮인 순서대로 하나씩 · 남은 개수 · 막 2 → 3', () => {
  const s = Q.createQueueState(items(3));
  assert.equal(s.gate, 'none');
  assert.deepEqual([s.total(), s.remaining(), s.act(), s.canOpen()], [3, 3, 2, true]);
  assert.equal(s.isShown('i0'), false);
  assert.equal(s.openNext(), 'i0');
  assert.equal(s.isShown('i0'), true);
  assert.deepEqual([s.remaining(), s.act()], [2, 2]);
  assert.equal(s.openNext(), 'i1');
  assert.equal(s.openNext(), 'i2');
  assert.deepEqual([s.remaining(), s.act(), s.canOpen()], [0, 3, false]);
  assert.equal(s.openNext(), null, '다 열었으면 더 안 열린다');
});

test('Q5 ★게이트: 고르기 전엔 아무것도 안 열린다 · 넘길게요 = 그 카드만 빠짐 · 언제든 다시 고른다', () => {
  const s = Q.createQueueState(items(4, 2));
  assert.equal(s.gate, 'undecided');
  assert.equal(s.canOpen(), false);
  assert.equal(s.openNext(), null, '통과 전에 열렸다');
  s.pick('accepted');
  assert.deepEqual([s.gate, s.total(), s.canOpen()], ['accepted', 4, true]);
  s.openNext(); s.openNext(); s.openNext();
  assert.equal(s.isShown('i2'), true);
  s.pick('skipped');
  assert.deepEqual([s.total(), s.remaining()], [3, 1], '넘기면 그 카드는 개수에서 빠진다');
  assert.equal(s.isShown('i2'), false, '넘긴 카드는 이미 열렸어도 다시 가려진다');
  s.pick('accepted');
  assert.equal(s.isShown('i2'), true, '다시 고르면 돌아온다');
  assert.throws(() => s.pick('maybe'), '모르는 선택은 터진다(폴백 0)');
  assert.throws(() => Q.createQueueState(items(2)).pick('accepted'), '게이트가 없는데 고르면 터진다');
});

/* ── DOM ────────────────────────────────────────────────────────────── */
const cardsOf = (el) => byClass(el, 'board-queue__item');

test('Q6 ★큐 DOM(villain 없는 6인 판): 처음엔 전부 덮임 · 막 2 · 하나 열기 → 순서대로 보임 · 다 열면 마무리가 선다', () => {
  const el = render(fixture('six-open'), onLabels());
  const panel = byClass(el, 'board-queue')[0];
  assert.ok(panel, '큐 패널이 없다');
  const openBtn = byClass(el, 'board-queue__open')[0];
  assert.equal(openBtn._text, t('board.queue.openOne'));
  assert.equal(byClass(el, 'board-queue__gate').length, 0, 'villain 이 없으면 게이트도 없다');
  const total = Number(/\d+/.exec(byClass(el, 'board-queue__title')[0]._text)[0]);
  assert.equal(total, cardsOf(el).length, '제목 개수 = 덮인 카드 수');
  assert.ok(total >= 3);
  assert.equal(byClass(el, 'board-queue__step')[0]._text, t('board.queue.step', { n: 2 }));
  assert.ok(cardsOf(el).every((c) => c.hidden === true), '처음부터 열린 카드가 있다');
  const wrapNodes = byClass(el, 'board-queue__wrap');
  assert.ok(wrapNodes.length >= 2 && wrapNodes.every((n) => n.hidden === true), '마무리 구역이 처음부터 보인다');
  const remain = () => byClass(el, 'board-queue__remaining')[0]._text;
  assert.equal(remain(), t('board.queue.remaining', { count: total }));
  for (let i = 0; i < total; i++) {
    openBtn.click();
    assert.equal(cardsOf(el).filter((c) => c.hidden !== true).length, i + 1);
    assert.equal(cardsOf(el)[i].hidden, false, `${i} 번째가 순서대로 열려야 한다`);
    if (i < total - 1) assert.equal(remain(), t('board.queue.remaining', { count: total - i - 1 }));
  }
  assert.ok(wrapNodes.every((n) => n.hidden === false), '다 열었는데 마무리가 안 섰다');
  assert.equal(byClass(el, 'board-queue__step')[0]._text, t('board.queue.step', { n: 3 }));
  assert.equal(byClass(el, 'board-queue__stack')[0].hidden, true);
  assert.equal(openBtn.hidden, true);
});

test('Q7 ★게이트(villain 있는 4인 친한친구 판): 고르기 전엔 열기 막힘 · 넘길게요 = villain 만 빠지고 남은 개수 −1', () => {
  const el = render(fixture('four-cf'), onLabels());
  const gate = byClass(el, 'board-queue__gate')[0];
  assert.ok(gate, '게이트가 없다');
  const [skipBtn, acceptBtn] = byClass(gate, 'board-queue__gate-btn');
  assert.equal(skipBtn._text, t('board.queue.gate.skip'));
  assert.equal(acceptBtn._text, t('board.queue.gate.accept'));
  const openBtn = byClass(el, 'board-queue__open')[0];
  assert.equal(openBtn.disabled, true, '통과 전에 열기가 살아 있다');
  openBtn.click();
  assert.ok(cardsOf(el).every((c) => c.hidden === true), '통과 전에 카드가 열렸다');
  const total0 = cardsOf(el).length;
  skipBtn.click();
  assert.equal(skipBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(openBtn.disabled, false);
  const title = () => Number(/\d+/.exec(byClass(el, 'board-queue__title')[0]._text)[0]);
  assert.equal(title(), total0 - 1, '넘기면 개수가 하나 준다');
  acceptBtn.click();
  assert.equal(title(), total0, '다시 고르면 돌아온다');
  assert.equal(acceptBtn.getAttribute('aria-pressed'), 'true');
  assert.equal(skipBtn.getAttribute('aria-pressed'), 'false');
  const villain = cardsOf(el).find((c) => c.attrs['data-kind'] === 'villain' || walk(c).some((n) => n.attrs && n.attrs['data-kind'] === 'villain'));
  assert.ok(villain, 'villain 카드가 큐 안에 없다');
});

test('Q8 ★요청 0 · 저장 0 — 큐를 끝까지 눌러도 fetch · localStorage 쓰기가 없다', () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  const hadLs = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  globalThis.fetch = (...a) => { calls.push(['fetch', a[0]]); throw new Error('fetch'); };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: new Proxy({}, { get: (_, k) => (k === 'getItem' ? () => null : (...a) => { calls.push(['ls', k, a[0]]); }) }),
  });
  try {
    for (const name of ['six-open', 'four-cf']) {
      const el = render(fixture(name), onLabels());
      for (const b of byClass(el, 'board-queue__gate-btn')) b.click();
      const open = byClass(el, 'board-queue__open')[0];
      for (let i = 0; i < 20; i++) open.click();
    }
  } finally {
    globalThis.fetch = realFetch;
    if (hadLs) Object.defineProperty(globalThis, 'localStorage', hadLs); else delete globalThis.localStorage;
  }
  assert.deepEqual(calls, [], `요청/저장이 있다 — ${JSON.stringify(calls)}`);
  const src = read('web/boardQueue.js');
  for (const bad of [/\bfetch\s*\(/, /localStorage/, /roomClient/, /settingsStore/, /\bgenerateBoard\b/, /hashSeed/, /engine\//]) {
    assert.equal(bad.test(src), false, `boardQueue.js 가 ${bad} 를 쓴다(소스 구조)`);
  }
});

/* ── 큐 상태 ↛ 보드 산출 ─────────────────────────────────────────────── */
const roomsFor = (id, n) => roomOf(n, id);
const stateA = { queue: { opened: 0, total: 5 } };   // 전부 덮음
const stateB = { queue: { opened: 5, total: 5 } };   // 전부 엶

test('Q9 ★큐 상태 두 값(전부 덮음 · 전부 엶)에서 generateBoard 산출 바이트 동일 — 상태를 시드에 꽂으면 빨강', () => {
  for (const [id, n, cf] of [['r-q9-a', 4, true], ['r-q9-b', 6, false], ['r-q9-c', 3, true]]) {
    const a = JSON.stringify(generateBoard(roomsFor(id, n), PACK, { closeFriends: cf, ...stateA }));
    const b = JSON.stringify(generateBoard(roomsFor(id, n), PACK, { closeFriends: cf, ...stateB }));
    const plain = JSON.stringify(generateBoard(roomsFor(id, n), PACK, { closeFriends: cf }));
    assert.equal(a, b, `${id}: 큐 상태가 generateBoard 산출을 바꿨다`);
    assert.equal(a, plain, `${id}: 큐 상태 힌트가 있으면 산출이 무힌트와 다르다`);
  }
});

test('Q10 ★큐 상태 두 값에서 computeBoard(웹 깔때기 · memo 키 포함) 산출도 바이트 동일 — 캐시 키에 꽂으면 빨강', () => {
  for (const [id, n, cf] of [['r-q10-a', 4, true], ['r-q10-b', 6, false]]) {
    const run = (extra) => {
      invalidate(); // memo 를 비워 두 호출이 서로의 캐시를 빌리지 않게 한다
      return JSON.stringify(computeBoard(roomsFor(id, n), PACK, { closeFriends: cf, anonymousLabel: '익명', ...extra }));
    };
    const a = run(stateA);
    const b = run(stateB);
    assert.equal(a, b, `${id}: 큐 상태가 computeBoard 산출을 바꿨다`);
    assert.equal(a, run({}), `${id}: 힌트 유무가 산출을 바꿨다`);
  }
});

test('Q11 ★큐를 눌러도 BoardView 가 받은 board 객체는 한 바이트도 안 바뀐다', () => {
  for (const name of ['six-open', 'four-cf']) {
    const board = fixture(name);
    const before = JSON.stringify(board);
    const el = render(board, onLabels());
    for (const b of byClass(el, 'board-queue__gate-btn')) b.click();
    const open = byClass(el, 'board-queue__open')[0];
    for (let i = 0; i < 20; i++) open.click();
    assert.equal(JSON.stringify(board), before, `${name}: 큐 조작이 board 를 바꿨다`);
  }
});

/* ── 글자 ───────────────────────────────────────────────────────────── */
test('Q12 ★새 ko 키는 정확히 13 · vi 패리티 13 전부 [VI-TODO] · 화면 글자는 전부 키 경유(리터럴 0)', () => {
  const flat = [];
  const go = (o, p) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? go(v, `${p}.${k}`) : flat.push([`${p}.${k}`, v])); };
  go(KO.board.queue, 'board.queue');
  assert.equal(flat.length, 13, `board.queue.* 리프 ${flat.length}`);
  const viFlat = [];
  const goV = (o, p) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? goV(v, `${p}.${k}`) : viFlat.push([`${p}.${k}`, v])); };
  goV(VI.board.queue, 'board.queue');
  assert.deepEqual(viFlat.map((x) => x[0]).sort(), flat.map((x) => x[0]).sort(), 'vi 키 = ko 키');
  assert.equal(viFlat.filter(([, v]) => String(v).startsWith('[VI-TODO]')).length, 13);
  // 컴프 14a 원문 그대로(반입본 live-Yeona-Redesign.dc.html id="14a" 텍스트 노드)
  const want = {
    'board.queue.act.gather': '모이기', 'board.queue.act.open': '카드 열기', 'board.queue.act.wrap': '마무리',
    'board.queue.title': '오늘 이 모임에 비밀이 {count}개 있어요', 'board.queue.hint': '하나씩 뒤집으면서 봐요. 순서는 마음대로',
    'board.queue.gate.title': '친한 친구끼리만 열어요',
    'board.queue.gate.body': '서로 편한 사이에서만 켜 주세요. 특정 사람을 콕 집는 이야기는 나오지 않아요.',
    'board.queue.gate.skip': '오늘은 넘길게요', 'board.queue.gate.accept': '우리 그런 사이예요',
    'board.queue.openOne': '하나 열기', 'board.queue.remaining': '{count}개 남았어요',
    'board.queue.head': '함께노는 궁합 · {count}명', 'board.queue.step': '{n}단계 / 3',
  };
  assert.deepEqual(Object.fromEntries(flat), Object.fromEntries(Object.entries(want).map(([key,value])=>[key,afterW8Copy('i18n/ko.json',key,value)])));
  const comp = read('_comp-import/live-Yeona-Redesign.dc.html');
  const sect = comp.slice(comp.indexOf('id="14a"'), comp.indexOf('id="14b"'));
  for (const text of ['모이기', '카드 열기', '마무리', '하나씩 뒤집으면서 봐요. 순서는 마음대로', '친한 친구끼리만 열어요',
    '서로 편한 사이에서만 켜 주세요. 특정 사람을 콕 집는 이야기는 나오지 않아요.', '오늘은 넘길게요', '우리 그런 사이예요', '하나 열기']) {
    assert.ok(sect.includes(text), `반입본 14a 에 없는 글자 — ${text}`);
  }
  const src = read('web/boardQueue.js');
  assert.equal(/[가-힣]/.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), false, 'boardQueue.js 에 한글 리터럴이 있다');
});

test('Q13 ★헤더 글자 = 「케미 보드 · N명」 · 「N단계 / 3」 · 막 이름 셋 · 현재 막만 강조(숫자 % 글자 0)', () => {
  const el = render(fixture('six-open'), onLabels());
  assert.equal(byClass(el, 'board-queue__head')[0]._text, t('board.queue.head', { count: 6 }));
  const acts = byClass(el, 'board-queue__act');
  assert.equal(acts.length, 3);
  assert.deepEqual(acts.map((a) => byClass(a, 'board-queue__act-label')[0]._text), ['모이기', '카드 열기', '마무리']);
  assert.deepEqual(acts.map((a) => /board-queue__act--(\w+)/.exec(a.className)[1]), ['done', 'current', 'todo']);
  assert.equal(/%/.test(JSON.stringify(serialize(el), (k, v) => (k === 's' ? undefined : v))), false, '화면 글자에 % 가 있다');
});

test('Q14 ★막 경계(D-B5): 마지막 한 장 직전(remaining 1)은 아직 2막 · 0 이 돼야 3막 — 정의대로 다시 계산(구현 베끼기 0)', () => {
  // 정의: 3막 ⇔ 살아 있는 카드가 전부 열렸다. 시험이 자기 장부(열린 수 · 총수)로 따로 센다.
  let checkedRemainingOne = 0;
  for (const [n, spicyAt] of [[1, -1], [2, -1], [3, -1], [4, 2], [5, -1]]) {
    const s = Q.createQueueState(items(n, spicyAt));
    if (spicyAt >= 0) s.pick('accepted');
    let opened = 0;
    for (;;) {
      const left = n - opened;                          // 장부(게이트 accepted 라 총수 = n)
      assert.equal(s.remaining(), left, `n=${n} 남은 수가 장부와 다르다`);
      assert.equal(s.act(), left === 0 ? 3 : 2, `n=${n} 남은 ${left} 장에서 막이 틀리다`);
      if (left === 1) checkedRemainingOne += 1;
      if (left === 0) break;
      assert.notEqual(s.openNext(), null);
      opened += 1;
    }
  }
  assert.equal(checkedRemainingOne, 5, 'remaining 1 을 본 판 수(5 판 각 1 번)');
  // 넘김으로 총수가 줄어 remaining 이 1 → 0 으로 바뀌는 경로도 같은 정의를 따른다.
  const g = Q.createQueueState(items(3, 2));
  g.pick('accepted'); g.openNext(); g.openNext();        // i0 i1 열림 · i2(spicy) 남음 → remaining 1
  assert.deepEqual([g.remaining(), g.act()], [1, 2]);
  g.pick('skipped');                                     // 남은 spicy 가 빠진다 → remaining 0
  assert.deepEqual([g.remaining(), g.act()], [0, 3]);
});
