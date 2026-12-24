// The birth notice opens the birth form: saving returns to the screen the notice stood on, its button reads 「저장하기」,
// and phone Back leaves no empty or repeated entry. Observes the real app in Chromium against the mock room API.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
const KO = JSON.parse(await readFile(join(ROOT, 'i18n/ko.json'), 'utf8'));

let server, base, browser;
before(async () => {
  if (SKIP) return;
  server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body = null;
    if (file.startsWith(ROOT)) { try { body = await readFile(file); } catch { body = null; } }
    if (body === null) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await (await import('playwright')).chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

const gate = (page) => page.getByRole('heading', { name: KO.flow.birthGateTitle, exact: true });

/** Home, then the notice on `route`. */
async function onGate(route) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block' });
  await context.addInitScript(() => {
    localStorage.setItem('lumi:anonId', 'anon-gate-back');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:introSeen', '1');
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.goto(`${base}/public/index.html`);
  await page.locator('[data-act="category"]').first().waitFor();
  await page.evaluate((h) => { location.hash = h; }, route);
  await gate(page).waitFor();
  return { context, page };
}

const openForm = async (page) => {
  await page.locator('#app a.btn--primary').click();
  await page.locator('[data-role="birth"]').waitFor();
};
const atHome = (page) => page.waitForFunction(() => location.hash === '' || location.hash === '#/', null, { timeout: 5000 });

for (const route of ['#/v2/couple', '#/v2/room', '#/v2/report', '#/v2/board']) {
  test(`saving from the notice on ${route} returns there, and one Back goes home`, { skip: SKIP, timeout: 120000 }, async () => {
    for (const reload of [false, true]) {
      const { context, page } = await onGate(route);
      await openForm(page);
      if (reload) { await page.reload(); await page.locator('[data-role="birth"]').waitFor(); }
      const start = page.locator('[data-act="start"]');
      assert.equal((await start.textContent()).trim(), KO.common.save);
      await page.locator('[data-role="birth"]').fill('1996.04.12');
      await start.click();
      await page.waitForFunction((r) => location.hash.split('?')[0] === r, route);
      await page.locator('[data-role="birth"]').first().waitFor({ state: 'detached' });
      await gate(page).waitFor({ state: 'detached' });
      await page.goBack();
      await atHome(page);
      await context.close();
    }
  });
}

test('Back from the form without saving returns to the notice, then home', { skip: SKIP, timeout: 120000 }, async () => {
  const { context, page } = await onGate('#/v2/couple');
  await openForm(page);
  await page.goBack();
  await gate(page).waitFor();
  assert.equal(await page.evaluate(() => location.hash), '#/v2/couple');
  await page.goBack();
  await atHome(page);
  await context.close();
});

test('the form opened elsewhere keeps its own button words', { skip: SKIP, timeout: 120000 }, async () => {
  const { context, page } = await onGate('#/v2/couple');
  await page.evaluate(() => { location.hash = '#/'; });
  await page.locator('[data-act="category"]').first().waitFor();
  await page.evaluate(() => { location.hash = '#/birth'; });
  await page.locator('[data-role="birth"]').waitFor();
  assert.equal((await page.locator('[data-act="start"]').textContent()).trim(), KO.birthLater.cta);
  await context.close();
});
