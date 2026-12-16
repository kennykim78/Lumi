/** QA3 #3/#9 실브라우저 짝. 파일 응답 목만 사용(서버/DB/외부 접속 0).
 * 원자료: 날짜별 DOM 교체 여부·gtag 호출·activeElement·계산 outline. N=3 비교.
 * 안 보는 것: 실기기·낭독기·실제 GA 수집. Chromium 부재 환경에서는 미실행으로 보고한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { openToday, ready, BASE } from './rc40TodayHarness.js';

const SAMPLE = { birth: '1990-05-17', hour: 10, when: '2026-12-03' };
async function withBrowser(run) {
  const temp = fileURLToPath(new URL('../_workspace/qa3-day-focus/browser-tmp/', import.meta.url));
  await mkdir(temp, { recursive: true });
  const before = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = temp; process.env.TMP = temp;
  let browser;
  try { browser = await chromium.launch({ downloadsPath: temp }); await run(browser); }
  finally {
    if (browser) await browser.close();
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
}
const outline = e => {
  const s = getComputedStyle(e);
  return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset };
};
const remember = page => page.evaluate(() => { window.__qaNode = document.getElementById('app').firstElementChild; });
const connected = page => page.evaluate(() => window.__qaNode.isConnected);
const resume = page => page.evaluate(() => {
  document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus'));
});

test('오늘 세 주소: 당일 걸음 보존·익일 교체·입력 보호·analytics 추가 0 (N=3)', async () => withBrowser(async browser => {
  const rounds = [];
  for (let run = 0; run < 3; run++) {
    const raw = [];
    for (const hash of ['#/today', '#/today?s=bored', '#/v2/today']) {
      const { context, page, errors } = await openToday(browser, SAMPLE);
      try {
        await page.goto(`${BASE}/public/index.html${hash}`); await ready(page);
        await page.evaluate(() => { window.__qaEvents = []; window.gtag = (...args) => window.__qaEvents.push(args); });
        await page.locator('.v2-step__next').click(); await ready(page, 2);
        await remember(page); await resume(page); await ready(page, 2);
        const preserved = await connected(page);
        assert.equal(preserved, true);
        await context.clock.setFixedTime(new Date('2026-12-04T09:00:00+09:00'));
        const blocked = [];
        for (const tag of ['input', 'dialog']) {
          await page.evaluate(tag => {
            const n = document.createElement(tag); n.id = 'qa-blocker';
            if (tag === 'dialog') n.setAttribute('open', ''); document.body.appendChild(n);
          }, tag);
          await resume(page);
          const retained = await connected(page); blocked.push({ tag, retained });
          assert.equal(retained, true);
          await page.locator('#qa-blocker').evaluate(e => e.remove());
        }
        await resume(page); await ready(page, 1);
        const refreshed = !(await connected(page)); assert.equal(refreshed, true);
        await remember(page); await resume(page);
        const deduplicated = await connected(page); assert.equal(deduplicated, true);
        assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('lumi:plan:today:2026-12-04'))), true);
        await page.goto(`${BASE}/public/index.html#/`);
        await page.locator('.tabbar').waitFor();
        await page.goto(`${BASE}/public/index.html${hash}`); await ready(page);
        await remember(page); await resume(page);
        const reentryPreserved = await connected(page); assert.equal(reentryPreserved, true);
        const events = await page.evaluate(() => window.__qaEvents);
        assert.deepEqual(events, []); assert.deepEqual(errors, []);
        raw.push({ hash, events, errors, preserved, blocked, refreshed, deduplicated, reentryPreserved });
      } finally { await context.close(); }
    }
    rounds.push(raw);
  }
  assert.deepEqual(rounds[1], rounds[0]); assert.deepEqual(rounds[2], rounds[0]);
  console.log(JSON.stringify(rounds));
}));

test('설정 취소 4행·궁합 다음: 마우스/키보드 포커스와 기존 outline (N=3)', async () => withBrowser(async browser => {
  const rounds = [];
  for (let run = 0; run < 3; run++) {
    const raw = [];
    for (const mode of ['mouse', 'keyboard']) {
      const { context, page, errors } = await openToday(browser, SAMPLE);
      try {
        await page.goto(`${BASE}/public/index.html#/settings`);
        for (const key of ['birth', 'name', 'hour', 'gender']) {
          const row = page.locator(`[data-row="${key}"]`);
          if (mode === 'keyboard') { await row.focus(); await page.keyboard.press('Enter'); }
          else await row.click();
          const before = await row.evaluate(outline);
          const cancel = page.locator(`[data-slot="${key}"] .settings-editor__actions button`).first();
          if (mode === 'keyboard') { await cancel.focus(); await page.keyboard.press('Enter'); }
          else await cancel.click();
          const focused = await row.evaluate(e => document.activeElement === e);
          assert.equal(focused, true);
          assert.equal(await page.locator(`[data-slot="${key}"]`).evaluate(e => e.hidden), true);
          const after = await row.evaluate(outline); assert.deepEqual(after, before);
          raw.push({ mode, key, focused, before, after });
        }
        await page.goto(`${BASE}/public/index.html#/v2/couple`);
        await page.locator('#v2c-target').fill('19851224');
        await page.locator('.v2-skeleton__go').click();
        await page.locator('.v2-steps__picker [data-face="none"]').click();
        await page.locator('[data-couple-step="attract"] .v2-step__act').click();
        await page.locator('[data-couple-step="attract"] .v2-step__next').waitFor({ state: 'visible' });
        assert.equal(await page.locator('[data-couple-step]').count(), 4);
        const landings = [];
        let transitions = 0;
        while (await page.locator('.v2-step:not([hidden]) .v2-step__next:visible').count()) {
          const next = page.locator('.v2-step:not([hidden]) .v2-step__next:visible');
          if (mode === 'keyboard') { await next.focus(); await page.keyboard.press('Enter'); }
          else await next.click();
          const q = page.locator('.v2-step:not([hidden]) .v2-step__q');
          const focused = await q.evaluate(e => document.activeElement === e && e.tabIndex === -1);
          const style = await q.evaluate(outline);
          assert.equal(focused, true); assert.equal(style.style, 'none');
          landings.push({ focused, style }); transitions++;
        }
        assert.equal(transitions, 3); assert.deepEqual(errors, []);
        raw.push({ mode, transitions, landings, errors });
      } finally { await context.close(); }
    }
    rounds.push(raw);
  }
  assert.deepEqual(rounds[1], rounds[0]); assert.deepEqual(rounds[2], rounds[0]);
  console.log(JSON.stringify(rounds));
}));
