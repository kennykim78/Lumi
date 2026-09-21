/**
 * `web/actionStore.js` 잠금 — ★**첫 선택 고정**과 ★**ⓑ 는 아무것도 안 만든다**(10장 §1~§3 · `0280` §1-ⓐ).
 *
 * ⚠️★**안 보는 것**: 진짜 브라우저의 `localStorage`(가짜 저장소로 돈다) · 화면.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeToday } from '../engine/judge.js';
import {
  readAction, setPicksOnce, setScene, actionKey, sweep, FACES, KEY_PREFIX, _resetMemory,
} from './actionStore.js';

function fakeStorage() {
  const map = new Map();
  return {
    map,
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}
function withStorage(store, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = store;
  _resetMemory();
  try { return fn(); } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetMemory();
  }
}

test('A1 key shape is exactly lumi:action:<face>:<date> (10 §3)', () => {
  assert.equal(actionKey('today', '2026-09-21'), 'lumi:action:today:2026-09-21');
  assert.equal(KEY_PREFIX, 'lumi:action');
  assert.throws(() => actionKey('nope', '2026-09-21'), /unknown face/);
  assert.throws(() => actionKey('today', '20260921'), /YYYY-MM-DD/);
  for (const f of FACES) assert.ok(actionKey(f, '2026-09-21').startsWith(`${KEY_PREFIX}:`));
});

test('A2 ★★first choice is fixed — a second picks does not overwrite (10 §2)', () => {
  withStorage(fakeStorage(), () => {
    const first = setPicksOnce('today', '2026-09-21', { now: 3 });
    assert.equal(first.kept, false);
    assert.deepEqual(first.picks, { now: 3 });
    /* ★두 번째는 **문을 못 넘는다** — 있던 것을 돌려준다(「고른 것이 오늘의 사실」). */
    const second = setPicksOnce('today', '2026-09-21', { now: 7 });
    assert.equal(second.kept, true, '★두 번째 선택이 덮어썼다 — 다시 뽑기가 생겼다');
    assert.deepEqual(second.picks, { now: 3 });
    assert.deepEqual(readAction('today', '2026-09-21').picks, { now: 3 });
  });
});

test('A3 ★a new day is a new seat — yesterday cards do not open today (10 §2)', () => {
  withStorage(fakeStorage(), () => {
    setPicksOnce('today', '2026-09-21', { now: 3 });
    assert.equal(readAction('today', '2026-09-22').picks, null, '★어제 카드가 오늘 자리에 남았다');
    const next = setPicksOnce('today', '2026-09-22', { now: 9 });
    assert.equal(next.kept, false);
    assert.deepEqual(next.picks, { now: 9 });
  });
});

test('A4 ★★ⓑ makes nothing — wiping action state leaves the trace byte-identical (10 §1)', () => {
  /* ★이 모듈의 존재 이유가 **정확성이 아니라 장면 복원**임을 잠근다.
     ⛔액션 상태가 트레이스를 바꾸면 그건 렌즈가 아니라 판단이다(제5조-c 위반). */
  const input = { birth: '1990-05-17', hour: 9, when: '2026-09-21' };
  const before = JSON.stringify(judgeToday(input, {}));
  withStorage(fakeStorage(), () => {
    setScene('today', '2026-09-21', { tool: { rolled: true }, progress: { step: 2 } });
    const withState = JSON.stringify(judgeToday(input, {}));
    assert.equal(withState, before, '★액션 상태가 트레이스를 바꿨다 — ⓑ 가 사실을 만들고 있다');
  });
  const after = JSON.stringify(judgeToday(input, {}));
  assert.equal(after, before, '★상태를 지운 뒤 트레이스가 달라졌다');
});

test('A5 ⓑⓒ is a scene and may be overwritten — but picks cannot ride along', () => {
  withStorage(fakeStorage(), () => {
    setScene('today', '2026-09-21', { progress: { step: 1 } });
    const s = setScene('today', '2026-09-21', { progress: { step: 2 } });
    assert.deepEqual(s.progress, { step: 2 }, '★장면이 안 덮인다 — ⓑⓒ 는 사실이 아니다');
    assert.throws(() => setScene('today', '2026-09-21', { picks: { now: 1 } }),
      /setPicksOnce/, '★picks 가 장면 경로로 들어왔다 — 첫 선택 고정이 뚫린다');
  });
});

test('A6 ★sweep drops older days only — never the future, never other modules', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    store.map.set(actionKey('today', '2026-09-19'), '{"picks":{"now":1}}');
    store.map.set(actionKey('couple', '2026-09-20'), '{"picks":{"now":1}}');
    store.map.set(actionKey('today', '2026-09-21'), '{"picks":{"now":1}}');
    store.map.set(actionKey('work', '2026-09-22'), '{"picks":{"now":1}}');
    store.map.set('lumi:plan:today:2026-09-19', 'untouched');
    assert.equal(sweep('2026-09-21'), 2);
    assert.equal(store.map.has(actionKey('today', '2026-09-21')), true, '★오늘을 지웠다');
    assert.equal(store.map.has(actionKey('work', '2026-09-22')), true, '★앞날을 지웠다');
    assert.equal(store.map.get('lumi:plan:today:2026-09-19'), 'untouched', '★남의 키를 건드렸다');
  });
});

test('A7 broken or blocked storage degrades without throwing', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    store.map.set(actionKey('today', '2026-09-21'), 'not json');
    assert.equal(readAction('today', '2026-09-21').picks, null, '★깨진 값을 고쳐 썼다');
  });
  const blocked = { get length() { return 0; }, key() { return null; },
    getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); } };
  withStorage(blocked, () => {
    const a = setPicksOnce('today', '2026-09-21', { now: 3 });
    assert.equal(a.kept, false);
    assert.deepEqual(readAction('today', '2026-09-21').picks, { now: 3 }, '★차단 시 폴백이 안 산다');
  });
});
