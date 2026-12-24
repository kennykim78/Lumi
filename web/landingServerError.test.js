/**
 * Shared-card landing: only "not_found" says the card is gone; any other error answer says it could not be opened.
 * Observes: public/c.html in Chromium, with the get answer given by the test.
 * Does not observe: the real share server, real phones.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };

let server, base, browser;
before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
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

for (const [status, error, title] of [
  [404, 'not_found', KO.landing.notFoundTitle],
  [429, 'rate_limited', KO.landing.busyTitle],
  [500, 'internal_error', KO.landing.errorTitle],
  [500, 'db_error', KO.landing.errorTitle],
]) {
  test(`landing answered ${status} ${error}: "${title}" with a way home`, async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    await page.addInitScript(() => localStorage.setItem('lumi:lang', 'ko'));
    await page.route((url) => url.searchParams.get('action') === 'get', (route) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error }) }));
    await page.goto(`${base}/public/c.html?code=a7k2f9xq`);
    await page.waitForSelector('h1');
    assert.equal(await page.textContent('h1'), title);
    assert.equal(await page.getByText(KO.landing.home).count(), 1);
    await ctx.close();
  });
}
