import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 「이 판을 남겨 두기」(0431 §3 ⓔ · FX-D) 잠금 — Event 14d 의 「이 결과 저장」 버튼이 그 방 `lumi:history` 기록에 `kept:true` 를 단다.
 *
 * 규칙(감독 문구로 확정): 새 localStorage 키 0 · 이름 외 새 필드 0(`kept` 하나) · 기존 20 개 밀림은 **남겨 두지 않은 기록부터** ·
 *   남겨 둔 기록 상한 20(합 ≤ 40) · 누른 뒤 글자 「남겨 뒀어요」 + 비활성 · 21 번째는 비활성 + 「더 남겨 둘 수 없어요」(다른 글자) ·
 *   데이터 삭제가 지운다 · 저장 필드는 기존 스냅숏 그대로(제3자 최소화 — 이름 · 점수 · 날짜만).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — history.js 의 남겨 두기 로직(밀림 순서 · 상한 · 멱등 · 재저장 보존 · 쓰는 키 하나) · 카드 버튼 상태 3개(열기 전 / 남김 / 가득) ·
 *     호출부 두 곳(app.js · join.js)이 keepHistory · keepState 를 배선했는가(소스 구조) · 새 ko 키 정확히 2 + vi 패리티 [VI-TODO] 2.
 *   · ⛔안 본다 — 실브라우저 · CSS 렌더(비활성 모양 · 줄바꿈) · 포커스 · 접근성 트리 · vi 번역 · 실제 `clearAllLocal` 실행(이 함수가 부르는 `clearHistory` 를 직접 부른다) ·
 *     같은 기기 두 탭이 동시에 남겨 두는 경쟁(읽고 쓰는 두 단계라 마지막 쓰기가 이긴다).
 *   ★대역 DOM 시험이다 — 초록을 안전으로 읽지 마라. 화면은 RB 실브라우저 걷기로만 본다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, byClass, makeT } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const t = makeT(KO);

installFakeDom();
const H = await import('./history.js');
const EV = await import('./boardEvent.js');

const KEPT_TEXT = '남겨 뒀어요';
const FULL_TEXT = '더 남겨 둘 수 없어요';
const snap = (id, date = '2026-11-14') => ({ roomId: id, date, memberNicknames: ['A', 'B'], topPairs: [], closeFriends: false });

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
const uninstall = () => { delete globalThis.localStorage; H.clearHistory(); };
const ids = (list) => list.map((h) => h.roomId);

test('K1 ★남겨 두기 = 그 방 기록에 kept:true 하나 — 다른 필드는 바이트 동일 · 남기지 않은 기록엔 kept 키 자체가 없다', () => {
  installStorage();
  try {
    H.clearHistory();
    H.saveHistory(snap('a'));
    H.saveHistory(snap('b'));
    const before = JSON.stringify(H.getHistory('a'));
    assert.equal(H.keepHistory('a'), 'kept');
    const a = H.getHistory('a');
    assert.equal(a.kept, true);
    const { kept: _k, ...rest } = a;
    assert.equal(JSON.stringify(rest), before, '남겨 두기가 kept 밖의 필드를 바꿨다');
    assert.deepEqual(Object.keys(a), [...Object.keys(JSON.parse(before)), 'kept'], '이름 외 새 필드가 있다');
    assert.equal(Object.hasOwn(H.getHistory('b'), 'kept'), false, '남기지 않은 기록에 kept 키가 생겼다');
    assert.equal(H.keepState('a'), 'kept');
    assert.equal(H.keepState('b'), 'open');
  } finally { uninstall(); }
});

test('K2 ★밀림은 남겨 두지 않은 기록부터 — 가장 오래된 기록을 남겨 두면 25 번 더 저장해도 살아 있고 남기지 않은 것만 20 개로 밀린다', () => {
  installStorage();
  try {
    H.clearHistory();
    H.saveHistory(snap('old'));
    assert.equal(H.keepHistory('old'), 'kept');
    for (let i = 0; i < 25; i += 1) H.saveHistory(snap(`n${i}`));
    const list = H.listHistory();
    // 정의대로 다시 계산: 살아남는 것 = 남긴 1 + 남기지 않은 것 중 최신 20(n24 … n5)
    const want = ['n24', 'n23', 'n22', 'n21', 'n20', 'n19', 'n18', 'n17', 'n16', 'n15', 'n14', 'n13', 'n12', 'n11', 'n10', 'n9', 'n8', 'n7', 'n6', 'n5'];
    assert.deepEqual(ids(list.filter((h) => !h.kept)), want);
    assert.deepEqual(ids(list.filter((h) => h.kept)), ['old']);
    assert.equal(list.length, 21);
    // 순서(최신순) 보존: 남긴 old 는 가장 뒤
    assert.equal(list[list.length - 1].roomId, 'old');
  } finally { uninstall(); }
});

test('K3 ★남겨 둔 기록 상한 20 · 합 ≤ 40 — 21 번째는 거절(full) · 이미 남긴 것은 가득이어도 멱등 kept · 남기지 않은 것은 여전히 20 개까지', () => {
  installStorage();
  try {
    H.clearHistory();
    for (let i = 0; i < 20; i += 1) { H.saveHistory(snap(`k${i}`)); assert.equal(H.keepHistory(`k${i}`), 'kept', `k${i}`); }
    assert.equal(H.listHistory().filter((h) => h.kept).length, 20);
    H.saveHistory(snap('x'));
    assert.equal(H.keepState('x'), 'full', '21 번째가 가득으로 안 보인다');
    assert.equal(H.keepHistory('x'), 'full');
    assert.equal(Object.hasOwn(H.getHistory('x'), 'kept'), false, '가득인데 kept 가 달렸다');
    assert.equal(H.keepHistory('k3'), 'kept', '이미 남긴 것이 가득 때문에 거절됐다');
    assert.equal(H.keepState('k3'), 'kept');
    for (let i = 0; i < 30; i += 1) H.saveHistory(snap(`m${i}`));
    const list = H.listHistory();
    assert.equal(list.filter((h) => h.kept).length, 20, '남긴 기록이 밀렸다');
    assert.equal(list.filter((h) => !h.kept).length, 20, '남기지 않은 기록이 20 이 아니다');
    assert.equal(list.length, 40, '합이 40 이 아니다');
  } finally { uninstall(); }
});

test('K4 ★같은 방을 다시 저장해도(재오픈 · 「이 결과 저장」 재기록) 남김 표지가 산다 · 기록 없는 방은 none 이고 아무것도 안 쓴다', () => {
  const { writes } = installStorage();
  try {
    H.clearHistory();
    H.saveHistory(snap('a'));
    H.keepHistory('a');
    H.saveHistory({ ...snap('a', '2026-11-15'), resaved: true });
    assert.equal(H.getHistory('a').kept, true, '재저장이 남김 표지를 지웠다');
    assert.equal(H.getHistory('a').resaved, true);
    assert.equal(H.getHistory('a').date, '2026-11-14', 'a reopened meetup keeps its first day (c8d5c4f5)');
    writes.length = 0;
    assert.equal(H.keepHistory('nope'), 'none');
    assert.deepEqual(writes.filter((k) => !k.startsWith('__')), [], '없는 방에 무엇을 썼다');   // `__lumi_hprobe__` = 저장소 가용성 탐침(history.js safeStorage) — 데이터 쓰기 아님
  } finally { uninstall(); }
});

test('K5 ★쓰는 키 = lumi:history 하나 · 서버 요청 0 · 데이터 삭제(clearHistory)가 남겨 둔 기록도 지운다', () => {
  const { m, writes } = installStorage();
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...a) => { calls.push(a); return Promise.resolve({ ok: true }); };
  try {
    H.clearHistory();
    H.saveHistory(snap('a'));
    H.keepHistory('a');
    assert.deepEqual([...new Set(writes.filter((k) => !k.startsWith('__')))], ['lumi:history']);
    assert.equal(calls.length, 0);
    assert.ok(m.get('lumi:history').includes('"kept":true'), '대조군 실패 — 남김 표지가 저장소에 안 선다');
    H.clearHistory();
    assert.deepEqual([...m.keys()].filter((k) => k.startsWith('lumi:')), []);
    assert.deepEqual(H.listHistory(), []);
  } finally { globalThis.fetch = realFetch; uninstall(); }
});

test('K6 ★저장 필드는 기존 스냅숏 그대로 — 남긴 기록에 이름 · 점수 · 날짜 밖의 것(생일 · 원시 id)이 없다', () => {
  installStorage();
  try {
    H.clearHistory();
    const room = { id: 'rk', members: [{ id: 'm0', nickname: 'Quentin', birth: '1990-01-01' }, { id: 'm1', nickname: 'Rosalind', birth: '1991-02-02' }] };
    H.saveHistory(H.buildSnapshot(room, { pairScores: { 'm0-m1': 80 } }, { date: '2026-11-14', anonymousLabel: '익명' }));
    H.keepHistory('rk');
    const json = JSON.stringify(H.getHistory('rk'));
    for (const bad of ['1990', '1991', 'm0', 'm1']) assert.equal(json.includes(bad), false, `남긴 기록에 ${bad}`);
    assert.deepEqual(Object.keys(H.getHistory('rk')), ['roomId', 'date', 'memberNicknames', 'topPairs', 'closeFriends', 'kept']);
  } finally { uninstall(); }
});

/* ── 카드 버튼 ─────────────────────────────────────────────────────── */
const AGG = { shown: true, traitKey: 'wood', n: 4, total: 6, majority: true };   // EV5: 카드는 total(인원)도 읽는다(구성 줄)
const saveBtn = (card) => byClass(card, 'board-event__save')[0];

test('K7 ★버튼 상태 셋 — 열기 전 「이 결과 저장」 · 누르면 onSave 1번 → 「남겨 뒀어요」 + 비활성 · 가득이면 「더 남겨 둘 수 없어요」 + 비활성 · 두 완료 글자는 서로 다르다', () => {
  let n = 0;
  const open = EV.createEventCard(t, AGG, { keepState: 'open', onSave: () => { n += 1; return 'kept'; } });
  assert.equal(saveBtn(open)._text, '이 결과 저장');
  assert.equal(saveBtn(open).disabled, false);
  saveBtn(open).click(); saveBtn(open).click();
  assert.equal(n, 1);
  assert.equal(saveBtn(open)._text, KEPT_TEXT);
  assert.equal(saveBtn(open).disabled, true);

  const refused = EV.createEventCard(t, AGG, { keepState: 'open', onSave: () => 'full' });
  saveBtn(refused).click();
  assert.equal(saveBtn(refused)._text, FULL_TEXT);
  assert.equal(saveBtn(refused).disabled, true);

  const alreadyKept = EV.createEventCard(t, AGG, { keepState: 'kept', onSave: () => { n += 100; } });
  assert.equal(saveBtn(alreadyKept)._text, KEPT_TEXT);
  assert.equal(saveBtn(alreadyKept).disabled, true);
  saveBtn(alreadyKept).click();
  assert.equal(n, 1, '이미 남긴 판의 버튼이 다시 눌렸다');

  const full = EV.createEventCard(t, AGG, { keepState: 'full', onSave: () => { n += 100; } });
  assert.equal(saveBtn(full)._text, FULL_TEXT);
  assert.equal(saveBtn(full).disabled, true);
  assert.notEqual(KEPT_TEXT, FULL_TEXT);
  assert.equal(n, 1);

  // 반환이 없는 옛 호출부(onSave 가 undefined 를 돌려줌)는 남김으로 읽는다 — 가득만 명시적으로 `'full'`.
  const legacy = EV.createEventCard(t, AGG, { onSave: () => {} });
  saveBtn(legacy).click();
  assert.equal(saveBtn(legacy)._text, KEPT_TEXT);
});

test('K8 ★호출부 두 곳(app.js · join.js)이 onSave 에서 keepHistory 를 돌려주고 keepState 를 넘긴다 · boardView 가 keepState 를 카드로 전달한다', () => {
  for (const f of ['web/app.js', 'web/join.js']) {
    const src = read(f);
    const line = src.split('\n').find((l) => /flag\('boardEvent'\)\s*\?\s*\{\s*event:/.test(l));
    assert.ok(line, `${f}: boardEvent 호출부 줄을 못 찾았다`);
    assert.match(line, /return keepHistory\(latestRoom\.id\)/, `${f}: onSave 가 keepHistory 결과를 안 돌려준다`);
    assert.match(line, /keepState:\s*keepState\(latestRoom\.id\)/, `${f}: keepState 를 안 넘긴다`);
    assert.match(src, /import \{[^}]*\bkeepHistory\b[^}]*\bkeepState\b[^}]*\} from '\.\/history\.js'|import \{[^}]*\bkeepState\b[^}]*\bkeepHistory\b[^}]*\} from '\.\/history\.js'/, `${f}: history import 에 keepHistory · keepState 가 없다`);
  }
  assert.match(read('web/boardView.js'), /keepState:\s*labels\.event\.keepState/);
});

test('K9 ★새 ko 키 정확히 2 — board.event.kept · board.event.keepFull(감독 문구 0431 §3 ⓔ) · vi 패리티 [VI-TODO] 2', () => {
  assert.equal(KO.board.event.kept, KEPT_TEXT);
  assert.equal(KO.board.event.keepFull, FULL_TEXT);
  for (const k of ['kept', 'keepFull']) assert.ok(String(VI.board.event[k]).startsWith('[VI-TODO]'), `vi ${k}`);
  const src = read('web/boardEvent.js');
  assert.match(src, /'board\.event\.kept'/);
  assert.match(src, /'board\.event\.keepFull'/);
});
