/* The eight games inside the real app: create a room -> wait -> list of games -> game -> back, reload, the room
 * and the board. Observes: Chromium on the mock backend (tools/dev-server.mjs), ko, 390 wide, v2Play set per
 * browser. Does not observe: the real PHP server, real phones, sound, or vi. Playing to the end is in open.test.js. */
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

const GAMES = ['내마음 폭탄', '내 안의 마피아', '우리 모두 이상형', '눈치 한 장', '마음 눈금', '깜짝 상자', '같이 할 일 정하기', '내 마음 맞히기'];
const NAMES = ['지우', '서연', '민호', '현우'];

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

test('eight games: room, game, back, reload, room and board without a dead end', { skip }, async t => {
  const port = await freePort();
  const child = spawn(process.execPath, ['tools/dev-server.mjs', '--port', String(port)],
    { cwd: ROOT, env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' }, stdio: 'ignore' });
  t.after(() => child.kill());
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(`${base}/public/index.html`)).ok) break; } catch { /* not up yet */ }
    await new Promise(done => setTimeout(done, 250));
  }
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block', reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true }));
    localStorage.setItem('lumi:anonId', 'anon_play_e2e');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:selfBirth', '1990-01-01');
    localStorage.setItem('lumi:selfName', '지우');
    localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await context.newPage();
  paceTaps(page);
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  await page.goto(`${base}/public/index.html#/party`);
  await page.click('[data-act="create"]');
  await page.waitForSelector('[data-act="openBoard"]');
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  const births = ['1995-03-15', '1990-08-21', '1992-11-02'];
  for (const [i, nickname] of NAMES.slice(1).entries()) {
    await fetch(`${base}/api/room.php?action=join`, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ roomId, birth: births[i], nickname }),
    });
  }
  const room = page.url();
  const entry = page.locator('[data-act="play"]');
  const list = page.locator('.play-root .games').first();
  const openList = async () => {
    await page.waitForFunction(n => document.querySelectorAll('[data-role="member"]').length === n, NAMES.length);
    await entry.click();
    await list.waitFor();
  };
  /** From the list into a game; the seat order is asked once per visit. */
  const sit = async game => {
    await page.locator('.play-root button', { hasText: game }).click();
    const seats = page.locator('.play-root button.name');
    const order = page.locator('.play-root button', { hasText: '이 순서가 맞아요' });
    await list.waitFor({ state: 'detached' });
    if (await order.count()) {
      for (const name of NAMES) await seats.filter({ hasText: name }).click();
      await order.click();
    }
  };
  /** Presses what the screen offers first, a few times, so the game is under way. */
  const step = () => page.evaluate(() => {
    const root = document.querySelector('.play-root');
    const main = root.querySelector('.foot .btn:enabled');
    const next = main ?? root.querySelector('.body button:enabled');
    next?.click();
    return Boolean(next);
  });
  /** Back arrow until the list shows. Fails on a screen with no way out. */
  const backToList = async game => {
    for (let i = 0; i < 40; i++) {
      if (await list.count()) return;
      // Some mafia screens have no header (mockup frames 32-34): the phone's Back button is the way out there.
      const back = page.locator('.play-root .back');
      if (await back.isVisible()) await back.click();
      else {
        const before = await page.locator('.play-root').innerText();
        await page.goBack();
        await page.waitForFunction(text => document.querySelector('.play-root')?.innerText !== text, before)
          .catch(() => assert.fail(`${game}: no way out of this screen: ${before}`));
      }
      const sheet = page.locator('.play-root .sheet .btn');
      if (await sheet.count()) await sheet.last().click();
    }
    assert.fail(`${game}: back never reaches the list: ${await page.locator('.play-root').innerText()}`);
  };

  await openList();
  for (const game of GAMES) {
    await sit(game);
    assert.ok(await page.locator('.play-root button').count() > 1, `${game} has a first page`);
    for (let i = 0; i < 3; i++) if (!(await step())) break;
    await backToList(game);
    await sit(game);
    for (let i = 0; i < 3; i++) if (!(await step())) break;
    await page.reload();
    assert.equal(page.url(), room, `${game}: reload stays in the room`);
    // A reload comes back to the party address with the choice to go on with this gathering.
    await page.getByRole('button', { name: '진행 중인 모임 이어하기' }).click();
    await openList();
  }
  /* The three games open.test.js does not finish: press what is offered until the compatibility cards. */
  await page.clock.install();
  for (const game of ['우리 모두 이상형', '깜짝 상자', '내 안의 마피아']) {
    await sit(game);
    const seen = [];
    let done = false;
    for (let i = 0; i < 1500 && !done; i++) {
      const at = await page.evaluate(turn => {
        const root = document.querySelector('.play-root');
        const buttons = [...root.querySelectorAll('button:not(.back)')];
        if (buttons.some(b => b.textContent === '다음 장을 볼게요')) return { done: true };
        const main = root.querySelector('.sheet .btn') ?? root.querySelector('.foot .btn:enabled');
        // A card that is read by holding it also opens for 5 seconds with a press.
        const open = buttons.find(b => b.textContent.includes('5초만'));
        if (!main && open) { open.click(); return { wait: true, text: 'held card' }; }
        // Some names may not be picked: take a different one each time.
        const choices = [...root.querySelectorAll('.body button:enabled')].filter(b => b.getAttribute('aria-pressed') !== 'true');
        const choice = choices[turn % Math.max(choices.length, 1)];
        (main ?? choice ?? root.querySelector('.foot button:enabled'))?.click();
        return { text: root.innerText.slice(0, 120).replaceAll('\n', ' / ') };
      }, i);
      done = Boolean(at.done);
      if (!done) await page.clock.fastForward(at.wait ? 6000 : 500);
      if (!done) seen.push(at.text);
    }
    assert.ok(done, game + ' did not end; last screens: ' + [...new Set(seen.slice(-12))].join(' || '));
    // Mockup frame 57: the sentence about the two of them, not the filler that stands in without it.
    if (game === '내 안의 마피아') assert.match(await page.locator('.play-root').innerText(), /(분이에요|편이에요|사이예요)\./);
    await backToList(game);
  }
  await page.locator('.play-root .back').click();
  await page.locator('.play-root').waitFor({ state: 'detached' });
  await page.click('[data-act="openBoard"]');
  await page.waitForSelector('[data-kind]', { state: 'attached' });
  assert.deepEqual(errors, []);
});
