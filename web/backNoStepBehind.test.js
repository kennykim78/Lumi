// The on-screen back button must not leave the screen it closed one step behind the phone's back button.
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

// [screen, where its back button goes]
const SCREENS = [
  ['#/today', '#/'],
  ['#/today?s=work', '#/'],
  ['#/ritual', '#/today'],
  ['#/party', '#/'],
  ['#/legal/privacy', '#/settings'],
  ['#/legal/terms', '#/settings'],
  ['#/v2/couple', '#/v2'],
  ['#/v2/curious', '#/v2/couple'],
  ['#/v2/report', '#/settings'],
  ['#/v2/board', '#/v2'],
  ['#/v2/cards', '#/today'],
  ['#/v2/send', '#/today'],
  ['#/v2/week', '#/v2/cards'],
];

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

const seed = () => {
  localStorage.setItem('lumi:anonId', 'anon-back');
  localStorage.setItem('lumi:ageConfirmed', '1');
  localStorage.setItem('lumi:introSeen', '1');
  localStorage.setItem('lumi:selfBirth', '1998-03-14');
};
const findBack = () => [...document.querySelectorAll('button,a,[data-act=back]')].find((e) => e.checkVisibility({ visibilityProperty: true })
  &&(e.dataset.act === 'back' || /^\s*‹/.test(e.textContent) || /뒤로/.test(e.getAttribute('aria-label') || '') || /뒤로$/.test(e.textContent.trim())));
const hashIs = (page, want) => page.waitForFunction((h) => (location.hash || '#/') === h, want, { timeout: 5000 });

async function pressBack(page, route) {
  // A loading header's mark can be swapped for the screen's own between finding and clicking it
  // (#/today), so look again when a click does not land.
  for (const until = Date.now() + 15000; ;) {
    await page.waitForFunction(findBack, null, { timeout: 15000 });
    const el = (await page.evaluateHandle(findBack)).asElement();
    assert.ok(el, `${route}: no back button`);
    try {
      return await el.click({ timeout: 1000 });
    } catch (e) {
      if (Date.now() > until) throw e;
    }
  }
}

test('back button: no screen left behind, direct entry stays in the app', { skip: SKIP, timeout: 240000 }, async () => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const failures = [];
  try {
    for (const [route, dest] of SCREENS) {
      for (const from of ['home', 'destination', 'direct']) {
        const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' });
        await ctx.addInitScript(seed);
        const page = await ctx.newPage();
        page.setDefaultTimeout(20000);
        try {
          if (from === 'direct') {
            await page.goto(`${base}/public/index.html${route}`);
          } else {
            await page.goto(`${base}/public/index.html#/`);
            await page.locator('[data-act="createRoom"]').waitFor();
            if (from === 'destination' && dest !== '#/') {
              await page.evaluate((h) => { location.hash = h; }, dest);
              await hashIs(page, dest);
            }
            await page.evaluate((h) => { location.hash = h; }, route);
          }
          await hashIs(page, route);
          await pressBack(page, route);
          await hashIs(page, dest);
          if (from !== 'direct') {
            // One press of the phone's button from the destination: the screen before it, never the closed one.
            if (dest !== '#/') {
              await page.goBack();
              await hashIs(page, '#/');
            }
          }
        } catch (e) {
          failures.push(`${route} from ${from}: ${String(e.message).split('\n')[0]} (at ${await page.evaluate(() => location.hash).catch(() => '?')})`);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  assert.deepEqual(failures, []);
});
