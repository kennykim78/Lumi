/* Moments of the pictures (play.css): eyes shut, peek, hop, droop.
 * Observes: the real style sheets on real faces in Chromium, with motion on and with reduced motion, and that a
 * reaction moves nothing around the picture. Does not observe: whether a person finds it fun, or real phones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { face, prop } from './art/base.js';

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';
const css = name => readFileSync(new URL(`../../public/assets/${name}.css`, import.meta.url), 'utf8');
const GAMES = ['play-bomb', 'play-nunchi', 'play-gauge', 'play-mind', 'play-together'];

const heart = face('heart', { width: 60 });
const PAGE = `<div class="play-root"><div class="body mind together">
  <div id="hide" class="art m-hide">${heart}</div>
  <div id="pass" class="art m-hide">${prop('handover')}</div>
  <div id="peek" class="art m-peek">${heart}</div>
  <div id="glad" class="art m-hop">${heart}</div>
  <div id="plain" class="art">${heart}</div>
  <button id="held" class="hold">${heart}</button>
  <div class="games"><button id="asleep" class="game" disabled>${prop('mindMatch')}</button></div>
  <div class="names"><button id="seat" class="name" aria-pressed="false">${heart}</button></div>
  <div class="pics pics--2"><button id="a" aria-pressed="false">${heart}</button><button id="b" aria-pressed="false">${heart}</button></div>
  <div class="tally"><span id="scored">${heart}<em>+1</em></span><span id="none">${heart}</span></div>
  <div class="votes"><span id="right">${heart}</span></div>
  <div class="duo"><span id="won" class="won">${heart}</span><span id="lost">${heart}</span></div>
</div></div>`;

async function open(t, reducedMotion, sheets) {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion });
  await page.setContent(`<style>${['play-tokens', 'play', ...sheets].map(css).join('\n')}</style>${PAGE}`);
  return {
    page,
    motion: selector => page.locator(selector).first().evaluate(node => getComputedStyle(node).animationName),
    boxes: () => page.locator('button, .art, .tally > span, .duo > span').evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return [x, y, width, height];
    })),
  };
}

for (const sheets of [[], ...GAMES.map(name => [name])]) {
  test(`moments: each picture gets its own motion with ${sheets[0] ?? 'the shared sheet alone'}`, { skip }, async t => {
    const { page, motion, boxes } = await open(t, 'no-preference', sheets);
    for (const id of ['#hide', '#pass', '#held', '#asleep']) assert.equal(await motion(`${id} .eye`), 'play-shut', id);
    assert.equal(await motion('#peek .eye'), 'play-peek');
    assert.equal(await motion('#plain .eye'), 'play-blink');
    for (const id of ['#glad', '#scored', '#right']) assert.equal(await motion(`${id} .mv`), 'play-hop', id);
    for (const id of ['#none', '#plain', '#seat']) assert.equal(await motion(`${id} .mv`), 'play-sway', id);
    assert.equal(await motion('#won > svg'), 'play-hop');
    assert.equal(await motion('#lost > svg'), 'play-droop');
    assert.equal(await motion('#b > svg'), 'play-nudge');

    const before = await boxes();
    await page.evaluate(() => {
      for (const id of ['seat', 'b']) document.getElementById(id).setAttribute('aria-pressed', 'true');
      document.getElementById('a').className = 'no';
    });
    assert.equal(await motion('#seat .mv'), 'play-hop');
    assert.equal(await motion('#b > svg'), 'play-hop');
    assert.equal(await page.locator('#b > svg').evaluate(node => getComputedStyle(node).animationDelay), '0s', 'reacts to the tap at once');
    assert.equal(await motion('#a > svg'), 'play-droop');
    assert.deepEqual(await boxes(), before, 'a reaction changes no place or size');
  });

  test(`moments: under reduced motion every picture is the still one with ${sheets[0] ?? 'the shared sheet alone'}`, { skip }, async t => {
    const { page } = await open(t, 'reduce', sheets);
    const moving = await page.locator('.play-root, .play-root *').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).animationName !== 'none').length);
    assert.equal(moving, 0);
    const shut = await page.locator('.eye').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).transform !== 'none').length);
    assert.equal(shut, 0, 'eyes are open, as drawn');
  });
}
