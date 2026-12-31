/**
 * Job 168 (redo): the vi v1 couple entry birth inputs (37px tall at 360px) already have a >= 44px touch target,
 * because the whole <label> box around each input is the tap area. No product change; this locks it for vi.
 * ko geometry, visible-box rect and screenshot bytes are locked by entryBirthHit.test.js (B1-B3).
 * Checked here: hit height >= 44 and a real tap near the top edge of the box focuses the input.
 * Not checked: real devices, iOS keyboard, dark theme, focused/filled state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
function serve() {
  const server = createServer(async (req, res) => {
    const file = normalize(join(ROOT, decodeURIComponent((req.url || '/').split('?')[0])));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

const SEED = { 'lumi:lang': 'vi', 'lumi:anonId': 'anon_fixed_hit', 'lumi:selfBirth': '1990-01-01', 'lumi:selfName': 'An', 'lumi:selfGender': 'male', 'lumi:ageConfirmed': '1', 'lumi:onboarded': '1',
  'lumi:flagOverrides': JSON.stringify({ ...OLD_VN_FLAGS, v2CoupleDoor: false }) };

async function check(page, role, width) {
  const sel = `input[data-role="${role}"]`;
  await page.waitForSelector(sel, { timeout: 15000 });
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const m = await page.evaluate(async (s) => {
    await document.fonts.ready;
    const el = document.querySelector(s);
    el.scrollIntoView({ block: 'center' });
    const lab = el.closest('label');
    const r = el.getBoundingClientRect();
    const x = Math.round(r.left + r.width / 2);
    const owns = (y) => { const h = document.elementFromPoint(x, y); return !!h && !!lab && (h === lab || lab.contains(h)); };
    let top = Math.round(r.top + r.height / 2); let bot = top;
    while (top > 0 && owns(top - 1)) top--;
    while (bot < innerHeight - 1 && owns(bot + 1)) bot++;
    return { hitH: bot - top + 1, x, y: Math.round(lab.getBoundingClientRect().top + 4) };
  }, sel);
  assert.ok(m.hitH >= 44, `${width} ${role} hit height ${m.hitH} >= 44`);
  await page.mouse.click(m.x, m.y);
  assert.equal(await page.evaluate((s) => document.activeElement === document.querySelector(s), sel), true, `${width} ${role} tap on box edge focuses input`);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
}

test('vi birth inputs: hit height >= 44 and the box edge focuses the input', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    for (const width of [360, 390]) {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, locale: 'vi-VN', colorScheme: 'light' });
      await ctx.addInitScript((s) => { if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const open = async (hash) => { await page.goto(`${base}/public/index.html${hash}`); await page.evaluate((h) => { location.hash = h; }, hash); await page.waitForTimeout(700); };
      await open('#/couple?s=bond');
      await check(page, 'friendBirth', width);
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'vi', 'page is in vi');
      await page.click('[data-mode="pair"]');
      await check(page, 'birthA', width);
      await check(page, 'birthB', width);
      await open('#/couple?s=date');
      await check(page, 'partnerBirth', width);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
});
