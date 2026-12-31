/** One locale list: which languages open, and where the play and today-extras packs come from. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LOCALES, initI18n, getLanguage, detectLanguage } from './i18nClient.js';
import { loadPlayPack } from './play/pack.js';
import { loadExtrasPack } from './screens/v2-today-extras.js';

const asked = [];
globalThis.fetch = async (url) => {
  const path = fileURLToPath(url);
  asked.push(path.replaceAll('\\', '/'));
  if (!existsSync(path) || path.replaceAll('\\', '/').includes('/content/vi/_play/')) {
    return { ok: false, status: 404, json: async () => null };
  }
  return { ok: true, status: 200, json: async () => JSON.parse(readFileSync(path, 'utf8')) };
};

const phone = (language) => Object.defineProperty(globalThis, 'navigator', { value: { language }, configurable: true });

test('without a release list only ko and vi open; a list opens the rest', () => {
  phone('en-US');
  assert.equal(detectLanguage(), 'ko');
  globalThis.window = { LUMI_CONFIG: { languages: ['ko'] } };
  phone('vi-VN');
  assert.equal(detectLanguage(), 'ko');
  globalThis.window = { LUMI_CONFIG: { languages: [...LOCALES] } };
  phone('ja-JP');
  assert.equal(detectLanguage(), 'ja');
  delete globalThis.window;
});

test('play and extras packs follow the language and fall back to Korean on 404', async () => {
  for (const [lang, play, extras] of [['en', 'en', 'en'], ['vi', 'ko', 'vi'], ['ko', 'ko', 'ko']]) {
    await initI18n(lang);
    assert.equal(getLanguage(), lang);
    asked.length = 0;
    assert.ok(await loadPlayPack('nunchi'), lang);
    assert.ok(asked.at(-1).endsWith(`/content/${play}/_play/nunchi.json`), asked.at(-1));
    assert.ok(await loadExtrasPack(), lang);
    assert.ok(asked.at(-1).endsWith(`/content/${extras}/_talk/today-extras.json`), asked.at(-1));
  }
});

test('legal text follows the page language', () => {
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.deepEqual(app.match(/loadLegalPack\([^)]*\)/g), ['loadLegalPack(getLanguage()', 'loadLegalPack(getLanguage()']);
});
