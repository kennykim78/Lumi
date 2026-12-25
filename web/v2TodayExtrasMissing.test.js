// Flag on, but the additions module does not arrive: the talk still opens, without them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _setFlagsForTest } from './flags.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';

// module.register works in Node 20 too. The additions module is replaced by one that counts and throws.
const BLOCKED = 'data:text/javascript,' + encodeURIComponent("globalThis.__extrasBlocked = (globalThis.__extrasBlocked || 0) + 1; throw new Error('blocked for the test');");
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(specifier, context, next) {
  if (specifier.endsWith('v2-today-extras.js')) return { url: ${JSON.stringify(BLOCKED)}, format: 'module', shortCircuit: true };
  return next(specifier, context);
}`));

test('a failed import of the additions leaves the today talk open', async () => {
  installEnv();
  const map = new Map();
  globalThis.localStorage = { get length() { return map.size; }, key: i => [...map.keys()][i] ?? null,
    getItem: key => map.get(key) ?? null, setItem: (key, v) => map.set(key, String(v)), removeItem: key => map.delete(key) };
  _setFlagsForTest({ v2TodayTalk: true, v2TodayExtras: true });
  await initI18n('ko');
  const root = renderV2TodaySteps({ birth: '1990-05-17', hour: 10 }, '2026-01-02');
  for (let i = 0; i < 20; i += 1) await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(globalThis.__extrasBlocked, 1, 'the import was tried and failed');
  assert.ok(root.find(node => node.getAttribute('data-topic') === 'work'), 'the first question is up');
  assert.equal(root.textContent.includes(t('v2talk.unavailable')), false);
});
