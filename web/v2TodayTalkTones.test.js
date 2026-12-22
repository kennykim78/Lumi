/** Today chat tone buttons: large text wraps the row, never a label in the middle of a word. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const source = readFileSync(new URL('./screens/v2-today-talk.js', import.meta.url), 'utf8');
const styles = source.match(/const STYLES = `([\s\S]*?)`;/)[1];
const WORDS = ['부드럽게', '솔직하게', '짧게'];

// 264px is the room inside the result card on a 360px screen.
async function rows(page, fontSize) {
  await page.setContent(`<style>${styles}</style><div class="v2-talk" style="margin:0;width:264px"><div class="v2-talk__tones">${WORDS.map((w) => `<button type="button" style="font-size:${fontSize}px">${w}</button>`).join('')}</div></div>`);
  return page.locator('button').evaluateAll((all) => all.map((b) => {
    const range = document.createRange();
    range.selectNodeContents(b);
    const r = b.getBoundingClientRect();
    return { lines: range.getClientRects().length, top: Math.round(r.top), width: r.width, height: r.height };
  }));
}

test('tone buttons keep each label on one line at 200% text and one row at 100%', async () => {
  assert.ok(styles.includes('.v2-talk__tones'));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    const normal = await rows(page, 14);
    assert.equal(new Set(normal.map((b) => b.top)).size, 1, 'one row at 100%');
    assert.ok(normal.every((b) => b.width >= 44 && b.height >= 44));
    const large = await rows(page, 28);
    assert.deepEqual(large.map((b) => b.lines), [1, 1, 1], 'no label splits at 200%');
  } finally {
    await browser.close();
  }
});
