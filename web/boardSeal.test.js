import {beforeKennyCopy} from '../tools/measure/0548-kenny-copy.mjs'; // 0548 is reversed first
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 옛 파티 보드 「봉인 카드 14f(=22h)」 잠금(0430 §4-3 행 8 · R6d · 0411 §4 행 7 · 플래그 boardSeal).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 플래그 boardSeal 등록(기본 false · KR · VN 설정 미기재) · 꺼짐 = 보드 DOM 직렬화 sha(OFF_SHA_HEAD) · 큐만 켠 판에 봉인 노드 0 ·
 *     호출부(app.js)가 꺼짐이면 labels 에 seal 키를 아예 안 넣는다(소스 구조) · 새 ko 키 3 + vi 패리티 · 글자 = 반입본 22h 원문 ·
 *     카드가 서는 때(열린 카드 1장 이상 · 안 연 카드 정확히 1장) · 「오늘은 여기까지」 = onSeal 1번 후 비활성 · 마지막을 열면 onUnseal ·
 *     **판 전체 대상 — 카드·저장분 어디에도 멤버 이름 0**(5인 방 이름 다섯 각각 부재) · 저장 = 로컬 `lumi:history` 한 키 · 봉인 모양 {n, at} 정확히 ·
 *     같은 방 재저장이 봉인을 안 지움 · **데이터 삭제가 봉인분도 지운다** · 「다음 모임 개봉」 판정(주입된 시계로) · CSS(토큰만).
 *   · ⛔안 본다 — 실브라우저 · CSS 렌더(폭 360/390 · 점선 · 줄바꿈) · 포커스 · 모션(22h 에 모션 규정이 없다 — 14b 박자를 걸지 않았다) · 스크롤 · 접근성 트리 ·
 *     vi 문구([VI-TODO]) · 컴프 색의 눈 비교(토큰 없는 값은 기존 토큰으로 대신 · 통 B 후보) ·
 *     실제 `clearAllLocal` 실행(소스 순서 + clearHistory 직접 호출만) · **「개봉」이 화면에 무엇을 그리는가(컴프에 글자가 없다 — 상태 표지만 만든다)** ·
 *     22h 의 「마지막 카드」는 아래 SL1~SL6(S-1 · 0434 SEAL-TOP)이 본다 — 봉인 카드 자체(위 S 시험)는 여전히 판 전체 대상 · 이름 0 이고, 이름은 마지막 카드 노드에만 있다.
 *   ★초록을 안전으로 읽지 마라 — 이 파일은 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 *   ★「다음 모임 개봉」은 **기기 시계 의존**이다 — 시험은 가짜 시계(주입한 ms)로만 결정론이다. 실제 시각으로는 재현되지 않는다.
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
  installFakeDom, byClass, walk, sha, offLabels, renderBoardOff, makeT, fixtureBoards, PACK, dumpAll,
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
const H = await import('./history.js');
const S = await import('./boardSeal.js');
const { aggregateTexts } = await import('./boardAggregateText.js');
beforeEach(() => { Q._resetQueueMemoryForTest(); });

const OFF_SHA_HEAD = '2c7eb486742c8505bd5c37346e196ef1801524c1a7d1c84096aa669831de1a8f';
const WANT = {
  'board.seal.title': '카드 하나는 안 열었어요',
  'board.seal.caption': '다음 모임에서 열려요',
  'board.seal.done': '오늘은 여기까지',
  // DS-1(2/4 · 0432 ⑤) 개봉 둘 상태 — 「봉인」 낱말은 화면에 안 쓴다.
  'board.seal.releasedTitle': '지난 모임에서 안 연 카드가 있어요',
  'board.seal.releasedOpen': '지금 열어 보기',
  // S-1(0434 §6-1 · SEAL-TOP) 마지막 카드 — 컴프 RC32-V 22h `:340~341` 글자 그대로(새 문구 0).
  'board.seal.lastKicker': '오늘 모임은 결국',
  'board.seal.lastTitle': '{name}님 덕분에 완성됐네요',
  'board.seal.lastCaption': '오늘 가장 많은 사람과 이어졌어요.',
};
const flat = (o, p, out = {}) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? flat(v, `${p}.${k}`, out) : (out[`${p}.${k}`] = v)); return out; };
const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const textOf = (n) => walk(n).map((x) => x._text).join('|');

const onLabels = (seal) => ({ ...offLabels(t), queue: true, ...(seal ? { seal } : {}) });
const sixBoard = () => fixtureBoards().find((f) => f.name === 'six-open').board;
const fiveRoom = () => ({ id: 'r-seal-five', members: NAMES.map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })) });
const fiveBoard = () => ({ ...generateBoard(fiveRoom(), PACK, { closeFriends: false }), aggregate: { shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok', majority: true } });
const remainingOf = (el) => Number(/\d+/.exec(byClass(el, 'board-queue__remaining')[0]._text)[0]);
const openBtnOf = (el) => byClass(el, 'board-queue__open')[0];
const sealOf = (el) => byClass(el, 'board-seal')[0];

/** 안 연 카드가 target 장이 될 때까지 「하나 열기」를 누른다. */
function openUntilRemaining(el, target) {
  let guard = 0;
  while (remainingOf(el) > target) { openBtnOf(el).click(); guard += 1; assert.ok(guard < 50, '무한 루프'); }
}

/** localStorage 대역 — 쓴 키를 센다. */
function installStorage() {
  const m = new Map();
  const writes = [];
  globalThis.localStorage = {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); writes.push(k); },
    removeItem: (k) => { m.delete(k); },
  };
  return { m, writes };
}
const uninstallStorage = () => { delete globalThis.localStorage; };
const histOf = (roomId, over = {}) => ({ roomId, date: '2026-11-14', memberNicknames: NAMES.slice(), topPairs: [], closeFriends: false, ...over });

/* ── 플래그 · 꺼짐 ───────────────────────────────────────────────────── */
test('S1 ★플래그 boardSeal — 기본 false · KR 켬(true) · VN 은 키 0', () => {
  _resetFlags();
  assert.equal(flag('boardSeal'), false);
  _setFlagsForTest({});
  assert.equal(flag('boardSeal'), false);
  /* ★G-open 가지(0436): kr 설정만 true · vn 은 키 0 · 코드 기본값은 false 그대로. */
  assert.equal(JSON.parse(read('locale/kr/config.json')).features.boardSeal, true, 'kr 설정에 boardSeal: true 가 없다');
  assert.equal(Object.hasOwn(JSON.parse(read('locale/vn/config.json')).features || {}, 'boardSeal'), false, 'vn 설정에 boardSeal 이 들어왔다');
  const src = read('web/flags.js');
  assert.match(src, /boardSeal:\s*false,/);
  assert.equal(/boardSeal:\s*true/.test(src), false);
  _resetFlags();
});

test('S2 ★꺼짐: 호출부는 플래그가 꺼지면 labels 에 seal 키를 아예 안 넣는다(소스 구조) · 개봉 호출도 플래그 아래 · 게스트(join.js)는 안 건드린다', () => {
  const app = read('web/app.js');
  const gated = app.match(/\.\.\.\(flag\('boardSeal'\)\s*\?\s*\{\s*seal:\s*\{/g) || [];
  assert.equal(gated.length, 1, `게이트된 seal 스프레드 ${gated.length}개(1 이어야 한다)`);
  assert.equal((app.match(/\bseal:\s*\{/g) || []).length, 1, '게이트 밖 seal 키가 있다');
  assert.match(app, /if \(flag\('boardSeal'\)\) releaseSeals\(/, '개봉 호출이 플래그로 안 가려진다');
  assert.match(app, /onSeal:\s*\(n\)\s*=>\s*markSealed\(latestRoom\.id,\s*\{\s*n,\s*at:\s*Date\.now\(\)\s*\}\)/, '「오늘은 여기까지」가 봉인 저장(방 id · {n, at} 뿐)으로 안 이어진다');
  assert.match(app, /onUnseal:\s*\(\)\s*=>\s*unseal\(latestRoom\.id\)/, '마지막을 열면 봉인을 거두는 배선이 없다');
  assert.equal(/boardSeal|releaseSeals|markSealed/.test(read('web/join.js')), false, '게스트 쪽에 봉인이 들어갔다(호스트 기기 로컬만)');
});

test('S3 ★꺼짐 = 보드 DOM 직렬화 sha = OFF_SHA_HEAD · 큐만 켠 판에 봉인 노드 0 · 꺼짐 스냅샷 키 집합 5', async () => {
  assert.ok(read('web/boardQueue.test.js').includes(`OFF_SHA_HEAD = '${OFF_SHA_HEAD}'`), 'boardQueue.test.js 의 sha 와 어긋났다');
  const off = await renderBoardOff(pathToFileURL(join(ROOT, 'web/boardView.js')).href, KO);
  assert.equal(await sha(beforeW10BoardDOM(off)), OFF_SHA_HEAD);
  installFakeDom();
  for (const seal of [undefined, null, false]) {
    const el = BoardView(sixBoard(), { ...offLabels(t), queue: true, seal }, () => {});
    assert.equal(byClass(el, 'board-seal').length, 0, `seal=${seal} 인데 봉인 노드가 섰다`);
  }
  const snap = H.buildSnapshot(fiveRoom(), { pairScores: {}, aggregate: null }, { date: '2026-11-14', closeFriends: false, anonymousLabel: '익명' });
  assert.deepEqual(Object.keys(snap), ['roomId', 'date', 'memberNicknames', 'topPairs', 'closeFriends']);
});

/* ── 글자 ───────────────────────────────────────────────────────────── */
test('S4 ★글자 = 반입본 22h 원문(앞 셋 = RC32-V · 개봉 둘 = RC36-Z r3) · ko 키 5(새 2) · vi 패리티 [VI-TODO] 5 · 개봉 글자에 「봉인」 낱말 0', () => {
  assert.deepEqual(flat(KO.board.seal, 'board.seal'), {...Object.fromEntries(Object.entries(WANT).map(([key,value])=>[key,afterW8Copy('i18n/ko.json',key,value)])), 'board.seal.releasedHelp':w10Rows.find(r=>r.key==='board.seal.releasedHelp').after});
  const vi = flat(VI.board.seal, 'board.seal');
  assert.deepEqual(Object.keys(vi).sort(), [...Object.keys(WANT),'board.seal.releasedHelp'].sort());
  assert.equal(Object.values(vi).filter((v) => String(v).startsWith('[VI-TODO]')).length, 9);
  const c = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const h = c.slice(c.indexOf('id="22h"'), c.indexOf('id="22i"'));
  for (const k of ['board.seal.title', 'board.seal.caption', 'board.seal.done', 'board.seal.lastKicker', 'board.seal.lastCaption']) assert.ok(h.includes(WANT[k]), `RC32-V 22h 에 없는 글 — ${WANT[k]}`);
  // 「{name}님 …」 는 컴프에서 이름 자리에 「민수」 가 들어 있다 — 이름 칸을 뺀 뒷부분이 컴프 글자와 같아야 한다.
  const titleKey = ['board', 'seal', 'lastTitle'].join('.');   // 키 문자열을 색인에 리터럴로 안 적는다(silent-read: 조용한 읽기 0)
  assert.ok(h.includes(WANT[titleKey].replace('{name}', '민수')), 'RC32-V 22h 의 마지막 카드 제목과 다르다');
  // vi 는 ko 글자 앞에 [VI-TODO] 만 붙인 관례(새 글 0).
  for (const k of ['board.seal.lastKicker', 'board.seal.lastTitle', 'board.seal.lastCaption']) assert.equal(vi[k], `[VI-TODO] ${WANT[k]}`, `vi ${k}`);
  const r3 = read('_comp-import/incoming/RC36-Z-codex-r3.dc.html');
  const a = r3.indexOf('data-screen-label="22h"'); const b = r3.indexOf('data-screen-label="22i"');
  assert.ok(a > 0 && b > a, 'RC36-Z r3 22h 구간을 못 찾았다');
  for (const k of ['board.seal.releasedTitle', 'board.seal.releasedOpen']) {
    assert.ok(r3.slice(a, b).includes(WANT[k]), `RC36-Z r3 22h 에 없는 글 — ${WANT[k]}`);
    assert.equal(WANT[k].includes('봉인'), false, '개봉 화면에 「봉인」 낱말');
  }
});

/* ── 카드가 서는 때 ──────────────────────────────────────────────────── */
test('S5 ★카드는 「열린 카드 1장 이상 · 안 연 카드 정확히 1장」일 때만 서고, 다 열면 사라진다(대조군: 처음 · 둘 이상 남음)', () => {
  const el = BoardView(sixBoard(), onLabels({ onSeal() {}, onUnseal() {} }), () => {});
  const card = sealOf(el);
  assert.ok(card, '봉인 카드가 아예 안 선다');
  const total = remainingOf(el);
  assert.ok(total >= 3, `대조군 실패 — 큐가 너무 짧다(${total})`);
  assert.equal(card.hidden, true, '아무것도 안 연 처음에 서 있다');
  openUntilRemaining(el, total - 1);
  assert.equal(card.hidden, true, `둘 이상 남았는데(${remainingOf(el)}) 서 있다`);
  openUntilRemaining(el, 1);
  assert.equal(remainingOf(el), 1);
  assert.equal(card.hidden, false, '안 연 카드가 하나인데 안 선다');
  assert.equal(byClass(card, 'board-seal__title')[0]._text, '카드 하나는 안 열었어요');
  assert.equal(byClass(card, 'board-seal__caption')[0]._text, afterW8Copy('i18n/ko.json','board.seal.caption','다음 모임에서 열려요'));
  assert.equal(byClass(card, 'board-seal__done')[0]._text, '오늘은 여기까지');
  openBtnOf(el).click();
  assert.equal(remainingOf(el), 0);
  assert.equal(card.hidden, true, '다 열었는데 서 있다');
  // 경계(큐 한 장짜리 판은 대역 보드로 못 만든다 — 카드 모듈에 상태를 직접 준다): 안 연 1 · 열린 0 = 안 선다 · 안 연 1 · 열린 1 = 선다.
  const unit = S.createSealCard(t, {});
  unit.update({ remaining: () => 1, openedCount: () => 0 });
  assert.equal(unit.el.hidden, true, '열린 카드가 0장인데 봉인 카드가 섰다');
  unit.update({ remaining: () => 1, openedCount: () => 1 });
  assert.equal(unit.el.hidden, false);
});

test('S6 ★「오늘은 여기까지」 = onSeal(안 연 수 1) 정확히 1번 후 비활성 · 봉인 뒤 열기 단추는 비활성(FX-SEAL · 0437 — 전엔 마지막이 열리며 onUnseal 1번) · 봉인 없이 열면 onUnseal 0', () => {
  const log = [];
  const el = BoardView(sixBoard(), onLabels({ onSeal: (n) => log.push(['seal', n]), onUnseal: () => log.push(['unseal']) }), () => {});
  openUntilRemaining(el, 1);
  const done = byClass(sealOf(el), 'board-seal__done')[0];
  done.click(); done.click();
  assert.deepEqual(log, [['seal', 1]]);
  assert.equal(done.disabled, true);
  assert.equal(openBtnOf(el).disabled, true, '봉인 뒤에도 열기 단추가 눌린다');
  openBtnOf(el).click();
  assert.equal(remainingOf(el), 1, '봉인한 장이 열렸다');
  assert.deepEqual(log, [['seal', 1]], '봉인 뒤 UI 가 해제 길에 닿았다');
  const log2 = [];
  const el2 = BoardView(sixBoard(), onLabels({ onSeal: () => log2.push('seal'), onUnseal: () => log2.push('unseal') }), () => {});
  openUntilRemaining(el2, 0);
  assert.deepEqual(log2, [], '봉인 안 했는데 호출이 났다');
});

test('S13 ★재진입(D-C2 · qa-C) — 봉인 기록이 있는 방으로 다시 들어오면 카드가 「이미 봉인」으로 선다: 버튼 비활성 · 다시 눌러도 onSeal 0 · 열기 단추도 비활성이라 봉인이 남는다(FX-SEAL · 0437 — 전엔 마지막을 열면 봉인이 풀렸다)', () => {
  const { m } = installStorage();
  try {
    H.clearHistory();
    const roomId = 'r-seal-reentry';
    H.saveHistory(histOf(roomId));
    const labels = () => onLabels({
      sealed: !!(H.getHistory(roomId) || {}).seal,   // 앱과 같은 배선(아래 소스 단언이 app.js 가 이 모양인지 본다)
      onSeal: (n) => H.markSealed(roomId, { n, at: 1000 }),
      onUnseal: () => H.unseal(roomId),
    });
    let el = BoardView(sixBoard(), labels(), () => {});
    openUntilRemaining(el, 1);
    byClass(sealOf(el), 'board-seal__done')[0].click();
    assert.deepEqual(H.getHistory(roomId).seal, { n: 1, at: 1000 }, '대조군 실패 — 첫 진입 봉인이 안 남았다');
    // 같은 문서 재진입(큐 기억 복원)
    el = BoardView(sixBoard(), labels(), () => {});
    assert.equal(remainingOf(el), 1, '재진입 대조군 실패 — 큐가 복원되지 않았다');
    const card = sealOf(el);
    assert.equal(card.hidden, false);
    assert.equal(byClass(card, 'board-seal__done')[0].disabled, true, '재진입했더니 「오늘은 여기까지」가 다시 눌린다');
    byClass(card, 'board-seal__done')[0].click();
    assert.deepEqual(H.getHistory(roomId).seal, { n: 1, at: 1000 }, '비활성 버튼 재클릭이 봉인을 다시 썼다');
    assert.equal(openBtnOf(el).disabled, true, '이미 봉인된 방인데 열기 단추가 눌린다');
    openBtnOf(el).click();
    assert.equal(remainingOf(el), 1, '이미 봉인된 방에서 봉인한 장이 열렸다');
    assert.deepEqual(H.getHistory(roomId).seal, { n: 1, at: 1000 }, '재진입 뒤 봉인이 사라졌다');
    assert.ok(m.get('lumi:history'), '대조군 실패 — 기록 키가 사라졌다');
    // 봉인 기록이 없던 방은 재진입해도 카드가 새로(눌릴 수 있게) 선다 — 대조군.
    H.saveHistory(histOf('r-seal-fresh'));
    Q._resetQueueMemoryForTest();
    const fresh = BoardView(sixBoard(), onLabels({ sealed: !!(H.getHistory('r-seal-fresh') || {}).seal, onSeal() {}, onUnseal() {} }), () => {});
    openUntilRemaining(fresh, 1);
    assert.equal(byClass(sealOf(fresh), 'board-seal__done')[0].disabled, false, '봉인 기록 없는 방인데 버튼이 잠겼다');
  } finally {
    uninstallStorage();
    H.clearHistory();
  }
  const app = read('web/app.js');
  assert.match(app, /seal:\s*\{\s*sealed:\s*!!\(?getHistory\(latestRoom\.id\)/, '호출부가 기록의 봉인 여부를 카드에 안 넘긴다(재진입 복원 배선)');
});

/* ── 판 전체 대상 · 이름 누출 ─────────────────────────────────────────── */
test('S7 ★판 전체 대상 — 5인 방의 이름 다섯 각각이 봉인 카드 · 콜백 인자 · 봉인 저장분 어디에도 없다(대조군: 이름이 판 안에는 실제로 있다)', () => {
  const { m } = installStorage();
  try {
    H.clearHistory();
    const seen = [];
    const board = fiveBoard();
    // ★FX-C(G-1): 하네스 nameOf 는 id 를 그대로 돌려줘 「이름을 가진 이웃」이 비어 있었다 — 실제 앱처럼 id → 닉네임으로 풀어, 호출부가 이름을 카드에 흘리면 덤프에 실제 이름이 찍히게 한다.
    const nick = (id) => (fiveRoom().members.find((mm) => mm.id === id) || { nickname: id }).nickname;
    const lab = onLabels({ onSeal: (...a) => seen.push(a), onUnseal() {} });
    lab.topChemi = { ...lab.topChemi, nameOf: nick }; lab.ranking = { ...lab.ranking, nameOf: nick }; lab.seating = { ...lab.seating, nameOf: nick };
    const el = BoardView(board, lab, () => {});
    openUntilRemaining(el, 1);
    byClass(sealOf(el), 'board-seal__done')[0].click();
    const text = textOf(sealOf(el));
    for (const name of NAMES) assert.equal(text.includes(name), false, `봉인 카드에 이름 ${name}`);
    // ★FX-C(G-1): 글자만 보면 data-* · aria-label · title 로 새는 이름을 못 본다 — 노드 전체 덤프(속성 · dataset · 직접 프로퍼티)에서 찾는다.
    for (const name of NAMES) assert.equal(dumpAll(sealOf(el)).includes(name), false, `봉인 카드 노드 덤프(속성 포함)에 이름 ${name}`);
    for (const name of NAMES) assert.equal(JSON.stringify(seen).includes(name), false, `콜백 인자에 이름 ${name}`);
    H.saveHistory(histOf('r-seal-five'));
    H.markSealed('r-seal-five', { n: 1, at: 1000 });
    const seal = H.getHistory('r-seal-five').seal;
    assert.deepEqual(Object.keys(seal).sort(), ['at', 'n'], `봉인 모양이 {n, at} 이 아니다 — ${JSON.stringify(seal)}`);
    for (const name of NAMES) assert.equal(JSON.stringify(seal).includes(name), false, `봉인분에 이름 ${name}`);
    assert.ok(m.get('lumi:history').includes('Quentin'), '대조군 실패 — 기존 기록엔 이름이 있다(이 시험이 이름을 못 볼 리 없다)');
  } finally {
    uninstallStorage();
    H.clearHistory();
  }
});

/* ── 저장 · 삭제 ─────────────────────────────────────────────────────── */
test('S8 ★영구 보존 = 로컬 `lumi:history` 한 키뿐 · 서버 요청 0 · 같은 방 다시 저장해도 봉인이 산다 · 방 id 없는 호출은 무동작', () => {
  const { writes } = installStorage();
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...a) => { calls.push(a); return Promise.resolve({ ok: true }); };
  try {
    H.clearHistory();
    H.saveHistory(histOf('r1'));
    H.markSealed('r1', { n: 1, at: 5000 });
    H.saveHistory(histOf('r1', { date: '2026-11-15' }));
    assert.deepEqual(H.getHistory('r1').seal, { n: 1, at: 5000 }, '같은 방 재저장이 봉인을 지웠다');
    H.markSealed('r1', { n: 'x', at: 1 });            // 정수 아닌 n · 유한수 아닌 at = 무동작(기존 봉인 그대로)
    H.markSealed('r1', { n: 1, at: Number.NaN });
    assert.deepEqual(H.getHistory('r1').seal, { n: 1, at: 5000 }, '잘못된 봉인이 저장됐다');
    H.markSealed('nope', { n: 1, at: 1 });
    assert.equal(H.getHistory('nope'), null);
    H.unseal('r1');
    assert.equal(Object.hasOwn(H.getHistory('r1'), 'seal'), false);
    assert.deepEqual([...new Set(writes.filter((k) => !k.startsWith('__')))], ['lumi:history']);
    assert.equal(calls.length, 0, '보존이 서버 요청을 냈다');
  } finally {
    globalThis.fetch = realFetch;
    uninstallStorage();
    H.clearHistory();
  }
});

test('S9 ★데이터 삭제가 봉인분도 지운다 — clearHistory 뒤 `lumi:*` 0 · 소스: clearAllLocal 이 early return 앞에서 부른다', () => {
  const { m } = installStorage();
  try {
    H.saveHistory(histOf('r9'));
    H.markSealed('r9', { n: 1, at: 9000 });
    assert.ok(m.get('lumi:history').includes('"seal"'), '대조군 실패 — 봉인분이 저장소에 안 선다');
    H.clearHistory();
    assert.deepEqual([...m.keys()].filter((k) => k.startsWith('lumi:')), []);
    assert.deepEqual(H.listHistory(), []);
  } finally {
    uninstallStorage();
  }
  const app = read('web/app.js');
  const from = app.indexOf('function clearAllLocal()');
  // 주석 안의 `clearHistory()` 는 「부른다」가 아니라 「말한다」다 — 주석을 벗기고 센다(말하는 줄과 하는 줄을 가른다).
  const body = app.slice(from, app.indexOf('\n}', app.indexOf('sessionStorage', from))).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(from > 0 && body.indexOf('clearHistory()') > 0 && body.indexOf('if (!store) return;') > body.indexOf('clearHistory()'), 'clearAllLocal 이 기록 삭제를 early return 앞에서 안 부른다');
});

/* ── 다음 모임 개봉 · 기기 시계 ──────────────────────────────────────── */
test('S10 ★[기기 시계 의존 · 가짜 시계 주입] 「다음 모임 개봉」 = 다른 방 · 봉인 시각보다 늦은 시계일 때만 · 같은 시계 · 이른 시계 · 같은 방은 안 열린다 · 3회 동일', () => {
  const run = () => {
    installStorage();
    try {
      H.clearHistory();
      H.saveHistory(histOf('old'));
      H.markSealed('old', { n: 1, at: 1000 });
      H.saveHistory(histOf('plain'));
      const rows = [];
      rows.push(H.releaseSeals('old', 5000));          // 같은 방(= 그 모임 자신) — 안 열린다
      rows.push(H.releaseSeals('new', 1000));          // 같은 시계 — 안 열린다
      rows.push(H.releaseSeals('new', 999));           // 더 이른 시계(기기 시계 되돌림) — 안 열린다
      rows.push(H.getHistory('old').seal.releasedAt ?? null);
      rows.push(H.releaseSeals('new', 5000));          // 다른 방 · 늦은 시계 — 열린다
      rows.push(H.getHistory('old').seal.releasedAt);
      rows.push(H.releaseSeals('new2', 9000));         // 이미 열린 것은 다시 안 센다
      rows.push(H.getHistory('old').seal.releasedAt);
      rows.push(Object.hasOwn(H.getHistory('plain'), 'seal'));
      return JSON.stringify(rows);
    } finally {
      uninstallStorage();
    }
  };
  const a = run(); const b = run(); const c = run();
  assert.equal(a, JSON.stringify([0, 0, 0, null, 1, 5000, 0, 5000, false]));
  assert.equal(a, b); assert.equal(b, c);
  const src = read('web/history.js');
  const rel = src.slice(src.indexOf('export function releaseSeals'));
  assert.equal(/Date\.now|new Date\(/.test(rel.slice(0, rel.indexOf('\n}'))), false, 'releaseSeals 가 시계를 스스로 읽는다(주입이 아니다)');
  assert.match(read('web/app.js'), /releaseSeals\(latestRoom\.id,\s*openedAtMs\)/, '호출부가 방 열린 시각(한 번 읽은 기기 시계)을 안 넘긴다');
});

/* ── 엔진 · 보드 불변 ───────────────────────────────────────────────── */
test('S11 ★엔진 · 보드 손 0 — 모듈이 engine/ · 시드 · fetch · Math.random · 시계를 안 건드린다 · 렌더가 보드를 안 바꾼다(generateBoard 산출 바이트 동일)', () => {
  const src = read('web/boardSeal.js');
  for (const bad of [/['"]\.\.\/engine\//, /Math\.random/, /\bfetch\s*\(/, /hashSeed|generateBoard/, /Date\.now|new Date\(/]) assert.equal(bad.test(src), false, `모듈이 ${bad} 를 건드린다`);
  const room = fiveRoom();
  const b0 = JSON.stringify(generateBoard(room, PACK, { closeFriends: false }));
  const board = fiveBoard();
  const before = JSON.stringify(board);
  const el = BoardView(board, onLabels({ onSeal() {}, onUnseal() {} }), () => {});
  openUntilRemaining(el, 1);
  assert.equal(JSON.stringify(board), before);
  assert.equal(JSON.stringify(generateBoard(room, PACK, { closeFriends: false })), b0);
});

/* ── CSS ────────────────────────────────────────────────────────────── */
test('S12 ★CSS(R6d 표지 블록) — 토큰만 · hex 0 · 새 토큰 정의 0 · 모션 0(22h 규정 없음) · 터치 ≥48', () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('/* R6d 봉인 시작 */');
  const b = css.indexOf('/* R6d 봉인 끝 */');
  assert.ok(a >= 0 && b > a, '표지 블록이 없다');
  const block = css.slice(a, b);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(block), false, 'hex 가 있다');
  assert.equal(/--[\w-]+\s*:/.test(block), false, '새 토큰을 정의했다');
  assert.equal(/\b(animation|transition|@keyframes)\b/.test(block), false, '모션을 새로 들였다');
  for (const v of new Set([...block.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))) {
    assert.ok(read('public/assets/tokens.css').includes(`${v}:`), `정의 없는 변수 ${v}`);
  }
  assert.ok(/\.board-seal__done[^{]*\{[^}]*min-height:\s*48px/.test(block), '.board-seal__done 에 min-height 48 이 없다');
  assert.ok(/\.board-seal__face\s*\{[^}]*1px dashed/.test(block), '봉인 카드가 점선이 아니다(컴프 22h)');
});

/* ── DS-1(2/4) 개봉 둘 상태(0432 ⑤ · 0431 ⓑ · 반입본 RC36-Z r3 22h `unopened` / `opened`) ───────────────────────────────
   관측 대상: 「지난 모임에서 안 연 카드가 있어요」 틀(점선 · 22h 봉인 카드 틀 재사용) + 「지금 열어 보기」 → 연 뒤 = 기존 집계 카드 글자 그대로 · 열면 onOpen 1번 ·
   없으면 틀 0 · 호출부는 플래그 boardSeal 아래서만 넘긴다 · 다른 방의 `releasedAt` 이 붙은 봉인 중 집계 근거(`agg`)가 있는 것만.
   ⛔안 본다: 실브라우저(캡처 `_workspace/0432/ds1/seal`) · 「안 연 카드」가 정확히 어떤 카드였는지(봉인은 {n, at, releasedAt} 뿐이라 카드 식별자가 없다 —
   연 뒤 카드는 그 방 기록의 집계 근거 `agg` 로 그리는 기존 집계 카드다 · 22h 위 카드 구현 0 · S-1 전). 대역 DOM 이다. */
const releasedOf = (el) => byClass(el, 'board-seal--released')[0];
const withReleased = (over = {}) => onLabels({ onSeal() {}, onUnseal() {}, released: { agg: { traitKey: 'fire', n: 3 }, onOpen: () => {}, ...over } });

test('S14 ★개봉 둘 상태 — 안 연 틀(점선 틀 재사용 · 글자 둘) → 「지금 열어 보기」 → 연 뒤 틀 사라지고 집계 카드 글자 그대로 · onOpen 정확히 1번', () => {
  let opened = 0;
  const el = BoardView(sixBoard(), withReleased({ onOpen: () => { opened += 1; } }), () => {});
  const rel = releasedOf(el);
  assert.ok(rel, '개봉 틀이 안 선다');
  const face = byClass(rel, 'board-seal__face')[0];
  assert.ok(face, '22h 봉인 카드의 점선 틀(board-seal__face)을 재사용하지 않았다');
  assert.equal(byClass(face, 'board-seal__title')[0]._text, afterW8Copy('i18n/ko.json','board.seal.releasedTitle','지난 모임에서 안 연 카드가 있어요'));
  assert.equal(byClass(face, 'board-seal__caption').length, 0, '컴프 22h unopened 에 없는 부연 줄');
  const btn = byClass(rel, 'board-seal__release')[0];
  assert.equal(btn.tag, 'button');
  assert.equal(btn._text, afterW8Copy('i18n/ko.json','board.seal.releasedOpen','지금 열어 보기'));
  const card = byClass(rel, 'board-seal__released-card')[0];
  assert.equal(card.hidden, true, '열기 전에 카드가 보인다');
  assert.equal(face.hidden, false);
  btn.click();
  assert.equal(opened, 1);
  assert.equal(card.hidden, false, '연 뒤 카드가 안 보인다');
  assert.equal(btn.hidden === true && face.hidden === true, true, '연 뒤에 틀이 남았다');
  const text = textOf(card);
  const want = aggregateTexts({ traitKey: 'fire', n: 3 }, t);   // 글자 해소의 한 곳(제품) — 키를 시험에 리터럴로 안 적는다(테스트-전용 키 0 잠금)
  assert.ok(text.includes(want.title) && text.includes(want.line), `연 뒤 카드 글자가 기존 집계 카드와 다르다 — ${text}`);
  assert.equal(text.includes(t('board.aggregate.label')), true);
  assert.equal(byClass(card, 'board-recital__entry').length, 0, '지난 모임 카드에 낭독 입구가 붙었다');
  btn.click();
  assert.equal(opened, 1, '두 번 눌러 onOpen 이 또 났다');
  assert.equal(card.tabIndex, -1, '연 뒤 카드가 포커스 받을 수 있어야 한다(컴프 `tabindex=-1`)');
  assert.equal(globalThis.document.activeElement, card, '연 뒤 포커스가 카드로 안 간다');
});

test('S15 ★released 가 없으면(꺼짐 · 후보 0) 개봉 틀 0 · 집계 근거가 범위 밖이면 틀 0(열 카드가 없는 틀은 안 세운다) · 이름 0', () => {
  for (const seal of [undefined, { onSeal() {}, onUnseal() {} }, { onSeal() {}, onUnseal() {}, released: null }]) {
    const el = BoardView(sixBoard(), onLabels(seal), () => {});
    assert.equal(byClass(el, 'board-seal--released').length, 0, `released 없는데 틀이 섰다 — ${JSON.stringify(seal && Object.keys(seal))}`);
  }
  for (const agg of [{ traitKey: 'x', n: 3 }, { traitKey: 'fire', n: 11 }, { traitKey: 'fire', n: 1 }, null]) {
    const el = BoardView(sixBoard(), withReleased({ agg }), () => {});
    assert.equal(byClass(el, 'board-seal--released').length, 0, `열 수 없는 집계 근거인데 틀이 섰다 — ${JSON.stringify(agg)}`);
  }
  const el = BoardView(fiveBoard(), withReleased(), () => {});
  const dump = dumpAll(releasedOf(el));
  for (const name of NAMES) assert.equal(dump.includes(name), false, `개봉 틀에 이름 ${name}`);
});

test('S16 ★호출부(app.js) — released 는 플래그 boardSeal 게이트 안 · 다른 방(roomId !== 지금) · releasedAt 이 붙은 · 집계 근거가 있는 봉인만 · 열면 그 방 봉인을 거둔다(새 저장 필드 0)', () => {
  const app = read('web/app.js');
  const gated = app.match(/\.\.\.\(flag\('boardSeal'\)\s*\?\s*\{\s*seal:\s*\{/g) || [];
  assert.equal(gated.length, 1);
  const i = app.indexOf('releasedSealRec');
  assert.ok(i > 0, '후보 계산(releasedSealRec)이 없다');
  const calc = app.slice(app.lastIndexOf('const releasedSealRec', i), app.indexOf(';\n', i));
  assert.match(calc, /flag\('boardSeal'\)/, '후보 계산이 플래그 밖이다');
  assert.match(calc, /h\.roomId\s*!==\s*latestRoom\.id/);
  assert.match(calc, /h\.seal\.releasedAt\s*!=\s*null/);
  assert.match(calc, /h\.agg\b/);
  assert.match(app, /released:\s*\{\s*agg:\s*\{\s*traitKey:\s*releasedSealRec\.agg\.traitKey,\s*n:\s*releasedSealRec\.agg\.n,\s*total:\s*releasedSealRec\.agg\.total,\s*majority:\s*releasedSealRec\.agg\.majority\s*\},\s*onOpen:\s*\(\)\s*=>\s*unseal\(releasedSealRec\.roomId\)/, '열면 그 방 봉인을 거두는 배선이 아니다');
  // 새 저장 필드 0 — history.js 의 봉인 모양은 그대로 {n, at, releasedAt}
  const src = read('web/history.js');
  assert.equal(/openedRelease|releasedOpenedAt/.test(src), false);
});

test('S17 ★개봉 틀 CSS — 새 클래스는 R6d 표지 블록 안 · 토큰만 · hex 0 · 새 토큰 0 · 모션 0 · 버튼 터치 ≥48 · 점선 틀은 .board-seal__face 하나', () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('/* R6d 봉인 시작 */'); const b = css.indexOf('/* R6d 봉인 끝 */');
  const block = css.slice(a, b);
  assert.match(block, /\.board-seal__release/, '개봉 버튼 스타일이 표지 블록에 없다');
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(block), false);
  assert.equal((block.match(/1px dashed/g) || []).length, 1, '점선 틀이 둘이 됐다(재사용이 아니다)');
  assert.match(block, /\.board-seal__done,\s*\.board-seal__release\s*\{[^}]*min-height:\s*48px/);
});

/* ── ★FX-SEAL(판정 0437 §4-2 · §5 C2) — 봉인한 순간 큐 판 = 이미 있는 「다 연」 상태 ─────────────────────
   결함: 봉인 뒤에도 큐 판이 「2단계/3 · 하나 열기 · 1개 남았어요」 활성으로 남았고, 누르면 봉인 카드가 「다음 모임에서 열려요」라 한 그 장이
   지금 열리며 봉인이 풀렸다(한 화면이 두 말). 정본 22h · 14f 에는 그 상태가 없다.
   ★정의(구현을 안 베낀다): 「다 연」 상태 = **같은 판을 봉인 없이 끝까지 연 큐 판**의 모습이다 — 그걸 따로 그려 칸별로 비교한다.
     비교 칸 = 단계 글자 · 막 셋의 클래스 · 「카드 열기」 막 채움 · 더미/열기 단추/남은 수의 hidden · 열기 단추 disabled · 마무리 구역(qWrap) hidden 목록.
     ⚠️비교에서 뺀 칸 2(세고 적는다): 더미 배지 숫자 · 남은 수 글자(둘 다 hidden 노드 안 · 봉인 판은 1 · 다 연 판은 0 — 숨은 글자다).
   ⛔안 본다: 실브라우저 · CSS · 캡처(그건 _workspace/0437 4 칸) · 봉인 카드 자신의 모양(S5 · S6 몫). */
const panelShape = (el) => {
  const one = (c) => byClass(el, c)[0];
  return {
    step: one('board-queue__step')._text,
    acts: byClass(el, 'board-queue__act').map((a) => a.className),
    fill: Object.entries(byClass(el, 'board-queue__act')[1].style._p).find(([k]) => k === '--board-queue-fill')?.[1],
    stackHidden: one('board-queue__stack').hidden,
    openHidden: openBtnOf(el).hidden,
    openDisabled: openBtnOf(el).disabled,
    remainingHidden: one('board-queue__remaining').hidden,
    wrapHidden: byClass(el, 'board-queue__wrap').map((n) => n.hidden),
  };
};
const doneShape = () => { Q._resetQueueMemoryForTest(); const el = BoardView(sixBoard(), onLabels(null), () => {}); openUntilRemaining(el, 0); return panelShape(el); };

test('SX1 ★FX-SEAL — 「오늘은 여기까지」를 누른 순간 큐 판 = 봉인 없이 다 연 판과 같은 모습(3단계 · 열기 단추 숨김 · 남은 수 숨김 · 마무리 구역 섬)', () => {
  const want = doneShape();
  assert.equal(want.step, t('board.queue.step', { n: 3 }), '대조군 실패 — 다 연 판이 3단계가 아니다');
  assert.equal(want.openHidden, true, '대조군 실패 — 다 연 판에 열기 단추가 보인다');
  Q._resetQueueMemoryForTest();
  const el = BoardView(sixBoard(), onLabels({ onSeal() {}, onUnseal() {} }), () => {});
  openUntilRemaining(el, 1);
  const before = panelShape(el);
  assert.equal(before.openHidden, false, '대조군 실패 — 봉인 전인데 열기 단추가 숨었다');
  assert.notDeepEqual(before, want, '대조군 실패 — 봉인 전 판이 이미 다 연 모습이다(이 비교가 공허하다)');
  byClass(sealOf(el), 'board-seal__done')[0].click();
  assert.deepEqual(panelShape(el), want, '봉인했는데 큐 판이 「다 연」 상태가 아니다');
  assert.equal(sealOf(el).hidden, false, '봉인 카드가 사라졌다(봉인 면은 남아야 한다)');
  const items = byClass(el, 'board-queue__item');
  assert.equal(items.filter((n) => !n.hidden).length, items.length - 1, '봉인된 한 장이 열렸다(또는 열린 장이 닫혔다)');
});

test('SX2 ★FX-SEAL — 봉인 뒤 UI 에서 해제 길(onUnseal)에 안 닿는다: 열기 단추를 억지로 눌러도 안 열림 · onUnseal 0 · 재진입(이미 봉인) 판도 처음부터 다 연 모습', () => {
  const log = [];
  Q._resetQueueMemoryForTest();
  const el = BoardView(sixBoard(), onLabels({ onSeal: (n) => log.push(['seal', n]), onUnseal: () => log.push(['unseal']) }), () => {});
  openUntilRemaining(el, 1);
  byClass(sealOf(el), 'board-seal__done')[0].click();
  const btn = openBtnOf(el);
  for (let i = 0; i < 3; i += 1) for (const fn of btn.listeners.click || []) fn({ type: 'click' });   // disabled · hidden 을 건너뛴 억지 호출
  assert.equal(remainingOf(el), 1, '봉인한 장이 열렸다');
  assert.deepEqual(log, [['seal', 1]], 'UI 가 해제 길에 닿았다');
  // 재진입 — 같은 문서 · 큐 기억 복원 · 기록에 봉인이 있다(sealed: true)
  const re = BoardView(sixBoard(), onLabels({ sealed: true, onSeal: (n) => log.push(['seal', n]), onUnseal: () => log.push(['unseal']) }), () => {});
  assert.equal(remainingOf(re), 1, '재진입 대조군 실패 — 큐가 복원되지 않았다');
  assert.deepEqual(panelShape(re), doneShape(), '이미 봉인된 방으로 다시 들어왔는데 큐 판이 「다 연」 상태가 아니다');
  assert.deepEqual(log, [['seal', 1]]);
  // 해제 함수 자체는 지우지 않았다 — 모듈 단위로는 그대로 산다(봉인 상태에서 안 연 수 0 을 받으면 onUnseal 정확히 1번).
  const ulog = [];
  const unit = S.createSealCard(t, { sealed: true, onUnseal: () => ulog.push('unseal') });
  unit.update({ remaining: () => 0, openedCount: () => 6 });
  unit.update({ remaining: () => 0, openedCount: () => 6 });
  assert.deepEqual(ulog, ['unseal'], '해제 함수가 사라졌거나 두 번 불린다');
});

/* ── S-1 마지막 카드(0434 §6-1 · SEAL-TOP · 컴프 RC32-V 22h 위 카드 「오늘 모임은 결국 {이름}님 덕분에 완성됐네요」) ─────────────────────
   관측 대상(먼저 적는다): 봉인 카드가 서는 때(안 연 카드 정확히 1장) **공개된 카드만**으로 이어짐을 다시 센 결과가 화면에 나온다 —
   · 손으로 짠 판 셋: ① 봉인 카드를 빼야만 주인이 서는 판(전부 세면 동점) ② 공개된 것만으로 동점이라 안 서는 판 ③ 최댓값 1 이라 안 서는 판 ·
   · 안 서면 카드째 없다(`hidden` · 이름 글자 0) · 글자 = ko 키 셋(컴프 그대로) · 이름은 textContent(마크업 해석 0) · 이름이 빈 값이면 안 선다(지어내지 않는다) ·
   · 이름은 마지막 카드 노드에만 — 봉인 면 · 콜백 인자 · 저장분엔 0 · 랜덤 판에서 화면 결과가 「카드 하나를 안 연 경우」 중 하나다(공허하지 않게 서는 판 · 안 서는 판 둘 다).
   ⛔안 본다: 실브라우저 · CSS 렌더(폭 360/390) · 이름 길이 줄바꿈 · vi 문구 · 「어느 카드가 봉인되나」를 정의로 풀어 맞히는 것(큐 순서는 boardView 가 정한다 —
   손 판은 그 순서를 **판의 구조로 고정**해 두었다: 마지막 열린 큐 항목 = 카드 배열의 마지막 카드).
   ★초록을 안전으로 읽지 마라 — 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다. */
const lastOf = (el) => byClass(el, 'board-seal__last')[0];
const hc = (kind, ids) => ({ kind, subjectIds: ids, emoji: '', title: '', line: kind, shareable: true });
const handBoard = (cards) => ({
  roomId: 'r-hand', seed: 7, cards, ranking: [{ aId: 'a', bId: 'b', score: 90 }], seatingPlan: ['a', 'b', 'c', 'd'], skipped: [],
  pairScores: { 'a-b': 90, 'a-c': 80, 'a-d': 70, 'b-c': 60, 'b-d': 50, 'c-d': 40 },
});
const HAND_NAMES = { a: 'Alder', b: 'Bobby', c: 'Corin', d: 'Dahlia' };
const lastLabels = (nameOf = (id) => HAND_NAMES[id] || '', extra = {}) => onLabels({ onSeal() {}, onUnseal() {}, last: { nameOf }, ...extra });
/** 카드가 N 장 = 큐 N 항목(집계 카드 없음). 마지막 하나만 남기고 연다. */
const openAllButLast = (el) => openUntilRemaining(el, 1);

test('SL1 ★①봉인 카드를 빼야만 서는 판 — 공개된 셋(a-b · b-c · mvp)에서 b 가 유일 최댓값(2) · 전부 세면 셋이 동점(2·2·2)이라 안 선다: 화면은 공개된 것만 센다', () => {
  // 큐 순서 = bestMatch(hero) → whoPays → mvp → seating(마지막 · 안 연다).
  const cards = [hc('bestMatch', ['a', 'b']), hc('whoPays', ['b', 'c']), hc('mvp', ['d']), hc('seating', ['a', 'c'])];
  const el = BoardView(handBoard(cards), lastLabels(), () => {});
  const seal = sealOf(el);
  assert.equal(seal.hidden, true, '아직 아무것도 안 열었는데 서 있다');
  openAllButLast(el);
  assert.equal(remainingOf(el), 1);
  assert.equal(seal.hidden, false);
  const last = lastOf(seal);
  assert.ok(last, '마지막 카드 노드가 없다');
  assert.equal(last.hidden, false, '서야 하는데 숨었다(봉인 카드를 같이 세면 동점이라 안 서는 판이다 — 공개된 것만 세지 않았다)');
  assert.equal(byClass(last, 'board-seal__last-kicker')[0]._text, '오늘 모임은 결국');
  assert.equal(byClass(last, 'board-seal__last-title')[0]._text, 'Bobby님 덕분에 완성됐네요');
  assert.equal(byClass(last, 'board-seal__last-caption')[0]._text, '오늘 가장 많은 사람과 이어졌어요.');
  // 위 카드 → 아래 봉인 카드 순(컴프 22h): 마지막 카드가 봉인 틀보다 앞.
  const kids = seal.children.map((c) => c.className.split(' ')[0]);
  assert.ok(kids.indexOf('board-seal__last') >= 0 && kids.indexOf('board-seal__last') < kids.indexOf('board-seal__face'), `순서 ${kids}`);
  // 대조: 마지막 카드를 열면(남은 0) 봉인 면도 마지막 카드도 사라진다.
  openBtnOf(el).click();
  assert.equal(seal.hidden, true);
});

test('SL2 ★②공개된 것만으로 동점이면 안 선다(카드째 없음) · ③최댓값 1 이면 안 선다 — 이름 글자 0', () => {
  // 공개 = best(a,b) · whoPays(b,c) · seating(a,c) → 셋 다 2 → 동점. 안 연 카드 = mvp(d, 한 사람 카드).
  const tie = BoardView(handBoard([hc('bestMatch', ['a', 'b']), hc('whoPays', ['b', 'c']), hc('seating', ['a', 'c']), hc('mvp', ['d'])]), lastLabels(), () => {});
  openAllButLast(tie);
  assert.equal(sealOf(tie).hidden, false, '봉인 면은 섰다(대조군)');
  assert.equal(lastOf(sealOf(tie)).hidden, true, '동점인데 마지막 카드가 섰다(타이브레이크 금지)');
  for (const n of Object.values(HAND_NAMES)) assert.equal(textOf(lastOf(sealOf(tie))).includes(n), false, `안 서는 카드에 이름 ${n}`);
  // 공개 = best(a,b) · game(c) → 최댓값 1. 안 연 카드 = mvp(d). (game 은 우선 정렬이라 hero 다음에 열린다.)
  Q._resetQueueMemoryForTest();   // 같은 방 id · 시드면 큐 진행이 기억된다 — 판마다 처음부터
  const low = BoardView(handBoard([hc('bestMatch', ['a', 'b']), hc('game', ['c']), hc('mvp', ['d'])]), lastLabels(), () => {});
  openAllButLast(low);
  assert.equal(sealOf(low).hidden, false);
  assert.equal(lastOf(sealOf(low)).hidden, true, '최댓값이 1 인데 마지막 카드가 섰다');
});

test('SL3 ★이름은 textContent(마크업 해석 0) · 이름이 빈 값이면 안 선다(지어내지 않는다) · last 라벨이 없으면 노드째 없다(꺼짐과 같은 모양)', () => {
  const cards = [hc('bestMatch', ['a', 'b']), hc('whoPays', ['b', 'c']), hc('mvp', ['d']), hc('seating', ['a', 'c'])];
  const evil = '<b onclick="x">Bobby</b>';
  const el = BoardView(handBoard(cards), lastLabels((id) => (id === 'b' ? evil : '')), () => {});
  openAllButLast(el);
  const title = byClass(lastOf(sealOf(el)), 'board-seal__last-title')[0];
  assert.equal(title._text, `${evil}님 덕분에 완성됐네요`, '이름이 글자 그대로 들어가야 한다');
  assert.equal(walk(title).length, 1, '이름이 노드를 만들었다(마크업 해석)');
  Q._resetQueueMemoryForTest();
  const blank = BoardView(handBoard(cards), lastLabels(() => ''), () => {});
  openAllButLast(blank);
  assert.equal(lastOf(sealOf(blank)).hidden, true, '이름을 못 풀었는데 서 있다');
  Q._resetQueueMemoryForTest();
  const none = BoardView(handBoard(cards), onLabels({ onSeal() {}, onUnseal() {} }), () => {});
  openAllButLast(none);
  assert.equal(lastOf(sealOf(none)), undefined, 'last 라벨이 없는데 노드가 섰다');
});

test('SL4 ★이름은 마지막 카드 노드에만 — 봉인 면(face · done) · 콜백 인자 · 봉인 저장분엔 0(판 전체 대상 규칙은 봉인 카드가 그대로 진다)', () => {
  const { m } = installStorage();
  try {
    H.clearHistory();
    const seen = [];
    const cards = [hc('bestMatch', ['a', 'b']), hc('whoPays', ['b', 'c']), hc('mvp', ['d']), hc('seating', ['a', 'c'])];
    const el = BoardView(handBoard(cards), lastLabels((id) => HAND_NAMES[id] || '', { onSeal: (...a) => seen.push(a) }), () => {});
    openAllButLast(el);
    const seal = sealOf(el);
    byClass(seal, 'board-seal__done')[0].click();
    assert.equal(textOf(lastOf(seal)).includes('Bobby'), true, '대조군: 이름이 마지막 카드엔 있다');
    for (const n of Object.values(HAND_NAMES)) {
      assert.equal(textOf(byClass(seal, 'board-seal__face')[0]).includes(n), false, `봉인 면에 이름 ${n}`);
      assert.equal(textOf(byClass(seal, 'board-seal__done')[0]).includes(n), false, `버튼에 이름 ${n}`);
      assert.equal(JSON.stringify(seen).includes(n), false, `콜백 인자에 이름 ${n}`);
    }
    H.saveHistory(histOf('r-hand'));
    H.markSealed('r-hand', { n: seen[0][0], at: 1000 });
    assert.deepEqual(Object.keys(H.getHistory('r-hand').seal).sort(), ['at', 'n']);
    for (const n of Object.values(HAND_NAMES)) assert.equal(JSON.stringify(H.getHistory('r-hand').seal).includes(n), false, `봉인분에 이름 ${n}`);
    assert.equal(m.get('lumi:history').includes('Bobby'), false, '마지막 카드 이름이 저장소에 새로 들어갔다(새 저장 0)');
  } finally {
    uninstallStorage();
    H.clearHistory();
  }
});

test('SL5 ★랜덤 판 120 개: 화면 결과가 「카드 하나를 안 연 경우」 중 하나다 · 서는 판 · 안 서는 판 둘 다 나온다(공허 방지) · 이름은 멤버 id 뿐', () => {
  let shown = 0; let hidden = 0;
  const def = (cards) => {
    const p = new Map();
    for (const c of cards) {
      const s = c.subjectIds;
      if (s.length !== 2 || s[0] === s[1]) continue;
      for (const [x, y] of [[s[0], s[1]], [s[1], s[0]]]) { if (!p.has(x)) p.set(x, new Set()); p.get(x).add(y); }
    }
    const max = Math.max(0, ...[...p.values()].map((x) => x.size));
    const top = [...p.entries()].filter(([, x]) => x.size === max).map(([id]) => id);
    return max >= 2 && top.length === 1 ? top[0] : null;
  };
  for (let i = 0; i < 120; i += 1) {
    const room = { id: `r-seal-rand-${i}`, members: Array.from({ length: 4 + (i % 5) }, (_, j) => ({ id: `s${i}_${j}`, nickname: `Nick${j}`, birth: `19${80 + ((i * 3 + j * 7) % 20)}-0${1 + ((i + j) % 9)}-1${(i + j) % 9}` })) };
    // closeFriends=false: 친한친구면 가림 게이트(undecided)가 열기를 막아 큐가 안 열린다 — 게이트는 이 시험의 관측 밖(큐 시험 소관).
    const board = { ...generateBoard(room, PACK, { closeFriends: false }), aggregate: { shown: false, traitKey: '', n: 0, total: room.members.length, code: 'x' } };
    Q._resetQueueMemoryForTest();
    const el = BoardView(board, lastLabels((id) => `N:${id}`), () => {});
    openAllButLast(el);
    const last = lastOf(sealOf(el));
    const candidates = new Set(board.cards.map((_, k) => def(board.cards.filter((__, q) => q !== k))));
    if (last.hidden) {
      hidden += 1;
      assert.ok(candidates.has(null), `${room.id}: 안 섰는데 어느 카드를 가려도 주인이 있다`);
    } else {
      shown += 1;
      const id = /N:(\S+?)님/.exec(textOf(last))[1];
      assert.ok(room.members.some((mm) => mm.id === id), `${room.id}: 멤버 아닌 이름 ${id}`);
      assert.ok(candidates.has(id), `${room.id}: 화면 주인 ${id} 가 어떤 「카드 하나 안 연」 경우에도 안 나온다`);
    }
  }
  assert.ok(shown > 0 && hidden > 0, `공허한 표본 shown=${shown} hidden=${hidden}`);
});

/* ── W-S1(0435 · qa-F 생존 뮤턴트) 공개된 매운맛(villain) 짝 카드도 이어짐에 센다 ───────────────────────────────────────────
   정의(G-3 문장 「공개된 짝 카드(이름 둘을 단 카드)」 를 글자 그대로): 이어짐 = **공개된** 짝 카드(subjectIds 가 서로 다른 둘)에서 한 사람이 가진 서로 다른 상대 수 · **카드 종류와 톤은 안 가린다**.
   게이트로 가려진 villain(「넘길게요」)은 공개가 아니라 안 센다. 아래는 구현을 베끼지 않고 **정의대로 다시 계산**하는 자(`ownerByDefinition`)로 화면과 맞춘다.
   ⛔안 본다: 어느 카드가 봉인되나(큐 순서 = 판 구조로 고정) · 실브라우저 · 대역 DOM. 이 시험은 「villain 을 이어짐에서 빼는」 변조를 잡으려고 있다 — 지금 구현이 우연히 맞아서 초록인 게 아니라 villain 이 **결과를 바꾸는 판**을 일부러 짠다. */
const ownerByDefinition = (revealed) => {
  const p = new Map();
  for (const c of revealed) {
    const s = c.subjectIds;
    if (s.length !== 2 || s[0] === s[1]) continue;
    for (const [x, y] of [[s[0], s[1]], [s[1], s[0]]]) { if (!p.has(x)) p.set(x, new Set()); p.get(x).add(y); }
  }
  const max = Math.max(0, ...[...p.values()].map((x) => x.size));
  const top = [...p.entries()].filter(([, x]) => x.size === max).map(([id]) => id);
  return max >= 2 && top.length === 1 ? top[0] : null;
};
const gateBtn = (el, which) => byClass(el, `board-queue__gate-${which}`)[0];
const hcTone = (kind, ids, tone) => ({ ...hc(kind, ids), tone });
/** 큐 순서 = bestMatch(hero) → villain → mvp. 안 연 카드 = mvp(한 사람 카드 · 이어짐에 안 든다). 공개 = a-b · a-c(villain). */
const villainHand = (tone) => [hc('bestMatch', ['a', 'b']), hcTone('villain', ['a', 'c'], tone), hc('mvp', ['d'])];

test('SL7 ★W-S1 공개된 villain 짝 카드도 이어짐에 센다(톤 무관) — a 가 b(최고 케미) · c(villain)와 이어져 2 → 주인 a · villain 을 빼면 최댓값 1 이라 안 선다', () => {
  for (const tone of ['spicy', 'positive', 'negative', undefined]) {
    Q._resetQueueMemoryForTest();
    const cards = villainHand(tone);
    // 정의대로: 열린 카드 = 안 연 mvp 를 뺀 둘 → 주인 a(이어짐 2) · villain 을 빼면 null
    assert.equal(ownerByDefinition(cards.filter((c) => c.kind !== 'mvp')), 'a', `정의(톤 ${tone})`);
    assert.equal(ownerByDefinition(cards.filter((c) => c.kind === 'bestMatch')), null, '대조: villain 을 빼면 주인이 없다');
    const el = BoardView(handBoard(cards), lastLabels(), () => {});
    assert.ok(gateBtn(el, 'accept'), '게이트(villain 이 있다)가 없다');
    gateBtn(el, 'accept').click();
    openAllButLast(el);
    assert.equal(remainingOf(el), 1);
    const last = lastOf(sealOf(el));
    assert.equal(last.hidden, false, `공개된 villain(톤 ${tone}) 짝이 이어짐에 안 세어졌다 — a 가 b · c 와 이어져 2 인데 마지막 카드가 안 섰다`);
    assert.equal(byClass(last, 'board-seal__last-title')[0]._text, 'Alder님 덕분에 완성됐네요');
  }
});

test('SL8 ★W-S1 게이트로 가려진 villain 은 안 센다 — 「넘길게요」 면 villain 은 공개가 아니다: 같은 판에서 주인이 사라진다(SL7 대조)', () => {
  Q._resetQueueMemoryForTest();
  const cards = villainHand('spicy');
  const el = BoardView(handBoard(cards), lastLabels(), () => {});
  gateBtn(el, 'skip').click();
  // 큐 = bestMatch · mvp 둘 — 하나를 열고 mvp 가 남는다(villain 은 큐에서 빠졌다)
  openAllButLast(el);
  assert.equal(remainingOf(el), 1);
  assert.equal(sealOf(el).hidden, false, '봉인 면은 섰다(대조군)');
  // 정의: 공개 = bestMatch 하나뿐 → 주인 없음. villain 이 가려졌는데 세어지면 a 가 2 라 마지막 카드가 선다.
  assert.equal(ownerByDefinition([cards[0]]), null);
  assert.equal(lastOf(sealOf(el)).hidden, true, '가려진 villain 이 이어짐에 세어졌다(안 연 카드 · 가려진 카드는 안 센다)');
  for (const n of Object.values(HAND_NAMES)) assert.equal(textOf(lastOf(sealOf(el))).includes(n), false, `안 서는 카드에 이름 ${n}`);
});

test('SL9 ★W-S1 랜덤 판 120 개(친한친구 · 게이트 수락): 화면 주인 = 정의대로 센 「카드 하나를 안 연 경우」 중 하나 · villain 판 20 이상(⚠️villain 이 주인을 바꾼 판 수는 출력 — 0 이면 이 시험은 W-S1 을 못 본다)', (t) => {
  let withVillain = 0; let villainMattered = 0; let shown = 0;
  for (let i = 0; i < 120; i += 1) {
    const room = { id: `r-seal-vil-${i}`, members: Array.from({ length: 4 + (i % 5) }, (_, j) => ({ id: `v${i}_${j}`, nickname: `Nick${j}`, birth: `19${80 + ((i * 3 + j * 7) % 20)}-0${1 + ((i + j) % 9)}-1${(i + j) % 9}` })) };
    const board = { ...generateBoard(room, PACK, { closeFriends: true }), aggregate: { shown: false, traitKey: '', n: 0, total: room.members.length, code: 'x' } };
    const hasV = board.cards.some((c) => c.kind === 'villain');
    Q._resetQueueMemoryForTest();
    const el = BoardView(board, lastLabels((id) => `N:${id}`), () => {});
    const accept = gateBtn(el, 'accept');
    assert.equal(!!accept, hasV, `${room.id}: 게이트 유무 ≠ villain 유무`);
    if (accept) accept.click();
    openAllButLast(el);
    const last = lastOf(sealOf(el));
    const owners = new Set(board.cards.map((_, k) => ownerByDefinition(board.cards.filter((__, q) => q !== k))));
    const ownersNoV = new Set(board.cards.filter((c) => c.kind !== 'villain').map((_, k, arr) => ownerByDefinition(arr.filter((__, q) => q !== k))));
    const screen = last.hidden ? null : /N:(\S+?)님/.exec(textOf(last))[1];
    assert.ok(owners.has(screen), `${room.id}: 화면 주인 ${screen} 가 정의대로 센 어떤 경우에도 안 나온다`);
    if (screen) shown += 1;
    if (hasV) { withVillain += 1; if (screen && !ownersNoV.has(screen)) villainMattered += 1; }
  }
  assert.ok(withVillain >= 20, `villain 이 선 판 ${withVillain} — 공허한 표본`);
  /* ★못 보는 축(문장으로 잠근다 · 초록을 안전으로 읽지 마라): 엔진이 만든 판에서 villain 이 주인을 바꾼 판은 120 개에서도 2000 개(사본 확대 실측)에서도 0 이었다 — 이 시험은 「villain 을 이어짐에서 빼는」 변조를 못 잡는다.
   *   그 변조를 잡는 건 손으로 짠 SL7(공개 villain 이 센다) · SL8(가려진 villain 은 안 센다)뿐이다. 이 시험의 일은 villain 이 섞인 실제 엔진 판에서 화면 = 정의를 보이는 것이다. */
  t.diagnostic(`SL9 villain 판 ${withVillain} · 주인이 선 판 ${shown} · villain 이 주인을 바꾼 판 ${villainMattered}(0 이면 SL7·SL8 이 유일한 잠금)`);
  assert.ok(shown > 0);
});

test('SL6 ★소스: boardSeal.js 는 여전히 엔진을 안 부른다(S11) · 엔진 호출은 boardView 가 · 호출부는 seal 스프레드 안에 last 를 넣는다(꺼짐 = 키 없음)', () => {
  assert.match(read('web/boardView.js'), /import\s*\{\s*lastCardOwner\s*\}\s*from\s*'\.\.\/engine\/lastCard\.js'/);
  const app = read('web/app.js');
  assert.match(app, /seal:\s*\{\s*sealed:[^\n]{0,120}?last:\s*\{\s*nameOf:\s*seatNameOf\s*\}/, '호출부가 seal 안에 last.nameOf 를 안 넘긴다');
  assert.equal((app.match(/\blast:\s*\{\s*nameOf/g) || []).length, 1, '게이트 밖 last 키가 있다');
  assert.equal((app.match(/\bseal:\s*\{/g) || []).length, 1, '게이트 밖 seal 키가 있다');
});
