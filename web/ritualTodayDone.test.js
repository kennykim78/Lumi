import { browserTodayDriver, walkTodayCards } from '../tools/_today-walk.mjs';
/** 0449 §5-3: 실제 앱/Chromium, 파일 응답만 사용(서버 접속 0). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock, FIXED_DATE } from '../tools/harness-clock.mjs';
import { fileRoutes, ready, BASE } from './rc40TodayHarness.js';
import { strictKeys } from '../tools/_strict-keys.mjs';

const OUT = fileURLToPath(new URL('../_workspace/0449-codex/r3-tests/', import.meta.url));
mkdirSync(OUT, { recursive: true });

async function session(t) {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true, downloadsPath: OUT }); }
  finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({
    viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce',
  }));
  await fixClock(context);
  await fileRoutes(context);
  await context.addInitScript(() => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    if (!localStorage.getItem('lumi:selfBirth')) {
      for (const [key, value] of Object.entries({
        'lumi:lang': 'ko', 'lumi:anonId': '0449-r3',
        'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1985-03-02',
      })) localStorage.setItem(key, value);
    }
    window.storageWrites = [];
    for (const method of ['setItem', 'removeItem', 'clear']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        window.storageWrites.push({ store: this === localStorage ? 'local' : 'session', method, key: args[0] });
        return original.apply(this, args);
      };
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, [], 'pageerror 0'));
  await page.goto(BASE + '/public/index.html#/today');
  await ready(page);
  return page;
}

async function finishToday(page) {
  await page.locator('.v2-step__next').click(); await ready(page, 2);
  await page.locator('.v2-step__act').click();
  await page.locator('.v2-step__to3').click(); await ready(page, 3);
  await walkTodayCards(browserTodayDriver(page));
  await page.locator('.v2-step__to4').click(); await ready(page, 4);
}

const stored = () => ({
  local: Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, localStorage.getItem(key)])),
  session: Object.fromEntries(Object.keys(sessionStorage).sort().map(key => [key, sessionStorage.getItem(key)])),
});

async function enterRitual(page) {
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.locator('[data-row="birth"]').waitFor();
  const before = await page.evaluate(stored);
  const historyLength = await page.evaluate(() => {
    window.storageWrites = [];
    location.hash = '#/ritual';
    return history.length; // 진입 자체의 기록 뒤, 리다이렉트가 더한 기록만 잰다.
  });
  return { before, historyLength };
}

async function v1Fold(page) {
  // 생일이 있는 기기의 v1 갈래. r=1 은 기존 결과 복원 경로다.
  await page.evaluate(() => { location.hash = '#/today?s=bond&r=1'; });
  const fold = page.locator('details.today-fold');
  await fold.waitFor({ state: 'attached' });
  await fold.locator('summary').click();
  return fold;
}

async function capture(page, name, raw) {
  writeFileSync(OUT + name + '.json', JSON.stringify(raw, null, 2) + '\n');
  await page.screenshot({ path: OUT + name + '.png', fullPage: true });
}

test('(a) 걸음 4 완료 + 리추얼 없음: today 치환, 기록 증가 0, v1 타로 폴백', async t => {
  const page = await session(t);
  await finishToday(page);
  for (const skipped of [false, true]) {
    if (skipped) await page.evaluate(async date => {
      const { setRitual } = await import('/web/ritualStore.js');
      setRitual(date, { picked: '', slot: -1, skipped: true });
    }, FIXED_DATE);
    const { before, historyLength } = await enterRitual(page);
    await page.waitForFunction(() => location.hash === '#/today');
    await ready(page, 4);
    assert.equal(await page.evaluate(() => history.length), historyLength, '리다이렉트 기록 증가 0');
    assert.deepEqual(await page.evaluate(stored), before, '저장 키/값 변경 0');
    const writes = await page.evaluate(() => window.storageWrites);
    assert.equal(writes.filter(row => row.key === 'lumi:ritual').length, 0, '리추얼 저장 쓰기 0');
    await capture(page, skipped ? 'a-skipped-today' : 'a-today', { historyLength, writes });
    await page.goBack();
    await page.locator('[data-row="birth"]').waitFor();
    assert.equal(await page.evaluate(() => location.hash), '#/settings', '뒤로 가기에 ritual 잔류 0');
    const fold = await v1Fold(page);
    assert.equal(await page.locator('[href*="#/ritual"]').count(), 0, '리추얼 링크 0');
    const tarot = fold.locator('.today-fold__tarot');
    assert.equal(await tarot.count(), 1, '기존 타로 폴백');
    assert.equal(await tarot.getAttribute('role'), null, '리추얼 진입 버튼 0');
    assert.equal(await tarot.locator('a,button,[role="button"],[tabindex]').count(), 0);
    await tarot.click();
    assert.equal(await page.evaluate(() => location.hash), '#/today?s=bond&r=1', '타로 클릭의 ritual 이동 0');
    await capture(page, skipped ? 'a-skipped-v1-fold' : 'a-v1-fold', { skipped });
  }
});

test('(b) 걸음 4 완료 + picked 있음: ritual 13c 결과와 다시 보기 보존', async t => {
  const page = await session(t);
  await finishToday(page);
  const card = await page.evaluate(async date => {
    const { setRitual } = await import('/web/ritualStore.js');
    const { cards } = await (await fetch('/content/ko/ritual.json')).json();
    setRitual(date, { picked: cards[0].id, slot: 0 });
    return cards[0];
  }, FIXED_DATE);
  const { before, historyLength } = await enterRitual(page);
  await page.locator('[data-act="reopen"]').waitFor();
  assert.equal(await page.evaluate(() => location.hash), '#/ritual');
  assert.equal(await page.evaluate(() => history.length), historyLength);
  assert.equal(await page.locator('[data-act="pick"]').count(), 0, '재선택 0');
  assert.ok((await page.locator('#app').textContent()).includes(card.name));
  // 팩 캐시는 렌더가 정상으로 채운다 — 잠그는 것은 고른 리추얼 값이다(§5-3 (b) 「13c 결과 그대로」).
  const after = await page.evaluate(stored);
  assert.equal(
    strictKeys(after.local, Object.keys(after.local), 'ritualTodayDone: after.local')['lumi:ritual'],
    strictKeys(before.local, Object.keys(before.local), 'ritualTodayDone: before.local')['lumi:ritual'],
  );
  await capture(page, 'b-done', { card: card.id });
  await page.locator('[data-act="reopen"]').click();
  assert.ok((await page.locator('#app').textContent()).includes(card.name));
  assert.equal(await page.evaluate(() => location.hash), '#/ritual');
  const fold = await v1Fold(page);
  assert.ok((await fold.locator('.today-fold__tarot').textContent()).includes(card.name), '고른 리추얼 폴드 보존');
});

test('(c) 걸음 4 미완: 기존 카드 고르기와 v1 리추얼 진입 보존', async t => {
  const page = await session(t);
  await page.locator('.v2-step__next').click(); await ready(page, 2);
  await page.locator('.v2-step__act').click();
  await page.locator('.v2-step__to3').click(); await ready(page, 3);
  await enterRitual(page);
  await page.locator('[data-act="open"]').waitFor();
  assert.equal(await page.evaluate(() => location.hash), '#/ritual');
  assert.equal(await page.locator('[data-act="pick"]').count(), 3);
  assert.equal(await page.locator('[data-act="skip"]').count(), 1);
  assert.equal(await page.locator('[data-act="back"]').count(), 1);
  assert.equal(await page.locator('[data-act="reopen"]').count(), 0);
  await capture(page, 'c-pick', {});
  const fold = await v1Fold(page);
  const entry = fold.locator('.today-fold__tarot[role="button"]');
  await entry.click();
  await page.locator('[data-act="open"]').waitFor();
  assert.equal(await page.evaluate(() => location.hash), '#/ritual');
  assert.equal(await page.locator('[data-act="pick"]').count(), 3);
});
