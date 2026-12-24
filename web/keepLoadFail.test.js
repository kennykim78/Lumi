// A keep screen (cards, send, week) whose pack did not load says so and keeps a way back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent(new URL(req.url || '/', 'http://x').pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

test('keep screens with a failing pack: a sentence, a retry and a way back', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    // [screen, failing pack, where back goes]
    for (const [route, pack, dest] of [
      ['#/v2/cards', 'keep.json', '#/today'],
      ['#/v2/send', 'keep.json', '#/today'],
      ['#/v2/week', 'keep.json', '#/v2/cards'],
      ['#/v2/week', 'today-talk.json', '#/v2/cards'],
    ]) {
      const where = `${route} without ${pack}`;
      const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' });
      await ctx.addInitScript(() => {
        for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
        localStorage.setItem('lumi:selfBirth', '1998-03-14');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      let failing = true;
      await page.route(`**/_talk/${pack}`, (r) => (failing ? r.abort() : r.continue()));
      await page.goto(`${base}/public/index.html${route}`);
      const retry = page.locator('.v2-keep button', { hasText: KO.common.retry });
      await retry.waitFor();
      assert.equal(await page.getByText(KO.boot.loadFailed).count(), 1, `${where}: no sentence`);
      const back = page.locator('.v2-keep .p3-back');
      assert.equal(await back.count(), 1, `${where}: one way back`);
      assert.ok(await back.getAttribute('aria-label'), `${where}: back has no name`);
      // Retry with the pack back: the failure sentence is gone and there is still one way back.
      failing = false;
      await retry.click();
      await retry.waitFor({ state: 'detached' });
      await page.locator('.v2-keep .v2-talk__title').waitFor();
      assert.equal(await page.getByText(KO.boot.loadFailed).count(), 0, `${where}: sentence stayed`);
      assert.equal(await back.count(), 1, `${where}: one way back after retry`);
      // The way back on the failed screen itself leads where the loaded screen's does.
      failing = true;
      await page.goto('about:blank');
      await page.goto(`${base}/public/index.html${route}`);
      await retry.waitFor();
      await back.click();
      await page.waitForFunction((h) => location.hash === h, dest);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
