/**
 * Sharing a work result makes a card about that result, with no coworker name on it.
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

test('the shared card shows the work result of the day, not the generic card', { skip: SKIP, timeout: 180000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block', acceptDownloads: true });
    await context.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      window.__drawn = [];
      const fill = CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) { window.__drawn.push(String(text)); return fill.call(this, text, ...rest); };
      Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    }, { ...SEED, "lumi:flagOverrides": JSON.stringify({ v2ExamTalk: false, v2CollabTalk: false }) }); // these drawers open a chat first when on
    const page = await context.newPage();
    for (const [mode, key, title] of [['', 'collab', '회사에서의 오늘'], ['&mode=school', 'school', '학교에서의 오늘']]) {
      await page.goto('about:blank');
      await page.goto(`${base}/public/index.html#/today?s=work${mode}`, { waitUntil: 'domcontentloaded' });
      const drawer = page.locator(`[data-drawer="${key}"]`);
      if (mode) await page.locator('[data-tab="school"]').click();
      await drawer.locator('[data-role="face"]').click();
      await drawer.locator('[data-more]').click();
      const result = page.locator('.v2-work-result');
      await result.waitFor({ state: 'visible', timeout: 20000 });
      const screen = (await result.innerText()).replace(/\s+/g, '');
      const download = page.waitForEvent('download', { timeout: 10000 });
      await result.locator('[data-act="share"]').click();
      await download;
      const card = (await page.evaluate(() => window.__drawn)).join(' ');
      assert.ok(card.replace(/\s+/g, '').includes(title.replace(/\s+/g, '')), `${key}: title on card: ${card}`);
      const line = card.slice(card.indexOf(title) + title.length).trim().split(/(?<=[.!?요])\s/)[0];
      assert.ok(line && screen.includes(line.replace(/\s+/g, '')), `${key}: card line is on the screen: ${line}`);
    }
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
});
