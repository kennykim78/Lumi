// The birth notice (a route that needs a birth date): its main button goes to the birth form, so it must not read "go home".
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

test('birth notice: the button to the birth date says so, and only the home button says home', { skip: SKIP, timeout: 120000 }, async () => {
  const { chromium } = await import('playwright');
  const ko = JSON.parse(await readFile(join(ROOT, 'i18n/ko.json'), 'utf8'));
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' });
    await ctx.addInitScript(() => {
      localStorage.setItem('lumi:anonId', 'anon-gate');
      localStorage.setItem('lumi:ageConfirmed', '1');
      localStorage.setItem('lumi:introSeen', '1');
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(`${base}/public/index.html#/v2/couple`);
    const enter = page.locator('#app a.btn--primary[href="#/birth"]');
    await enter.waitFor();
    assert.equal((await enter.textContent()).trim(), ko.curious.selfGateCta);
    assert.equal((await page.locator('#app a.btn--ghost[href="#/"]').textContent()).trim(), ko.common.goHome);
    // MAIN 12/25: the button opens the birth form itself, so the body no longer sends people to home and settings.
    assert.equal((await page.locator('#app [data-birth-gate] p.t-body').textContent()).trim(), '이 내용을 보려면 내 생일 정보가 필요해요.');
  } finally {
    await browser.close();
    server.close();
  }
});
