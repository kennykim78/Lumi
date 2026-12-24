/**
 * Phone Back on an open work result or work chat returns to the drawer list, not Home.
 * Browser test (skipped without playwright).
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
  // The collab drawer opens a chat first when on; this test covers the result page itself.
  'lumi:flagOverrides': JSON.stringify({ v2CollabTalk: false }) };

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

test('phone Back returns from a work result or chat to the drawer list', { skip: SKIP, timeout: 180000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
    await context.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, SEED);
    const page = await context.newPage();
    await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('.tabbar'));
    await page.evaluate(() => { location.hash = '#/today?s=work'; });
    const drawer = page.locator('[data-drawer="collab"]');
    const result = page.locator('.v2-work-result');
    const openResult = async () => {
      await drawer.locator('[data-role="face"]').click();
      await drawer.locator('[data-more]').click();
      await result.waitFor({ state: 'visible', timeout: 20000 });
    };
    const assertList = async (label) => {
      await drawer.waitFor({ state: 'visible', timeout: 20000 });
      assert.equal(await result.isVisible(), false, label);
      assert.match(page.url(), /#\/today\?s=work$/, label);
    };
    const assertHome = async (label) => {
      await page.waitForFunction(() => /^#\/?$/.test(location.hash), null, { timeout: 5000 })
        .catch(() => assert.fail(`${label}: ${page.url()}`));
    };

    await openResult();
    await page.goBack();
    await assertList('result, phone Back');

    await openResult();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await result.waitFor({ state: 'visible', timeout: 20000 });
    await page.goBack();
    await assertList('reloaded result, phone Back');

    // The on-screen back button leaves no extra step behind.
    await openResult();
    await result.locator('[data-act="back"]').first().click();
    await assertList('result, on-screen back');
    await page.goBack();
    await assertHome('after on-screen back');

    await page.evaluate(() => { location.hash = '#/today?s=work'; });
    const present = page.locator('[data-drawer="present"]');
    await present.locator('[data-role="face"]').click();
    await present.locator('[data-more]').click();
    await page.waitForFunction(() => /talk=1/.test(location.hash), null, { timeout: 20000 });
    // A reload stays in the same chat; one Back still reaches the list.
    const chat = page.locator('.result-view');
    await page.waitForFunction(() => document.querySelector('.result-view .stack--loose button')
      && !document.querySelector('.result-view .skeleton'), null, { timeout: 20000 });
    const before = await chat.innerText();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction((text) => document.querySelector('.result-view')?.innerText === text, before, { timeout: 20000 })
      .catch(() => assert.fail(`chat not restored after reload: ${page.url()}`));
    assert.equal(await present.isVisible(), false, 'list hidden under the chat');
    await page.goBack();
    await present.waitFor({ state: 'visible', timeout: 20000 });
    assert.match(page.url(), /#\/today\?s=work$/, 'chat, phone Back');
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
});
