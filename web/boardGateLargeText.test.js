// The board card list sets overflow-wrap: anywhere around the gate, as here. The two consent buttons on the spicy card gate keep each Korean word on one line at 200% text (base.css keep-all rule).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const css = name => fileURLToPath(new URL(`../public/assets/${name}`, import.meta.url));

test('spicy gate buttons: side by side at 100%, no word cut in the middle at 200%', async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const width of [360, 390]) for (const scale of [1, 2]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.setContent('<!doctype html><html lang="ko"><body><div style="padding:0 ' + (width === 360 ? 45 : 54) + 'px;overflow-wrap:anywhere"><div class="board-queue__gate"><div class="board-queue__gate-row">'
      + '<button class="btn btn--ghost tap board-queue__gate-btn">오늘은 넘길게요</button>'
      + '<button class="btn btn--ghost tap board-queue__gate-btn">우리 그런 사이예요</button></div></div></div></body></html>');
    for (const name of ['tokens.css', 'base.css']) await page.addStyleTag({ path: css(name) });
    const got = await page.evaluate(scale => {
      const buttons = [...document.querySelectorAll('button')];
      for (const b of buttons) b.style.fontSize = `${parseFloat(getComputedStyle(b).fontSize) * scale}px`;
      const cut = [];
      for (const b of buttons) {
        const node = b.firstChild;
        for (const m of node.data.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) cut.push(m[0]);
        }
      }
      const row = document.querySelector('.board-queue__gate-row').getBoundingClientRect();
      const boxes = buttons.map(b => b.getBoundingClientRect());
      return { cut, tops: boxes.map(r => Math.round(r.top)), out: boxes.some(r => r.right > row.right + 1) };
    }, scale);
    assert.deepEqual(got.cut, [], `${width} x${scale}`);
    assert.equal(got.out, false, `${width} x${scale} inside the card`);
    if (scale === 1) assert.equal(got.tops[0], got.tops[1], `${width} side by side`);
    await page.close();
  }
});
