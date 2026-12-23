/**
 * Two-person room, host: when the room cannot be created, "try again" opens exactly one room and home stays offered.
 * Observes: public/index.html #/v2/room in Chromium against the mock room API, with create refused by the test.
 * Does not observe: the real api/room.php, a create that reached the server but whose answer was lost, real phones.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const RETRY = '.v2-room--gone button[data-act="retry"]';
const HOME = '.v2-room--gone a[href="#/"]';

let server, base, browser;
before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await (await import('playwright')).chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

test('a failed create offers "try again"; a double tap opens exactly one room', async () => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    for (const [k, v] of Object.entries({ introSeen: '1', ageConfirmed: '1', lang: 'ko', selfBirth: '1990-05-17' })) localStorage.setItem('lumi:' + k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2CoupleDoor: true, v2EntryScreens: false }));
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let creates = 0;
  let fail = true;
  await page.route((url) => url.searchParams.get('action') === 'create', (route) => {
    creates += 1;
    if (fail) return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal_error"}' });
    return route.continue();
  });

  await page.goto(`${base}/public/index.html#/v2/room`);
  await page.waitForSelector(RETRY);
  assert.equal(await page.textContent(RETRY), KO.common.retry);
  assert.equal(await page.textContent(HOME), KO.common.goHome, 'home link stays');
  assert.equal(creates, 1);

  // A retry that fails again offers retry again, and keeps the keyboard there.
  await page.click(RETRY);
  await page.waitForFunction((s) => document.activeElement?.matches(s), RETRY);
  assert.equal(creates, 2);

  fail = false;
  await page.$eval(RETRY, (b) => { b.click(); b.click(); });
  await page.waitForSelector('[data-room-state="half"]');
  await page.waitForTimeout(500); // room for a late second request
  assert.equal(creates, 3, 'two taps sent one create');
  assert.match(await page.evaluate(() => location.hash), /^#\/v2\/room\?id=.+/);
  assert.equal(await page.locator('[data-room-state="half"]').count(), 1);
  assert.equal(await page.locator(RETRY).count(), 0);
  assert.deepEqual(errors, []);
  await ctx.close();
});
