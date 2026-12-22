/**
 * A two-person room whose first read fails on reload must not stay a group room.
 * Observes: public/join.html + web/join.js in Chromium against the mock room API.
 * Does not observe: the real api/room.php, real phones.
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

const api = async (action, body) => {
  const r = await fetch(`${base}/api/room.php?action=${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());

const FAILURES = [
  ['a cut connection', (route) => route.abort()],
  ['a server error', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"db_error"}' })],
];

/** Opens join.html as an already joined guest whose first room read fails. */
async function reload({ kind, day, fail }) {
  const room = await api('create', { country: 'KR', locale: 'ko', birth: '1990-05-17', nickname: '하나', kind, ...(day ? { day } : {}) });
  const guest = await api('join', { roomId: room.roomId, birth: '1992-03-04', nickname: '두리', ...(day ? { pair: true } : {}) });
  assert.ok(guest.memberId, JSON.stringify(guest));
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  await page.addInitScript(([roomId, memberId]) => {
    for (const k of ['introSeen', 'ageConfirmed']) localStorage.setItem('lumi:' + k, '1');
    localStorage.setItem('lumi:lang', 'ko');
    sessionStorage.setItem(`lumi:room:${roomId}:member`, memberId);
  }, [room.roomId, guest.memberId]);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let gets = 0;
  await page.route((url) => url.searchParams.get('action') === 'get', (route) => (++gets === 1 ? fail(route) : route.continue()));
  await page.goto(`${base}/public/join.html?room=${room.roomId}#board`);
  return { ctx, page, errors, gets: () => gets };
}
const groupWaiting = (page) => page.locator('[data-act="openBoard"]').count();

for (const [name, fail] of FAILURES) {
  for (const day of [today(), null]) {
    test(`a two-person room (${day ? 'v2' : 'v1'}) after ${name} shows the two-person screen`, async () => {
      const { ctx, page, errors, gets } = await reload({ kind: 'pair', day, fail });
      await page.waitForFunction(() => !document.querySelector('[data-role="roster"]') && !location.hash && document.querySelector('#app .screen-bleed, #app .t-h2'), null, { timeout: 12000 });
      assert.equal(await groupWaiting(page), 0);
      assert.equal(await page.locator('[data-kind]').count(), 0, 'no group board');
      const settled = gets();
      await sleep(3500);
      assert.equal(gets(), settled, 'no more room reads');
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  }
  test(`a party room after ${name} stays a group room`, async () => {
    const { ctx, page, errors } = await reload({ kind: 'party', fail });
    await page.waitForFunction(() => document.querySelector('[data-role="roster"]')?.textContent.includes('두리'), null, { timeout: 12000 });
    assert.equal(await groupWaiting(page), 1);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}
