/**
 * Report and compatibility: a text pack that cannot be loaded shows one message with a retry, and the retry opens the screen.
 * Observes: the real app in Chromium against the mock API, with one pack request blocked.
 * Does not observe: real phones, slow networks (only refused requests), Vietnamese.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { handleMockApi } from '../tools/mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const RETRY = '[data-act="v2-pack-retry"]';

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

async function open(hash, pack, down = true, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await ctx.addInitScript((more) => {
    for (const [k, v] of Object.entries({ introSeen: '1', ageConfirmed: '1', lang: 'ko', selfBirth: '1996-04-12', flagOverrides: '{"v2CoworkerTalk":false}', ...more })) localStorage.setItem('lumi:' + k, v);
  }, extra);
  const page = await ctx.newPage();
  page.setDefaultTimeout(10000);
  const net = { down }, errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route((url) => url.pathname.endsWith(`/ko/_v2/${pack}.json`), (route) => (net.down ? route.abort() : route.continue()));
  await page.goto(`${base}/public/index.html${hash}`);
  return { ctx, page, net, errors };
}
async function start(page, face) {
  await page.click(`.entry-couple__choice[data-face=${face}]`);
  await page.fill('.v2-skeleton__target-input', '19950321');
  await page.click('.v2-skeleton__go');
}
async function oneMessage(page) {
  await page.waitForSelector(RETRY);
  assert.equal(await page.getByText(KO.v2steps.packMissing).count(), 1);
  assert.equal(await page.locator(RETRY).count(), 1);
  assert.equal(await page.locator(RETRY).textContent(), KO.common.retry);
}

test('report: retry fails once more, then opens the report with focus on its first line', async () => {
  const { ctx, page, net, errors } = await open('#/v2/report', 'report');
  await oneMessage(page);
  await page.click(RETRY);
  await page.waitForFunction((sel) => document.activeElement?.matches(sel), RETRY);
  await oneMessage(page);
  net.down = false;
  await page.click(RETRY);
  await page.waitForSelector('.v2-report__flow-row');
  assert.equal(await page.locator(RETRY).count(), 0);
  await page.waitForFunction(() => document.activeElement?.matches('.v2-report__line'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('report: a loading line shows while retrying, and a broken pack ends in the retry message, not a blank screen', async () => {
  const { ctx, page } = await open('#/v2/report', 'report');
  await oneMessage(page);
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  await page.route((url) => url.pathname.endsWith('/ko/_v2/report.json'), async (route) => { await held; await route.fulfill({ contentType: 'application/json', body: '{}' }); });
  await page.click(RETRY);
  await page.waitForSelector('.v2-report__body [role="status"]');
  assert.equal(await page.locator('.v2-report__body [role="status"]').textContent(), KO.common.loading);
  release();
  await page.waitForSelector(RETRY);
  await oneMessage(page);
  assert.equal(await page.locator('.v2-report__section').count(), 0);
  await ctx.close();
});

test('compatibility form: pressing start again keeps one message, and retry reads the birthday in the form', async () => {
  const { ctx, page, net, errors } = await open('#/couple', 'tarot');
  await start(page, 'work');
  await oneMessage(page);
  await page.click('.v2-skeleton__go');
  await page.waitForTimeout(600);
  await oneMessage(page);
  await page.fill('.v2-skeleton__target-input', '19940721');
  net.down = false;
  await page.click(RETRY);
  await page.waitForSelector('.v2-today-result__heading');
  assert.equal(await page.locator(RETRY).count(), 0);
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lumi:action:couple:')));
  assert.equal(keys.length, 1);
  assert.match(keys[0], /1994-07-21/);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("their today: one message however often the form is sent, and retry keeps the input", async () => {
  const { ctx, page, net, errors } = await open('#/v2/curious', 'step');
  await page.fill('.v2-skeleton__target-input', '19950321');
  await page.click('.v2-skeleton__go');
  await oneMessage(page);
  await page.click('.v2-skeleton__go');
  await page.waitForTimeout(600);
  await oneMessage(page);
  assert.equal(await page.inputValue('.v2-skeleton__target-input'), '1995.03.21');
  net.down = false;
  await page.click(RETRY);
  await page.waitForSelector('.v2-step__signal0');
  assert.equal(await page.locator(RETRY).count(), 0);
  assert.equal(await page.getByText(KO.v2steps.packMissing).count(), 0);
  await page.waitForFunction(() => document.activeElement?.matches('.v2-step__signal0'));
  assert.deepEqual(errors, []);
  await ctx.close();
});

// With the form hidden the retry button is removed by the retry itself, so focus must be handed on.
const focusOn = (page, sel) => page.waitForFunction((s) => document.activeElement?.matches(s), sel);
async function failThenOpen(page, net, landing) {
  await oneMessage(page);
  await page.focus(RETRY);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await focusOn(page, RETRY);
  net.down = false;
  await page.keyboard.press('Enter');
  await page.waitForSelector(landing);
  await focusOn(page, landing);
}

test('their today with a handed-over person: focus goes to the new retry button, then to the result line', async () => {
  const { ctx, page, net, errors } = await open('#/today?s=work', 'step');
  await page.waitForSelector('[data-drawer]');
  await page.evaluate(async () => {
    const { holdCoupleScene } = await import('/web/v2CoupleHold.js');
    holdCoupleScene('k', document.createElement('div'), '#/couple', '#/v2/curious', { birth: '1995-03-21' });
    location.hash = '#/v2/curious';
  });
  await failThenOpen(page, net, '.v2-step__signal0');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('compatibility with a person from the address: focus goes to the new retry button, then to the result heading', async () => {
  const people = JSON.stringify([{ id: 'p2', nickname: 'SY', birth: '1994-03-02', relation: 'friend' }]);
  const { ctx, page, net, errors } = await open('#/v2/couple?p=p2', 'tarot', true, { people });
  await page.click('.entry-couple__choice[data-face=work]');
  await failThenOpen(page, net, '.v2-today-result__heading');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test("today's friend chat after a reload: retry brings the chat back, not the start", async () => {
  const { ctx, page, net, errors } = await open('#/couple', 'tarot', false);
  await start(page, 'friend');
  await page.click('[data-friend-action="often"]');
  await page.waitForFunction(() => Object.entries(localStorage).some(([k, v]) => k.startsWith('lumi:action:couple:') && JSON.parse(v).talk));
  net.down = true;
  await page.reload();
  await oneMessage(page);
  net.down = false;
  await page.click(RETRY);
  await page.waitForSelector('.v2-friend-talk');
  assert.equal(await page.locator('[data-friend-action="often"]').count(), 0, 'the answered question is not asked again');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('work: after submit, keyboard focus is on the new screen, not on the page body', async () => {
  for (const key of ['focus', 'school', 'present']) {
    const { ctx, page, errors } = await open('#/today?s=work', 'none', false);
    if (key === 'school') await page.click('[data-tab="school"]');
    await page.click(`[data-drawer="${key}"] [data-role="face"]`);
    await page.click(`[data-more="${key}"]`);
    await page.waitForSelector(`[data-more="${key}"]`, { state: 'hidden' });
    await page.waitForTimeout(600);
    const focused = await page.evaluate(() => `${document.activeElement?.tagName} .${document.activeElement?.className} ${document.activeElement?.getAttribute('data-anchor') || ''}`);
    assert.ok(!focused.startsWith('BODY'), `${key}: ${focused}`);
    assert.deepEqual(errors, []);
    await ctx.close();
  }
});
