import {beforeKennyCopy} from '../tools/measure/0548-kenny-copy.mjs'; // 0548 is reversed first
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * 옛 파티 보드 「Replay 홈 카드 14e(=22d) + 히스토리 목록 14i(=22i)」 잠금(0430 §4-3 행 7 · R6c · 0411 §4 행 6 · 0421 §3 ⓑ).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 플래그 boardReplay 등록(기본 false · KR · VN 설정 미기재) · 꺼짐 = 보드 DOM 직렬화 sha(OFF_SHA_HEAD) · 꺼짐 스냅샷 바이트(키 집합 5) ·
 *     호출부(app.js · join.js · 홈 · 사람 탭 머리 · 라우트)가 꺼짐이면 키를 아예 안 넣는다(소스 구조) · 새 ko 키 + vi 패리티 · 글자 = 반입본 22d · 22i 원문 ·
 *     「다음날」 판정(어제 날짜만 · 거절한 방 제외) · 카드 구성 · 「이 멤버 저장」 = **저장 필드 집합 {id, nickname, birth(빈값)} 정확히** ·
 *     저장이 새 요청 0(fetch 스파이) · 14i 영구 보존 = 로컬 `lumi:history` 한 키만 쓴다 · **데이터 삭제가 이 보존분도 지운다** · CSS(토큰만).
 *   · 진입 = 0421 §3 항 5 「진입 = ⓑ 사람 탭 머리 「지난 모임 ›」(탭 추가 0 · 늘 닿음 · 모임 0 이면 빈 상태)」 — 문서 줄로 못 박는다(R14).
 *   · ⛔안 본다 — 실브라우저 · CSS 렌더(폭 360/390 · 줄바꿈 · 타일 2열) · 포커스 · 모션(22d 에는 모션 규정이 없다 — 14b 박자를 이 면에 걸지 않았다) ·
 *     스크롤 · 접근성 트리 · vi 문구([VI-TODO]) · 컴프 색의 눈 비교(토큰 없는 값은 기존 토큰으로 대신 · 통 B 후보) ·
 *     실제 `clearAllLocal` 실행(app.js 는 DOM 이 필요해 못 부른다 — 그 함수가 `clearHistory`·`clearPeople` 을 early return 앞에서 부르는 소스 구조 + 두 함수를 직접 부른 결과만 본다).
 *   ★초록을 안전으로 읽지 마라 — 이 파일은 대역 DOM 이다. 화면은 웨이브 G 실렌더 캡처로만 본다.
 */
import {beforeW10BoardDOM,afterW10Copy,w10Rows} from '../tools/measure/0451-w10-copy.mjs';
import {afterW8Copy} from '../tools/measure/0451-w8-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  installFakeDom, byClass, walk, sha, offLabels, renderBoardOff, makeT, dumpAll,
} from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = beforeKennyCopy('i18n/ko.json', JSON.parse(read('i18n/ko.json')));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const t = makeT(KO);

installFakeDom();
const { flag, _resetFlags, _setFlagsForTest } = await import('./flags.js');
const H = await import('./history.js');
const P = await import('./savedPeople.js');
const R = await import('./boardReplay.js');

const OFF_SHA_HEAD = '2c7eb486742c8505bd5c37346e196ef1801524c1a7d1c84096aa669831de1a8f';

const WANT = {
  'board.replay.title': '어제 그 모임, 다시 볼까요?',
  'board.replay.meta': '{n}명 · 어젯밤 {hour}시쯤',
  'board.replay.metaCount': '{n}명',
  'board.replay.ask': '다음에도 이 사람들이랑 같이 볼래요? 저장해 두면 다음 모임을 바로 열 수 있어요.',
  'board.replay.later': '지금은 괜찮아요',
  'board.replay.save': '이 멤버 저장',
  'board.replay.entry': '지난 모임 ›',
  'board.replay.listHead': '지난 모임',
  'board.replay.rowMeta': '{date} · 함께노는 궁합 · {n}명',
  'board.replay.emptyTitle': '아직 다시 볼 모임이 없어요',
  'board.replay.emptyHint': '함께한 모임이 여기 하나씩 쌓여요',
  'board.replay.emptyStart': '모임 놀이 시작하기', // 12/21 plan §8: added after the 22i import
};
const flat = (o, p, out = {}) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? flat(v, `${p}.${k}`, out) : (out[`${p}.${k}`] = v)); return out; };

const NAMES = ['Quentin', 'Rosalind', 'Tobias', 'Ursula', 'Vivian'];
const room = () => ({
  id: 'r-replay-five',
  members: NAMES.map((nickname, i) => ({ id: `m${i}`, nickname, birth: `199${i}-0${i + 1}-1${i + 1}` })),
});
const boardOf = (agg) => ({ pairScores: { 'm0-m1': 88, 'm1-m2': 71 }, aggregate: agg });
const AGG_WOOD = { shown: true, traitKey: 'wood', n: 3, total: 5, code: 'ok', majority: true };   // FX-G: 합법 판(양쪽 ≥ 2 · 절반 이상 · 무리 하나) — 옛 {4,5} 는 엔진이 못 내는 판이었다
const TODAY = '2026-11-14';
const YESTERDAY = '2026-11-13';
/** 어제 밤 10시(로컬) 열린 시각. */
const openedAt = (iso, hour) => new Date(`${iso}T${String(hour).padStart(2, '0')}:07:00`).getTime();
const snapOf = (over = {}) => ({
  roomId: 'r1', date: YESTERDAY, memberNicknames: NAMES.slice(), topPairs: [], closeFriends: false,
  openedAt: openedAt(YESTERDAY, 22), agg: { traitKey: 'wood', n: 3, total: 5, majority: true }, ...over,
});
const only = (names, re) => { const hit = names.filter((n) => re.test(n)); assert.equal(hit.length, 1, `${re} 가 ${hit.length} 개`); return hit[0]; };
const textOf = (n) => walk(n).map((x) => x._text).join('|');

/** localStorage 대역 — 쓴 키를 센다(소스 키 가족 추적). */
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

/* ── 플래그 · 꺼짐 ───────────────────────────────────────────────────── */
test('R1 ★플래그 boardReplay — 기본 false · KR 켬(true) · VN 은 키 0', () => {
  _resetFlags();
  assert.equal(flag('boardReplay'), false);
  _setFlagsForTest({});
  assert.equal(flag('boardReplay'), false);
  /* ★G-open 가지(0436): kr 설정만 true · vn 은 키 0 · 코드 기본값은 false 그대로. */
  assert.equal(JSON.parse(read('locale/kr/config.json')).features.boardReplay, true, 'kr 설정에 boardReplay: true 가 없다');
  assert.equal(Object.hasOwn(JSON.parse(read('locale/vn/config.json')).features || {}, 'boardReplay'), false, 'vn 설정에 boardReplay 가 들어왔다');
  const src = read('web/flags.js');
  assert.match(src, /boardReplay:\s*false,/);
  assert.equal(/boardReplay:\s*true/.test(src), false);
  _resetFlags();
});

test('R2 ★꺼짐: 호출부는 플래그가 꺼지면 키를 아예 안 넣는다(소스 구조 — 스냅샷 · 홈 · 사람 탭 · 라우트)', () => {
  for (const f of ['web/app.js', 'web/join.js']) {
    const src = read(f);
    // 호출 둘(보드 열기 · 「이 결과 저장」 재기록)이 **각각** 플래그 아래 — 한 줄에 둘이 있어 첫 일치만 보면 한쪽 무게이트를 못 본다.
    const gated = src.match(/\.\.\.\(flag\('boardReplay'\)\s*\?\s*\{\s*replay:\s*true,\s*openedAt:\s*openedAtMs\s*\}\s*:\s*\{\}\)/g) || [];
    assert.equal(gated.length, 2, `${f}: 게이트된 replay 스프레드 ${gated.length}개(2 여야 한다)`);
    assert.equal((src.match(/replay:\s*true/g) || []).length, 2, `${f}: 게이트 밖 replay 키가 있다`);
  }
  const app = read('web/app.js');
  assert.match(app, /if \(flag\('boardReplay'\)\) placeReplayRow\(/, '홈 배치가 플래그로 안 가려진다');
  assert.equal(app.match(/if \(flag\('boardReplay'\)\) placeHistoryEntry\(/g).length, 2, '사람 탭 머리 배치(빈 상태 · 목록 상태 두 길)가 플래그로 안 가려진다');
  assert.match(app, /!seg\[1\]\s*&&\s*flag\('boardReplay'\)/, '목록 라우트가 플래그로 안 가려진다');
});

test('R3 ★꺼짐 = 보드 DOM 직렬화 sha = OFF_SHA_HEAD · 꺼짐 스냅샷 바이트 = 키 집합 5(openedAt · agg 0)', async () => {
  assert.ok(read('web/boardQueue.test.js').includes(`OFF_SHA_HEAD = '${OFF_SHA_HEAD}'`), 'boardQueue.test.js 의 sha 와 어긋났다');
  const off = await renderBoardOff(pathToFileURL(join(ROOT, 'web/boardView.js')).href, KO);
  assert.equal(await sha(beforeW10BoardDOM(off)), OFF_SHA_HEAD);
  const snap = H.buildSnapshot(room(), boardOf(AGG_WOOD), { date: TODAY, closeFriends: false, anonymousLabel: '익명' });
  assert.deepEqual(Object.keys(snap), ['roomId', 'date', 'memberNicknames', 'topPairs', 'closeFriends']);
  for (const r of [undefined, false, null, 0, 'true']) {
    const same = H.buildSnapshot(room(), boardOf(AGG_WOOD), { date: TODAY, closeFriends: false, anonymousLabel: '익명', replay: r });
    assert.equal(JSON.stringify(same), JSON.stringify(snap), `replay=${r} 이 꺼짐과 다르다`);
  }
});

/* ── 글자 ───────────────────────────────────────────────────────────── */
test('R4 ★글자 = 반입본 22d · 22i 원문 · 새 ko 키 11 · vi 패리티 [VI-TODO] 11 · board.replay 아래 더 없다', () => {
  assert.deepEqual(flat(KO.board.replay, 'board.replay'), Object.fromEntries(Object.entries(WANT).map(([key,value])=>[key,afterW8Copy('i18n/ko.json',key,value)])));
  const vi = flat(VI.board.replay, 'board.replay');
  // emptyStart came later: the old-copy layer behind VI drops it, so read it from the file itself.
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(WANT).filter((k) => k !== 'board.replay.emptyStart').sort());
  assert.ok(JSON.parse(read('i18n/vi.json')).board.replay.emptyStart);
  assert.equal(Object.values(vi).filter((v) => String(v).startsWith('[VI-TODO]')).length, 11);
  const c = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const d = c.slice(c.indexOf('id="22d"'), c.indexOf('id="22e"'));
  const i = c.slice(c.indexOf('id="22i"'), c.indexOf('</x-dc>'));
  for (const s of ['어제 그 모임, 다시 볼까요?', '5명 · 어젯밤 10시쯤', '다음에도 이 사람들이랑 같이 볼래요? 저장해 두면 다음 모임을 바로 열 수 있어요.', '지금은 괜찮아요', '이 멤버 저장']) {
    assert.ok(d.includes(s), `반입본 22d 에 없는 글 — ${s}`);
  }
  for (const s of ['지난 모임 ›', '지난 모임', '케미 보드 · 5명', '아직 다시 볼 모임이 없어요', '함께한 모임이 여기 하나씩 쌓여요']) {
    assert.ok(i.includes(s), `반입본 22i 에 없는 글 — ${s}`);
  }
  assert.equal(Object.keys(flat(KO.board.replay, 'board.replay')).length, 12);
});

/* ── 스냅샷 · 영구 보존 ──────────────────────────────────────────────── */
test('R5 ★켬 스냅샷 = 기본 키 5 + openedAt · agg 정확히 · agg 는 {traitKey, n} 뿐 · 생일 · 원시 id 0 · 집계 안 뜬 판 = agg 키 없음', () => {
  const on = H.buildSnapshot(room(), boardOf(AGG_WOOD), { date: TODAY, closeFriends: false, anonymousLabel: '익명', replay: true, openedAt: 1234 });
  assert.deepEqual(Object.keys(on), ['roomId', 'date', 'memberNicknames', 'topPairs', 'closeFriends', 'openedAt', 'agg']);
  assert.equal(on.openedAt, 1234);
  assert.deepEqual(on.agg, { traitKey: 'wood', n: 3, total: 5, majority: true });   // FX-G: 키 2 → 4(total · majority · 수 · 참/거짓뿐)
  const json = JSON.stringify(on);
  for (const bad of ['199', 'm0', 'm1', 'code', 'shown']) assert.equal(json.includes(bad), false, `스냅샷에 ${bad}`);
  const none = H.buildSnapshot(room(), boardOf({ shown: false, traitKey: '', n: 0, total: 5, code: 'x' }), { date: TODAY, replay: true, openedAt: 1 });
  assert.deepEqual(Object.keys(none), ['roomId', 'date', 'memberNicknames', 'topPairs', 'closeFriends', 'openedAt']);
});

test('R6 ★영구 보존 = 로컬 `lumi:history` 한 키뿐 · 서버 요청 0 · 같은 방 다시 열어도 「거절」 표지가 산다', () => {
  const { m, writes } = installStorage();
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...a) => { calls.push(a); return Promise.resolve({ ok: true }); };
  try {
    H.clearHistory();
    const a = H.buildSnapshot(room(), boardOf(AGG_WOOD), { date: YESTERDAY, anonymousLabel: '익명', replay: true, openedAt: openedAt(YESTERDAY, 22) });
    H.saveHistory(a);
    H.markReplayDismissed(a.roomId);
    H.saveHistory(H.buildSnapshot(room(), boardOf(AGG_WOOD), { date: YESTERDAY, anonymousLabel: '익명', replay: true, openedAt: openedAt(YESTERDAY, 23) }));
    const got = H.getHistory(a.roomId);
    assert.equal(got.replayDismissed, true, '같은 방 재저장이 거절 표지를 지웠다');
    assert.equal(got.openedAt, openedAt(YESTERDAY, 23));
    const keys = [...new Set(writes.filter((k) => !k.startsWith('__')))];
    assert.deepEqual(keys, ['lumi:history']);
    assert.equal(calls.length, 0, '보존이 서버 요청을 냈다');
    assert.ok(m.has('lumi:history'));
  } finally {
    globalThis.fetch = realFetch;
    uninstallStorage();
    H.clearHistory();
  }
});

test('R7 ★데이터 삭제가 이 보존분도 지운다 — 삭제가 부르는 clearHistory · clearPeople 뒤 `lumi:*` 0(openedAt · agg · 거절 표지 · 저장한 사람) · 소스: early return 앞에서 부른다', () => {
  const { m } = installStorage();
  try {
    const s = H.buildSnapshot(room(), boardOf(AGG_WOOD), { date: YESTERDAY, anonymousLabel: '익명', replay: true, openedAt: openedAt(YESTERDAY, 22) });
    H.saveHistory(s);
    H.markReplayDismissed(s.roomId);
    R.saveReplayMembers(snapOf(), { anonLabel: '익명', selfName: '', t });
    assert.ok(m.has('lumi:history') && m.has('lumi:people'), '대조군 실패 — 보존분이 저장소에 안 선다');
    assert.ok(m.get('lumi:history').includes('openedAt') && m.get('lumi:history').includes('replayDismissed'));
    H.clearHistory();
    P.clearPeople();
    assert.deepEqual([...m.keys()].filter((k) => k.startsWith('lumi:')), []);
    assert.deepEqual(H.listHistory(), []);
    assert.deepEqual(P.listPeople(), []);
  } finally {
    uninstallStorage();
  }
  const app = read('web/app.js');
  const from = app.indexOf('function clearAllLocal()');
  // ★FX-C(G-2): 주석 안의 `clearHistory();` 는 「부른다」가 아니라 「말한다」다 — 주석을 벗기고 센다(boardSeal S9 와 같은 방식).
  const body = app.slice(from, app.indexOf('\n}', app.indexOf('sessionStorage', from))).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const hi = body.indexOf('clearHistory()');
  const pi = body.indexOf('clearPeople()');
  const early = body.indexOf('if (!store) return;');
  assert.ok(from > 0 && hi > 0 && pi > 0 && early > hi && early > pi, 'clearAllLocal 이 보존분 삭제를 early return 앞에서 안 부른다');
});

/* ── 다음날 판정 ─────────────────────────────────────────────────────── */
test('R8 ★「다음날」 = 어제 날짜 · 열린 시각이 있는 기록 · 거절 안 한 것 중 최신 — 그 밖은 null', () => {
  const list = [
    snapOf({ roomId: 'today', date: TODAY }),
    snapOf({ roomId: 'y-new', date: YESTERDAY, openedAt: openedAt(YESTERDAY, 23) }),
    snapOf({ roomId: 'y-old', date: YESTERDAY, openedAt: openedAt(YESTERDAY, 20) }),
    snapOf({ roomId: 'two', date: '2026-11-12' }),
  ];
  assert.equal(R.replayCandidate(list, TODAY).roomId, 'y-new');
  assert.equal(R.replayCandidate(list.filter((s) => s.roomId !== 'y-new'), TODAY).roomId, 'y-old');
  assert.equal(R.replayCandidate([snapOf({ replayDismissed: true })], TODAY), null);
  assert.equal(R.replayCandidate([snapOf({ openedAt: undefined })], TODAY), null, '열린 시각이 없는 옛 기록에 카드가 섰다');
  assert.equal(R.replayCandidate([snapOf({ date: TODAY })], TODAY), null);
  assert.equal(R.replayCandidate([snapOf({ date: '2026-11-12' })], TODAY), null);
  assert.equal(R.replayCandidate([], TODAY), null);
  assert.equal(R.replayCandidate(undefined, TODAY), null);
  assert.equal(R.replayCandidate([snapOf({ date: '2026-02-28' })], '2026-03-01').roomId, 'r1', '월 경계');
});

/* ── 14e 카드 ───────────────────────────────────────────────────────── */
test('R9 ★카드: 글자 = 22d · 인원 · 열린 시각 · 하이라이트 최대 2장(모임 성향 · 이번 모임 구성) · 저장 제안은 본문 자연문 · 이름 0', () => {
  const card = R.createReplayCard(t, snapOf(), {});
  assert.equal(card.className, 'board-replay');
  assert.equal(byClass(card, 'board-replay__title')[0]._text, '어제 그 모임, 다시 볼까요?');
  assert.equal(byClass(card, 'board-replay__meta')[0]._text, '5명 · 어젯밤 10시쯤');
  const tiles = byClass(card, 'board-replay__tile');
  assert.equal(tiles.length, 2);
  assert.equal(byClass(tiles[0], 'board-replay__tile-label')[0]._text, '모임 성향');
  assert.equal(byClass(tiles[0], 'board-replay__tile-text')[0]._text, '비슷한 사람이 많이 모였어요');
  assert.equal(byClass(tiles[1], 'board-replay__tile-label')[0]._text, '이번 모임 구성');
  assert.equal(byClass(tiles[1], 'board-replay__tile-text')[0]._text, '5명 중 3명이에요');
  assert.equal(byClass(card, 'board-replay__ask')[0]._text, '다음에도 이 사람들이랑 같이 볼래요? 저장해 두면 다음 모임을 바로 열 수 있어요.');
  assert.equal(byClass(card, 'board-replay__later')[0]._text, '지금은 괜찮아요');
  assert.equal(byClass(card, 'board-replay__save')[0]._text, '이 멤버 저장');
  assert.equal(byClass(card, 'board-replay__banner').length, 0, '저장 제안이 별도 배너다');
  const text = textOf(card);
  for (const name of NAMES) assert.equal(text.includes(name), false, `카드에 이름 ${name}`);
  // ★FX-C(G-1): 글자만 보면 aria-label · data-* · title · id 로 새는 이름을 못 본다 — 노드 전체 덤프(속성 · dataset · 직접 프로퍼티)에서 찾는다.
  const dump = dumpAll(card);
  for (const name of NAMES) assert.equal(dump.includes(name), false, `카드 노드 덤프(속성 포함)에 이름 ${name}`);
  assert.ok(dumpAll(Object.assign(document.createElement('div'), { title: NAMES[0] })).includes(NAMES[0]), '대조군 실패 — 덤프가 직접 대입 프로퍼티를 못 본다');
  // 대조군: 이름을 못 본다면 이 시험이 공허하다 — 목록 모듈은 이름을 쓰지 않아도 같은 스냅샷 안에 이름이 실제로 있다.
  assert.ok(snapOf().memberNicknames.some((n) => NAMES.includes(n)));
});

test('R10 ★카드 분기: 밤이 아니면 「{n}명」 뿐(어젯밤을 지어내지 않는다) · 집계 없음 = 하이라이트 0 · 원소 다섯 모두 타일 2(EV5) · 인원보다 큰 n = 구성 타일 0 · 12시간제', () => {
  const day = R.createReplayCard(t, snapOf({ openedAt: openedAt(YESTERDAY, 11) }), {});
  assert.equal(byClass(day, 'board-replay__meta')[0]._text, '5명');
  const nine = R.createReplayCard(t, snapOf({ openedAt: openedAt(YESTERDAY, 21) }), {});
  assert.equal(byClass(nine, 'board-replay__meta')[0]._text, '5명 · 어젯밤 9시쯤');
  const none = R.createReplayCard(t, snapOf({ agg: undefined }), {});
  assert.equal(byClass(none, 'board-replay__tile').length, 0);
  const fire = R.createReplayCard(t, snapOf({ agg: { traitKey: 'fire', n: 3, total: 5, majority: true } }), {});
  assert.equal(byClass(fire, 'board-replay__tile').length, 2, 'EV5: 원소 다섯 모두 구성 타일이 선다');
  assert.equal(byClass(R.createReplayCard(t, snapOf({ agg: { traitKey: 'fire', n: 9, total: 5, majority: true } }), {}), 'board-replay__tile').length, 1, '인원(5)보다 큰 n 에 구성 타일이 섰다');
  assert.equal(byClass(R.createReplayCard(t, snapOf({ agg: { traitKey: 'fire', n: 3 } }), {}), 'board-replay__tile').length, 1, 'FX-G: 옛 기록(total · majority 없음)에 구성 타일이 섰다(total 을 닉네임 수에서 추측하지 않는다)');
  assert.equal(byClass(R.createReplayCard(t, snapOf({ agg: { traitKey: 'wood', n: 99 } }), {}), 'board-replay__tile').length, 0, '범위 밖 n 에 타일이 섰다(터지지도 않아야 한다)');
});

test('R11 ★버튼: 「지금은 괜찮아요」 = onLater · 「이 멤버 저장」 = onSave 정확히 1번 후 비활성 · 두 버튼 같은 폭 클래스(flex 1 · 거절도 동급)', () => {
  let later = 0; let saved = 0;
  const card = R.createReplayCard(t, snapOf(), { onLater: () => { later += 1; }, onSave: () => { saved += 1; } });
  const b = byClass(card, 'board-replay__save')[0];
  b.click(); b.click();
  assert.equal(saved, 1);
  assert.equal(b.disabled, true);
  byClass(card, 'board-replay__later')[0].click();
  assert.equal(later, 1);
  for (const cls of ['board-replay__later', 'board-replay__save']) assert.ok(String(byClass(card, cls)[0].className).includes('tap'), `${cls} 에 터치 클래스`);
});

/* ── 이 멤버 저장 · 필드 목록 잠금 ───────────────────────────────────── */
test('R12 ★「이 멤버 저장」 = 저장 필드 집합 정확히 {id, nickname, birth(빈값)} — 이름 외 0 · 서버 요청 0 · 익명 · 나 · 이미 저장한 사람 건너뜀 · 멱등', () => {
  const { m } = installStorage();
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...a) => { calls.push(a); return Promise.resolve({ ok: true }); };
  try {
    P.clearPeople();
    P.savePerson({ nickname: 'Rosalind', birth: '1991-02-12' });    // 이미 저장한 사람(생일 있음)
    calls.length = 0;
    const before = P.listPeople().length;
    const snap = snapOf({ memberNicknames: ['Quentin', 'Rosalind', 'Tobias', '익명', '익명 2', 'Me', 'Quentin'] });
    const out = R.saveReplayMembers(snap, { anonLabel: '익명', selfName: 'Me', t });
    assert.deepEqual(out.saved.slice().sort(), ['Quentin', 'Tobias']);
    const added = P.listPeople().slice(before);
    assert.equal(added.length, 2);
    for (const p of added) {
      assert.deepEqual(Object.keys(p).sort(), ['birth', 'id', 'nickname'], `저장 필드 집합이 어긋났다 — ${JSON.stringify(p)}`);
      assert.equal(p.birth, '', '생일이 들어갔다');
    }
    assert.equal(calls.length, 0, '저장이 서버 요청을 냈다');
    const raw = m.get('lumi:people');
    for (const bad of ['tags', 'relation', 'birthHour', 'm0', 'm1', '1990', 'openedAt', 'roomId']) assert.equal(raw.includes(bad), false, `저장분에 ${bad}`);
    const again = R.saveReplayMembers(snap, { anonLabel: '익명', selfName: 'Me', t });
    assert.deepEqual(again.saved, [], '이미 저장한 이름을 또 저장했다');
    assert.equal(P.listPeople().length, before + 2);
  } finally {
    globalThis.fetch = realFetch;
    uninstallStorage();
    P.clearPeople();
  }
  const sp = read('web/savedPeople.js');
  assert.match(sp, /opts\.local\s*!==\s*true|opts\.local/, 'savePerson 에 로컬 전용 갈래가 없다');
});

test('R13 ★기존 savePerson 호출(local 없음)은 서버 동기를 그대로 부른다 — 로컬 전용 갈래가 기본 동작을 안 바꿨다(대조군)', () => {
  installStorage();
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (...a) => { calls.push(a); return Promise.resolve({ ok: true }); };
  try {
    P.clearPeople();
    P.savePerson({ nickname: 'Ctrl', birth: '1990-01-01' });
    assert.equal(calls.length, 1, '기본 저장이 서버 동기를 안 부른다(대조군 실패 — 위 R12 의 0 이 공허하다)');
    calls.length = 0;
    P.savePerson({ nickname: 'Local', birth: '' }, { local: true });
    assert.equal(calls.length, 0);
  } finally {
    globalThis.fetch = realFetch;
    uninstallStorage();
    P.clearPeople();
  }
});

/* ── 14i 목록 ───────────────────────────────────────────────────────── */
test('R14 ★목록: 행 = 그날 대표 문장(집계 제목 · 없으면 「{n}명 모임」) + 「{날짜} · 케미 보드 · {n}명」 · 행 전체가 링크(href = 상세) · 이름 0 · 빈 상태 글자 = 22i', () => {
  const list = [snapOf({ roomId: 'a/b', date: '2026-08-01' }), snapOf({ roomId: 'c', date: '2026-07-26', agg: undefined, memberNicknames: ['A', 'B', 'C', 'D'] })];
  const view = R.createReplayList(t, list, { dateLabel: (d) => `D(${d})` });
  const rows = byClass(view, 'board-replay-row');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].tag, 'a');
  assert.equal(rows[0].getAttribute('href'), `#/history/${encodeURIComponent('a/b')}`);
  // 0432 RB-9 개정: 14d 가 섰던 판(나무 + n≥2)의 행 제목 = 22f Event 제목 · 안 선 판은 집계 제목(web/boardFixedSurface.test.js RB9 가 값 전수를 본다).
  assert.equal(byClass(rows[0], 'board-replay-row__title')[0]._text, t('board.event.title.wood'));
  assert.equal(byClass(rows[0], 'board-replay-row__meta')[0]._text, 'D(2026-08-01) · 함께노는 궁합 · 5명');
  assert.equal(byClass(rows[1], 'board-replay-row__title')[0]._text, '4명 모임');
  assert.equal(byClass(rows[1], 'board-replay-row__meta')[0]._text, 'D(2026-07-26) · 함께노는 궁합 · 4명');
  assert.equal(byClass(view, 'board-replay-list__head')[0]._text, '지난 모임');
  const text = textOf(view);
  for (const name of NAMES) assert.equal(text.includes(name), false, `목록에 이름 ${name}`);
  for (const name of NAMES) assert.equal(dumpAll(view).includes(name), false, `목록 노드 덤프(속성 포함)에 이름 ${name}`);
  const empty = R.createReplayList(t, [], { dateLabel: (d) => d });
  assert.equal(byClass(empty, 'board-replay-row').length, 0);
  assert.equal(byClass(empty, 'board-replay-empty__title')[0]._text, '아직 다시 볼 모임이 없어요');
  const start = byClass(empty, 'btn')[0];
  assert.equal(start._text, t('board.replay.emptyStart'));
  assert.equal(start.getAttribute('href'), '#/party');
  assert.equal(byClass(empty, 'board-replay-empty__hint')[0]._text, afterW8Copy('i18n/ko.json','board.replay.emptyHint','함께한 모임이 여기 하나씩 쌓여요'));
});

/* ── 진입 · 배치 ────────────────────────────────────────────────────── */
test('R15 ★진입 = 사람 탭 머리 「지난 모임 ›」(0421 §3 항 5 · ⓑ) — 문서 줄로 못 박고, ⓐ(홈 카드 아래 「모두 보기 ›」)는 만들지 않는다', () => {
  const doc = readFileSync(join(ROOT, '.Lumi_doc/supervisor', only(readdirSync(join(ROOT, '.Lumi_doc/supervisor')), /^0421-order-/)), 'utf8');
  assert.ok(/진입 = ⓑ 사람 탭 머리 「지난 모임 ›」/.test(doc), '0421 문면이 바뀌었다 — 진입 처분을 다시 읽어라');
  assert.ok(/ⓐ 는 Replay 카드가 있는 날만 → \*\*채택 안 함\.\*\*/.test(doc));
  const app = read('web/app.js');
  assert.equal(/모두 보기|entryA/.test(app + read('web/boardReplay.js')), false, 'ⓐ 진입을 만들었다');
  assert.match(app, /createHistoryEntry\(t\)/, '사람 탭 머리 배선이 없다');
  assert.match(read('web/boardReplay.js'), /setAttribute\('href', '#\/history'\)/, '진입 링크가 목록 라우트로 안 간다');
});
test('R16 ★홈 배치 · 사람 탭 머리 배치 도우미 — 모임 궁합 바로 아래(본문 묶음 둘째 자식) · 「+」 왼쪽 같은 줄 묶음 · 노드가 없으면 아무 일 없음', () => {
  const inserted = [];
  const body = { insertBefore: (n, ref) => inserted.push([n, ref]), children: ['HERO', 'SECOND'] };
  const container = { firstElementChild: { children: [{}, body] } };
  const node = { nodeType: 1, style: {} };
  assert.equal(R.placeReplayRow(container, node), true);
  assert.deepEqual(inserted, [[node, 'SECOND']]);
  assert.equal(R.placeReplayRow(container, null), false);
  assert.equal(R.placeReplayRow({ firstElementChild: null }, node), false);
  assert.equal(inserted.length, 1);
  // 사람 탭
  const kids = [];
  const parent = { insertBefore: (n) => kids.push(n) };
  const add = { parentNode: parent, __add: true };
  const wrap = { children: [], append(...ns) { this.children.push(...ns); }, className: '' };
  const link = { __link: true };
  assert.equal(R.placeHistoryEntry(add, link, () => wrap), true);
  assert.deepEqual(wrap.children, [link, add]);
  assert.deepEqual(kids, [wrap]);
  assert.equal(R.placeHistoryEntry(null, link, () => wrap), false);
});

/* ── 엔진 · 보드 불변 ───────────────────────────────────────────────── */
test('R17 ★엔진 · 보드 손 0 — 모듈이 engine/ · 시드 · fetch · Math.random 을 안 건드린다 · 카드 렌더가 스냅샷을 안 바꾼다', () => {
  const src = read('web/boardReplay.js');
  for (const bad of [/['"]\.\.\/engine\//, /Math\.random/, /\bfetch\s*\(/, /hashSeed|generateBoard/]) assert.equal(bad.test(src), false, `모듈이 ${bad} 를 건드린다`);
  const s = snapOf();
  const before = JSON.stringify(s);
  R.createReplayCard(t, s, {});
  R.createReplayList(t, [s], { dateLabel: (d) => d });
  assert.equal(JSON.stringify(s), before);
});

/* ── CSS ────────────────────────────────────────────────────────────── */
test('R18 ★CSS(R6c 표지 블록) — 토큰만 · hex 0 · 새 토큰 정의 0 · 모션 0(22d 규정 없음) · 터치 ≥48', () => {
  const css = read('public/assets/base.css');
  const a = css.indexOf('/* R6c 리플레이 시작 */');
  const b = css.indexOf('/* R6c 리플레이 끝 */');
  assert.ok(a >= 0 && b > a, '표지 블록이 없다');
  const block = css.slice(a, b);
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(block), false, 'hex 가 있다');
  assert.equal(/--[\w-]+\s*:/.test(block), false, '새 토큰을 정의했다');
  assert.equal(/\b(animation|transition|@keyframes)\b/.test(block), false, '모션을 새로 들였다(14b 박자 재사용도 이 면엔 규정이 없다)');
  for (const v of new Set([...block.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))) {
    assert.ok(read('public/assets/tokens.css').includes(`${v}:`), `정의 없는 변수 ${v}`);
  }
  for (const sel of ['.board-replay__later', '.board-replay__save', '.board-replay-row', '.board-replay-entry']) {
    const rule = new RegExp(`${sel.replace(/\./g, '\\.')}[^{]*\\{[^}]*min-height:\\s*48px`).exec(block);
    assert.ok(rule, `${sel} 에 min-height 48 이 없다`);
  }
});
