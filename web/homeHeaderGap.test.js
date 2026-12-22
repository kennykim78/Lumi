/** Home header at 240px: the greeting must not run into the wordmark (no saved birth, no today line). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';

const ROOT = new URL('../', import.meta.url);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

test('home header keeps a space between greeting and wordmark at 240px', async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 240, height: 740 }, serviceWorkers: 'block' });
    await context.addInitScript(() => localStorage.setItem('lumi:ageConfirmed', '1'));
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== 'http://home.test') return route.abort();
      if (url.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {} });
      try {
        return await route.fulfill({ body: await readFile(new URL(url.pathname.slice(1), ROOT)), contentType: MIME[extname(url.pathname)] || 'application/octet-stream' });
      } catch { return route.fulfill({ status: 404, body: '' }); }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto('http://home.test/public/index.html#/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-act="createRoom"]').waitFor();
    const gap = await page.evaluate(async () => {
      await document.fonts.ready;
      const header = [...document.querySelectorAll('#app span')].find((s) => s.textContent.replace(/\s/g, '') === 'yena').parentElement;
      const word = header.lastElementChild.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(header.lastElementChild.previousElementSibling);
      return word.left - Math.max(...[...range.getClientRects()].map((r) => r.right));
    });
    assert.ok(gap >= 8, `greeting to wordmark gap ${gap}px`);
  } finally {
    await browser.close();
  }
});
