/**
 * "My report" has its own back control to Settings, also when opened by a direct link.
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

const SEED = { 'lumi:anonId': 'anon_fixed_work', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17' };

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

test('my report has a back button to Settings', { skip: SKIP, timeout: 180000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
    await context.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, SEED);
    const page = await context.newPage();
    await page.goto(`${base}/public/index.html#/v2/report`, { waitUntil: 'domcontentloaded' });
    await page.locator('.v2-report__section').first().waitFor({ state: 'visible', timeout: 20000 });
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    await page.locator('.v2-report [data-act="back"]').click({ timeout: 5000 });
    await page.waitForFunction(() => location.hash === '#/settings', null, { timeout: 5000 });
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
});
