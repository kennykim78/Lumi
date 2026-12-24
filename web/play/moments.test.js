/* Moments of the pictures (play.css): eyes shut, peek, hop, droop.
 * Only the mockup's own hop pieces hop, a decided side leans; votes, tallies, bars, ranks, chosen names and chosen
 * pictures sway or nudge as frames 29, 64-68, 87, 97, 102, 105, 118 and 152 draw them.
 * Observes: the real style sheets on real faces in Chromium, with the reduce-motion setting off and on, and that a
 * reaction moves nothing around the picture. Does not observe: whether a person finds it fun, or real phones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { face, prop } from './art/base.js';

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';
const css = name => readFileSync(new URL(`../../public/assets/${name}.css`, import.meta.url), 'utf8');
const GAMES = ['play-bomb', 'play-nunchi', 'play-gauge', 'play-mind', 'play-together', 'play-ideal', 'play-box'];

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
  <div class="bars"><div id="top">${heart}</div></div>
  <div class="whos"><button id="who" aria-pressed="true">${heart}</button></div>
  <div class="tally nc-tally"><span id="hot" class="hot">${heart}<em>+1</em></span></div>
  <div class="shead"><span class="bm-hero" id="bhero">${heart}</span></div><div class="art bm-pair" id="bpair">${heart}</div>
  <div class="shead nc-hero" id="nhero">${heart}</div>
  <div class="ideal" data-moment="win"><div class="art" id="iart">${heart}</div><div class="shead" id="ihead">${heart}</div>
    <div class="whos"><button id="iwho" aria-pressed="true">${heart}</button></div><ul class="rank"><li id="irank">${heart}</li></ul></div>
  <div class="box-game" data-moment="peek"><div class="piles"><span class="hot"><svg></svg><i id="pile">${heart}</i>${heart.replace('<svg', '<svg id="pileface"')}</span></div></div>
  <div class="box-game" data-moment="win"><div class="art" id="xart">${heart}</div><div class="shead" id="xhead">${heart}</div>
    <div class="crowns" id="xcrown">${heart}</div><div class="tally"><span class="hot" id="xhot">${heart}</span></div>
    <div class="whos"><button id="xwho" aria-pressed="true">${heart}</button></div></div>
  <div class="ideal" data-moment="pick"><div class="pics"><button id="ipic" aria-pressed="true">${heart}</button></div></div>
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
    assert.equal(await motion('#glad .mv'), 'play-hop');
    for (const id of ['#none', '#plain', '#seat', '#scored', '#right', '#top', '#who', '#hot', '#bhero', '#bpair', '#nhero', '#iart', '#xart', '#xhead', '#xcrown', '#xhot', '#xwho', '#ihead', '#iwho', '#irank']) {
      assert.equal(await motion(`${id} .mv`), 'play-sway', id);
    }
    assert.equal(await motion('#pileface .mv'), 'play-sway');
    assert.notEqual(await motion('#pileface'), 'play-hop', 'frames 122-124: the lit pile face sways');
    assert.notEqual(await motion('#xhot > svg'), 'play-hop', 'frame 128: the winner in the tally sways');
    assert.equal(await motion('#ipic > svg'), 'play-nudge');
    assert.equal(await motion('#won > svg'), 'play-rockabit'); // frame 162 is drawn still: a small lean (idle rule 12/23)
    assert.equal(await motion('#lost > svg'), 'play-droop');
    assert.equal(await motion('#b > svg'), 'play-nudge');

    const before = await boxes();
    await page.evaluate(() => {
      for (const id of ['seat', 'b']) document.getElementById(id).setAttribute('aria-pressed', 'true');
      document.getElementById('a').className = 'no';
    });
    assert.equal(await motion('#seat .mv'), 'play-sway');
    assert.equal(await motion('#b > svg'), 'play-nudge');
    assert.equal(await motion('#a > svg'), 'play-droop');
    assert.deepEqual(await boxes(), before, 'a reaction changes no place or size');
  });

  test(`moments: with the reduce-motion setting on every picture still moves with ${sheets[0] ?? 'the shared sheet alone'}`, { skip }, async t => {
    const names = async setting => {
      const { page } = await open(t, setting, sheets);
      return page.locator('.play-root, .play-root *').evaluateAll(nodes => nodes.map(node => getComputedStyle(node).animationName));
    };
    const on = await names('reduce');
    assert.deepEqual(on, await names('no-preference'));
    assert.ok(on.some(name => name !== 'none'));
  });
}
