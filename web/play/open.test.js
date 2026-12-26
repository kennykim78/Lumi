/* Wire-in of the group play (job W): the entry in the waiting room and on the board, behind v2Play.
 * Observes: the real app in Chromium on the mock backend (tools/dev-server.mjs), ko, 390 wide, flag set per
 * browser with lumi:flagOverrides. Does not observe: the real PHP server, real phones, sound, or vi. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

// The shell drops a tap that follows another on the same spot within 350 ms, so scripted taps keep a human pace.
function paceTaps(page) {
  const press = page.click.bind(page);
  page.click = async (...args) => { await page.waitForTimeout(360); return press(...args); };
  const proto = Object.getPrototypeOf(page.locator('body'));
  if (proto.paced) return;
  const click = proto.click;
  proto.paced = true;
  proto.click = async function (...args) {
    await this.page().waitForTimeout(360);
    return click.apply(this, args);
  };
}
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
let chromium = null;
// PLAY_BROWSER=webkit runs the same walk on the iPhone engine.
try { chromium = (await import('playwright'))[process.env.PLAY_BROWSER || 'chromium']; } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

async function serve(t) {
  const port = await freePort();
  const child = spawn(process.execPath, ['tools/dev-server.mjs', '--port', String(port)],
    { cwd: ROOT, env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' }, stdio: 'ignore' });
  t.after(() => child.kill());
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(`${base}/public/index.html`)).ok) return base; } catch { /* not up yet */ }
    await new Promise(done => setTimeout(done, 250));
  }
  throw new Error('dev-server did not start');
}

async function host(t, on, prepare) {
  const base = await serve(t);
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block', reducedMotion: 'reduce' });
  await context.addInitScript(flags => {
    localStorage.setItem('lumi:flagOverrides', flags);
    localStorage.setItem('lumi:anonId', 'anon_play_wire');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:selfBirth', '1990-01-01');
    localStorage.setItem('lumi:selfName', '지우');
    localStorage.setItem('lumi:selfGender', 'male');
  }, JSON.stringify({ v2Play: on }));
  const page = await context.newPage();
  paceTaps(page);
  page.setDefaultTimeout(15000);
  const requests = [], errors = [];
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  page.on('pageerror', error => errors.push(String(error)));
  await prepare?.(page);
  await page.goto(`${base}/public/index.html#/party`);
  await page.click('[data-act="create"]');
  await page.waitForSelector('[data-act="openBoard"]');
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  const join = async (birth, nickname) => {
    await fetch(`${base}/api/room.php?action=join`, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ roomId, birth, nickname }),
    });
  };
  const roster = n => page.waitForFunction(count => document.querySelectorAll('[data-role="member"]').length === count, n);
  return { page, requests, errors, join, roster };
}
// The waiting room seats draw their faces from play/art/base.js (mock 167/168): art, not the play feature.
const playRequests = requests => requests.filter(path => path !== '/web/play/art/base.js' && /\/web\/play\/|\/_play\/|\/assets\/play/.test(path));

test('flag off: no entry, no play request, nothing added to the room', { skip }, async t => {
  const s = await host(t, false);
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  assert.equal(await s.page.locator('[data-act="play"]').count(), 0);
  assert.equal(await s.page.locator('.room-waiting__body').getAttribute('style'), 'padding:26px 24px 24px;display:flex;flex-direction:column;gap:18px;padding-bottom:160px !important;');
  assert.equal(await s.page.locator('.room-waiting__dock > button').count(), 2); // open board, invite
  assert.equal(await s.page.locator('.room-waiting__dock > *').count(), 3); // need-two line, open board, invite
  await s.page.click('[data-act="openBoard"]');
  await s.page.waitForSelector('[data-kind]', { state: 'attached' });
  assert.equal(await s.page.locator('[data-role="playEntry"]').count(), 0);
  // The waiting rooms draw seat faces with the shared art file (mock 167); no game code or cards load.
  assert.deepEqual(playRequests(s.requests).filter(path => path !== '/web/play/art/base.js'), []);
  assert.deepEqual(s.errors, []);
});

test('flag on: opens with two people, a room poll does not repaint the game, back returns to the room', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  const entry = page.locator('[data-act="play"]');
  await s.roster(1);
  assert.equal(await entry.isVisible(), false);
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  await entry.waitFor({ state: 'visible' });
  assert.equal(await entry.textContent(), '놀이를 고를게요!');
  await entry.click();
  await page.locator('.play-root button', { hasText: '내마음 폭탄' }).click();
  await page.locator('.play-root button.name', { hasText: '지우' }).click();
  await page.locator('.play-root button.name', { hasText: '서연' }).click();
  await page.locator('.play-root button', { hasText: '이 순서가 맞아요' }).click();
  await page.locator('.play-root button', { hasText: '지우 님부터 시작' }).waitFor();
  const before = await page.evaluate(() => {
    const node = document.querySelector('.play-root .screen');
    window.__painted = 0;
    new MutationObserver(list => { window.__painted += list.length; }).observe(node, { childList: true, subtree: true, characterData: true, attributes: true });
    window.__node = node;
    return node.innerHTML;
  });
  await s.join('1990-08-21', '민호');
  await s.roster(3);
  assert.deepEqual(await page.evaluate(() => [window.__painted, window.__node.isConnected, window.__node.innerHTML]), [0, true, before]);
  assert.equal(await page.locator('.room-waiting').isVisible(), false);
  await page.click('.play-root .back');
  await page.click('.play-root .back');
  await page.waitForSelector('.play-root', { state: 'detached' });
  assert.equal(await page.locator('.room-waiting').isVisible(), true);
  // Leaving the route ends the game.
  await entry.click();
  await page.waitForSelector('.play-root');
  await page.evaluate(() => { location.hash = '#/'; });
  await page.waitForSelector('.play-root', { state: 'detached' });
  assert.deepEqual(s.errors, []);
});

/** Three people in the room, the lobby open, the seats not yet chosen. */
async function lobbyOfThree(t, prepare) {
  const s = await host(t, true, prepare);
  await s.join('1995-03-15', '서연');
  await s.join('1990-08-21', '민호');
  await s.roster(3);
  await s.page.locator('[data-act="play"]').click();
  await s.page.locator('.play-root .games').first().waitFor();
  return s;
}
// Own phones are on in Korea (Kenny 12/25), so most games first ask how to use the phones. These games go round on one.
const tap = async (page, text) => {
  await page.locator('.play-root button', { hasText: text }).click();
  const onePhone = page.locator('.play-root button.tile', { hasText: '하나를 돌려 가며 쓸게요' });
  if (text !== '←' && await onePhone.count()) await onePhone.click();
};
async function sit(page, game) {
  await tap(page, game);
  for (const name of ['지우', '서연', '민호']) await page.locator('.play-root button.name', { hasText: name }).click();
  await tap(page, '이 순서가 맞아요');
}
/** Plays with whatever the screen offers first, until the game's compatibility card. */
async function playOut(page) {
  for (let i = 0; i < 300; i++) {
    const done = await page.evaluate(() => {
      const root = document.querySelector('.play-root');
      const buttons = [...root.querySelectorAll('button:not(.back)')];
      if (buttons.some(b => b.textContent === '다음 장을 볼게요')) return true;
      const main = root.querySelector('.foot .btn');
      const next = (main && !main.disabled ? main : null)
        ?? root.querySelector('.deck button:enabled, .last button:enabled, .lr button:enabled')
        ?? [...root.querySelectorAll('.two .tile:enabled')].at(-1)
        ?? root.querySelector('.pics button:enabled, .names button:enabled');
      next.click();
      return false;
    });
    if (done) return;
  }
  throw new Error('the game did not end');
}
const heading = page => page.locator('.play-root .head h2').textContent();
const dots = page => page.locator('.play-root .dots').getAttribute('aria-label');

/** From the game's first card through the shared cards to the gathered page, then back to the game's start. */
async function sharedEnding(page, again) {
  const who = await heading(page);
  assert.match(who, /^(지우|서연|민호) 님의 궁합$/);
  assert.equal(await dots(page), '5장 가운데 1번째');
  await tap(page, '다음 장을 볼게요');
  assert.equal(await dots(page), '5장 가운데 2번째');
  assert.equal(await heading(page), who);
  // Back returns to the game's own card.
  await page.click('.play-root .back');
  assert.equal(await dots(page), '5장 가운데 1번째');
  await tap(page, '다음 장을 볼게요');
  for (let n = 3; n <= 5; n++) {
    await tap(page, '다음 장을 볼게요');
    assert.equal(await dots(page), `5장 가운데 ${n}번째`);
  }
  await tap(page, '결과를 한눈에 볼게요!');
  const sum = page.locator('.play-root .sum');
  await sum.waitFor();
  for (const title of ['사주로 보는 우리 사이', '오늘 운세']) assert.equal(await sum.locator('h4', { hasText: title }).count(), 1, title);
  await page.locator('.play-root .whos button').nth(1).click();
  assert.equal(await sum.locator('h4', { hasText: '사주로 보는 우리 사이' }).count(), 1);
  await tap(page, again);
  await page.locator('.play-root .art').waitFor();
  assert.equal(await page.locator('.play-root .sum').count(), 0);
}

test('flag on: the list has the built games', { skip }, async t => {
  const s = await lobbyOfThree(t);
  // The balloon card comes once the server has answered for own phones.
  await s.page.locator('.play-root .games button', { hasText: '풍선 어디까지' }).waitFor();
  assert.deepEqual(await s.page.locator('.play-root .games button b').allTextContents(), ['내마음 폭탄', '내 안의 마피아', '우리 모두 이상형', '눈치 한 장', '마음 눈금', '깜짝 상자', '풍선 어디까지', '내 마음 맞히기', '같이 할 일 정하기']);
  assert.deepEqual(s.errors, []);
});

test('flag on: mafia, ideal type and surprise box open and go back to the list', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  // Mafia needs four.
  await s.join('1992-11-02', '현우');
  await s.roster(4);
  await page.locator('.play-root .back').click();
  await page.locator('[data-act="play"]').click();
  for (const game of ['내 안의 마피아', '우리 모두 이상형', '깜짝 상자']) {
    await page.locator('.play-root .games').first().waitFor();
    await tap(page, game);
    // The seat order is asked for the first game only.
    if (game === '내 안의 마피아') {
      for (const name of ['지우', '서연', '민호', '현우']) await page.locator('.play-root button.name', { hasText: name }).click();
      await tap(page, '이 순서가 맞아요');
    }
    await page.locator('.play-root .games').waitFor({ state: 'detached' });
    assert.ok(await page.locator('.play-root button').count() > 1, `${game} has a start page`);
    await page.locator('.play-root .back').click();
  }
  await page.locator('.play-root .games').first().waitFor();
  assert.deepEqual(s.errors, []);
});

test('flag on: the phone Back button steps back in the play, then leaves it for the room', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  const address = page.url(), list = page.locator('.play-root .games').first();
  await sit(page, '내마음 폭탄');
  await list.waitFor({ state: 'detached' });
  await page.goBack();
  await list.waitFor();
  assert.equal(page.url(), address);
  await page.goBack();
  await page.locator('.play-root').waitFor({ state: 'detached' });
  assert.equal(page.url(), address);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-act')), 'play');
  // Leaving by the arrow takes the held entry with it: one more Back leaves the room.
  await page.locator('[data-act="play"]').click();
  await list.waitFor();
  await page.locator('.play-root .back').click();
  await page.waitForFunction(() => !history.state?.lumiPlay);
  // Asked before leaving: the blank page before the app has no storage, and the test's own setup script says so.
  assert.deepEqual(s.errors, []);
  await page.goBack();
  assert.notEqual(page.url(), address);
});

test('flag on: a card file that never answers does not hold the list back', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  let held = 0;
  await page.route(/\/content\/ko\/timeline\.json/, () => { held++; });
  const button = page.locator('[data-act="play"]');
  await button.click();
  assert.equal(await button.getAttribute('aria-busy'), 'true');
  await page.locator('.play-root .games').first().waitFor();
  assert.equal(held, 1, 'the file really was held');
  await page.locator('.play-root .back').click();
  assert.equal(await button.getAttribute('aria-busy'), null);
  assert.deepEqual(s.errors, []);
});

test('flag on: when no game file loads the play says so, and a second try opens the list', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  const entry = page.locator('[data-act="play"]');
  await entry.waitFor({ state: 'visible' });
  const files = /\/_play\/(?!lobby)[^/]+\.json/;
  await page.route(files, route => route.abort());
  await entry.click();
  const root = page.locator('.play-root');
  await root.getByText('놀이를 불러오지 못했어요').waitFor();
  assert.equal(await root.locator('.games').count(), 0);
  // Back returns to the room.
  await root.locator('.back').click();
  await root.waitFor({ state: 'detached' });
  assert.equal(await page.locator('.room-waiting').isVisible(), true);
  await entry.click();
  await root.locator('.foot .btn').waitFor();
  await page.unroute(files);
  await root.locator('.foot .btn').click();
  await root.locator('.games').first().waitFor();
  assert.deepEqual(s.errors, []);
});

test('flag on: a game whose file failed once is on the list after coming back to it', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.join('1993-07-02', '현우');
  await s.roster(3);
  const entry = page.locator('[data-act="play"]');
  await entry.waitFor({ state: 'visible' });
  let failed = 0;
  await page.route(/\/_play\/nunchi\.json/, route => (failed++ ? route.continue() : route.abort()));
  await entry.click();
  const card = page.locator('.play-root .games button b', { hasText: '눈치 한 장' });
  await page.locator('.play-root .games').first().waitFor();
  assert.equal(await card.count(), 0);
  // Into another game and back: no tap on a retry, the card simply arrives.
  await tap(page, '내마음 폭탄');
  await page.click('.play-root .back');
  await card.waitFor();
  assert.equal(failed, 2);
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H3');
  assert.deepEqual(s.errors, []);
});

test('flag on: in a resumed room the page title stays hidden, in play and after leaving', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  await page.reload();
  await page.locator('#app button.btn--primary').click();
  await s.roster(2);
  const title = page.locator('#app section h1, #app section h2').first();
  assert.equal(await title.isVisible(), false); // bde7592f: the room has its own head
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  assert.equal(await title.isVisible(), false);
  await page.click('.play-root .back');
  await page.waitForSelector('.play-root', { state: 'detached' });
  assert.equal(await title.isVisible(), false);
  assert.deepEqual(s.errors, []);
});

test('flag on: at 240 wide the marks of the first vote do not cover each other and the gathered page fits', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await page.setViewportSize({ width: 240, height: 720 });
  await sit(page, '같이 할 일 정하기');
  await tap(page, '네 장을 뽑을게요!');
  const cards = page.locator('.play-root .kindy button');
  for (let i = 0; i < 3; i++) {
    await tap(page, '제가 ');
    await cards.nth(0).click();
    await cards.nth(3).click();
    if (!i) {
      const [kind, veto, pic] = await cards.nth(3).evaluate(node => ['small', 'em', '.pic'].map(q => node.querySelector(q).getBoundingClientRect().toJSON()));
      assert.ok(veto.top >= kind.bottom, 'the veto mark is under the kind label');
      assert.ok(pic.top >= veto.bottom, 'and above the picture');
    }
    await tap(page, '몰래 낼게요!');
  }
  await tap(page, '결승으로 갈게요!');
  for (let i = 0; i < 3; i++) {
    await tap(page, '제가 ');
    await page.locator('.play-root .vs .tile').first().click();
  }
  for (let i = 0; i < 10 && !await page.locator('.play-root .sum').count(); i++) await page.locator('.play-root .foot .btn').click();
  const over = await page.locator('.play-root .sum').evaluate(sum => [...sum.querySelectorAll('.bars > div, .bars b, .luck > span, .box, .promise')]
    .filter(node => node.scrollWidth > node.clientWidth + 1 && node.clientWidth > 0).map(node => node.className || node.textContent));
  assert.deepEqual(over, []);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 240);
  assert.deepEqual(s.errors, []);
});

test('flag on: the bomb game ends in the shared ending', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await sit(page, '내마음 폭탄');
  await page.clock.install();
  await tap(page, '지우 님부터 시작');
  // There and back, so the one holding it at the end has passed it once.
  await page.locator('.play-root .names button.name', { hasText: '서연' }).click();
  await page.locator('.play-root .names button.name', { hasText: '지우' }).click();
  await page.clock.fastForward(600000);
  await tap(page, '벌칙 없이 결과를 볼게요');
  await page.clock.resume();
  await tap(page, '내 궁합을 볼게요');
  await sharedEnding(page, '폭탄을 한 번 더 돌릴게요!');
  assert.deepEqual(s.errors, []);
});

test('flag on: picking what to do together is played to the end and into the shared ending', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  // LUMI_PLAY_SHOTS=<folder> keeps a picture of each screen, to lay beside frames 157-166.
  const shot = async name => process.env.LUMI_PLAY_SHOTS && page.screenshot({ path: `${process.env.LUMI_PLAY_SHOTS}/${name}.png` });
  await sit(page, '같이 할 일 정하기');
  await shot('157');
  await tap(page, '놀이 방법 보기');
  await shot('158');
  await tap(page, '알겠어요');
  await tap(page, '네 장을 뽑을게요!');
  const receive = () => page.locator('.play-root button', { hasText: '제가 ' }).click();
  const cards = page.locator('.play-root .kindy button');
  for (const [want, veto] of [[0, 3], [0, 3], [1, 3]]) {
    await receive();
    await cards.nth(want).click();
    await cards.nth(veto).click();
    await shot('159');
    await tap(page, '몰래 낼게요!');
  }
  await shot('160');
  await tap(page, '결승으로 갈게요!');
  for (let i = 0; i < 3; i++) {
    await receive();
    await shot('161');
    await page.locator('.play-root .vs .tile').first().click();
  }
  await shot('162');
  await tap(page, '역할을 나눠 주세요!');
  await shot('164');
  await tap(page, '약속 카드를 볼게요!');
  await shot('165');
  await tap(page, '우리 궁합을 볼게요!');
  await shot('cards');
  // The promise card stands for the first card; the shared ones follow from the second.
  assert.equal(await dots(page), '5장 가운데 2번째');
  for (let n = 0; n < 3; n++) await tap(page, '다음 장을 볼게요');
  await tap(page, '결과를 한눈에 볼게요!');
  await page.locator('.play-root .sum .promise').waitFor();
  await shot('166');
  assert.equal(await page.locator('.play-root .sum h4', { hasText: '어떻게 정했나요?' }).count(), 1);
  assert.equal(await page.locator('.play-root .sum h4', { hasText: '오늘 운세' }).count(), 1);
  await tap(page, '다른 일도 정해 볼게요');
  await page.locator('.play-root button', { hasText: '네 장을 뽑을게요!' }).waitFor();
  assert.deepEqual(s.errors, []);
});

for (const [game, again] of [['눈치 한 장', '한 판 더 할게요!'], ['마음 눈금', '새 눈금으로 한 번 더 할게요!']]) {
  test(`flag on: ${game} is played to the end and into the shared ending`, { skip }, async t => {
    const s = await lobbyOfThree(t), { page } = s;
    await sit(page, game);
    await playOut(page);
    await sharedEnding(page, again);
    assert.deepEqual(s.errors, []);
  });
}

test('flag on: guess my mind is played by three to the end and into the shared ending', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await sit(page, '내 마음 맞히기');
  await tap(page, '연아가 골라 주세요');
  await playOut(page);
  await sharedEnding(page, '새 질문으로 한 번 더 할게요!');
  assert.deepEqual(s.errors, []);
});

test('flag on: guess my mind is played by two, and its gathered page opens what to do together', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  await page.locator('[data-act="play"]').click();
  await tap(page, '내 마음 맞히기');
  for (const name of ['지우', '서연']) await page.locator('.play-root button.name', { hasText: name }).click();
  await tap(page, '이 순서가 맞아요');
  await tap(page, '연아가 골라 주세요');
  await page.locator('.play-root button', { hasText: '시작할게요!' }).waitFor();
  // The tap before this scrolled the page; the new screen still starts at its header.
  assert.ok(await page.locator('.play-root .head').evaluate(node => node.getBoundingClientRect().top) >= 0);
  if (process.env.LUMI_PLAY_SHOTS) await page.screenshot({ path: `${process.env.LUMI_PLAY_SHOTS}/145.png` });
  await playOut(page);
  if (process.env.LUMI_PLAY_SHOTS) await page.screenshot({ path: `${process.env.LUMI_PLAY_SHOTS}/155.png` });
  for (let i = 0; i < 6 && !await page.locator('.play-root .sum').count(); i++) await page.locator('.play-root .foot .btn').click();
  await page.locator('.play-root .sum').waitFor();
  if (process.env.LUMI_PLAY_SHOTS) await page.screenshot({ path: `${process.env.LUMI_PLAY_SHOTS}/156.png`, fullPage: true });
  await tap(page, '이어서 할 일을 정할게요');
  await page.locator('.play-root button', { hasText: '네 장을 뽑을게요!' }).waitFor();
  // Paused here, it is still there when it is opened from the list.
  await tap(page, '네 장을 뽑을게요!');
  await page.click('.play-root .back');
  const again = page.locator('.play-root button', { hasText: '하던 놀이를 이어서 할게요' });
  await again.waitFor();
  await page.click('.play-root .back');
  await page.locator('.play-root .games').first().waitFor();
  await tap(page, '같이 할 일 정하기');
  await again.waitFor();
  assert.deepEqual(s.errors, []);
});

test('flag on: a play screen is as tall as the phone, with nothing to scroll under it', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.join('1990-08-21', '민호');
  await s.join('2001-11-30', '현우');
  await s.roster(4);
  await page.locator('[data-act="play"]').click();
  await tap(page, '내 안의 마피아');
  for (const name of ['지우', '서연', '민호', '현우']) await page.locator('.play-root button.name', { hasText: name }).click();
  await tap(page, '이 순서가 맞아요');
  await page.locator('.play-root button', { hasText: '시작할게요' }).waitFor();
  // The play sheets are asked for as the game opens.
  await page.waitForFunction(() => document.scrollingElement.scrollHeight === innerHeight, null, { timeout: 5000 })
    .catch(() => {});
  assert.deepEqual(await page.evaluate(() => [document.scrollingElement.scrollHeight, innerHeight]), [844, 844]);
});

test('flag on: guess my mind gets the close-friend questions only while the lobby switch is on', { skip }, async t => {
  // The real game runs; the wrapper only notes which close pack it was opened with.
  const s = await lobbyOfThree(t, async page => {
    await page.addInitScript(() => localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true, v2PlayClose: true })));
    await page.route('**/web/play/screens/mind.js*', async route => {
      const response = await route.fetch();
      const source = await response.text();
      const wrapped = source.replace('export function openMind(', 'function realOpenMind(');
      assert.notEqual(wrapped, source);
      await route.fulfill({ response, body: `${wrapped}
export function openMind(options) {
  (window.__closePacks ??= []).push(options.close?.buckets?.close?.items?.length > 0);
  return realOpenMind(options);
}` });
    });
  }), { page } = s;
  const toggle = page.locator('.play-root [role="switch"]');
  await sit(page, '내 마음 맞히기');
  assert.equal(await toggle.getAttribute('aria-checked'), 'false');
  await tap(page, '연아가 골라 주세요');
  await tap(page, '시작할게요!');
  await page.click('.play-root .back');
  const again = page.locator('.play-root button', { hasText: '하던 놀이를 이어서 할게요' });
  await again.waitFor();
  await page.click('.play-root .back');
  await page.locator('.play-root .games').first().waitFor();
  // Same people (the seats are remembered), same mood: only the switch differs, so the paused game must not come back.
  await tap(page, '내 마음 맞히기');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-checked'), 'true');
  await tap(page, '연아가 골라 주세요');
  await page.locator('.play-root button', { hasText: '시작할게요!' }).waitFor();
  assert.equal(await again.count(), 0);
  assert.deepEqual(await page.evaluate(() => window.__closePacks), [false, true]);
  assert.deepEqual(s.errors, []);
});

test('flag on: the close-friend switch turned off in one game stays off in the games after it', { skip }, async t => {
  const s = await lobbyOfThree(t, async page => {
    await page.addInitScript(() => localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true, v2PlayClose: true })));
  }), { page } = s;
  const toggle = page.locator('.play-root [role="switch"]');
  const toList = async () => {
    for (let i = 0; i < 4 && !await page.locator('.play-root .games').count(); i++) await tap(page, '←');
  };
  await sit(page, '내 마음 맞히기');
  await toggle.click();
  await toList();
  await tap(page, '내마음 폭탄'); // the seats are remembered
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-checked'), 'true'); // the evening's switch is on
  await toggle.click();
  await toList();
  await tap(page, '내 마음 맞히기');
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-checked'), 'false', 'the lobby switch follows the bomb switch');
  await toList();
  await tap(page, '우리 모두 이상형');
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-checked'), 'false', 'ideal type starts with it off');
  assert.deepEqual(s.errors, []);
});

test('flag on: a paused game dealt with close questions is not offered again after the switch went off elsewhere', { skip }, async t => {
  const s = await lobbyOfThree(t, async page => {
    await page.addInitScript(() => localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true, v2PlayClose: true })));
  }), { page } = s;
  const toggle = page.locator('.play-root [role="switch"]');
  const again = page.locator('.play-root button', { hasText: '하던 놀이를 이어서 할게요' });
  const toList = async () => {
    for (let i = 0; i < 4 && !await page.locator('.play-root .games').count(); i++) await tap(page, '←');
  };
  await sit(page, '우리 모두 이상형');
  await toggle.click(); // on in this game only
  await tap(page, '내 카드를 만들게요!');
  await toList();
  await tap(page, '내마음 폭탄');
  await toggle.click();
  await toggle.click(); // on and off again: the person does not want it
  await toList();
  await tap(page, '우리 모두 이상형');
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-checked'), 'false');
  assert.equal(await again.count(), 0);
  assert.deepEqual(s.errors, []);
});

test('flag on: the board offers the play in place of the old group talk', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.join('1990-08-21', '민호');
  await s.roster(3);
  await page.click('[data-act="openBoard"]');
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  const entry = page.locator('[data-role="playEntry"]');
  await entry.waitFor({ state: 'attached' });
  assert.equal(await page.getByText('누구일까 놀이', { exact: false }).count(), 0);
  // Like the old talk, the entry stays out of sight while the card session is open (entry-screens.css).
  await page.evaluate(() => document.querySelectorAll('.v2-group-result[data-session="open"]').forEach(node => node.removeAttribute('data-session')));
  await entry.waitFor({ state: 'visible' });
  await entry.click();
  await page.waitForSelector('.play-root');
  assert.equal(await entry.isVisible(), false);
  await page.click('.play-root .back');
  await entry.waitFor({ state: 'visible' });
  assert.deepEqual(s.errors, []);
});

test('flag on: a paused game is still there after Back to the list', { skip }, async t => {
  const s = await lobbyOfThree(t);
  const again = s.page.locator('.play-root button', { hasText: '하던 놀이를 이어서 할게요' });
  await sit(s.page, '눈치 한 장');
  await tap(s.page, '카드를 받을게요!');
  const turn = await s.page.locator('.play-root h3').textContent();
  await s.page.click('.play-root .back');
  await again.waitFor();
  await s.page.click('.play-root .back');
  await tap(s.page, '눈치 한 장');
  await again.click();
  assert.equal(await s.page.locator('.play-root h3').textContent(), turn);
  assert.deepEqual(s.errors, []);
});

test('flag on: a lost network shows no banner over a running game; the room shows it after leaving', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  let failed = 0;
  await page.route(url => url.pathname.endsWith('/api/room.php') && url.searchParams.get('action') === 'get',
    route => { failed++; return route.abort(); });
  // The poller backs off after each failure; the banner shows from the third one.
  for (let i = 0; i < 240 && failed < 4; i++) await page.waitForTimeout(250);
  assert.ok(failed >= 4, `polls failed: ${failed}`);
  assert.equal(await page.locator('.conn-banner').isVisible(), false);
  await page.click('.play-root .back');
  await page.waitForSelector('.play-root', { state: 'detached' });
  assert.equal(await page.locator('.conn-banner').isVisible(), true);
});

/** How many times each play sheet was asked for, with the first `fail` of one sheet cut. */
async function sheetsOf(s, cut, fail = 1) {
  const asked = {};
  await s.page.route('**/assets/play*.css', route => {
    const name = new URL(route.request().url()).pathname.split('/').pop();
    asked[name] = (asked[name] ?? 0) + 1;
    if (name !== cut || asked[name] > fail) return route.continue();
    return fail === Infinity ? undefined : route.abort();
  });
  return asked;
}
const applied = page => page.evaluate(() => [...document.querySelectorAll('link[data-play-style]')]
  .filter(link => link.sheet).map(link => link.getAttribute('data-play-style')));

test('flag on: a sheet that failed is asked for again, and every game sheet is there before its game', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  const asked = await sheetsOf(s, 'play.css');
  await s.join('1995-03-15', '서연');
  await s.join('1990-08-21', '민호');
  await s.roster(3);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  await sit(page, '내마음 폭탄');
  await page.waitForFunction(() => document.querySelector('link[data-play-style="play.css"]')?.sheet);
  assert.equal(asked['play.css'], 2);
  const sheets = await applied(page);
  assert.equal(sheets.length, 11);
  // The retried base sheet still comes before the sheets that override it.
  assert.deepEqual(sheets.slice(0, 3), ['play-tokens.css', 'play.css', 'play-bomb.css']);
  // Downloaded is not applied: of the game sheets only the one on screen is switched on.
  const on = () => page.evaluate(() => [...document.querySelectorAll('link[data-play-style]')]
    .filter(link => !link.media).map(link => link.getAttribute('data-play-style')));
  assert.deepEqual(await on(), ['play-tokens.css', 'play.css', 'play-bomb.css']);
  await tap(page, '지우 님부터 시작');
  await page.click('.play-root .back');
  await page.click('.play-root .back');
  await tap(page, '눈치 한 장'); // the seats chosen for the bomb are kept
  await page.waitForFunction(() => document.querySelector('link[data-play-style="play-bomb.css"]').media);
  assert.deepEqual(await on(), ['play-tokens.css', 'play.css', 'play-nunchi.css']);
  // A paused game gets its own sheet back.
  await page.click('.play-root .back');
  await tap(page, '내마음 폭탄');
  await page.locator('.play-root button', { hasText: '하던 놀이를 이어서 할게요' }).click();
  assert.deepEqual(await on(), ['play-tokens.css', 'play.css', 'play-bomb.css']);
});

test('flag on: a sheet that never answers does not keep the list away', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await sheetsOf(s, 'play-box.css', Infinity);
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor({ timeout: 8000 });
});

test('flag on: equal long names carry their number where it cannot be cut off', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1990-08-21', 'Alexander');
  await s.join('1992-11-02', 'Alexander');
  await s.roster(3);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  await tap(page, '마음 눈금');
  const names = (await page.locator('.play-root button.name').allTextContents()).map(text => text.trim());
  assert.ok(names.some(name => name.includes('1 Alexander')) && names.some(name => name.includes('2 Alexander')), names.join(', '));
  assert.deepEqual(s.errors, []);
});

test('flag on: people with the same name are told apart, through one secret game to its end', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '지우'); // the host is 지우 too
  await s.join('1990-08-21', '');
  await s.join('1992-11-02', '');
  await s.roster(4);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  await tap(page, '마음 눈금');
  const names = (await page.locator('.play-root button.name').allTextContents()).map(text => text.trim());
  assert.equal(new Set(names).size, 4, names.join(', '));
  assert.ok(names.some(name => name.includes('지우 1')) && names.some(name => name.includes('지우 2')), names.join(', '));
  for (let i = 0; i < 4; i++) await page.locator('.play-root button.name').nth(i).click();
  await tap(page, '이 순서가 맞아요');
  await playOut(page);
  assert.deepEqual(s.errors, []);
});

test('flag on: a double tap on the pass page does not play the turn unseen', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await sit(page, '마음 눈금');
  const handing = page.locator('.play-root .art.m-hide');
  for (let i = 0; i < 4 && !await handing.count(); i++) {
    await page.waitForTimeout(450);
    await page.locator('.play-root .foot .btn').click();
  }
  await handing.waitFor();
  await page.waitForTimeout(450);
  const box = await page.locator('.play-root .foot .btn').boundingBox();
  const at = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(...at);
  await page.waitForTimeout(120);
  await page.mouse.click(...at);
  assert.equal(await handing.count(), 0, 'still on the first player, not passed on');
  // A deliberate second tap still works.
  await page.waitForTimeout(450);
  await page.mouse.click(...at);
  await handing.waitFor();
});

test('flag on: a double tap on the back arrow of the list does not leave the room as well', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  const room = page.url();
  const box = await page.locator('.play-root .back').boundingBox();
  const at = [box.x + box.width / 2, box.y + box.height / 2];
  await page.waitForTimeout(450);
  await page.mouse.click(...at);
  await page.waitForTimeout(120);
  await page.mouse.click(...at);
  await page.waitForTimeout(400);
  assert.equal(await page.locator('.play-root').count(), 0);
  assert.equal(page.url(), room, 'still in the room');
  assert.ok(await page.locator('[data-act="play"]').count(), 'the room is on screen');
});

test('flag on: one slow game file does not hold back the list; its card joins when it arrives', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  let release;
  const held = new Promise(done => { release = done; });
  await page.route('**/_play/nunchi.json', async route => { await held; await route.continue(); });
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  await page.locator('[data-act="play"]').click();
  const cards = page.locator('.play-root .games button b');
  await cards.first().waitFor({ timeout: 6000 });
  assert.equal((await cards.allTextContents()).includes('눈치 한 장'), false);
  const focused = () => page.evaluate(() => document.activeElement?.tagName);
  const before = await focused();
  release();
  await page.locator('.play-root .games button b', { hasText: '눈치 한 장' }).waitFor();
  assert.equal(await focused(), before);
  assert.deepEqual(s.errors, []);
});

test('flag on: the bomb sound stays off when the game is opened from the list again', { skip }, async t => {
  const s = await lobbyOfThree(t);
  await sit(s.page, '내마음 폭탄');
  await tap(s.page, '소리와 떨림 끄기');
  await s.page.click('.play-root .back');
  await tap(s.page, '내마음 폭탄');
  await s.page.locator('.play-root button', { hasText: '소리와 떨림 켜기' }).waitFor({ timeout: 4000 });
  assert.deepEqual(s.errors, []);
});

test('flag on: with sound off in settings the bomb starts muted, and its own button turns it on', { skip }, async t => {
  const s = await lobbyOfThree(t, page => page.addInitScript(() => localStorage.setItem('lumi:soundOff', '1')));
  await sit(s.page, '내마음 폭탄');
  await s.page.locator('.play-root button', { hasText: '소리와 떨림 켜기' }).click({ timeout: 4000 });
  await s.page.locator('.play-root button', { hasText: '소리와 떨림 끄기' }).waitFor({ timeout: 4000 });
  assert.deepEqual(s.errors, []);
});

test('flag on: a failed ending file is asked for again on the way back, and the next game ends with the shared cards', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.join('1990-08-21', '민호');
  await s.roster(3);
  let asked = 0;
  await page.route('**/_play/ending.json', route => (asked++ ? route.continue() : route.abort()));
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  // Into a game and back: the list asks again.
  await tap(page, '내마음 폭탄');
  const again = page.waitForResponse('**/_play/ending.json');
  await page.click('.play-root .back');
  await (await again).finished();
  await sit(page, '내마음 폭탄');
  await page.clock.install();
  await tap(page, '지우 님부터 시작');
  await page.clock.fastForward(600000);
  await tap(page, '벌칙 없이 결과를 볼게요');
  await page.clock.resume();
  await tap(page, '내 궁합을 볼게요');
  assert.match(await heading(page), /님의 궁합$/);
  assert.equal(asked, 2);
  assert.deepEqual(s.errors, []);
});

test('flag on: in a room of nine only the people picked play, in the order picked, to the shared ending', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  const others = ['서연', '현우', '민호', '유진', '태오', '하나', '재민', '수아'];
  for (const [i, name] of others.entries()) await s.join(`199${i}-03-15`, name);
  await s.roster(9);
  // The drawing alone, without its size and motion delay.
  const drawing = where => where.locator('svg g').first().evaluate(node => node.innerHTML);
  const inRoom = [];
  for (const name of ['민호', '지우']) inRoom.push(await drawing(page.locator('.party-roster__row', { hasText: name })));
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  await tap(page, '마음 눈금');
  for (const name of ['민호', '지우', '수아']) await page.locator('.play-root button.name', { hasText: name }).click();
  await tap(page, '이 3명으로 할게요');
  await playOut(page);
  await tap(page, '다음 장을 볼게요');
  for (let n = 3; n <= 5; n++) await tap(page, '다음 장을 볼게요');
  await tap(page, '결과를 한눈에 볼게요!');
  await page.locator('.play-root .sum').waitFor();
  const faces = (await page.locator('.play-root .whos button').allTextContents()).map(text => text.trim());
  assert.deepEqual(faces, ['민호', '지우', '수아']);
  // Picked in another order, everyone still has the character of the waiting room (Kenny 12/26, answer 7).
  assert.notEqual(inRoom[0], inRoom[1]);
  for (const i of [0, 1]) assert.equal(await drawing(page.locator('.play-root .whos button').nth(i)), inRoom[i]);
  assert.deepEqual(s.errors, []);
});

async function toList(page) {
  for (let i = 0; i < 6 && !await page.locator('.play-root .games').count(); i++) await page.click('.play-root .back');
  await page.locator('.play-root .games').first().waitFor();
}
const countTag = page => page.locator('.play-root .tag').getAttribute('aria-label');
const seatNumbers = page => page.locator('.play-root button.name small').allTextContents();

test('flag on: a person who joins while the list is up is counted and seated last in the next game', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await sit(page, '마음 눈금');
  await playOut(page);
  await toList(page);
  assert.match(await countTag(page), /3명/);
  await s.join('1992-11-02', '현우');
  await page.waitForFunction(() => /4명/.test(document.querySelector('.play-root .tag').getAttribute('aria-label')));
  await tap(page, '마음 눈금');
  // The seats taken before stay; the newcomer is tapped last.
  assert.deepEqual((await seatNumbers(page)).map(text => text.replace(/\D/g, '')), ['1', '2', '3', '']);
  await page.locator('.play-root button.name', { hasText: '현우' }).click();
  await tap(page, '이 순서가 맞아요');
  await playOut(page);
  assert.deepEqual(s.errors, []);
});

test('flag on: a person who joins during a paused game does not enter that round', { skip }, async t => {
  const s = await host(t, true), { page } = s;
  const others = ['서연', '현우', '민호', '유진', '태오', '하나', '재민', '수아'];
  for (const [i, name] of others.entries()) await s.join(`199${i}-03-15`, name);
  await s.roster(9);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  await tap(page, '마음 눈금');
  for (const name of ['민호', '지우', '수아']) await page.locator('.play-root button.name', { hasText: name }).click();
  await tap(page, '이 3명으로 할게요');
  await toList(page);
  await s.join('1993-05-05', '도윤');
  await page.waitForFunction(() => /10명/.test(document.querySelector('.play-root .tag').getAttribute('aria-label')));
  await tap(page, '마음 눈금');
  assert.equal(await page.locator('.play-root button.name').count(), 10);
  assert.deepEqual((await seatNumbers(page)).filter(Boolean).length, 3);
  assert.deepEqual(s.errors, []);
});

const RESUME = '하던 놀이를 이어서 할게요';
const FOUR = ['지우', '서연', '민호', '현우'];
// The header's count tag says the number; not every game's label spells it with 「명」.
const counted = n => page => page.waitForFunction(count => document.querySelector('.play-root .tag')?.textContent === String(count), n);
const inRound = page => page.evaluate(() => [...document.querySelectorAll('.play-root .head h2, .play-root .body h3')].map(n => n.textContent).join(' / '));
const resumeButton = page => page.locator('.play-root button', { hasText: RESUME });

/** Four people, `game` started and paused: the start page is up and offers the round again. */
async function pausedGame(t, game, prepare) {
  const s = await lobbyOfThree(t, prepare), { page } = s;
  await toList(page);
  await page.click('.play-root .back');
  await s.join('1992-11-02', '현우');
  await s.roster(4);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  await seatAll(page, game, FOUR);
  await page.locator('.play-root .foot .btn').click();
  await page.locator('.play-root button', { hasText: '놀이 방법 보기' }).waitFor({ state: 'detached' });
  const round = await inRound(page);
  await pause(page);
  await resumeButton(page).waitFor();
  return { ...s, round };
}
/** The phone's Back: the arrow does the same, and some dark pages have no header. */
async function pause(page) {
  await page.waitForTimeout(360);
  await page.goBack();
}
async function seatAll(page, game, names) {
  await tap(page, game);
  for (const name of names) {
    const card = page.locator('.play-root button.name', { hasText: name });
    if (await card.getAttribute('aria-pressed') !== 'true') await card.click();
  }
  await tap(page, '이 순서가 맞아요');
  if (game === '내 마음 맞히기') await tap(page, '연아가 골라 주세요');
}
/** The start page for the people now in the room still offers the round, and the round is the same one. */
async function resumesWith(s, game, names) {
  const { page, round } = s;
  await toList(page);
  await counted(names.length)(page);
  await seatAll(page, game, names);
  assert.equal(await resumeButton(page).count(), 1);
  // Seen again from the list without a new round, it is still offered.
  await toList(page);
  await tap(page, game);
  if (game === '내 마음 맞히기') await tap(page, '연아가 골라 주세요');
  await resumeButton(page).click();
  assert.equal(await inRound(page), round);
  // Paused again, the start page is the one for the people now here.
  await pause(page);
  await counted(names.length)(page);
  assert.equal(await resumeButton(page).count(), 1);
  await resumeButton(page).click();
  assert.equal(await inRound(page), round);
  assert.deepEqual(s.errors, []);
}

for (const game of ['내마음 폭탄', '눈치 한 장', '마음 눈금', '같이 할 일 정하기', '내 마음 맞히기', '내 안의 마피아', '우리 모두 이상형', '깜짝 상자']) {
  test(`flag on: ${game} paused stays resumable after a person joins`, { skip }, async t => {
    const s = await pausedGame(t, game);
    await toList(s.page);
    await s.join('1993-05-05', '도윤');
    await resumesWith(s, game, [...FOUR, '도윤']);
  });
}

test('flag on: a paused game stays resumable after a person leaves the room', { skip }, async t => {
  let gone = null;
  const s = await pausedGame(t, '마음 눈금', page => page.route(/room\.php\?action=get/, async route => {
    const response = await route.fetch();
    const json = await response.json();
    if (gone && json.members) json.members = json.members.filter(member => member.nickname !== gone);
    await route.fulfill({ response, json });
  }));
  await toList(s.page);
  gone = '현우';
  await resumesWith(s, '마음 눈금', ['지우', '서연', '민호']);
});

test('flag on: a new round after a join drops the paused one, and "once more" after it has the newcomer', { skip }, async t => {
  const s = await pausedGame(t, '마음 눈금'), { page } = s;
  await toList(page);
  await s.join('1993-05-05', '도윤');
  await counted(5)(page);
  await seatAll(page, '마음 눈금', [...FOUR, '도윤']);
  // The resumed round is played out: "once more" goes to the start page of the five.
  await resumeButton(page).click();
  await playOut(page);
  await tap(page, '다음 장을 볼게요');
  for (let n = 3; n <= 5; n++) await tap(page, '다음 장을 볼게요');
  await tap(page, '결과를 한눈에 볼게요!');
  await tap(page, '새 눈금으로 한 번 더 할게요!');
  await page.locator('.play-root button', { hasText: '놀이 방법 보기' }).waitFor();
  assert.match(await countTag(page), /5명/);
  assert.equal(await resumeButton(page).count(), 0);
  assert.deepEqual(s.errors, []);
});

test('flag on: a double tap on the bomb penalty draw does not pass the penalty unseen', { skip }, async t => {
  const s = await lobbyOfThree(t, page => page.clock.install()), { page } = s;
  await sit(page, '내마음 폭탄');
  await tap(page, '님부터 시작');
  const draw = page.locator('.play-root button', { hasText: '벌칙을 뽑을게요' });
  for (let i = 0; i < 60 && !await draw.count(); i++) await page.clock.runFor(5000);
  await page.waitForTimeout(400);
  const box = await draw.boundingBox();
  // Low on the button, the second tap a finger's drift lower: that is where the results button comes to lie.
  const x = box.x + box.width / 2, low = box.y + box.height - 6;
  await page.mouse.click(x, low);
  await page.waitForTimeout(120);
  await page.mouse.click(x, low + 10);
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.play-root .say').count(), 1);
  // A tap made later is the person's own.
  await tap(page, '결과를 볼게요');
  assert.equal(await page.locator('.play-root .say').count(), 0);
  assert.deepEqual(s.errors, []);
});

test('flag on: the play module that failed to load once is loaded on a later poll and the button works', { skip }, async t => {
  let cut = 0;
  const cutOnce = page => page.route(url => url.pathname === '/web/play/open.js', route => (cut++ ? route.continue() : route.abort()));
  const s = await host(t, true, cutOnce), { page } = s;
  await s.join('1995-03-15', '서연');
  await s.roster(2);
  await page.locator('[data-act="play"]').click();
  await page.locator('.play-root .games').first().waitFor();
  assert.ok(cut >= 2, `asked ${cut} times`);
  assert.deepEqual(s.errors, []);
});

test('flag on: the board entry whose words failed every retry still shows once they load', { skip }, async t => {
  let block = true;
  const s = await host(t, true, async page => {
    await page.clock.install();
    await page.route(url => url.pathname.endsWith('/_play/lobby.json'), route => (block ? route.abort() : route.continue()));
  });
  const { page } = s;
  await s.join('1995-03-15', '서연');
  await s.join('1990-08-21', '민호');
  const pass = async times => { for (let i = 0; i < times; i++) { await page.clock.runFor(2000); await page.waitForTimeout(60); } };
  await s.roster(3);
  await page.click('[data-act="openBoard"]');
  const entry = page.locator('[data-role="playEntry"]');
  for (let i = 0; i < 20 && !await entry.count(); i++) await pass(1);
  await pass(20); // well past the three retries (2, 6 and 18 s)
  assert.equal(await entry.evaluate(node => node.hidden), true);
  block = false;
  await pass(12); // no room update reaches the board: only the button's own slow retry
  assert.equal(await entry.evaluate(node => node.hidden), false);
  assert.ok((await entry.textContent()).trim());
  assert.deepEqual(s.errors, []);
});

/** From now on every look at the room answers that it has expired. */
const expireRoom = page => page.route(url => url.pathname.endsWith('.php') && url.searchParams.get('action') === 'get',
  route => route.fulfill({ status: 410, contentType: 'application/json', body: '{"error":"room_expired"}' }));
const EXPIRED = '#app [role="alert"].form-note';

test('flag on: a room that expires with no game running shows the expired room at once', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await expireRoom(page);
  await page.locator(EXPIRED).waitFor();
  assert.equal(await page.locator('.play-root').count(), 0);
  assert.deepEqual(s.errors, []);
});

test('flag on: a room that expires does not end a running game; the expired room comes when the game is left', { skip }, async t => {
  const s = await lobbyOfThree(t), { page } = s;
  await sit(page, '마음 눈금');
  const answered = page.waitForResponse(response => response.status() === 410);
  await expireRoom(page);
  await answered;
  await playOut(page); // to the game's end, well after the room has gone
  assert.equal(await page.locator(EXPIRED).count(), 0);
  for (let i = 0; i < 8 && !await page.locator(EXPIRED).count(); i++) {
    await page.waitForTimeout(450);
    await page.locator('.play-root .back').click();
  }
  await page.locator(EXPIRED).waitFor();
  assert.equal(await page.locator('.play-root').count(), 0);
  assert.deepEqual(s.errors, []);
});
