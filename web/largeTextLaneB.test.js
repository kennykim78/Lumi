// Text at 200% (every font size and line height x2) at 360 and 390: board step labels and pair card words stay whole, a typed wrong birth date fits its field. At 100% nothing moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const css = name => fileURLToPath(new URL(`../public/assets/${name}`, import.meta.url));

const BOARD = '<section class="board-queue" style="margin:0 24px;overflow-wrap:anywhere"><div class="board-queue__acts">'
  + ['gather:모이기', 'open:카드 열기', 'wrap:마무리'].map(s => { const [act, label] = s.split(':'); return `<div class="board-queue__act" data-act="${act}"><div class="board-queue__bar"></div><div class="board-queue__act-label t-caption">${label}</div></div>`; }).join('')
  + '</div></section>';
const PAIR = '<div style="padding:0 24px"><div><div class="v2-step__deck v2-step__pair">'
  + '<div class="v2-step__pair-side"><p class="t-caption v2-step__pair-label">나</p><div class="v2-step__pair-empty"></div></div>'
  + '<span class="v2-step__pair-arrow" data-dir="to-me"></span>'
  + '<div class="v2-step__pair-side" data-holds="1"><p class="t-caption v2-step__pair-label">상대</p><div class="v2-step__pair-frame"><p class="t-caption v2-step__mean">새로 해보고 싶은 일은 부담이 적은 것부터 시작해봐요. 담당자에게 구체적으로 상의해봐요.</p></div></div>'
  + '</div></div></div>';
const birth = width => `<main class="onboarding-profile"><div class="onb-content"><div class="onb-birth"><input type="text" style="width:100%;box-sizing:border-box;border:1.5px solid;padding:18px 20px;padding-inline:min(20px,calc(50vw - 110px));font-size:30px;line-height:1.3;font-weight:300;letter-spacing:0.02em;" data-w="${width}" value="1990.13.40"></div></div></main>`;

async function measure(browser, html, width, scale) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  await page.setContent(`<!doctype html><html lang="ko"><head><meta name="viewport" content="width=device-width"></head><body>${html}</body></html>`);
  for (const name of ['tokens.css', 'tokens-v2.css', 'base.css', 'v2-today.css', 'v2-couple.css']) await page.addStyleTag({ path: css(name) });
  const got = await page.evaluate(scale => {
    const all = [...document.body.querySelectorAll('*')];
    const sizes = all.map(e => parseFloat(getComputedStyle(e).fontSize));
    if (scale !== 1) all.forEach((e, i) => { e.style.fontSize = `${sizes[i] * scale}px`; });
    const cut = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) for (const m of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      if (new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1) cut.push(m[0]);
    }
    const input = document.querySelector('input');
    const sides = [...document.querySelectorAll('.v2-step__pair-side')].map(e => e.getBoundingClientRect());
    return {
      cut, sides: sides.map(r => ({ top: Math.round(r.top), bottom: Math.round(r.bottom) })),
      input: input && { need: input.scrollWidth, has: input.clientWidth, size: parseFloat(getComputedStyle(input).fontSize) },
    };
  }, scale);
  await page.close();
  return got;
}

async function each(t, run) {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  for (const width of [360, 390]) for (const scale of [1, 2]) await run(browser, width, scale, `${width} x${scale}`);
}

test('board step labels keep each word whole', t => each(t, async (browser, width, scale, at) => {
  assert.deepEqual((await measure(browser, BOARD, width, scale)).cut, [], at);
}));

test('pair card: words stay whole; the two sides stack only when the text is large', t => each(t, async (browser, width, scale, at) => {
  const got = await measure(browser, PAIR, width, scale);
  assert.deepEqual(got.cut, [], at);
  if (scale === 1) assert.equal(got.sides[0].top, got.sides[1].top, `${at} side by side`);
  else assert.ok(got.sides[1].top >= got.sides[0].bottom, `${at} stacked`);
}));

test('a typed birth date fits its field', t => each(t, async (browser, width, scale, at) => {
  const { input } = await measure(browser, birth(width), width, scale);
  assert.ok(input.need <= input.has, `${at} ${input.need} > ${input.has}`);
  if (scale === 1) assert.equal(input.size, 30, `${at} size unchanged`);
}));
