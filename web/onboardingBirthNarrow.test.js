/**
 * First-visit birth date box: the whole "YYYY.MM.DD" hint fits at 240 px; 360 px keeps the 20 px side padding.
 * Real render (playwright + mock backend; skipped when playwright is missing).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

async function serve() {
  const { handleMockApi } = await import('../tools/mock-api.mjs');
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

test('the birth date hint is not cut at 240px', { skip: SKIP, timeout: 120000 }, async () => {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  try {
    for (const width of [240, 360]) {
      const ctx = await browser.newContext({ viewport: { width, height: 700 }, serviceWorkers: 'block' });
      await ctx.addInitScript(() => { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}'); });
      const page = await ctx.newPage();
      await page.goto(`${base}/public/index.html#/`);
      await page.waitForSelector('.onb-birth > input');
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const input = document.querySelector('.onb-birth > input');
        const s = getComputedStyle(input);
        const ctx2d = document.createElement('canvas').getContext('2d');
        ctx2d.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
        const hint = ctx2d.measureText(input.placeholder).width + input.placeholder.length * (parseFloat(s.letterSpacing) || 0);
        return { hint, room: input.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), pad: s.paddingLeft };
      });
      assert.ok(m.hint <= m.room, `${width}px: hint ${m.hint} is wider than ${m.room}`);
      if (width === 360) assert.equal(m.pad, '20px', '360px: padding unchanged');
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
