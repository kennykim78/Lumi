/** 200% page zoom (180-195px wide): the birth date placeholder fits its field, and the two-person result keeps words in readable lines. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
/** The CSS text a screen module carries in a template string; the parts before it (imported rules) are left out. */
const moduleCss = (path, name) => {
  const found = new RegExp(`const ${name} = \`(?:\\$\\{[A-Z_]+\\})*([\\s\\S]*?)\`;`).exec(read(path));
  assert.ok(found, `${path} has no ${name}`);
  return found[1];
};
const SHEETS = [
  read('../public/assets/tokens.css'),
  read('../public/assets/base.css'),
  moduleCss('./screens/v2-friend-talk.js', 'STYLES'),
  moduleCss('./ui/workResultBlocks.js', 'STYLES'),
  moduleCss('./ui/companyResultParts.js', 'PAIR_STYLES'),
  moduleCss('./screens/v2-lover-talk.js', 'STYLES'),
  read('../public/assets/v2-today.css'),
].map((css) => `<style>${css}</style>`).join('');

const WORDS = '가 보지 않은 길로 함께 걸어 봐요';
const PAGE = `${SHEETS}<body style="margin:0"><div style="padding:0 24px">
<section class="v2-friend-talk">
  <div class="v2-friend-talk__job"><span id="die" style="flex:none;width:72px;height:72px"></span><div><p id="job">${WORDS}</p></div></div>
  <div class="v2-friend-talk__pair"><span class="v2-friend-talk__pip" data-die="kept"></span><span class="v2-friend-talk__pip" data-die="other"></span></div>
  <div class="v2-friend-talk__axis"><span>타고난 성질</span><span class="v2-friend-talk__track"></span><span id="fit" class="v2-friend-talk__fit">맞춰 가면 돼요</span></div>
</section>
<div class="talk-res__scene"><span style="flex:none;width:124px;height:58px"></span><div id="answer"><h3>${WORDS}</h3></div></div>
<div class="talk">
  <div class="talk-lover-res__scene"><span class="talk-lover-res__face" style="width:100px;height:88px"></span><div><h3 id="lover">${WORDS}</h3></div></div>
  <div class="talk-lover-res__grade"><span class="talk-lover-res__ring"></span><p id="score">${WORDS}</p></div>
</div>
<div class="talk-duo"><div id="left">${WORDS}</div><div id="right">${WORDS}</div></div>
</div>
<main class="onboarding-profile"><div class="onb-content">${WORDS}<div class="onb-birth"><input style="font-size:30px"></div></div></main>`;

const measure = async (browser, width) => {
  const page = await browser.newPage({ viewport: { width, height: 420 } });
  await page.setContent(PAGE);
  const found = await page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect();
    return {
      job: box('#job').width, jobBelowDie: box('#job').top >= box('#die').bottom,
      fit: box('#fit').width,
      birthSize: parseFloat(getComputedStyle(document.querySelector('.onb-birth > input')).fontSize),
      answer: box('#answer').width,
      lover: box('#lover').width,
      score: box('#score').width,
      stacked: box('#right').top >= box('#left').bottom,
      sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  await page.close();
  return found;
};

test('at 180px the date field shrinks its letters and result words take whole lines', async () => {
  const browser = await chromium.launch();
  try {
    const big = await measure(browser, 180);
    assert.equal(big.birthSize, 22);
    assert.equal(big.jobBelowDie, true);
    assert.ok(big.job >= 100, `job ${big.job}`);
    assert.ok(big.fit >= 80, `fit ${big.fit}`);
    assert.ok(big.answer >= 100, `answer ${big.answer}`);
    assert.ok(big.lover >= 100, `lover ${big.lover}`);
    assert.ok(big.score >= 100, `score ${big.score}`);
    assert.equal(big.stacked, true);
    assert.equal(big.sideways, 0);
  } finally {
    await browser.close();
  }
});

test('at 360px the date field keeps its size and each row stays side by side', async () => {
  const browser = await chromium.launch();
  try {
    const normal = await measure(browser, 360);
    assert.equal(normal.birthSize, 30);
    assert.equal(normal.jobBelowDie, false);
    assert.equal(normal.stacked, false);
  } finally {
    await browser.close();
  }
});
