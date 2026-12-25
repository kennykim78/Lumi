/** 한국어 먼저 출시: 배포 설정(vercel.json buildCommand 의 languages)이면 베트남어 휴대폰·저장된 'vi' 도 한국어.
 * 목록이 없으면(로컬·시험) 두 언어 그대로. 파일 응답만 사용(서버/DB/외부 접속 0).
 * 안 보는 것: 실제 Vercel 빌드 결과 · 실기기.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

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

test('배포 설정 목록 = 한국어 하나', () => {
  assert.deepEqual(found && JSON.parse(found[1].replaceAll("'", '"')), ['ko']);
});

for (const path of ['/public/index.html', '/public/join.html?room=ABC123']) {
  test(`${path}: 배포 설정이면 vi 휴대폰·저장된 vi 도 한국어 · 목록이 없으면 vi`, async () => {
    const browser = await chromium.launch();
    try {
      for (const [config, want] of [[RELEASE, 'ko'], ['window.LUMI_CONFIG={};', 'vi']]) {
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
