/**
 * Report pack load failure: the person screen must say so and offer a retry, not show a score-only report.
 * Browser test (skipped without playwright). Static server, `listen(0)`.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'no playwright'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

const SEED = {
  'lumi:anonId': 'anon_fixed_retry',
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1990-01-01',
  'lumi:people': JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'date' }]),
};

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

test('report pack load failure shows retry, and retry or reopen loads the report', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    for (const how of ['retry', 'reopen']) {
      const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
      await context.addInitScript((seed) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, SEED);
      const page = await context.newPage();
      let blocked = true;
      await page.route(/content\/ko\/report\.json|content\.php.*report/, (route) => (blocked ? route.abort() : route.continue()));
      await page.goto(`${base}/public/index.html#/people/p2`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-act="report"]').first().click();

      const retry = page.locator('[data-act="report-retry"]');
      await retry.waitFor({ state: 'visible', timeout: 20000 });
      assert.ok((await page.locator('body').innerText()).includes(KO.report.placeholder), `${how}: failure message`);
      assert.equal(await page.locator('.report-view__hero').count(), 0, `${how}: no half report`);

      blocked = false;
      if (how === 'retry') {
        await retry.click();
      } else {
        await page.locator('button', { hasText: KO.common.backToForm }).first().click();
        await page.locator('[data-act="report"]').first().click();
      }
      await page.locator('.report-view__hero').first().waitFor({ state: 'visible', timeout: 20000 });
      assert.equal(await retry.count(), 0, `${how}: retry button gone`);
      assert.equal(await page.locator(`text=${KO.report.placeholder}`).filter({ visible: true }).count(), 0, `${how}: message gone`);
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
