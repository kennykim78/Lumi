/* Speeds and delays of the pictures as approved-mocks/2026-12-22_mock-group.html sets them.
 * Observes: computed animations of the real style sheets (base.css art rules included) on synthetic markup in Chromium,
 * and where the rain of frame 100 sits in the source. Does not observe: the real screens, or how it looks. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { face } from './art/base.js';

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';
const css = name => readFileSync(new URL(`../../public/assets/${name}.css`, import.meta.url), 'utf8');

const heart = face('heart', { width: 60 });
const how = name => `<div class="sheet"><ul class="${name}">${'<li><span><svg></svg></span></li>'.repeat(3)}</ul></div>`;
const mv = '<svg><g class="mv"></g></svg>';

/* [selector, animation name, seconds, delay] */
const CASES = {
  'play-nunchi': [`<svg><path class="crownhop"></path><g class="cf"></g></svg>${how('nc-how')}<div class="votes">${mv}</div>`, [
    ['.crownhop', 'play-nunchi-crown', '2.4s'], ['.cf', 'play-nunchi-fall', '2.8s'],
    ['.nc-how li:nth-child(2) svg', 'play-nudge', '6s', '1s'], ['.nc-how li:nth-child(3) svg', 'play-nudge', '6s', '2s'],
  ]],
  'play': ['<div class="sum"><svg><g class="mv"></g></svg></div>', [['.sum .mv', 'play-sway', '6s']]],
  'play-gauge': [`<svg><g class="slide"></g></svg>${how('gg-how')}`, [
    ['.slide', 'play-gauge-slide', '1.3s'],
    ['.gg-how li:nth-child(2) svg', 'play-nudge', '6s', '1s'], ['.gg-how li:nth-child(3) svg', 'play-nudge', '6s', '2s'],
  ]],
  'play-mafia': [`<div class="sum">${mv}</div>`, [['.sum .mv', 'play-sway', '6s']]],
  'play-together': [`<div class="together"><div class="sum">${mv}</div><div class="votes">${mv}</div></div>`, [
    ['.sum .mv', 'play-sway', '6s'], ['.votes .mv', 'play-sway', '4.8s'],
  ]],
  'play-mind': [`<div class="mind"><div class="votes">${mv}</div></div>`, [['.votes .mv', 'play-sway', '4.8s']]],
  'play-ideal': [`<div class="ideal"><button class="ask-min">${mv}</button><div class="polaroid"></div></div>`, [
    ['.ask-min .mv', 'play-sway', '4.8s'], ['.polaroid', 'play-rockabit', '4s'],
  ]],
};

async function open(t, html, sheets) {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await page.setContent(`<style>${['base', 'play-tokens', 'play', ...sheets].map(css).join('\n')}</style><div class="play-root">${html}</div>`);
  return (selector, ...keys) => page.locator(selector).first().evaluate((node, keys) => keys.map(key => getComputedStyle(node)[key]), keys);
}

for (const [sheet, [html, cases]] of Object.entries(CASES)) {
  test(`mock motion: ${sheet}`, { skip }, async t => {
    const style = await open(t, html, [sheet]);
    for (const [selector, name, duration, delay] of cases) {
      assert.deepEqual(await style(selector, 'animationName', 'animationDuration'), [name, duration], selector);
      if (delay) assert.deepEqual(await style(selector, 'animationDelay'), [delay], selector);
    }
  });
}

test('mock motion: eyes that already blink or look get no second blink from the app-wide art rule', { skip }, async t => {
  const style = await open(t, `<div id="eye">${heart}</div><svg><g class="look"><circle id="look" r="3" fill="var(--mascot-heart-ink)"></circle></g></svg>`, []);
  assert.deepEqual(await style('#eye .eye', 'animationName'), ['play-blink']);
  assert.deepEqual(await style('#eye .eye circle', 'animationName'), ['none']);
  assert.deepEqual(await style('#look', 'animationName'), ['none']);
});

test('mock motion: the rain of frame 100 slides inside the swaying cloud', () => {
  const source = readFileSync(new URL('./screens/nunchi.js', import.meta.url), 'utf8');
  assert.match(source, /const RAIN = '<path class="slide" /);
  assert.ok(source.includes('<g class="mv">${RAIN}${CLOUD}</g>'));
  assert.match(css('play-nunchi'), /\.slide \{[^}]*play-nunchi-slide 1\.3s/);
});
