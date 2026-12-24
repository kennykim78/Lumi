/**
 * "Start alone" couple room (door flag off, as in the VN config): when the room expires while the host waits,
 * the screen says so, stops polling and offers a new room.
 * Observes: public/index.html #/couple in Chromium against the mock room API, with get answered by the test.
 * Does not observe: the real room server, real phones.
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

for (const [status, error] of [[410, 'room_expired'], [404, 'room_not_found']]) {
  test(`waiting host, get answered ${status} ${error}: notice, no more polling, a new room on retry`, async () => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
      for (const [k, v] of Object.entries({ introSeen: '1', ageConfirmed: '1', lang: 'ko', selfBirth: '1990-05-17' })) localStorage.setItem('lumi:' + k, v);
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2CoupleDoor: false, v2EntryScreens: false }));
    });
    let creates = 0;
    let gets = 0;
    let gone = false;
    await page.route((url) => url.searchParams.get('action') === 'create', (route) => { creates += 1; return route.continue(); });
    await page.route((url) => url.searchParams.get('action') === 'get', (route) => {
      gets += 1;
      return gone ? route.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error }) }) : route.continue();
    });
    await page.goto(`${base}/public/index.html#/couple?s=date`);
    await page.getByText(KO.couple.softStart).click();
    await page.getByText(KO.party.codeLabel).first().waitFor().catch(() => {});
    await page.waitForFunction(() => document.querySelector('canvas'));
    gone = true;
    await page.getByText(KO.v2room.gone).waitFor();
    const seen = gets;
    await page.waitForTimeout(6000);
    assert.equal(gets, seen, 'polling stopped');
    gone = false;
    await page.getByRole('button', { name: KO.common.retry }).click();
    await page.waitForFunction(() => document.querySelector('canvas'));
    assert.equal(creates, 2);
    assert.equal(await page.getByText(KO.v2room.gone).count(), 0);
    await ctx.close();
  });
}
