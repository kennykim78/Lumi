/**
 * Work result must read the same after a reload: the chosen focus is not in the address.
 * Browser test (skipped without playwright). Static server, `listen(0)`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'no playwright'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

const SEED = { 'lumi:anonId': 'anon_fixed_work', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17',
  // These drawers open a chat first when on; this test covers the result page itself.
  'lumi:flagOverrides': JSON.stringify({ v2CollabTalk: false, v2DecideTalk: false, v2FocusTalk: false }) };

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

test('collab, decide and focus results keep their text after a reload', { skip: SKIP, timeout: 180000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    for (const key of ['collab', 'decide', 'focus']) {
      // The clock times below are Korean: in UTC (CI) both fall on 12-23 and the next day never comes.
      const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', timezoneId: 'Asia/Seoul' });
      await context.addInitScript((seed) => {
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, SEED);
      const page = await context.newPage();
      await page.clock.setFixedTime(new Date('2026-12-23T09:00:00+09:00'));
      await page.goto(`${base}/public/index.html#/today?s=work`, { waitUntil: 'domcontentloaded' });
      const drawer = page.locator(`[data-drawer="${key}"]`);
      await drawer.locator('[data-role="face"]').click();
      await drawer.locator('[data-more]').click();
      const result = page.locator('.v2-work-result');
      await result.waitFor({ state: 'visible', timeout: 20000 });
      const before = await result.innerText();
      assert.match(page.url(), /r=1/);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await result.waitFor({ state: 'visible', timeout: 20000 });
      assert.equal(await result.innerText(), before, key);

      // Back to the tab after midnight: the result is computed again for the new day.
      await page.clock.setFixedTime(new Date('2026-12-24T08:00:00+09:00'));
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await page.waitForFunction((old) => {
        const text = document.querySelector('.v2-work-result')?.innerText;
        return text && text !== old;
      }, before, { timeout: 20000 });
      const nextDay = await result.innerText();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await result.waitFor({ state: 'visible', timeout: 20000 });
      assert.equal(await result.innerText(), nextDay, `${key}: next day`);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
