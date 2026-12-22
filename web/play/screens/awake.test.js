/* Screen wake lock of the group games, against stand-ins for navigator.wakeLock and the document.
 * Does not observe: a real phone, or whether its screen stays on. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { keepAwake } from './awake.js';

const settle = () => new Promise(resolve => setImmediate(resolve));
function setup({ reject = false } = {}) {
  const locks = [], cleanups = [], listeners = new Set();
  const nav = { wakeLock: { request: async type => {
    assert.equal(type, 'screen');
    if (reject) throw new Error('NotAllowedError');
    const lock = { released: false, release: async () => { lock.released = true; } };
    locks.push(lock);
    return lock;
  } } };
  const doc = {
    visibilityState: 'visible',
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  };
  const shell = { onCleanup: fn => cleanups.push(fn) };
  const see = state => { doc.visibilityState = state; listeners.forEach(fn => fn()); };
  const exit = () => cleanups.forEach(fn => fn());
  return { nav, doc, shell, locks, listeners, see, exit };
}

test('one lock per shell, asked again on return, released on exit', async () => {
  const s = setup();
  keepAwake(s.shell, s.doc, s.nav);
  keepAwake(s.shell, s.doc, s.nav);
  await settle();
  assert.equal(s.locks.length, 1);
  s.see('visible');
  await settle();
  assert.equal(s.locks.length, 1, 'a held lock is not asked for twice');
  s.locks[0].released = true;
  s.see('hidden');
  await settle();
  assert.equal(s.locks.length, 1);
  s.see('visible');
  await settle();
  assert.equal(s.locks.length, 2);
  s.exit();
  assert.equal(s.locks[1].released, true);
  assert.equal(s.listeners.size, 0);
});

test('exit before the lock arrives releases it', async () => {
  const s = setup();
  keepAwake(s.shell, s.doc, s.nav);
  s.exit();
  await settle();
  assert.equal(s.locks[0].released, true);
});

test('silent when unsupported or refused', async () => {
  const s = setup({ reject: true });
  keepAwake(s.shell, s.doc, {});
  keepAwake(s.shell, s.doc, s.nav);
  await settle();
  s.see('visible');
  await settle();
  s.exit();
  assert.equal(s.locks.length, 0);
});

test('each of the eight games asks for it', () => {
  for (const game of ['mafia', 'ideal-type', 'surprise-box', 'gauge', 'nunchi', 'bomb', 'mind', 'together']) {
    const source = readFileSync(new URL(`./${game}.js`, import.meta.url), 'utf8');
    assert.equal(source.match(/keepAwake\(shell, doc\);/g)?.length, 1, game);
  }
});
