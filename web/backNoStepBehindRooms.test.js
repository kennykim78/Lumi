// The on-screen back button must not leave the closed screen behind the phone's Back button:
// a past meetup opened directly or reloaded, and the guest's waiting room on join.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright missing'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (await handleMockApi(req, res, url)) return;
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end(); return; }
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
  localStorage.setItem('lumi:history', JSON.stringify([{ roomId: 'r1', savedAt: Date.now(), members: [], cards: [] }]));
};
// What the phone's Back can reach: path and hash of the entries up to the current one (in brackets).
const stack = (page) => page.evaluate(() => navigation.entries().slice(0, navigation.currentEntry.index + 1).map((e) => {
  const u = new URL(e.url);
  const s = `${u.pathname.split('/').pop()}${u.hash || '#/'}`;
  return e.index === navigation.currentEntry.index ? `[${s}]` : s;
}));

async function withPage(run) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR' });
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    await run(page, base);
  } finally {
    await browser.close();
    server.close();
  }
}
const atHome = (page) => page.waitForFunction(() => location.pathname.endsWith('index.html') && (location.hash || '#/') === '#/');

test('a past meetup opened directly or reloaded: back goes home and is not left behind', { skip: SKIP, timeout: 120000 }, async () => {
  await withPage(async (page, base) => {
    const pressBack = async () => {
      await page.locator('[data-act="back"]').click();
      await atHome(page);
    };
    await page.goto(`${base}/public/index.html#/history/r1`);
    await pressBack();
    assert.deepEqual(await stack(page), ['[index.html#/]']);

    await page.evaluate(() => { location.hash = '#/history'; });
    await page.locator('a[href="#/history/r1"]').click();
    await page.locator('[data-act="back"]').waitFor();
    await page.reload();
    await page.locator('[data-act="back"]').waitFor();
    await pressBack();
    assert.deepEqual(await stack(page), ['index.html#/', 'index.html#/history', '[index.html#/]']);
  });
});

for (const [from, fromApp] of [['a direct link', false], ['the app', true]]) {
  test(`guest waiting room reached from ${from}: back goes home and the room is not left behind`, { skip: SKIP, timeout: 120000 }, async () => {
    await withPage(async (page, base) => {
      const made = await (await fetch(`${base}/api/room.php?action=create`, { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ country: 'kr', locale: 'ko', birth: '1990-01-01', nickname: 'H', kind: 'party' }) })).json();
      if (fromApp) {
        await page.goto(`${base}/public/index.html#/`);
        await page.locator('[data-act="createRoom"]').waitFor();
      }
      await page.goto(`${base}/public/join.html?room=${made.roomId}`);
      await page.locator('input').first().fill('1995.03.15');
      await page.locator('[data-act="join"]').click();
      await page.locator('[data-act="back"]').click();
      await atHome(page);
      // Came from home: stepped back onto it. Opened directly: home took the room's place.
      assert.deepEqual(await stack(page), ['[index.html#/]']);
    });
  });
}
