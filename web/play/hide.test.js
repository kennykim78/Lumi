/* A locked or put-away phone, in the real app: each game goes to a private screen, the page is hidden and shown
 * again, and play goes on with the same player. Observes: the browser on the mock backend (tools/dev-server.mjs),
 * ko, 390 wide. The hiding is emulated (visibilityState plus the three events): no real lock screen, app switcher
 * or file picker. PLAY_BROWSER=webkit runs it on the iPhone engine. */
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
try { chromium = (await import('playwright'))[process.env.PLAY_BROWSER || 'chromium']; } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';

const NAMES = ['지우', '서연', '민호', '현우'];
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

/** The app in a room of four, and what a walk through one game needs. */
async function open(t) {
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
    localStorage.setItem('lumi:anonId', 'anon_play_hide');
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:selfBirth', '1990-01-01');
    localStorage.setItem('lumi:selfName', '지우');
    localStorage.setItem('lumi:selfGender', 'male');
  });
  const page = await context.newPage();
  paceTaps(page);
  page.setDefaultTimeout(10000);
  // Own phones are on in Korea (Kenny 12/25), so most games first ask how to use the phones. These games go round on one.
  const onePhone = page.locator('.play-root button.tile', { hasText: '하나를 돌려 가며 쓸게요' });
  await page.addLocatorHandler(onePhone, () => onePhone.click());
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

  const root = page.locator('.play-root');
  const at = (selector, options) => root.locator(selector, options);
  const count = selector => at(selector).count();
  const main = () => at('.foot .btn').click();
  const quiet = () => at('.foot .quiet').first().click();
  const see = selector => at(selector).first().waitFor();

  /** From the waiting room into a game. */
  async function sit(game) {
    await page.waitForFunction(n => document.querySelectorAll('[data-role="member"]').length === n, NAMES.length);
    await page.locator('[data-act="play"]').click();
    await at('.games').first().waitFor();
    await root.locator('button', { hasText: game }).click();
    await at('.games').first().waitFor({ state: 'detached' });
    const order = root.locator('button', { hasText: '이 순서가 맞아요' });
    if (await order.count()) {
      for (const name of NAMES) await at('button.name').filter({ hasText: name }).click();
      await order.click();
    }
  }
  /** Back to the waiting room between two games. */
  async function leave() {
    await page.reload();
    await page.getByRole('button', { name: '진행 중인 모임 이어하기' }).click();
  }
  /** The player the screen belongs to: header tag first, then the headings. */
  const whose = () => page.evaluate(names => {
    const el = document.querySelector('.play-root');
    for (const said of [el.querySelector('.head .tag')?.getAttribute('aria-label'), el.querySelector('.head h2')?.textContent,
      el.querySelector('.body h3')?.textContent]) {
      const name = names.find(n => said?.includes(n));
      if (name) return name;
    }
    return null;
  }, NAMES);

  /** The page is hidden as a lock or a call does it, looked at, and shown again. */
  async function awayAndBack(secret) {
    const set = (state, type) => page.evaluate(([state, type]) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => state === 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
      window.dispatchEvent(new PageTransitionEvent(type, { persisted: true }));
    }, [state, type]);
    await set('hidden', 'pagehide');
    if (secret) assert.equal(await count(secret), 0, `${secret} stays while hidden`);
    await set('visible', 'pageshow');
    if (secret) assert.equal(await count(secret), 0, `${secret} is back on return`);
  }
  /** `secret` is on screen: away and back covers it, and the same player gets to it again with `again`. */
  async function covered(secret, again = main) {
    await see(secret);
    const name = await whose();
    assert.ok(name, `${secret} belongs to somebody`);
    await awayAndBack(secret);
    assert.equal(await whose(), name, `${secret}: the cover is for the same player`);
    await again();
    await see(secret);
    assert.equal(await whose(), name, `${secret}: the same player goes on`);
  }
  return { page, errors, at, count, main, quiet, see, sit, leave, whose, awayAndBack, covered };
}

test('a hidden phone covers every private screen and play goes on with the same player', { skip, timeout: 480000 }, async t => {
  const s = await open(t);
  const { page, at, count, main, quiet, see, sit, leave, whose, awayAndBack, covered } = s;
  /** One game; the first failure stops the walk. */
  const game = async (title, walk) => {
    await sit(title);
    try { await walk(); } catch (error) {
      error.message = `${title}: ${error.message}\nscreen: ${await page.locator('.play-root').innerText()}`;
      throw error;
    }
    await leave();
  };

  await game('내마음 폭탄', async () => { // nothing private: the same holder goes on
    await main();
    await see('.bombs');
    const name = await whose();
    await awayAndBack();
    assert.equal(await whose(), name);
    await at('.names button').first().click();
    assert.notEqual(await whose(), name);
  });

  await game('눈치 한 장', async () => { // the hand
    await main();
    await main();
    await at('.nc-hand button:enabled').first().click();
    await covered('.nc-hand');
    await at('.nc-hand button:enabled').first().click();
    await main();
    await see('.foot .btn');
    assert.equal(await count('.nc-hand'), 0);
  });

  await game('마음 눈금', async () => { // the pin of the main player and of a guesser
    await main();
    await main();
    await at('.move button').first().click();
    await covered('.move');
    await main();
    await main();
    await at('.move button').last().click();
    await covered('.move');
  });

  await game('같이 할 일 정하기', async () => { // the two picks
    await main();
    await main();
    await at('.kindy button').first().click();
    await covered('.kindy');
  });

  await game('내 마음 맞히기', async () => { // the answer and a guess
    await at('button', { hasText: '연아가 골라 주세요' }).click();
    await main();
    await main();
    await at('.pics button').first().click();
    await covered('.pics');
    await at('.pics button').first().click();
    await main();
    await see('.foot .btn');
    // with a best match for the main player, one public page comes first
    if ((await count('.head .tag--who')) === 0) await main();
    await main();
    await covered('.pics');
  });

  await game('깜짝 상자', async () => { // the hand, when placing and later
    await main();
    await main();
    await main();
    await covered('.mybox');
    await main();
    for (let i = 1; i < NAMES.length; i++) {
      await main();
      await main();
    }
    // a hand opened from the turn page gives way to that page, not to the pass page
    await at('.two .tile').first().click();
    await covered('.mybox', () => at('.two .tile').first().click());
  });

  await game('내 안의 마피아', async () => { // the role card, the night pick and what was picked
    await main();
    await quiet();
    await main();
    await see('.hold--card');
    const first = await whose();
    await at('.hold--card').hover();
    await page.mouse.down();
    await see('.rcard');
    await awayAndBack('.rcard');
    await page.mouse.up();
    assert.equal(await whose(), first);
    await quiet();
    await see('.rcard');
    await awayAndBack('.rcard');
    for (let i = 0; i < NAMES.length; i++) {
      await quiet();
      await see('.rcard');
      await main();
      if (i + 1 < NAMES.length) await main();
    }
    await main();
    await covered('.names');
    // a name the rules refuse only says why: take the next one
    for (let i = 0; !(await count('.rcard')); i++) await at('.names button').nth(i).click();
    const picked = await at('.rcard').innerText();
    await covered('.rcard');
    assert.equal(await at('.rcard').innerText(), picked);
  });

  await game('우리 모두 이상형', async () => { // the card, the picture, a photo, an opened name and the own order
    await main();
    await main();
    await main();
    await covered('.prog');
    /** Answers the pages of one card up to the picture. */
    const answer = async () => {
      await see('.prog');
      while (!(await count('.pics--photo'))) {
        if (await count('.two .tile')) await at('.two .tile').first().click();
        else if (await count('.foot .btn')) { // several chips: up to three
          for (let i = 0; i < 3 && !(await at('.foot .btn').isEnabled()); i++) await at('.pics button[aria-pressed="false"]').first().click();
          await main();
        } else await quiet();
      }
    };
    await answer();
    await at('.pics--photo button').nth(1).click();
    await covered('.pics--photo');
    assert.equal(await at('.pics--photo button').nth(1).getAttribute('aria-pressed'), 'true');
    // the phone's photo picker hides the page: the photo taken there still arrives
    const chooser = page.waitForEvent('filechooser');
    await at('.foot .quiet').click();
    const picker = await chooser;
    await awayAndBack();
    await picker.setFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
    await covered('.polaroid');
    await main();
    for (let i = 1; i < NAMES.length; i++) {
      await main();
      await answer();
      await main();
    }
    await main();
    while (!(await count('.hold--card'))) await at('.vcard').first().click();
    const player = await whose();
    const press = () => at('.hold--card').press('Enter');
    const opened = () => at('.body h3').innerText();
    await press();
    await see('.foot .quiet');
    const name = await opened();
    await awayAndBack('.foot .quiet');
    await press();
    assert.equal(await opened(), name);
    await at('.foot .quiet').last().click();
    await see('.rank');
    await awayAndBack('.rank');
    assert.equal(await whose(), player);
    await press();
    assert.equal(await opened(), name);
  });

  // WebKit reports the room poll that our own reload between games cut off
  assert.deepEqual(s.errors.filter(error => !/api\/room\.php\?action=get.*access control checks/.test(error)), []);
});
