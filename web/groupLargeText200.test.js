/**
 * Group screens with page zoom 200% on a small phone (360x780 -> 180x390 CSS px).
 * Observes: public/index.html and public/join.html in Chromium against the mock room API,
 * and the same screens at 390 px, which must keep their normal layout.
 * Does not observe: real phones, Safari, text-only zoom (the type scale is in px).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const ZOOMED = { width: 180, height: 390 };
const NORMAL = { width: 390, height: 844 };

let server, base, browser;
before(async () => {
  server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await (await import('playwright')).chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

async function open(viewport) {
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    localStorage.setItem('lumi:selfBirth', '1990-01-01'); localStorage.setItem('lumi:selfName', '호스트'); localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await ctx.newPage();
  await page.goto(`${base}/public/index.html#/party`);
  return { ctx, page };
}

async function waitingRoom(viewport) {
  const { ctx, page } = await open(viewport);
  await page.locator('[data-act="create"]').click();
  await page.waitForSelector('[data-act="toggleSpicy"]', { state: 'attached' });
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  return { ctx, page, roomId };
}

const titleLines = (page) => page.locator('.jw-title').evaluate((el) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
});
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('waiting room at 200%: the title is one line and the page does not scroll sideways', async () => {
  const { ctx, page } = await waitingRoom(ZOOMED);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await titleLines(page), 1);
  assert.equal(await sideways(page), 0);
  const out = await page.locator('[role="switch"]').evaluate((el) => el.querySelector('[data-role="track"]').getBoundingClientRect().right - el.getBoundingClientRect().right);
  assert.ok(out <= 0, `the switch sticks out of its card by ${out}px`);
  await ctx.close();
});

test('guest join form at 200%: the birth date example is not cut', async () => {
  const room = await waitingRoom(NORMAL);
  const ctx = await browser.newContext({ viewport: ZOOMED, serviceWorkers: 'block' });
  await ctx.addInitScript(() => localStorage.setItem('lumi:lang', 'ko'));
  const page = await ctx.newPage();
  await page.goto(`${base}/public/join.html?room=${room.roomId}`);
  const input = page.locator('[data-role="birth"]');
  await input.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const { need, have } = await input.evaluate((el) => {
    const hint = getComputedStyle(el, '::placeholder');
    const probe = document.createElement('span');
    probe.textContent = el.placeholder;
    for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing']) probe.style[p] = hint[p];
    probe.style.whiteSpace = 'nowrap';
    probe.style.position = 'absolute';
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    const own = getComputedStyle(el);
    return { need: width, have: el.clientWidth - parseFloat(own.paddingLeft) - parseFloat(own.paddingRight) };
  });
  assert.ok(need <= have, `example needs ${need}px, the field has ${have}px`);
  await ctx.close();
  await room.ctx.close();
});

const columns = async (viewport) => {
  const { ctx, page, roomId } = await waitingRoom(viewport);
  await fetch(`${base}/api/room.php?action=join`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId, birth: '1995-03-15', nickname: '둘째' }) });
  const play = page.locator('[data-act="play"]');
  await play.waitFor();
  await play.click();
  await page.locator('.play-root .game').first().waitFor();
  const count = await page.locator('.play-root .games').first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  await ctx.close();
  return count;
};

test('play list: one column at 200%, two columns at normal size', async () => {
  assert.equal(await columns(ZOOMED), 1);
  assert.equal(await columns(NORMAL), 2);
});

test('waiting room at normal size keeps the switch and the title in one row', async () => {
  const { ctx, page } = await waitingRoom(NORMAL);
  assert.equal(await titleLines(page), 1);
  assert.equal(await page.locator('[role="switch"]').evaluate((el) => getComputedStyle(el).paddingLeft), '14px');
  assert.equal(await page.locator('.jw-head').evaluate((el) => getComputedStyle(el).flexWrap), 'nowrap');
  await ctx.close();
});
