/** 출시 언어: 배포 설정(vercel.json buildCommand 의 languages) = 여섯 언어라 베트남어 휴대폰·저장된 'vi' 는 베트남어.
 * 목록이 ['ko'] 하나면 그래도 한국어. 목록이 없으면(로컬·시험) 두 언어 그대로. 파일 응답만 사용(서버/DB/외부 접속 0).
 * 안 보는 것: 실제 Vercel 빌드 결과 · 실기기.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { runInNewContext } from 'node:vm';
import { generate } from '../tools/boot-guard-gen.mjs';
import { initI18n } from './i18nClient.js';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const json = (p) => JSON.parse(readFileSync(resolve(ROOT, p), 'utf8'));
const DICT = { ko: json('i18n/ko.json'), vi: json('i18n/vi.json') };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const found = /languages:(\[[^\]]*\])/.exec(json('vercel.json').buildCommand);
const RELEASE = found && `window.LUMI_CONFIG={languages:${found[1]}};`;

async function open(browser, { path, config, saved, hold }) {
  const context = await browser.newContext({ locale: 'vi-VN', serviceWorkers: 'block' });
  if (saved) await context.addInitScript((v) => localStorage.setItem('lumi:lang', v), saved);
  await context.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== 'http://release.test') return route.abort();
    if (u.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: config });
    if (u.pathname.startsWith('/api/')) return route.fulfill({ json: { people: [] } });
    if (hold && /^\/web\/(app|join)\.js$/.test(u.pathname)) return route.abort(); // 부팅 안전망 화면을 띄운다
    const file = resolve(ROOT, '.' + u.pathname);
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    try { return route.fulfill({ body: readFileSync(file), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto('http://release.test' + path);
  return { context, page };
}

async function appLanguage(page) {
  await page.waitForFunction(() => document.querySelector('#app')?.innerText.trim() && !document.querySelector('#boot-guard'));
  return page.evaluate(async () => (await import('/web/i18nClient.js')).getLanguage());
}

// Mapping (plan 12/30 step 6): app code and the generated boot script must pick the same language.
const ALL = ['ko', 'vi', 'en', 'ja', 'ru', 'zh-Hans'];
const BOOT = /<script id="boot-guard-script">([\s\S]*?)<\/script>/.exec(generate().head)[1];
const store = (data) => {
  const m = new Map(Object.entries(data));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i], getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
};

function bootLanguage(languages, list, localStorage) {
  const box = { setAttribute() {}, appendChild() {} };
  const window = {
    LUMI_CONFIG: list && { languages: list }, localStorage, navigator: { language: languages[0], languages },
    addEventListener() {}, removeEventListener() {}, setTimeout: () => 0, clearTimeout() {},
  };
  const document = {
    addEventListener() {}, removeEventListener() {}, getElementById: () => box,
    createElement: () => ({ addEventListener() {} }), documentElement: { setAttribute() {} },
  };
  runInNewContext(BOOT, { window, document });
  window.__boot.fail();
  return box.lang;
}

test('default language: device languages, then region, then en; earlier users stay ko', async () => {
  const before = ['window', 'navigator', 'localStorage'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const set = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  const run = async (languages, list, data = {}) => {
    const storage = store(data);
    set('window', { LUMI_CONFIG: list ? { languages: list } : {} });
    set('navigator', { language: languages[0], languages });
    set('localStorage', storage);
    const boot = bootLanguage(languages, list, store(data));
    const app = await initI18n();
    assert.equal(boot, app, `boot and app: ${languages} ${list} ${Object.keys(data)}`);
    return [app, storage.getItem('lumi:lang')];
  };
  try {
    for (const [languages, want] of [
      [['ko-KR'], 'ko'], [['vi-VN'], 'vi'], [['ja'], 'ja'], [['ru-RU'], 'ru'],
      [['zh'], 'zh-Hans'], [['zh-CN'], 'zh-Hans'], [['zh-SG'], 'zh-Hans'], [['zh-Hans-HK'], 'zh-Hans'],
      [['zh-TW'], 'en'], [['zh-HK'], 'en'], [['zh-Hant-CN'], 'en'], [['zh-TW', 'ja-JP'], 'ja'], [['fr-FR', 'ru'], 'ru'],
      [['en-KR'], 'ko'], [['en-VN'], 'vi'], [['en-JP'], 'ja'], [['en-RU'], 'ru'], [['en-CN'], 'zh-Hans'],
      [['en-US'], 'en'], [['fr-FR'], 'en'],
    ]) assert.deepEqual(await run(languages, ALL), [want, want], String(languages));
    assert.deepEqual(await run(['ja-JP'], ALL, { 'lumi:anonId': 'x' }), ['ko', 'ko'], 'earlier user');
    assert.deepEqual(await run(['ja-JP'], ALL, { 'lumi:anonId': 'x', 'lumi:lang': 'ru' }), ['ru', 'ru'], 'saved pick');
    assert.deepEqual(await run(['ja-JP'], ['ko', 'vi']), ['ko', 'ko'], 'only released languages');
    // One language or no list: as before, nothing saved.
    assert.deepEqual(await run(['ja-JP'], ['ko'], { 'lumi:anonId': 'x' }), ['ko', null]);
    assert.deepEqual(await run(['en-VN'], ['ko']), ['ko', null]);
    assert.deepEqual(await run(['ja-JP'], null), ['ko', null]);
    assert.deepEqual(await run(['vi-VN'], null), ['vi', null]);
  } finally {
    for (const [k, d] of before) if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k];
  }
});

test('배포 설정 목록 = 여섯 언어', () => {
  assert.deepEqual(found && JSON.parse(found[1].replaceAll("'", '"')), ALL);
});

for (const path of ['/public/index.html', '/public/join.html?room=ABC123']) {
  test(`${path}: 배포 설정·목록 없음이면 vi 휴대폰은 vi · 목록이 ko 하나면 한국어`, async () => {
    const browser = await chromium.launch();
    try {
      for (const [config, want] of [[RELEASE, 'vi'], ["window.LUMI_CONFIG={languages:['ko']};", 'ko'], ['window.LUMI_CONFIG={};', 'vi']]) {
        for (const saved of [null, 'vi']) {
          const { context, page } = await open(browser, { path, config, saved });
          assert.equal(await appLanguage(page), want, `${want} · 저장 ${saved}`);
          await context.close();
          const boot = await open(browser, { path, config, saved, hold: true });
          const box = boot.page.locator('#boot-guard .bg-retry');
          await box.waitFor();
          assert.equal(await box.textContent(), DICT[want].common.retry, `부팅 화면 ${want} · 저장 ${saved}`);
          await boot.context.close();
        }
      }
    } finally { await browser.close(); }
  });
}
