/**
 * web/play/guest.js and deviceKey (table.js) in Node: the retry timer and the device key.
 * fetch, localStorage and the 5 s timer are stand-ins. Does not see a page, a server or a real room.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { watchBalloon } from './guest.js';
import { deviceKey } from './table.js';

const store = new Map();
globalThis.localStorage = {
  getItem: name => store.get(name) ?? null, setItem: (name, value) => store.set(name, String(value)),
  removeItem: name => store.delete(name),
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const answer = (status, body) => ({ status, json: async () => body });

test('the key is stored before the first answer; only a key never answered is removed', () => {
  const first = deviceKey('r1');
  assert.equal(store.get('lumi:playKey:r1'), first.key);
  assert.equal(deviceKey('r1').key, first.key); // the answer was lost and the page reloaded
  first.drop();
  assert.equal(store.has('lumi:playKey:r1'), false);
  const kept = deviceKey('r2');
  kept.keep();
  kept.drop();
  deviceKey('r2').drop();
  assert.equal(store.get('lumi:playKey:r2'), kept.key);
});

test('a 404 leaves no key behind', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => answer(404, { error: 'not_found' });
  try {
    const watch = watchBalloon({ slot: null, memberId: 'me', room: () => ({ id: 'r3', members: [] }), reload: async () => {} });
    await wait(50);
    assert.equal(store.has('lumi:playKey:r3'), false);
    watch.stop();
  } finally { globalThis.fetch = real; }
});

test('one retry timer at most, and none after stop', async () => {
  const real = { fetch: globalThis.fetch, set: globalThis.setTimeout, clear: globalThis.clearTimeout };
  const pending = new Set();
  let game = 0, failed = 0;
  globalThis.setTimeout = (fn, ms, ...rest) => {
    if (ms !== 5000) return real.set(fn, ms, ...rest);
    const timer = { fn };
    pending.add(timer);
    return timer;
  };
  globalThis.clearTimeout = timer => (pending.delete(timer) || real.clear(timer));
  /* Every poll tells of a newer game, and the room never loads. */
  globalThis.fetch = async () => answer(200, { game: ++game, rules: 1, seats: ['me', 'other'], draws: [999999999, 0, 0, 0],
    rounds: [], open: null, mine: null, nextPollMs: 1000 });
  let watch = null;
  try {
    watch = watchBalloon({ slot: null, memberId: 'me', room: () => ({ id: 'r4', members: [{ id: 'me' }] }),
      reload: async () => { failed++; throw new Error('offline'); } });
    await wait(2500);
    assert.ok(failed >= 2, `the room was asked ${failed} times`);
    assert.equal(pending.size, 1);
    const [timer] = pending;
    pending.delete(timer);
    timer.fn();
    await wait(50);
    assert.equal(pending.size, 1, 'it tries again');
    watch.stop();
    assert.equal(pending.size, 0);
  } finally {
    watch?.stop();
    Object.assign(globalThis, { fetch: real.fetch, setTimeout: real.set, clearTimeout: real.clear });
  }
});
