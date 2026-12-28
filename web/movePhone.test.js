// The screens of moving to a new phone (flag v2Move), in Chromium, two browser contexts as two phones, mock server.
// Observes: both ways in, the code counting down, the refusal, the question before replacing, home with the moved records.
// Does not observe: the real server, the Android app, colours or motion.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { chromium } from 'playwright';
import { fileRoutes, BASE } from './rc40TodayHarness.js';
import { handleMockApi } from '../tools/mock-api.mjs';

async function moveApi(route) {
  const request = route.request();
  const url = new URL(request.url());
  url.pathname = '/api/move.php';
  const req = Readable.from([request.postDataBuffer()]);
  Object.assign(req, { method: request.method(), headers: request.headers(), url: url.pathname + url.search });
  const out = { status: 200, body: '' };
  await handleMockApi(req, {
    setHeader() {}, writeHead(status) { out.status = status; }, end(text) { out.body = String(text ?? ''); },
  }, url);
  await route.fulfill({ status: out.status, contentType: 'application/json', body: out.body });
}

async function phone(browser, stored) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', reducedMotion: 'reduce', serviceWorkers: 'block' });
  await fileRoutes(context, HOST);
  await context.route('**/api/move.php*', moveApi);
  await context.addInitScript((entries) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
  }, stored);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  return page;
}
const HOST = BASE.replace('http:', 'https:'); // the lock needs a secure page
const ON = { 'lumi:flagOverrides': '{"v2Move":true}' };
const OLD = { ...ON, 'lumi:anonId': 'owner-old', 'lumi:selfBirth': '1990-05-17', 'lumi:selfName': '지우', 'lumi:ageConfirmed': '1', 'lumi:introSeen': '1' };
const at = (page, name) => page.locator(`[data-screen="${name}"]`);

test('off: no row in settings, no button on the first screen, no page', async () => {
  const browser = await chromium.launch();
  try {
    const fresh = await phone(browser, { 'lumi:flagOverrides': '{"v2Move":false}' });
    await fresh.goto(`${HOST}/public/index.html#/`);
    await at(fresh, 'age-one').waitFor();
    assert.equal(await fresh.locator('[data-act="ageMove"]').count(), 0);
    const used = await phone(browser, { ...OLD, 'lumi:flagOverrides': '{"v2Move":false}' });
    await used.goto(`${HOST}/public/index.html#/settings`);
    await used.locator('[data-act="export"]').waitFor();
    assert.equal(await used.locator('[data-act="move"]').count(), 0);
    await used.evaluate(() => { location.hash = '#/move'; });
    await used.locator('[data-act="export"]').waitFor({ state: 'detached' });
    assert.equal(await at(used, 'move-choose').count(), 0);
  } finally {
    await browser.close();
  }
});

test('old phone to new phone, from settings to home', async () => {
  const browser = await chromium.launch();
  try {
    const old = await phone(browser, OLD);
    await old.goto(`${HOST}/public/index.html#/settings`);
    await old.click('[data-act="move"]');
    await at(old, 'move-choose').waitFor();
    assert.equal(await old.locator('.tabbar').isVisible(), false);
    await old.click('[data-act="moveOld"]');
    await at(old, 'move-code').waitFor();
    const text = await at(old, 'move-code').innerText();
    const code = text.match(/\b\d{4} \d{4}\b/)[0];
    const left = () => at(old, 'move-code').locator('p > span').innerText();
    const first = await left();
    assert.match(first, /^(10분 0초|9분 \d+초)$/);
    await old.waitForFunction((was) => document.querySelector('[data-screen="move-code"] p > span').textContent !== was, first);

    const fresh = await phone(browser, ON);
    await fresh.goto(`${HOST}/public/index.html#/`);
    await fresh.click('[data-act="ageMove"]');
    await at(fresh, 'move-enter').waitFor();
    await fresh.click('[data-act="moveBack"]');
    await fresh.click('[data-act="ageMove"]');
    const input = fresh.locator('.join-form__code');
    await input.fill('1234');
    await fresh.click('[data-act="moveTake"]');
    assert.equal(await fresh.getByRole('alert').innerText(), '숫자 8개를 넣어 주세요.');
    await input.fill(code === '0000 0000' ? '0000 0001' : '0000 0000');
    await fresh.click('[data-act="moveTake"]');
    await fresh.getByText('맞지 않거나 시간이 지난 코드예요.').waitFor();
    await input.fill(code);
    await fresh.click('[data-act="moveTake"]');
    await at(fresh, 'move-done').waitFor(); // no records here before, so no question came up
    assert.equal(await fresh.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await fresh.click('[data-act="moveStart"]');
    await fresh.locator('.tabbar').waitFor();
    assert.equal(await at(fresh, 'age-one').count(), 0);
    assert.deepEqual(await fresh.evaluate(() => ['anonId', 'selfBirth', 'selfName'].map((k) => localStorage.getItem('lumi:' + k))), ['owner-old', '1990-05-17', '지우']);
    assert.deepEqual([...old.errors, ...fresh.errors], []);
  } finally {
    await browser.close();
  }
});

test('first start: the phone Back on the code page returns to the age question, and leaves nothing behind after the move', async () => {
  const browser = await chromium.launch();
  try {
    const old = await phone(browser, OLD);
    await old.goto(`${HOST}/public/index.html#/move`);
    await old.click('[data-act="moveOld"]');
    const code = (await at(old, 'move-code').innerText()).match(/\b\d{4} \d{4}\b/)[0];

    const fresh = await phone(browser, ON);
    await fresh.goto(`${HOST}/public/index.html#/`);
    await at(fresh, 'age-one').waitFor();
    const entries = await fresh.evaluate(() => history.length);
    for (let i = 0; i < 2; i += 1) {
      await fresh.click('[data-act="ageMove"]');
      await at(fresh, 'move-enter').waitFor();
      await fresh.evaluate(() => history.back());
      await at(fresh, 'age-one').waitFor();
      assert.equal(await at(fresh, 'move-enter').count(), 0);
    }
    assert.equal(await fresh.evaluate(() => history.state?.lumiMove), undefined);
    assert.equal(await fresh.evaluate(() => history.length), entries + 1); // the entry is reused, not piled up

    await fresh.click('[data-act="ageMove"]');
    await fresh.locator('.join-form__code').fill(code);
    await fresh.click('[data-act="moveTake"]');
    await at(fresh, 'move-done').waitFor();
    await fresh.evaluate(() => history.back()); // Back on the last page starts the app with the moved records
    await fresh.locator('.tabbar').waitFor();
    assert.equal(await at(fresh, 'age-one').count(), 0);
    assert.equal(await fresh.evaluate(() => localStorage.getItem('lumi:anonId')), 'owner-old');
    assert.equal(await fresh.evaluate(() => history.state?.lumiMove), undefined);
    assert.deepEqual(fresh.errors, []);
  } finally {
    await browser.close();
  }
});

test('"delete my data" on the old phone: usable codes hold deletion; taken codes keep it local', async () => {
  const browser = await chromium.launch();
  try {
    for (const moved of [false, true]) {
      const people = JSON.stringify([{ id: 'p_one', nickname: '민수', birth: '1991-02-03' }]);
      const old = await phone(browser, { ...OLD, 'lumi:people': people });
      const deletes = [];
      old.on('request', (r) => { if (/save\.php\?action=delete/.test(r.url())) deletes.push(r.postDataJSON().id); });
      await old.goto(`${HOST}/public/index.html#/move`);
      await old.click('[data-act="moveOld"]');
      const code = (await at(old, 'move-code').innerText()).match(/\b\d{4} \d{4}\b/)[0];
      if (moved) {
        const fresh = await phone(browser, ON);
        await fresh.goto(`${HOST}/public/index.html#/`);
        await fresh.click('[data-act="ageMove"]');
        await fresh.locator('.join-form__code').fill(code);
        await fresh.click('[data-act="moveTake"]');
        await at(fresh, 'move-done').waitFor();
      }
      await old.evaluate(() => { location.hash = '#/settings'; });
      await old.click('[data-row="delete"]');
      await old.locator('.feedback-dialog__confirm').waitFor();
      const asked = await old.locator('body').innerText();
      assert.equal(asked.includes('새 휴대폰에서 계속 쓸 수 있도록 서버에는 남겨 둬요.'), moved);
      assert.equal(asked.includes('저장한 사람은 서버에도 지워 달라고 요청해요.'), !moved);
      await old.click('.feedback-dialog__confirm');
      await at(old, 'age-one').waitFor();
      assert.equal(await old.evaluate(() => localStorage.getItem('lumi:people')), null);
      assert.deepEqual(deletes, []);
      const held = await old.evaluate(() => JSON.parse(localStorage.getItem('lumi:moveDeleteHold')));
      // After a move the held request names nobody, so no later retry can delete the people the new phone now owns.
      assert.deepEqual(held[0].ids, moved ? [] : ['p_one'], 'people leave the server before a move, not after it');
      assert.deepEqual(old.errors, []);
    }
  } finally {
    await browser.close();
  }
});

test('a new phone with records is asked first, and "cancel" keeps them', async () => {
  const browser = await chromium.launch();
  try {
    const old = await phone(browser, OLD);
    await old.goto(`${HOST}/public/index.html#/move`);
    await old.click('[data-act="moveOld"]');
    const code = (await at(old, 'move-code').innerText()).match(/\b\d{4} \d{4}\b/)[0];
    const used = await phone(browser, { ...OLD, 'lumi:anonId': 'owner-new', 'lumi:selfBirth': '2001-01-01' });
    await used.goto(`${HOST}/public/index.html#/move`);
    await used.click('[data-act="moveNew"]');
    await used.locator('.join-form__code').fill(code);
    const birth = () => used.evaluate(() => localStorage.getItem('lumi:selfBirth'));
    await used.click('[data-act="moveTake"]');
    await used.click('.feedback-dialog__cancel');
    await used.locator('.feedback-dialog').waitFor({ state: 'detached' });
    assert.equal(await birth(), '2001-01-01');
    await used.click('[data-act="moveTake"]');
    await used.click('.feedback-dialog__confirm');
    await at(used, 'move-done').waitFor();
    assert.equal(await birth(), '1990-05-17');
    assert.deepEqual(used.errors, []);
  } finally {
    await browser.close();
  }
});
