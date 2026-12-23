// Own file: content packs are cached per process, and this needs a first load that fails.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { _resetFlags, _setFlagsForTest } from './flags.js';
import { _resetMemory } from './actionStore.js';
import { _resetV2Cache } from './v2Pack.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';

const person = { birth: '1990-05-17', hour: 10 };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const has = (node, cls) => node.className?.split(' ').includes(cls);

test('retry opens the chat after the timeline file failed to load once', async () => {
  installEnv();
  const map = new Map();
  globalThis.localStorage = {
    get length() { return map.size; }, key: (i) => [...map.keys()][i] ?? null,
    getItem: (key) => map.get(key) ?? null, setItem: (key, v) => map.set(key, String(v)), removeItem: (key) => map.delete(key),
  };
  _resetMemory(); _resetV2Cache(); _resetFlags();
  _setFlagsForTest({ v2TodayTalk: true });
  await initI18n('ko');
  const original = fetch;
  let failed = 0;
  globalThis.fetch = async (url, ...args) => (String(url).endsWith('timeline.json') && !failed++ ? { ok: false } : original(url, ...args));

  const root = renderV2TodaySteps(person, '2026-01-02');
  await flush(); await flush();
  const talk = root.find((node) => has(node, 'v2-talk'));
  assert.ok(talk.textContent.includes(t('v2talk.unavailable')));

  talk.find((node) => node.textContent === t('common.retry') && node._listeners?.click).click();
  for (let i = 0; i < 20; i += 1) await flush();
  assert.equal(talk.textContent.includes(t('v2talk.unavailable')), false);
  assert.equal(talk.getAttribute('data-talk-step'), 'topic');
  assert.ok(talk.find((node) => node.getAttribute('data-topic') === 'work'), 'topic choices are shown');
});
