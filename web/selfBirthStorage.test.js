/** 0450 1·2: 생일 읽기는 쓰기 0 · 저장 실패한 최신 값만 저장값보다 우선한다. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { getSelfBirth, getSoloUser, clearSelfMemory } from './identity.js';

const KEY = 'lumi:selfBirth';
const OLD = '1985-03-02';
const NEW = '1990-05-17';

function storage({ full = false, failBirth = false, blockedRead = false } = {}) {
  const map = new Map([[KEY, OLD], ['lumi:anonId', '0450-fixed']]);
  const writes = [];
  return {
    map, writes,
    getItem(key) {
      if (blockedRead) throw new Error('blocked');
      return map.get(key) ?? null;
    },
    setItem(key, value) {
      writes.push(['setItem', key]);
      if (full || (failBirth && key === KEY)) throw new DOMException('full', 'QuotaExceededError');
      map.set(key, String(value));
    },
    removeItem(key) { writes.push(['removeItem', key]); map.delete(key); },
  };
}

function withStorage(store, fn) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true, writable: true });
  clearSelfMemory();
  try { fn(); } finally {
    clearSelfMemory();
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
}

test('0450 B1 quota-full storage still returns the saved birth', () => {
  const store = storage({ full: true });
  withStorage(store, () => assert.equal(getSelfBirth(), OLD));
});

test('0450 B2 getSelfBirth calls neither setItem nor removeItem', () => {
  for (const full of [false, true]) {
    const store = storage({ full });
    withStorage(store, () => {
      getSelfBirth();
      getSelfBirth();
      assert.deepEqual(store.writes, [], `full=${full}`);
    });
  }
});

test('0450 B3 a failed birth write beats the old saved value, even after quota recovery', () => {
  for (const options of [{ failBirth: true }, { full: true }]) {
    const store = storage(options);
    withStorage(store, () => {
      getSoloUser(NEW);
      assert.equal(store.map.get(KEY), OLD);
      assert.equal(getSelfBirth(), NEW);
      const recovered = storage();
      globalThis.localStorage = recovered;
      assert.equal(getSelfBirth(), NEW);
      clearSelfMemory();
      assert.equal(getSelfBirth(), OLD);
      recovered.map.delete(KEY);
      assert.equal(getSelfBirth(), null);
    });
  }
});

test('0450 B4 getItem throws or localStorage access throws: memory fallback and clearing never throw', () => {
  for (const options of [{ blockedRead: true }, { blockedRead: true, full: true }]) {
    withStorage(storage(options), () => {
      assert.equal(getSelfBirth(), null);
      getSoloUser(NEW);
      assert.equal(getSelfBirth(), NEW);
      Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('denied'); } });
      assert.equal(getSelfBirth(), NEW);
      clearSelfMemory();
      assert.equal(getSelfBirth(), null);
    });
  }
  withStorage(undefined, () => {
    assert.equal(getSelfBirth(), null);
    getSoloUser(NEW);
    assert.equal(getSelfBirth(), NEW);
    clearSelfMemory();
    assert.equal(getSelfBirth(), null);
  });
});

test('0450 B6 another tab saving or deleting after a failed write wins over the pending value', () => {
  const THIRD = '2001-01-09';
  for (const options of [{ failBirth: true }, { full: true }]) {
    for (const other of [THIRD, null]) {
      const store = storage(options);
      withStorage(store, () => {
        getSoloUser(NEW);
        assert.equal(getSelfBirth(), NEW);
        if (other === null) store.map.delete(KEY);
        else store.map.set(KEY, other);
        assert.equal(getSelfBirth(), other);
        assert.equal(getSelfBirth(), other);
      });
    }
  }
});

test('0450 B7 a deletion after adopting another tab value does not bring that value back', () => {
  for (const options of [{ failBirth: true }, { full: true }]) {
    const store = storage(options);
    withStorage(store, () => {
      getSoloUser(NEW);
      store.map.set(KEY, '2001-01-09');
      assert.equal(getSelfBirth(), '2001-01-09');
      store.map.delete(KEY);
      assert.equal(getSelfBirth(), null);
    });
  }
});

test('0450 B8 a seen deletion stays deleted when reading starts to throw', () => {
  const store = storage({ failBirth: true });
  withStorage(store, () => {
    getSoloUser(NEW);
    store.map.set(KEY, '2001-01-09');
    assert.equal(getSelfBirth(), '2001-01-09');
    store.map.delete(KEY);
    assert.equal(getSelfBirth(), null);
    store.getItem = () => { throw new Error('blocked'); };
    assert.equal(getSelfBirth(), null);
  });
});

test('0450 B9 when the stored value was unreadable at failure, changes after the first good read still win', () => {
  const store = storage({ failBirth: true });
  const real = store.getItem;
  withStorage(store, () => {
    store.getItem = () => { throw new Error('blocked'); };
    getSoloUser(NEW);
    store.getItem = real;
    assert.equal(getSelfBirth(), NEW);
    store.map.set(KEY, '2001-01-09');
    assert.equal(getSelfBirth(), '2001-01-09');
    store.map.delete(KEY);
    assert.equal(getSelfBirth(), null);
  });
});

test('0450 B5 successful writes release pending priority and keep later storage edits visible', () => {
  const failed = storage({ failBirth: true });
  withStorage(failed, () => {
    getSoloUser(NEW);
    const store = storage();
    globalThis.localStorage = store;
    getSoloUser(NEW);
    assert.equal(store.map.get(KEY), NEW);
    store.map.set(KEY, OLD);
    assert.equal(getSelfBirth(), OLD);
  });
});
