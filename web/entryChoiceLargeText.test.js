/** Entry choices (couple relation, group order): with large text the words take their own line, not a narrow column. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const read = (name) => readFileSync(new URL(`../public/assets/${name}`, import.meta.url), 'utf8');
const css = read('entry-screens.css');

test('the label moves under the icon at 200% text and stays beside it at 100%', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const [button, words] of [['entry-couple__choice', 'entry-couple__words'], ['entry-group__option', 'entry-group__label']]) {
      for (const [size, beside] of [[16, true], [32, false]]) {
        await page.setContent(`<style>${css}</style><button class="${button}" style="width:200px;gap:12px;padding:12px;font-size:${size}px"><span style="flex:none;width:48px;height:48px"></span><span class="${words}">가나다</span></button>`);
        const [icon, label] = await page.locator('button > span').evaluateAll((all) => all.map((s) => s.getBoundingClientRect().toJSON()));
        assert.equal(label.left >= icon.right, beside, `${button} at ${size}px`);
      }
    }
  } finally {
    await browser.close();
  }
});

test('240px screens narrow the date input padding', () => {
  assert.match(read('v2-today.css'), /@media \(max-width: 300px\) \{ \.v2-steps \.v2-skeleton__target-input \{ padding-inline: var\(--space-sm\); \} \}/);
});
