/** Language is not country (plan 12/30 step 5): with more than one released language, VN only for a VN device region. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initI18n, getCountry } from './i18nClient.js';
import { createBody } from './roomClient.js';

globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });

async function countryOf(languages, tag, language) {
  globalThis.window = languages ? { LUMI_CONFIG: { languages } } : {};
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { language: tag } });
  await initI18n(language);
  return getCountry();
}

test('one released language or no list: country follows the language as before', async () => {
  assert.equal(await countryOf(['ko'], 'vi-VN'), 'KR');
  assert.equal(await countryOf(['ko'], 'ko-KR'), 'KR');
  assert.equal(await countryOf(undefined, 'vi'), 'VN');
  assert.equal(await countryOf(undefined, 'ko-KR'), 'KR');
});

test('more than one released language: country follows the device region', async () => {
  const list = ['ko', 'vi', 'en'];
  assert.equal(await countryOf(list, 'vi-VN'), 'VN');
  assert.equal(await countryOf(list, 'en-VN'), 'VN');
  assert.equal(await countryOf(list, 'ko-VN'), 'VN');
  assert.equal(await countryOf(list, 'vi-Latn-VN'), 'VN');
  assert.equal(await countryOf(list, 'vi'), 'KR');
  assert.equal(await countryOf(list, 'vi-US'), 'KR');
  assert.equal(await countryOf(list, 'ko-KR', 'vi'), 'KR');
});

test('the room body sends zh for zh-Hans (the server keeps 5 characters)', () => {
  assert.equal(createBody({ locale: 'zh-Hans' }).locale, 'zh');
  assert.equal(createBody({ locale: 'ko' }).locale, 'ko');
});
