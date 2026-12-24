// The privacy link under the birth form: drawn as a small caption, but a finger target of at least 44px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent(new URL(req.url || '/', 'http://x').pathname)));
    let body = null;
    if (file.startsWith(ROOT)) { try { body = await readFile(file); } catch { body = null; } }
    if (body === null) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

test('the birth form privacy link takes a tap 21px above and below its middle', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    for (const width of [360, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, locale: 'ko-KR' });
      await ctx.addInitScript(() => {
        localStorage.setItem('lumi:anonId', 'anon-hit');
        localStorage.setItem('lumi:ageConfirmed', '1');
        localStorage.setItem('lumi:introSeen', '1');
      });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      await page.goto(`${base}/public/index.html#/birth`);
      const link = page.locator('a[href="#/legal/privacy"]');
      await link.scrollIntoViewIfNeeded();
      const hits = await link.evaluate((a) => {
        const r = a.getBoundingClientRect();
        const x = r.x + r.width / 2;
        const y = r.y + r.height / 2;
        return [-21, 0, 21].map((d) => document.elementFromPoint(x, y + d) === a);
      });
      assert.deepEqual(hits, [true, true, true], `width ${width}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
