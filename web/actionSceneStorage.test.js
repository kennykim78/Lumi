/** 0450 3: 같은 장면의 재저장 0 · 변경/도장/폴백 계약 잠금.
 * RC41 adds selection:null to scenes without partial card choices; other fields stay locked. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { setScene, setPicksOnce, readAction, actionKey, _resetMemory } from './actionStore.js';
import { stampOf, STAMP_FIELD } from './selfStamp.js';

const DAY = '2026-11-27';
const KEY = actionKey('today', DAY);
const A = stampOf({ birth: '1990-05-17', hour: 10 });
const B = stampOf({ birth: '1985-03-02', hour: 14 });
const PATCH = { progress: { step: 4 } };

function withStorage(blocked, fn) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const map = new Map(), writes = [];
  const store = {
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(key) { if (blocked) throw new Error('blocked'); return map.get(key) ?? null; },
    setItem(key, value) {
      if (blocked) throw new Error('blocked');
      writes.push(key); map.set(key, String(value));
    },
    removeItem(key) { if (blocked) throw new Error('blocked'); map.delete(key); },
  };
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true });
  _resetMemory();
  try { fn({ map, writes }); } finally {
    _resetMemory();
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
}

test('0450 A1 second identical patch writes no lumi:action record and returns the same state', () => {
  withStorage(false, ({ writes }) => {
    const first = setScene('today', DAY, PATCH, null, A);
    assert.equal(writes.filter(key => key.startsWith('lumi:action:')).length, 1);
    writes.length = 0;
    const second = setScene('today', DAY, { progress: { step: 4 } }, null, A);
    assert.deepEqual(second, first);
    assert.deepEqual(writes.filter(key => key.startsWith('lumi:action:')), []);
  });
});

test('0450 A2 changed values write; self changes invalidate old picks and persist the new stamp', () => {
  withStorage(false, ({ map, writes }) => {
    setPicksOnce('today', DAY, { now: 3 }, null, A);
    setScene('today', DAY, PATCH, null, A);
    writes.length = 0;
    const changed = setScene('today', DAY, { progress: { step: 3 } }, null, A);
    assert.deepEqual(changed, { picks: { now: 3 }, tool: null, progress: { step: 3 }, selection: null });
    assert.deepEqual(writes.filter(key => key.startsWith('lumi:action:')), [KEY]);
    writes.length = 0;
    const other = setScene('today', DAY, { progress: { step: 3 } }, null, B);
    assert.deepEqual(other, { picks: null, tool: null, progress: { step: 3 }, selection: null });
    assert.equal(JSON.parse(map.get(KEY))[STAMP_FIELD], B);
    assert.deepEqual(writes.filter(key => key.startsWith('lumi:action:')), [KEY]);
  });
});

test('0450 A4 a throwing comparison read does not stop the changed scene from being saved', () => {
  withStorage(false, ({ map }) => {
    setScene('today', DAY, { progress: { step: 1 } }, null, A);
    const real = globalThis.localStorage.getItem;
    let reads = 0;
    // 1번째 = readAction, 2번째 = 같은 장면 비교 읽기.
    globalThis.localStorage.getItem = (key) => {
      if (key === KEY && (reads += 1) === 2) throw new Error('flaky');
      return real(key);
    };
    setScene('today', DAY, { progress: { step: 2 } }, null, A);
    assert.deepEqual(JSON.parse(map.get(KEY)).progress, { step: 2 });
  });
});

test('0450 A3 blocked storage keeps the memory scene through identical patches and self changes', () => {
  withStorage(true, () => {
    setPicksOnce('today', DAY, { now: 3 }, null, A);
    const first = setScene('today', DAY, PATCH, null, A);
    assert.deepEqual(first, { picks: { now: 3 }, tool: null, progress: { step: 4 }, selection: null });
    assert.deepEqual(setScene('today', DAY, PATCH, null, A), first);
    assert.deepEqual(setScene('today', DAY, { tool: { rolled: true } }, null, A), { ...first, tool: { rolled: true } });
    assert.deepEqual(readAction('today', DAY, null, A).progress, PATCH.progress);
    assert.deepEqual(setScene('today', DAY, PATCH, null, B), { picks: null, tool: null, progress: { step: 4 }, selection: null });
  });
});
