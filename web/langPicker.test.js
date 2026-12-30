/** Plan 12/30 step 7: the settings language row and picker (approved mock lang-picker-1230).
 * Real app DOM, files served from disk, no server. Six languages are set only in this test's config.
 * Not covered: screen readers, other widths, native review of the other languages.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = new URL('../', import.meta.url);
const OUT = process.env.LANG_PICKER_OUT;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const SIX = ['ko', 'vi', 'en', 'ja', 'ru', 'zh-Hans'];

async function open(browser, config) {
  const context = await browser.newContext(fixedContextOptions({ viewport: { width: 360, height: 800 }, locale: 'ko-KR', serviceWorkers: 'block' }));
  await fixClock(context);
  await context.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('lumi:anonId', 'lang-picker-fixed');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:lang', 'ko');
  });
  await context.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    assert.equal(u.origin, 'http://settings.test');
    if (u.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: `window.LUMI_CONFIG = ${JSON.stringify(config)};` });
    if (u.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true, people: [] } });
    assert.ok(!u.pathname.split('/').includes('..'));
    try { return route.fulfill({ body: await readFile(new URL(u.pathname.slice(1), ROOT)), contentType: MIME[extname(u.pathname)] || 'application/octet-stream' }); }
    catch (e) { if (e.code !== 'ENOENT') throw e; return route.fulfill({ status: 404, body: '' }); }
  });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://settings.test/public/index.html#/settings', { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.locator('[data-row="name"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return { context, page, errors };
}

const shot = async (page, name) => {
  if (!OUT) return;
  await mkdir(OUT, { recursive: true });
  // A tall viewport instead of fullPage keeps the fixed tab bar at the bottom.
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await page.setViewportSize(size);
};
const checked = (page) => page.locator('[data-slot="language"] [role="radio"][aria-checked="true"]').getAttribute('data-lang');

test('no release list, or one language: no language row', async () => {
  const browser = await chromium.launch();
  try {
    for (const config of [{}, { languages: ['ko'] }]) {
      const { context, page, errors } = await open(browser, config);
      assert.equal(await page.locator('[data-row="language"], [data-slot="language"]').count(), 0);
      assert.deepEqual(errors, []);
      await context.close();
    }
  } finally { await browser.close(); }
});

test('six languages: row after music, radios, cancel keeps, save applies and returns focus', async () => {
  const browser = await chromium.launch();
  try {
    const { context, page, errors } = await open(browser, { languages: SIX, features: { v2Sound: true, v2Music: true, v2TodayTalk: true, v2Move: true } });
    const row = page.locator('[data-row="language"]'), slot = page.locator('[data-slot="language"]');
    assert.equal(await row.evaluate((r) => r.previousElementSibling.querySelector('[data-act]').dataset.act), 'toggle-music');
    assert.equal(await row.locator('.settings-row__value').textContent(), '한국어');
    await shot(page, 'row-360');

    await row.click();
    const radios = slot.locator('[role="radio"]');
    assert.deepEqual(await radios.allTextContents(), ['한국어', 'English', 'Tiếng Việt', '日本語', 'Русский', '简体中文']);
    assert.equal(await checked(page), 'ko');
    assert.deepEqual(await slot.locator('.settings-editor__actions button').allTextContents(), ['취소', '저장하기']);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    for (const box of await slot.locator('button').evaluateAll((list) => list.map((b) => b.getBoundingClientRect().height))) assert.ok(box >= 48);
    await shot(page, 'open-360');

    // Picking does not save; cancel drops the pick.
    await radios.nth(1).click();
    assert.equal(await checked(page), 'en');
    assert.equal(await page.evaluate(() => localStorage.getItem('lumi:lang')), 'ko');
    await slot.getByRole('button', { name: '취소', exact: true }).click();
    assert.equal(await slot.isHidden(), true);
    await row.click();
    assert.equal(await checked(page), 'ko');

    // Saving the current language only closes the list.
    await slot.getByRole('button', { name: '저장하기', exact: true }).click();
    assert.equal(await slot.isHidden(), true);

    await row.click();
    await radios.nth(1).click();
    await Promise.all([page.waitForEvent('load'), slot.getByRole('button', { name: '저장하기', exact: true }).click()]);
    await page.waitForFunction(() => document.activeElement?.dataset?.row === 'language');
    assert.equal(await page.evaluate(() => localStorage.getItem('lumi:lang')), 'en');
    assert.equal(await page.evaluate(() => location.hash), '#/settings');
    assert.equal(await row.locator('.settings-row__value').textContent(), 'English');
    assert.deepEqual(errors, []);
    await context.close();
  } finally { await browser.close(); }
});
