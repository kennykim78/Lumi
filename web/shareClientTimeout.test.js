/**
 * Share calls end when the server never answers, so the share sheet and the landing page leave their waiting state.
 * Observes: web/shareClient.js with a fake fetch and fake timers. Does not observe: a real network or browser.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createShare, getShare } from './shareClient.js';

const real = { fetch: globalThis.fetch, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout };
let timers;
const flush = () => new Promise((resolve) => real.setTimeout(resolve, 0));

beforeEach(() => {
  timers = new Map();
  let sequence = 0;
  globalThis.setTimeout = (fn, ms) => { timers.set(++sequence, { fn, ms }); return sequence; };
  globalThis.clearTimeout = (id) => timers.delete(id);
});
afterEach(() => Object.assign(globalThis, real));

/** Never answers; like a browser fetch it rejects when its signal aborts. */
const silent = (_url, init) => new Promise((_, reject) => {
  init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
});
/** Headers arrive, the body never does. */
const bodyless = async (_url, init) => ({
  status: 200,
  json: () => silent(_url, init),
});

for (const [name, call] of [
  ['create', () => createShare({ nameA: 'a', score: 50, tier: 't7-1' })],
  ['get', () => getShare('a7k2f9xq')],
]) {
  for (const [kind, fake] of [['no answer', silent], ['no body', bodyless]]) {
    test(`share ${name}, ${kind}: rejects after 15 to 20 seconds`, async () => {
      globalThis.fetch = fake;
      let failed = false;
      call().catch(() => { failed = true; });
      await flush();
      const [entry] = [...timers.values()].filter((timer) => timer.ms >= 15000 && timer.ms <= 20000);
      assert.ok(entry, 'a time limit was set');
      entry.fn();
      await flush();
      assert.equal(failed, true);
    });
  }

  test(`share ${name}, answered: no timer is left behind`, async () => {
    globalThis.fetch = async () => ({ status: 200, json: async () => ({ code: 'a7k2f9xq' }) });
    await call();
    assert.equal(timers.size, 0);
  });
}
