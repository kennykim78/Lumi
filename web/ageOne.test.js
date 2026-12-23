/**
 * First visit of the four-category home: one tap "15 or older" goes to home; "not yet" stores nothing.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fileRoutes, BASE } from './rc40TodayHarness.js';

test('first visit asks the age once, then opens home', async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 }, locale: 'ko-KR', reducedMotion: 'reduce', serviceWorkers: 'block' });
    await fileRoutes(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${BASE}/public/index.html#/`);
    const screen = (name) => page.locator(`[data-screen="${name}"]`);

    await screen('age-one').waitFor();
    assert.equal(await page.locator('[data-role="birth"]').count(), 0);

    await page.click('[data-act="ageNo"]');
    await screen('age-no').waitFor();
    assert.equal(await page.evaluate(() => localStorage.getItem('lumi:ageConfirmed')), null);
    await page.click('[data-act="ageBack"]');

    await page.click('[data-screen="age-one"] a');
    await page.getByRole('heading', { level: 1 }).or(page.locator('.screen-header')).first().waitFor();
    await page.locator('#app a').first().click();
    await screen('age-one').waitFor();

    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.click('[data-act="ageYes"]');
    await page.click('[data-act="intro-skip"]'); // intro cards follow the age question (Kenny 12/23)
    await page.locator('[data-act="createRoom"]').waitFor();
    assert.notEqual(await page.evaluate(() => localStorage.getItem('lumi:ageConfirmed')), null);

    await page.reload();
    await page.locator('[data-act="createRoom"]').waitFor();
    assert.equal(await screen('age-one').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
