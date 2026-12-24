// A new host scrolls down to the "make room" button. The room screen that replaces the form
// must start at its top, with its back button and title on screen.
// Observes: public/index.html + web/app.js in Chromium against the mock room API.
// Does not observe: real phones and their on-screen keyboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

for (const width of [360, 390]) {
  test(`${width}: the guest's waiting room starts at its top after joining`, { skip: SKIP, timeout: 90000 }, async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const made = await (await fetch(`${base}/api/room.php?action=create`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ country: 'kr', locale: 'ko', birth: '1990-01-01', nickname: '지우', kind: 'party' }) })).json();
      const ctx = await browser.newContext({ viewport: { width, height: width === 360 ? 740 : 844 }, locale: 'ko-KR', isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}/public/join.html?room=${made.roomId}`);
      await page.locator('[data-role="birth"]').fill('19950315');
      await page.locator('[data-role="nick"]').fill('서연');
      // tap() scrolls the button into view first, as the guest does.
      await page.locator('[data-act="join"]').tap();
      await page.waitForSelector('[data-act="openBoard"]');
      await new Promise((r) => setTimeout(r, 500));
      const back = await page.locator('[data-act="back"]').boundingBox();
      assert.ok(back.y >= 0, `back button starts at ${back.y}`);
      assert.equal(await page.evaluate(() => scrollY), 0);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
      server.close();
    }
  });
}

for (const width of [360, 390]) {
  test(`${width}: the new room starts at its top`, { skip: SKIP, timeout: 90000 }, async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext({ viewport: { width, height: width === 360 ? 740 : 844 }, locale: 'ko-KR' });
      await ctx.addInitScript(() => {
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:introSeen', '1');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${base}/public/index.html#/party`);
      await page.locator('input').first().fill('19900101');
      await page.locator('input').nth(1).fill('지우');
      const make = page.getByRole('button', { name: '방 만들기', exact: true });
      await make.scrollIntoViewIfNeeded();
      assert.ok(await page.evaluate(() => scrollY) > 0, 'the button is below the first screen');
      await make.click();
      await page.waitForSelector('[data-act="toggleSpicy"]', { state: 'attached' });
      const back = await page.locator('[data-act="back"]').boundingBox();
      assert.ok(back.y >= 0, `back button starts at ${back.y}`);
      assert.equal(await page.evaluate(() => scrollY), 0);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
      server.close();
    }
  });
}
