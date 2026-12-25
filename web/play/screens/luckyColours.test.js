/* The lucky colour dot of the group result takes the colour of its name (2026-12-25-lucky-colours.html). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const names = locale => JSON.parse(read(`../../../content/${locale}/lucky.json`)).colors;

/* name, the token the approved mock paints it with */
const COLOURS = [
  ['청록', '--ok'], ['살구', '--mascot-sun-body'], ['라벤더', '--illus-number-frame'],
  ['연두', '--mascot-cloud-body'], ['코랄', '--lucky-coral'], ['아이보리', '--v2-die-face'],
  ['머스타드', '--mascot-star'], ['인디고', '--primary'], ['로즈', '--mascot-heart-body'],
  ['민트', '--share-mascot-partner-body'],
];
const LAVENDER = '--illus-number-frame';
const declared = (sheet, token) => new RegExp(`${token}:\\s*(#[0-9A-Fa-f]{6})\\b`).exec(read(`../../../public/assets/${sheet}.css`))?.[1];
const rgb = token => {
  const hex = declared('play-tokens', token);
  assert.ok(hex, token);
  return `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
};

test('the ten names listed here are the ten of the pack', () => {
  assert.deepEqual(names('ko'), COLOURS.map(([name]) => name));
});

test('the dot is painted as in the mock; ivory alone has a line; other names stay lavender', { skip }, async t => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const css = ['tokens', 'base', 'play-tokens', 'play'].map(name => read(`../../../public/assets/${name}.css`)).join('\n');
  const dots = [...COLOURS, ...[...names('vi'), 'unknown'].map(name => [name, LAVENDER])];
  await page.setContent(`<meta charset="utf-8"><style>${css}</style><div class="play-root"><div class="box"><div class="luck">${
    dots.map(([name]) => `<span><i data-color="${name}"></i></span>`).join('')}</div></div></div>`);
  const seen = await page.locator('.luck i').evaluateAll(nodes => nodes.map(node => {
    const s = getComputedStyle(node);
    return [s.backgroundColor, s.borderTopWidth, s.borderTopColor, node.getBoundingClientRect().width];
  }));
  dots.forEach(([name, token], i) => {
    assert.equal(seen[i][0], rgb(token), name);
    assert.equal(seen[i][1], name === '아이보리' ? '1px' : '0px', name);
    assert.equal(seen[i][3], seen[0][3], name);
  });
  assert.equal(seen[5][2], rgb('--border-strong'));
  // the copies in the play sheet are the app's own values
  for (const token of ['--v2-die-face', '--lucky-coral']) assert.equal(declared('play-tokens', token), declared('tokens', token), token);
});

test('the gathered page names the colour on its dot', () => {
  assert.match(read('./ending.js'), /dot\.setAttribute\('data-color', color\);/);
});
