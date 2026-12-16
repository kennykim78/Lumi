import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { launchFileBrowser } from '../tools/measure/0451-browser-files.mjs';
import { openToday, ready, readTodayCards } from './rc40TodayHarness.js';
import { SAMPLES } from '../tools/measure/0278-walk.mjs';

async function contained(page, stage) {
  const geometry = await page.evaluate(() => ({
    width: innerWidth, document: document.documentElement.scrollWidth,
    offenders: [...document.querySelectorAll('.v2-step:not([hidden]) *')]
      .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
      .map(el => ({cls:el.className,left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right}))
      .filter(r => r.left < -1 || r.right > innerWidth + 1),
  }));
  assert.ok(geometry.document <= geometry.width, `${stage}: ${JSON.stringify(geometry)}`);
  assert.deepEqual(geometry.offenders, [], `${stage}: content extends outside viewport`);
}

test('W3 화면: 360/430 제목·본문, 요약 문단, 카드 셋 정역·뜻 재열람, 저장 불변과 복원', async () => {
  const browser = await launchFileBrowser();
  const observations = [];
  try {
    for (const width of [360, 430]) {
      const {context, page, errors} = await openToday(browser, SAMPLES[0], width);
      try {
        const first = page.locator('.v2-step--1 .v2-step__summary');
        assert.equal(await first.locator('.v2-step__copy-title').count(), 1);
        assert.equal(await first.locator('.v2-step__copy-detail').count(), 1);
        assert.ok((await first.locator('.v2-step__copy-detail').textContent()).trim().length > 0);
        await contained(page, `${width}:step1`);
        if (process.env.W3_SCREENSHOTS) {
          await mkdir(process.env.W3_SCREENSHOTS,{recursive:true});
          await page.screenshot({path:`${process.env.W3_SCREENSHOTS}/today-${width}-first.png`,fullPage:true});
        }
        await page.locator('.v2-step__next').click(); await ready(page,2);
        await contained(page, `${width}:step2`);
        await page.locator('.v2-step__act').click();
        await page.locator('.v2-step__to3').click(); await ready(page,3);
        const summary = await page.locator('.v2-step--3 .v2-step__summary').evaluate(el => ({
          text:el.textContent,white:getComputedStyle(el).whiteSpace,
          full:el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight+1,
        }));
        assert.ok(summary.text.includes('\n'));
        assert.equal(summary.white,'pre-line'); assert.equal(summary.full,true);
        await contained(page, `${width}:seven choices`);
        // RC41 reads one chosen card at a time; compare the same ordered cards at the end.
        const original = await readTodayCards(page, [4,1,6], () => contained(page, `${width}:reading`), async index => {
          if (index < 2) {
            await page.locator('.rc41-selection').evaluate(el => Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished)));
            await contained(page, `${width}:selected ${index+1}`);
          }
        });
        assert.equal(original.length,3);
        await page.locator('.v2-step__to4').click(); await ready(page,4);
        await contained(page, `${width}:step4`);
        const stored = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^lumi:(action|plan):today:/.test(k))));
        const before = await stored();
        assert.ok(Object.keys(before).length>0);
        const review = page.locator('.v2-step__card-review');
        assert.equal(await review.getAttribute('open'),null);
        // 키보드로 열기/닫기: 브라우저 네이티브 details 동작도 검사한다.
        await review.locator('summary').focus(); await page.keyboard.press('Enter');
        assert.notEqual(await review.getAttribute('open'),null);
        const readCards = () => page.locator('.v2-step__review-card').evaluateAll(items => items.map(el => ({
          name:[el.querySelector('.v2-step__review-name').textContent,el.querySelector('.v2-step__upright,.v2-step__reversed').textContent].join(' '),
          reversed:Boolean(el.querySelector('.v2-step__reversed')),
          meaning:el.querySelector('.v2-step__mean').textContent,
        })));
        assert.deepEqual(await readCards(),original);
        const layout = await page.locator('.v2-step__mini-deck').evaluate(el => {
          const cards = [...el.querySelectorAll('.v2-step__mini')].map(e=>e.getBoundingClientRect());
          const panel = el.querySelector('details').getBoundingClientRect();
          return {widths:cards.map(r=>r.width),sameRow:cards.every(r=>r.top===cards[0].top),below:panel.top>=Math.max(...cards.map(r=>r.bottom)),full:panel.width>=el.clientWidth-1};
        });
        assert.equal(layout.sameRow,true); assert.equal(layout.below,true); assert.equal(layout.full,true);
        assert.ok(layout.widths.every(w=>w>=80),'작은 카드가 재열람 영역 때문에 압축되면 실패');
        assert.equal(await page.locator('.rc41-pick:visible').count(),0);
        assert.deepEqual(await stored(),before);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth),true);
        await contained(page, `${width}:review open`);
        if (process.env.W3_SCREENSHOTS) await page.screenshot({path:`${process.env.W3_SCREENSHOTS}/today-${width}-review.png`,fullPage:true});
        await page.waitForTimeout(300);   // v2Art 켬: 펼침 흐림(140ms) 동안의 다시 누름은 잡아 둔다(v2Art.test A14)
        await page.keyboard.press('Enter'); assert.equal(await review.getAttribute('open'),null);
        assert.deepEqual(await stored(),before);
        await page.reload(); await ready(page,4);
        await contained(page, `${width}:restored`);
        await review.locator('summary').click();
        assert.deepEqual(await readCards(),original); assert.deepEqual(await stored(),before);
        assert.deepEqual(errors,[]);
        observations.push({width,summary,cards:original,restored:true});
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
  if(process.env.W3_SCREENSHOTS) await writeFile(`${process.env.W3_SCREENSHOTS}/observations.json`,JSON.stringify(observations,null,2)+'\n');
});
