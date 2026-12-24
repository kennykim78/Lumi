// The birth form opened from today's page: saving leaves one today entry, so one Back goes home (no Back that redraws the same page).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent(new URL(req.url || '/', 'http://x').pathname)));
    let body = null;
    if (file.startsWith(ROOT)) { try { body = await readFile(file); } catch { body = null; } }
    if (body === null) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

/** Home, then each hash in turn, ending on the birth form; save a date; returns the page back on today. */
async function saveBirth(browser, base, hashes, { reload = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => {
    localStorage.setItem('lumi:anonId', 'anon-back');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:introSeen', '1');
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${base}/public/index.html`);
  await page.locator('[data-act="category"]').first().waitFor();
  for (const hash of hashes) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await page.locator('[data-act="back"]:visible, [data-role="birth"]').first().waitFor();
  }
  if (reload) await page.reload();
  await page.locator('[data-role="birth"]').fill('1996.04.12');
  await page.locator('[data-act="start"]').click();
  await page.waitForFunction(() => location.hash.startsWith('#/today'));
  await page.locator('[data-act="back"]:visible').first().waitFor();
  return page;
}

const atHome = (page) => page.waitForFunction(() => location.hash === '' || location.hash === '#/', null, { timeout: 5000 });

test('saving a birth date opened from today: one Back goes home', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    for (const reload of [false, true]) {
      const page = await saveBirth(browser, base, ['#/today?s=bored', '#/birth'], { reload });
      await page.goBack();
      await atHome(page);
    }
  } finally {
    await browser.close();
    server.close();
  }
});

test('saving a birth date opened from home: one Back goes home', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const page = await saveBirth(browser, base, ['#/birth']);
    assert.equal(await page.evaluate(() => location.hash), '#/today');
    await page.goBack();
    await atHome(page);
  } finally {
    await browser.close();
    server.close();
  }
});
