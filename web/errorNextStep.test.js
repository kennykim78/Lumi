/** Error states have a next step. Real Chrome, files only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
let SKIP = false, chromium;
try { ({ chromium } = await import('playwright')); } catch { SKIP = 'playwright missing'; }

async function open(hash, run) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    await page.addInitScript(() => { for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1'); localStorage.setItem('lumi:lang', 'ko'); });
    const types = { js: 'text/javascript', json: 'application/json', css: 'text/css', html: 'text/html', svg: 'image/svg+xml' };
    await page.route('**/*', async (route) => {
      const path = new URL(route.request().url()).pathname;
      try { return route.fulfill({ body: readFileSync(root + path.slice(1)), contentType: types[path.split('.').pop()] }); }
      catch { return route.fulfill({ status: 404, body: '' }); }
    });
    await page.goto(`http://yeona.test/public/index.html${hash}`);
    await run(page);
  } finally { await browser.close(); }
}

test('no birth date: the notice links to the place where it is entered', { skip: SKIP }, () => open('#/v2/couple', async (page) => {
  await page.locator('#app a[href="#/settings"]').click({ timeout: 8000 });
  await page.waitForFunction(() => location.hash === '#/settings' && document.querySelector('#app input'), null, { timeout: 8000 });
}));

test('a broken past-meetup address is not a blank page', { skip: SKIP }, () => open('#/history/%E0%A4%A', async (page) => {
  await page.locator('#app a[href="#/history"]').waitFor({ timeout: 8000 });
}));
