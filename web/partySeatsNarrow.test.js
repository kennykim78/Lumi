/** Party seats: fewer columns when the screen is narrow or the text is large, so names and the waiting line keep whole words. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const source = readFileSync(new URL('./screens/join-waiting.js', import.meta.url), 'utf8');
const styles = source.match(/export const SEAT_CSS = `<style>([\s\S]*?)<\/style>`;/)[1];

async function columns(page, width, fontSize) {
  await page.setContent(`<style>body{margin:0;font-size:${fontSize}px}${styles}</style><div class="jw-seats" style="width:${width}px"><div class="party-roster__list">${'<div class="party-roster__row">a</div>'.repeat(4)}</div></div>`);
  return page.locator('.party-roster__list').evaluate((e) => getComputedStyle(e).gridTemplateColumns.split(' ').length);
}

test('four seats in a row at 360px, two at 240px or at 200% text', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    assert.equal(await columns(page, 300, 16), 4, '360px screen');
    assert.equal(await columns(page, 182, 16), 2, '240px screen');
    assert.equal(await columns(page, 300, 32), 2, '200% text');
  } finally {
    await browser.close();
  }
});
