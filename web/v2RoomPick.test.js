import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy as afterW2Copy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
import { afterW6Copy } from '../tools/measure/0451-w6-copy.mjs';
const afterCoupleCopy = (key, value) => afterW6Copy(key, afterW2Copy(key, value));
/**
 * 두 사람 방 「카드를 골랐다」 한 비트 — 클라 잠금(12-M · 설계 R3v2-design §6-3 CL1~CL13 · 장 09 §2-f 0428 정정).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — phase 표(revealPhase) · 「혼자 먼저 열기」 자리(canOpenAlone) · 공개 문(createRevealGate)의 요청 · 폴러 수명 · 3·2·1 시작 ·
 *     저장소 쓰기 0 · pick 몸 키 · 결정론 무접촉 · i18n 키 수 · 분석 호출 0 · 걸음 ② 화면 배선(소스 구조).
 *     값은 설계 정의로 다시 계산한다(구현을 베끼지 않는다).
 *   · ⛔안 본다 — 실제 브라우저 두 기기 · 진짜 room.php(12-S) · 화면 글자의 시각 배치(캡처 하네스 몫) · 실 시계의 어긋남 ms
 *     (CL8 은 폴링 틱 수로 잰다) · 숨은 탭 · reduced-motion 실 매체 질의.
 *   ★초록을 안전으로 읽지 마라 — 이 파일은 DOM 이 없다. 화면(걸음 ② 뒷면 · 숫자 · 크로스페이드)은 브라우저 실렌더로만 본다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { createBody, joinBody, pickBody, pickRoom } from './roomClient.js';
import * as R from './screens/v2-room.js';
import { createRevealGate, resetRevealMemory, COUNTDOWN_FROM, COUNTDOWN_STEP_MS, REVEAL_POLL_MS, PICK_RETRY_MAX } from './screens/v2-room-reveal.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { pickTwo } from './screens/v2-couple-steps.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const J = (x) => JSON.stringify(x);
const D = '2026-11-14';

/* ── 방 · 대역 ────────────────────────────────────────────────── */
const mem = (id, birth, picked) => ({ id, nickname: null, birth, hour: null, cal: null, ...(picked === undefined ? {} : { picked }) });
const roomOf = (me, them, extra = {}) => ({ id: 'r1', kind: 'pair', hostId: 'h', day: D, members: [mem('h', '1990-05-17', me), mem('g', '1993-02-14', them)], ...extra });

/** 가짜 서버 + 대역 묶음 — 요청 기록 · 폴러 시작/멈춤 수 · 타이머 큐. */
function rig({ me = false, them = false, enabled = true, room, meId = 'h', pickImpl, fetchImpl } = {}) {
  const log = { picks: [], gets: 0, started: 0, stopped: 0, goneCalls: 0, net: [], lost: [] };
  const server = { h: me, g: them };
  const members = () => [{ id: 'h', picked: server.h }, { id: 'g', picked: server.g }];
  let pollFn = null;
  let pollOpts = null;
  const timers = [];
  const gate = createRevealGate({
    roomId: 'r1', meId, enabled,
    room: room || roomOf(me, them),
    pick: pickImpl || (async (body) => { log.picks.push(body); server[body.memberId] = true; return { roomId: 'r1', members: members() }; }),
    fetchRoom: fetchImpl || (async () => { log.gets += 1; return { id: 'r1', kind: 'pair', members: members() }; }),
    poll: (fn, opts) => {
      log.started += 1; pollFn = fn; pollOpts = opts;
      return { stop: () => { log.stopped += 1; pollFn = null; } };
    },
    onGone: () => { log.goneCalls += 1; },
    onNet: (n) => log.net.push(n),
    onPickLost: (lost) => log.lost.push(lost),
    timer: {
      set: (f, ms) => { timers.push({ f, ms, live: true }); return timers.length; },
      clear: (id) => { if (timers[id - 1]) timers[id - 1].live = false; },
    },
  });
  /** 폴링 한 틱 — 폴러가 fn 을 부르고 onUpdate 로 결과를 넘기는 것을 흉내. */
  const tick = async () => { assert.ok(pollFn, '폴러가 안 돈다'); const r = await pollFn(); pollOpts.onUpdate(r); };
  const runTimers = () => { const due = timers.filter((t) => t.live); for (const t of due) { t.live = false; t.f(); } };   // 지금 걸린 것만(그 사이 새로 걸리는 것은 다음 호출)
  return { gate, log, server, tick, timers, runTimers, opts: () => pollOpts };
}

/* ── CL1 · CL11 플래그 꺼짐 · 파티 ─────────────────────────────── */
test('CL1 플래그 꺼짐 — 공개 문은 늘 unknown · pick 요청 0 · 대기 폴러 0 (내가 골랐고 상대는 아직이어도)', async () => {
  resetRevealMemory();
  const r = rig({ me: true, them: false, enabled: false });
  assert.equal(r.gate.phase(), 'unknown');
  assert.equal(await r.gate.markPicked(), 'unknown');
  assert.equal(r.log.picks.length, 0);
  assert.equal(r.log.started, 0);
  assert.equal(r.gate.openAlone(), false, '꺼짐에서 혼자 열기가 문을 열었다');
  // 배선은 플래그 한 곳 뒤 — 화면 코드가 꺼짐에서 공개 문을 짓지 않는다(소스 구조)
  const view = read('web/screens/v2-room-view.js');
  assert.match(view, /flag\('v2PairReveal'\) === true/, '플래그 켜짐 조건이 roomStepsView 에 없다');
  assert.match(view, /reveal:\s*gate/, '공개 문이 걸음 면에 room.reveal 로 가지 않는다');
  // 걸음 면은 room.reveal 이 없으면 옛 길 그대로 — 가드가 구조에 있다
  const steps = read('web/screens/v2-couple-steps.js');
  assert.match(steps, /room && room\.reveal/);
});

test('CL1b 몸 키 — create · join · pick 몸이 전부 ROOM_BODY_KEYS 안 · 꺼진 길의 create · join 몸은 앞 판과 키가 같다', () => {
  const pair = createBody({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '', kind: 'pair', hour: 7, cal: null, day: D });
  const join = joinBody({ roomId: 'r', birth: '1990-05-17', pair: true, hour: null, cal: null });
  assert.equal(J(Object.keys(pair)), J(['country', 'locale', 'birth', 'nickname', 'kind', 'hour', 'cal', 'day']), 'pair create 몸 키가 앞 판과 다르다');
  assert.equal(J(Object.keys(join)), J(['code', 'roomId', 'birth', 'nickname', 'hour', 'cal']), 'pair join 몸 키가 앞 판과 다르다');
  for (const k of Object.keys(pickBody({ roomId: 'r', memberId: 'm' }))) assert.ok(R.ROOM_BODY_KEYS.includes(k), `pick 몸 키 ${k}`);
  // memberId 는 pick 몸에만 — create · join 몸에는 없다(꺼진 판 · 파티 방 = memberId 0)
  for (const body of [pair, join, createBody({ kind: 'party', birth: '1990-05-17' }), joinBody({ roomId: 'r', birth: '1990-05-17' })]) assert.ok(!('memberId' in body), 'memberId 가 pick 밖 몸에 실렸다');
});

test('CL2 pick 몸 = {roomId, memberId} 정확히 · memberId = 이 기기의 나(호스트 hostId · 게스트 join id) · picked 값 0', async () => {
  resetRevealMemory();
  assert.equal(J(Object.keys(pickBody({ roomId: 'r', memberId: 'm', picked: true, extra: 1 }))), J(['roomId', 'memberId']));
  for (const meId of ['h', 'g']) {
    const r = rig({ me: false, them: false, meId });
    await r.gate.markPicked();
    assert.equal(r.log.picks.length, 1);
    assert.equal(J(Object.keys(r.log.picks[0]).sort()), J(['memberId', 'roomId']));
    assert.equal(r.log.picks[0].memberId, meId, '상대 id 를 보냈다');
    resetRevealMemory();
  }
  // roomClient.pickRoom 이 실제로 보내는 요청(fetch 대역) — POST · 쿼리에 id 0
  const seen = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => { seen.push({ url: String(url), init }); return { status: 200, json: async () => ({ roomId: 'r', members: [] }) }; };
  try { await pickRoom({ roomId: 'r1', memberId: 'g' }); } finally { globalThis.fetch = realFetch; }
  assert.equal(seen.length, 1);
  assert.match(seen[0].url, /action=pick/);
  assert.ok(!/memberId|roomId/.test(new URL(seen[0].url, 'http://x').search), '쿼리에 id 가 실렸다(접근 로그)');
  assert.equal(seen[0].init.method, 'POST');
  assert.equal(J(Object.keys(JSON.parse(seen[0].init.body))), J(['roomId', 'memberId']));
});

/* ── CL3 결정론 ─────────────────────────────────────────────── */
test('CL3 ★결정론 — 비트 네 조합 × 쌍 표본: roomInputs · judgePair 트레이스 · 쌍 덱 · 두 장 바이트 같음 (대조: 비트를 id 에 꽂은 사본은 운다)', () => {
  const births = ['1990-05-17', '1985-12-24', '2000-01-01', '1978-03-09', '1995-08-30', '1963-11-21', '2004-02-29', '1988-07-07'];
  let pairs = 0;
  for (let i = 0; i < births.length; i += 1) {
    for (let j = 0; j < births.length; j += 1) {
      if (i === j) continue;
      const base = { id: 'r', kind: 'pair', hostId: 'h', day: D };
      const make = (a, b) => ({ ...base, members: [{ id: 'h', nickname: null, birth: births[i], hour: null, cal: null, picked: a }, { id: 'g', nickname: null, birth: births[j], hour: null, cal: null, picked: b }] });
      const ref = make(false, false);
      const refIn = R.roomInputs(ref, 'h');
      const refTrace = J(judgePair(refIn.me, refIn.them, D));
      const refDeck = pairDeckId(`p:${refIn.me.birth}`, `p:${refIn.them.birth}`);
      const refTwo = J(pickTwo(refIn.me.birth, refIn.them.birth, D));
      for (const [a, b] of [[false, true], [true, false], [true, true]]) {
        const room = make(a, b);
        const inn = R.roomInputs(room, 'h');
        assert.equal(J(inn.me), J(refIn.me), `★비트가 me 입력을 바꿨다 ${a}${b}`);
        assert.equal(J(inn.them), J(refIn.them), `★비트가 them 입력을 바꿨다 ${a}${b}`);
        assert.equal(J(judgePair(inn.me, inn.them, D)), refTrace, `★비트가 judgePair 트레이스를 바꿨다 ${a}${b}`);
        assert.equal(pairDeckId(`p:${inn.me.birth}`, `p:${inn.them.birth}`), refDeck);
        assert.equal(J(pickTwo(inn.me.birth, inn.them.birth, D)), refTwo, '★비트가 쌍 덱 두 장을 바꿨다');
      }
      pairs += 1;
    }
  }
  assert.equal(pairs, 56, '쌍 표본 수');
  // 대조(울릴 것을 먼저) — picked 를 사람 id 에 꽂는 사본은 같은 비교가 빨개진다
  const mutant = (room, meId) => {
    const x = R.roomInputs(room, meId);
    const me = room.members.find((m) => m.id === meId);
    return { ...x, me: { ...x.me, id: `${x.me.id || ''}${me.picked}` } };
  };
  const mk = (a) => ({ id: 'r', kind: 'pair', hostId: 'h', day: D, members: [{ id: 'h', nickname: null, birth: births[0], hour: null, cal: null, picked: a }, { id: 'g', nickname: null, birth: births[1], hour: null, cal: null, picked: false }] });
  assert.notEqual(J(mutant(mk(true), 'h').me), J(mutant(mk(false), 'h').me), '대조군이 안 운다 — 이 비교는 잣대가 아니다');
});

/* ── CL4 저장 0 ─────────────────────────────────────────────── */
test('CL4 상대 비트 무저장 — 흐름 전체에서 localStorage · sessionStorage 쓰기 0', async () => {
  resetRevealMemory();
  const writes = [];
  const fake = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { writes.push([k, v]); m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() }; };
  const hadL = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const hadS = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: fake(), configurable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: fake(), configurable: true });
  try {
    const r = rig({ me: false, them: true });
    await r.gate.markPicked();        // both
    assert.equal(r.gate.phase(), 'both');
    r.gate.startCountdown({ onTick() {}, onDone() {} });
    r.runTimers(); r.runTimers(); r.runTimers(); r.runTimers();
    resetRevealMemory();               // 위 흐름이 문을 열었다 — 다음 방은 닫힌 채 시작한다
    const w = rig({ me: false, them: false });
    await w.gate.markPicked();        // waiting
    await w.tick();
    w.gate.dispose();
  } finally {
    if (hadL) Object.defineProperty(globalThis, 'localStorage', hadL); else delete globalThis.localStorage;
    if (hadS) Object.defineProperty(globalThis, 'sessionStorage', hadS); else delete globalThis.sessionStorage;
  }
  assert.deepEqual(writes, [], '저장소에 쓴 것이 있다: ' + J(writes));
  // 소스에도 저장소 손이 없다
  const src = read('web/screens/v2-room-reveal.js') + read('web/screens/v2-room-reveal-view.js');
  assert.ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(src.replace(/\/\/[^\n]*/g, '')), '공개 문 소스에 저장소 손이 있다');
});

/* ── CL5 phase 표 · CL6 혼자 열기 ───────────────────────────── */
test('CL5 revealPhase 표 — 키 부재 · 구성원 1 · 파티 · 2×2 = 정의대로', () => {
  const t = (me, them) => R.revealPhase(roomOf(me, them), 'h');
  assert.equal(t(false, false), 'notYet');
  assert.equal(t(false, true), 'notYet', '상대만 true 여도 내 공개의 조건이 아니다(notYet)');
  assert.equal(t(true, false), 'waiting');
  assert.equal(t(true, true), 'both');
  // 나 = 게스트일 때도 id 로만 가린다
  assert.equal(R.revealPhase(roomOf(true, false), 'g'), 'notYet');
  assert.equal(R.revealPhase(roomOf(false, true), 'g'), 'waiting');
  // 키 부재 · 한쪽 부재 · 비불리언 → unknown (부재를 false 로 읽지 않는다)
  assert.equal(R.revealPhase(roomOf(undefined, undefined), 'h'), 'unknown');
  assert.equal(R.revealPhase(roomOf(true, undefined), 'h'), 'unknown');
  assert.equal(R.revealPhase(roomOf(undefined, true), 'h'), 'unknown');
  assert.equal(R.revealPhase(roomOf(1, 0), 'h'), 'unknown');
  assert.equal(R.revealPhase(roomOf('true', false), 'h'), 'unknown');
  // 구성원 1 · 0 · 3 / 파티 / 빈 값
  assert.equal(R.revealPhase({ kind: 'pair', members: [mem('h', '1990-05-17', true)] }, 'h'), 'unknown');
  assert.equal(R.revealPhase({ kind: 'pair', members: [] }, 'h'), 'unknown');
  assert.equal(R.revealPhase({ kind: 'pair', members: [mem('h', 'a', true), mem('g', 'b', true), mem('x', 'c', true)] }, 'h'), 'unknown');
  assert.equal(R.revealPhase(roomOf(true, true, { kind: 'party' }), 'h'), 'unknown');
  assert.equal(R.revealPhase(null, 'h'), 'unknown');
  assert.equal(R.revealPhase(roomOf(true, true), 'nobody'), 'unknown');
});

test('CL6 ★canOpenAlone(phase) === (phase === waiting) — 24b 에만 버튼 · 24c(3·2·1) · 24e(unknown) · notYet 에 0', () => {
  for (const p of ['unknown', 'notYet', 'waiting', 'both']) {
    assert.equal(R.canOpenAlone(p), p === 'waiting', `canOpenAlone(${p})`);
  }
  assert.equal(R.canOpenAlone('waiting'), true, '「waiting 에서 false」 사본은 여기서 빨강');
  assert.equal(R.canOpenAlone('both'), false, '「both 에서 true」 사본은 여기서 빨강');
  for (const junk of [undefined, null, '', 'opened', 'x', 0, true]) assert.equal(R.canOpenAlone(junk), false);
});

test('CL6b 공개 문의 혼자 열기 — waiting 에서만 열리고 폴러를 끈다 · both · unknown · notYet 에서는 문이 안 열린다', async () => {
  resetRevealMemory();
  for (const [me, them, want] of [[false, false, 'notYet'], [true, true, 'both'], [false, true, 'notYet']]) {
    const r = rig({ me, them });
    assert.equal(r.gate.phase(), want);
    assert.equal(r.gate.openAlone(), false, `${want} 에서 혼자 열기가 열렸다`);
    assert.equal(r.gate.isOpen(), false);
    resetRevealMemory();
  }
  const u = rig({ room: { kind: 'pair', hostId: 'h', members: [{ id: 'h' }, { id: 'g' }] } });
  assert.equal(u.gate.openAlone(), false);
  const w = rig({ me: true, them: false });
  assert.equal(w.gate.phase(), 'waiting');
  w.gate.markPicked();
  assert.equal(w.gate.openAlone(), true);
  assert.equal(w.gate.isOpen(), true);
  assert.equal(w.gate.isPolling(), false, '혼자 열기 뒤 폴러가 안 꺼졌다');
  assert.equal(w.gate.openAlone(), false, '두 번 열지 않는다');
});

/* ── CL7 폴러 수명 ─────────────────────────────────────────── */
test('CL7 대기 폴러 수명 — waiting 에서만 시작 · both · 혼자 열기 · 이탈 · 사라짐 · unknown 각각에서 정확히 stop 1 · 잔여 0', async () => {
  resetRevealMemory();
  // notYet 에서는 시작 0
  const n = rig({ me: false, them: false });
  assert.equal(n.log.started, 0);
  // 내가 고르면 waiting → 시작 1
  await n.gate.markPicked();
  assert.equal(n.gate.phase(), 'waiting');
  assert.equal(n.log.started, 1);
  assert.equal(n.opts().intervalMs, REVEAL_POLL_MS);
  assert.equal(n.opts().immediate, false, '시작 즉시 한 번 더 읽지 않는다');
  // ① both
  n.server.g = true; await n.tick();
  assert.equal(n.gate.phase(), 'both');
  assert.equal(n.log.stopped, 1); assert.equal(n.gate.isPolling(), false);
  resetRevealMemory();
  // ② 혼자 열기
  const a = rig({ me: false, them: false }); await a.gate.markPicked();
  a.gate.openAlone(); assert.equal(a.log.stopped, 1);
  resetRevealMemory();
  // ③ 이탈
  const b = rig({ me: false, them: false }); await b.gate.markPicked();
  b.gate.dispose(); assert.equal(b.log.stopped, 1); assert.equal(b.gate.isPolling(), false);
  b.gate.dispose(); assert.equal(b.log.stopped, 1, '두 번째 dispose 가 stop 을 또 불렀다');
  resetRevealMemory();
  // ④ 404 · ⑤ 410
  for (const error of ['room_not_found', 'room_expired']) {
    const g = rig({ me: false, them: false, fetchImpl: async () => ({ error }) });
    await g.gate.markPicked();
    await g.tick();
    assert.equal(g.log.stopped, 1, `${error} 에서 stop 이 1 이 아니다`);
    assert.equal(g.log.goneCalls, 1, `${error} 에서 사라짐 화면으로 안 갔다`);
    resetRevealMemory();
  }
  // ⑥ unknown 으로 떨어짐(응답에서 비트가 사라졌다)
  const u = rig({ me: false, them: false, fetchImpl: async () => ({ id: 'r1', kind: 'pair', members: [{ id: 'h' }, { id: 'g' }] }) });
  await u.gate.markPicked(); await u.tick();
  assert.equal(u.gate.phase(), 'unknown'); assert.equal(u.log.stopped, 1);
  resetRevealMemory();
  // 타이머 잔여 0 — 카운트다운 중 dispose
  const c = rig({ me: false, them: true }); await c.gate.markPicked();
  c.gate.startCountdown({ onTick() {}, onDone() { throw new Error('이탈 뒤 열렸다'); } });
  c.gate.dispose();
  c.runTimers();
  assert.equal(c.timers.filter((t) => t.live).length, 0);
});

/* ── CL8 순서 · 틱 ────────────────────────────────────────── */
test('CL8 ★4-1b 순서 둘 — 나중 쪽은 자기 pick 응답에서 both(추가 get 0) · 먼저 쪽은 대기 폴링 틱 1 회 안에 both', async () => {
  resetRevealMemory();
  for (const [first, second] of [['h', 'g'], ['g', 'h']]) {
    const shared = { h: false, g: false };
    const mk = (meId) => {
      const log = { gets: 0 };
      let pollFn = null; let opts = null;
      const gate = createRevealGate({
        roomId: 'r1', meId, enabled: true, room: roomOf(false, false),
        pick: async (b) => { shared[b.memberId] = true; return { roomId: 'r1', members: [{ id: 'h', picked: shared.h }, { id: 'g', picked: shared.g }] }; },
        fetchRoom: async () => { log.gets += 1; return { id: 'r1', kind: 'pair', members: [{ id: 'h', picked: shared.h }, { id: 'g', picked: shared.g }] }; },
        poll: (fn, o) => { pollFn = fn; opts = o; return { stop() { pollFn = null; } }; },
      });
      return { gate, log, tick: async () => { const r = await pollFn(); opts.onUpdate(r); } };
    };
    const A = mk(first); const B = mk(second);
    await A.gate.markPicked();
    assert.equal(A.gate.phase(), 'waiting');
    await B.gate.markPicked();
    assert.equal(B.gate.phase(), 'both', '나중 쪽이 자기 pick 응답에서 both 가 아니다');
    assert.equal(B.log.gets, 0, '나중 쪽이 get 을 한 번 더 기다렸다');
    await A.tick();                       // 틱 1 회
    assert.equal(A.gate.phase(), 'both', '먼저 쪽이 틱 1 회 안에 both 가 아니다');
    assert.equal(A.log.gets, 1);
    resetRevealMemory();
  }
});

test('CL8b 3 · 2 · 1 — both 에서만 시작 · 한 번만 · 3 → 2 → 1 → 열림 (이 기기 타이머 · 서버 0) · 시계 무관', async () => {
  resetRevealMemory();
  const w = rig({ me: false, them: false }); await w.gate.markPicked();
  assert.equal(w.gate.startCountdown({ onTick() {}, onDone() {} }), false, 'waiting 에서 숫자가 돌았다');
  resetRevealMemory();
  const r = rig({ me: false, them: true }); await r.gate.markPicked();
  const ticks = []; let done = 0;
  assert.equal(r.gate.startCountdown({ onTick: (n) => ticks.push(n), onDone: () => { done += 1; } }), true);
  assert.equal(r.gate.startCountdown({ onTick() {}, onDone() {} }), false, '두 번 시작했다');
  assert.deepEqual(ticks, [3]);
  assert.equal(r.timers.at(-1).ms, COUNTDOWN_STEP_MS);
  r.runTimers(); assert.deepEqual(ticks, [3, 2]);
  r.runTimers(); assert.deepEqual(ticks, [3, 2, 1]);
  assert.equal(done, 0, '1 에서 바로 열렸다');
  r.runTimers();
  assert.equal(done, 1); assert.equal(r.gate.isOpen(), true);
  assert.equal(COUNTDOWN_FROM, 3);
  assert.equal(r.log.gets, 0, '숫자 도는 동안 서버 왕복이 있다');
  // 열린 뒤에는 뒤늦은 상대 비트 변화로 화면이 안 바뀐다 — 문이 열린 채다(24f)
  assert.equal(r.gate.startCountdown({ onTick() {}, onDone() {} }), false);
});

/* ── CL9 사라짐 · 망 ──────────────────────────────────────── */
test('CL9 waiting + get 404 → 사라짐 · 망 실패 3 회 → 배너 신호 + 혼자 열기 유지 · 성공이 배너를 걷는다', async () => {
  resetRevealMemory();
  const r = rig({ me: false, them: false }); await r.gate.markPicked();
  r.opts().onError(new Error('x'), 1); r.opts().onError(new Error('x'), 2); r.opts().onError(new Error('x'), 3);
  assert.deepEqual(r.log.net, [1, 2, 3]);
  assert.equal(r.gate.phase(), 'waiting', '망 실패가 phase 를 바꿨다');
  assert.equal(R.canOpenAlone(r.gate.phase()), true, '망 실패 중 혼자 열기가 사라졌다');
  await r.tick();
  assert.equal(r.log.net.at(-1), 0, '성공 응답이 배너를 안 걷는다');
  assert.equal(r.gate.openAlone(), true);
  resetRevealMemory();
  const g = rig({ me: false, them: false, fetchImpl: async () => ({ error: 'room_not_found' }) });
  await g.gate.markPicked(); await g.tick();
  assert.equal(g.log.goneCalls, 1);
  assert.equal(g.gate.isPolling(), false, '404 를 대기 유지로 삼았다');
  // pick 응답이 410 이어도 같은 길
  resetRevealMemory();
  let gone = 0;
  const p = createRevealGate({ roomId: 'r1', meId: 'h', enabled: true, room: roomOf(false, false), pick: async () => ({ error: 'room_expired' }), fetchRoom: async () => ({}), poll: () => ({ stop() {} }), onGone: () => { gone += 1; } });
  await p.markPicked();
  assert.equal(gone, 1);
});

/* ── CL10 옛 서버 ──────────────────────────────────────────── */
test('CL10 옛 서버 — picked 키 부재면 unknown · pick 요청 0 · 폴러 0 · pick 400 이면 unknown 으로 떨어져 기다림 0', async () => {
  resetRevealMemory();
  const old = rig({ room: { id: 'r1', kind: 'pair', hostId: 'h', day: D, members: [{ id: 'h', birth: '1990-05-17' }, { id: 'g', birth: '1993-02-14' }] } });
  assert.equal(old.gate.phase(), 'unknown');
  assert.equal(await old.gate.markPicked(), 'unknown');
  assert.equal(old.log.picks.length, 0, '키 부재 서버에 pick 을 보냈다');
  assert.equal(old.log.started, 0);
  // 칸은 있는데 액션이 없는 서버(배포 순서 사고) — pick 400 unknown_action → unknown
  resetRevealMemory();
  let calls = 0;
  const half = rig({ pickImpl: async () => { calls += 1; return { error: 'unknown_action' }; } });
  assert.equal(await half.gate.markPicked(), 'unknown');
  assert.equal(calls, 1);
  assert.equal(half.log.started, 0, '400 뒤에 대기 폴러가 섰다');
  // 망 실패(pick 던짐)도 기다림 없이 unknown
  resetRevealMemory();
  const net = rig({ pickImpl: async () => { throw new Error('network_error'); } });
  assert.equal(await net.gate.markPicked(), 'unknown');
});

test('CL10b 잃어버린 「골랐다」 — 망 실패 뒤 다시 보내 상대 화면에 닿는다 · 횟수 상한 · 이탈하면 그만', async () => {
  resetRevealMemory();
  let calls = 0;
  const r = rig({ pickImpl: async () => { calls += 1; if (calls === 1) throw new Error('network_error'); return { roomId: 'r1' }; } });
  assert.equal(await r.gate.markPicked(), 'unknown');   // 보낸 쪽은 기다리지 않는다
  r.runTimers();
  await new Promise((done) => setImmediate(done));
  assert.equal(calls, 2, '다시 보내지 않았다 — 상대가 계속 기다린다');
  r.runTimers();
  assert.equal(calls, 2, '성공 뒤에도 또 보냈다');

  resetRevealMemory();
  let fails = 0;
  const dead = rig({ pickImpl: async () => { fails += 1; throw new Error('network_error'); } });
  await dead.gate.markPicked();
  for (let n = 0; n < 10; n += 1) { dead.runTimers(); await new Promise((done) => setImmediate(done)); }
  assert.equal(fails, 1 + PICK_RETRY_MAX);

  resetRevealMemory();
  let gone = 0;
  const left = rig({ pickImpl: async () => { gone += 1; throw new Error('network_error'); } });
  await left.gate.markPicked();
  left.gate.dispose();
  left.runTimers();
  assert.equal(gone, 1, '이탈 뒤에도 보냈다');
});

test('CL11 파티 방 — 켜짐에서도 공개 문 unknown · pick 0 · 파티 create · join 몸 키 앞 판 그대로', async () => {
  resetRevealMemory();
  const party = rig({ room: { id: 'r1', kind: 'party', hostId: 'h', members: [mem('h', '1990-05-17', true), mem('g', '1993-02-14', false)] } });
  assert.equal(party.gate.phase(), 'unknown');
  await party.gate.markPicked();
  assert.equal(party.log.picks.length, 0);
  assert.equal(J(Object.keys(createBody({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: 'a', kind: 'party' }))), J(['country', 'locale', 'birth', 'nickname', 'kind']));
  assert.equal(J(Object.keys(joinBody({ roomId: 'r', birth: '1990-05-17', nickname: 'a' }))), J(['code', 'roomId', 'birth', 'nickname']));
  // 파티 보드 · join 화면은 이 비트를 모른다(소스 구조 — 여분 키에 반응하는 곳 0)
  for (const f of ['web/join.js', 'web/boardView.js']) {
    assert.ok(!/\.picked\b|revealPhase|createRevealGate|pickRoom/.test(read(f)), `${f} 이 picked 를 읽는다`);
  }
});

/* ── CL12 분석 0 ──────────────────────────────────────────── */
test('CL12 GA4 — 공개 문 · 화면 소스에 분석 호출 0 · 분석 이벤트 목록에 pick · reveal 0', () => {
  for (const f of ['web/screens/v2-room-reveal.js', 'web/screens/v2-room-reveal-view.js']) {
    const src = read(f).replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!/analytics|track\(|gtag|dataLayer|logEvent/.test(src), `${f} 에 분석 손이 있다`);
  }
  /* 분석 이벤트 이름(따옴표 글자) 중 pick 류는 0 · reveal 류는 이미 있던 fortune_reveal(오늘 운세 보기) 하나뿐 — 새로 늘지 않았다. */
  const names = [...read('web/analytics.js').replace(/\/\/[^\n]*/g, '').matchAll(/'([a-z][a-z0-9_]*)'/g)].map((m) => m[1]);
  assert.deepEqual(names.filter((n) => /pick/.test(n)), [], '분석 이벤트 이름에 pick 이 있다');
  assert.deepEqual([...new Set(names.filter((n) => /reveal/.test(n)))], ['fortune_reveal'], '분석 이벤트 이름의 reveal 이 늘었다');
});

/* ── CL13 i18n ────────────────────────────────────────────── */
test('CL13 i18n — v2room 새 키 3 (revealWait · revealBoth · revealSolo) · ko = vi 키 · vi 는 [VI-TODO] · 글자 = 컴프 24b · 24c 그대로', () => {
  const NEW = ['revealWait', 'revealBoth', 'revealSolo'];
  assert.equal(Object.keys(KO.v2room).length, 20, 'ko v2room 키 수(17 + 3)');
  assert.equal(Object.keys(VI.v2room).length, 20, 'vi v2room 키 수(17 + 3)');
  assert.equal(J(Object.keys(KO.v2room).sort()), J(Object.keys(VI.v2room).sort()));
  for (const k of NEW) {
    assert.ok(typeof KO.v2room[k] === 'string' && KO.v2room[k].length > 0, `ko ${k}`);
    assert.equal(VI.v2room[k], `[VI-TODO] ${beforeCoupleCopy('i18n/ko.json', KO).v2room[k]}`, `vi ${k}`);
  }
  // 컴프 RC34-X 의 글자와 글자 그대로(주석이 아니라 본문 상태 줄 · 버튼)
  const comp = read('_comp-import/incoming/RC34-X-pair-reveal.dc.html');
  assert.ok(comp.includes('{상대 이름}님이 고르면 같이 열어요') && KO.v2room.revealWait === afterCoupleCopy('v2room.revealWait', '{name}님이 고르면 같이 열어요'));
  assert.ok(comp.includes('{상대 이름}님도 골랐어요') && KO.v2room.revealBoth === afterCoupleCopy('v2room.revealBoth', '{name}님도 골랐어요'));
  assert.ok(comp.includes('>혼자 먼저 열기<') && KO.v2room.revealSolo === afterCoupleCopy('v2room.revealSolo', '혼자 먼저 열기'));
});

test('CL14 ★플래그 — 코드 기본 false · kr 설정 true(2026-11-23 로컬 커밋 · push 는 K4 뒤) · vn 설정 true', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const flagsSrc = readFileSync(join(root, 'web/flags.js'), 'utf8');
  assert.match(flagsSrc, /v2PairReveal:\s*false,/, '코드 기본이 false 가 아니다');
  const kr = JSON.parse(readFileSync(join(root, 'locale/kr/config.json'), 'utf8'));
  assert.equal(kr.features.v2PairReveal, true, 'kr 설정이 true 가 아니다');
  const vn = JSON.parse(readFileSync(join(root, 'locale/vn/config.json'), 'utf8'));
  assert.equal(vn.features?.v2PairReveal, true, 'vn 설정이 true 가 아니다'); // Kenny 2027-01-01
});

test('CL10c db_error 로 답한 pick 도 다시 보낸다(재전송 답이 db_error 여도 · 횟수 상한) · unknown_action 은 안 보낸다', async () => {
  const flush = () => new Promise((done) => setImmediate(done));
  const drain = async (r) => { for (let n = 0; n < 10; n += 1) { r.runTimers(); await flush(); } };
  const count = async (answers) => {
    resetRevealMemory();
    let calls = 0;
    const r = rig({ pickImpl: async () => { calls += 1; return answers[calls - 1] || answers[answers.length - 1]; } });
    assert.equal(await r.gate.markPicked(), 'unknown');
    await drain(r);
    return calls;
  };
  assert.equal(await count([{ error: 'db_error' }, { error: 'db_error' }, { roomId: 'r1' }]), 3);
  assert.equal(await count([{ error: 'db_error' }]), 1 + PICK_RETRY_MAX);
  assert.equal(await count([{ error: 'unknown_action' }]), 1);
});

test('CL10d 다시 보내기까지 다 실패하면 알린다 · 누르면 다시 보낸다 · 닿으면 걷는다 · 그새 사라진 방은 사라짐', async () => {
  const flush = () => new Promise((done) => setImmediate(done));
  const drain = async (r) => { for (let n = 0; n < 10; n += 1) { r.runTimers(); await flush(); } };
  resetRevealMemory();
  let calls = 0;
  let answer = { error: 'db_error' };
  const r = rig({ pickImpl: async () => { calls += 1; return answer; } });
  await r.gate.markPicked();
  await drain(r);
  assert.deepEqual(r.log.lost, [true], '다 실패했는데 알리지 않았다');
  r.gate.resendPick();
  await flush();
  assert.equal(calls, 2 + PICK_RETRY_MAX);
  assert.deepEqual(r.log.lost, [true, false, true], '누른 뒤 또 실패했는데 다시 알리지 않았다');
  answer = { roomId: 'r1' };
  r.gate.resendPick();
  await flush();
  assert.deepEqual(r.log.lost, [true, false, true, false]);
  r.gate.resendPick();
  await flush();
  assert.equal(calls, 3 + PICK_RETRY_MAX, '닿은 뒤에도 또 보냈다');

  resetRevealMemory();
  let n = 0;
  const gone = rig({ pickImpl: async () => { n += 1; if (n === 1) throw new Error('network_error'); return { error: 'room_expired' }; } });
  await gone.gate.markPicked();
  await drain(gone);
  assert.equal(gone.log.goneCalls, 1, '다시 보낼 때 방이 없다는 답을 삼켰다');
});
