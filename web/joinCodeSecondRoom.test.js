/**
 * A guest who joined one room by code can enter another room by code in the same tab.
 * Observes: public/join.html + web/join.js in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones, the app's own "enter with code" button
 * (the test makes the same plain link navigation that the button makes).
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

const createRoom = async (nickname) => {
  const r = await fetch(`${base}/api/room.php?action=create`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ country: 'KR', locale: 'ko', birth: '1990-05-17', nickname, kind: 'party' }),
  });
  return r.json();
};

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  await page.addInitScript(() => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/public/join.html`);
  return { ctx, page, errors };
}
async function enterByCode(page, code, nickname) {
  await page.fill('[data-role="code"]', code);
  await page.fill('[data-role="birth"]', '19920304');
  await page.fill('[data-role="nick"]', nickname);
  await page.click('[data-act="join"]');
}
/** Waits for the waiting room that lists this host, or fails. */
const inRoomOf = (page, host) => page.locator('[data-role="roster"]', { hasText: host }).waitFor();
/** The app's "enter with code" is a plain link navigation to join.html without `room`. */
async function appThenEnterCode(page) {
  await page.goto(`${base}/public/index.html#/`);
  await Promise.all([
    page.waitForURL('**/join.html'),
    page.evaluate(() => { location.href = new URL('join.html', location.href).toString(); }),
  ]);
}

test('after room A, "enter with code" shows the code field and room B survives a reload', async () => {
  const a = await createRoom('가람');
  const b = await createRoom('나래');
  const { ctx, page, errors } = await open();
  await enterByCode(page, a.code, '두리');
  await inRoomOf(page, '가람');
  await appThenEnterCode(page);
  await page.locator('[data-role="code"]').waitFor();
  await enterByCode(page, b.code, '두리');
  await inRoomOf(page, '나래');
  await page.reload();
  await inRoomOf(page, '나래');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the code form asked for from a room survives reload and leave-then-Back', async () => {
  const a = await createRoom('가람');
  const { ctx, page, errors } = await open();
  await enterByCode(page, a.code, '두리');
  await inRoomOf(page, '가람');
  await appThenEnterCode(page);
  await page.locator('[data-role="code"]').waitFor();
  await page.reload();
  await page.locator('[data-role="code"]').waitFor();
  await page.goto(`${base}/public/index.html#/`);
  await page.goBack();
  await page.locator('[data-role="code"]').waitFor();
  // Entering the same room again from that form returns to resume-on-reload.
  await enterByCode(page, a.code, '두리');
  await inRoomOf(page, '가람');
  await page.reload();
  await inRoomOf(page, '가람');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('reload and browser Back still return to the joined room', async () => {
  const a = await createRoom('가람');
  const { ctx, page, errors } = await open();
  await enterByCode(page, a.code, '두리');
  await inRoomOf(page, '가람');
  await page.reload();
  await inRoomOf(page, '가람');
  await page.goto(`${base}/public/index.html#/`);
  await page.goBack();
  await inRoomOf(page, '가람');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('a wrong room code keeps the form and puts the message at the code field', async () => {
  const { ctx, page, errors } = await open();
  await enterByCode(page, '000000', '두리');
  await page.waitForTimeout(800);
  assert.equal(await page.locator('[data-role="code"]').count(), 1, 'the form stays');
  assert.equal(await page.inputValue('[data-role="nick"]'), '두리');
  assert.equal(await page.inputValue('[data-role="birth"]'), '1992.03.04');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-role')), 'code');
  assert.deepEqual(errors, []);
  await ctx.close();
});
