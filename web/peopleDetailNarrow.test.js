/**
 * Person detail at 240 px: the past-meetup row must not break a name inside a word, and the two bottom
 * buttons stack instead of squeezing into tall pills. At 360 px both stay on one row as before.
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

const SEED = {
  'lumi:anonId': 'anon_fixed_narrow', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:introSeen': '1',
  'lumi:people': JSON.stringify([{ id: 'p1', nickname: '지민', birth: '1991-03-04', relation: 'friend' }]),
  'lumi:history': JSON.stringify([{ roomId: 'r1', date: '2026-12-20', memberNicknames: ['지민', 'Christopherson', '하나'], topPairs: [], closeFriends: false }]),
};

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

test('person detail fits 240px without breaking words; 360px keeps one row', { skip: SKIP, timeout: 120000 }, async () => {
  const { server, base } = await serve();
  const browser = await (await import('playwright')).chromium.launch();
  try {
    for (const width of [240, 360]) {
      const ctx = await browser.newContext({ viewport: { width, height: 700 }, serviceWorkers: 'block' });
      await ctx.addInitScript((seed) => { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); }, SEED);
      const page = await ctx.newPage();
      await page.goto(`${base}/public/index.html#/people/p1`);
      await page.waitForSelector('[data-act="couple"]');
      await page.waitForSelector('a[href="#/history/r1"]');
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const meta = document.querySelector('a[href="#/history/r1"] > span:last-child').firstChild;
        const at = meta.textContent.indexOf('Christopherson');
        const range = document.createRange();
        range.setStart(meta, at);
        range.setEnd(meta, at + 'Christopherson'.length);
        const couple = document.querySelector('[data-act="couple"]').getBoundingClientRect();
        const report = document.querySelector('[data-act="report"]')?.getBoundingClientRect();
        return {
          nameLines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size,
          coupleHeight: couple.height,
          coupleTop: couple.top,
          reportTop: report ? report.top : null,
          sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      assert.equal(m.nameLines, 1, `${width}px: a name breaks inside the word`);
      assert.ok(m.coupleHeight <= 90, `${width}px: couple button is ${m.coupleHeight}px tall`);
      assert.equal(m.sideways, 0, `${width}px: sideways scroll`);
      assert.notEqual(m.reportTop, null, `${width}px: report button missing`);
      if (width === 360) assert.equal(m.reportTop, m.coupleTop, '360px: buttons stay side by side');
      else assert.ok(m.reportTop > m.coupleTop, '240px: buttons stack');
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});
