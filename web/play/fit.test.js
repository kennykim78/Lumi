/* Every screen of the eight games fits a small phone: 320x568, and 360 wide with text at 200% (every font size and
 * line height doubled, as in v2Room.test.js). Each game at its largest table, names of 20 letters (the app's limit).
 * A screen fails on sideways overflow, text that is cut, spills its button or lies on other text, or a button that
 * cannot be scrolled to and tapped. Meant as they are: a name ending in "…" in a score cell, a result bar or
 * the header chip (the game tests ask for it), and a badge hanging over the corner of its card. Observes: Chromium on the mock backend, ko, v2Play set per browser.
 * Does not observe: real phones, the text drawn inside pictures, screens this walk does not press its way to,
 * or vi. PLAY_FIT_GAMES / PLAY_FIT_SIZES narrow a run by hand. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';
import { stillPage } from '../stillHarness.js';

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

const NAMES = ['김수한무거북이와두루미삼천갑자동방삭아', 'WWWWWWWWWWWWWWWWWWWW', '남궁하늘빛초롱초롱빛나는우리집막내둥이', '선우별하늘아래첫번째로태어난귀염둥이야',
  '황보름달처럼둥글고환하게웃는사람입니다', '제갈길을묵묵히걸어가는든든한큰언니예요', '독고다이지만속은누구보다따뜻한친구랍니다', '사공이많아도배는바다로간다고믿는사람들'].map(n => n.slice(0, 20));
/* In the order of their largest table, so the room only grows. */
const TABLES = [
  [6, ['깜짝 상자']],
  [8, ['눈치 한 장', '내마음 폭탄','내 안의 마피아', '우리 모두 이상형', '마음 눈금', '같이 할 일 정하기', '내 마음 맞히기']],
];
const SIZES = [
  { id: '320x568', width: 320, height: 568, scale: 1 },
  { id: '360 text 200%', width: 360, height: 640, scale: 2 },
];
const only = (name, value) => !process.env[name] || process.env[name].split(',').includes(value);

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

/** Runs in the page: the faults of the screen now shown. */
function inspectScreen(scale) {
  const root = document.querySelector('.play-root');
  const all = [...root.querySelectorAll('*')].filter(node => !node.ownerSVGElement);
  for (const node of all) { node.style.removeProperty('font-size'); node.style.removeProperty('line-height'); }
  if (scale !== 1) {
    const sizes = all.map(node => { const c = getComputedStyle(node); return [parseFloat(c.fontSize), parseFloat(c.lineHeight)]; });
    all.forEach((node, i) => {
      const [font, line] = sizes[i];
      node.style.setProperty('font-size', `${font * scale}px`, 'important');
      if (line) node.style.setProperty('line-height', `${line * scale}px`, 'important');
    });
  }
  const faults = [], width = document.documentElement.clientWidth;
  const sheet = root.querySelector('.sheet');
  const scope = sheet ?? root;
  const name = node => `${node.tagName.toLowerCase()}${[...node.classList].map(c => `.${c}`).join('')}`;
  const shown = node => node.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  if (document.scrollingElement.scrollWidth > width) faults.push(`page is ${document.scrollingElement.scrollWidth} wide`);
  for (const node of [scope, ...scope.querySelectorAll('*')]) {
    if (node.ownerSVGElement || !shown(node)) continue;
    const r = node.getBoundingClientRect();
    if (r.width && (r.right > width + 1 || r.left < -1)) faults.push(`${name(node)} leaves the screen: ${Math.round(r.left)}..${Math.round(r.right)}`);
  }
  const texts = [];
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const node = text.parentElement;
    if (!text.textContent.trim() || node.closest('svg') || !shown(node)) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    // Shortened with "…" by design: what shows is what lies inside the element.
    const short = node.closest('.tally small, .bm-bars b, .gg-bars b, .nc-bars b, .bm-who > span:last-child');
    const limit = short?.getBoundingClientRect();
    const rects = [...range.getClientRects()].map(r => (limit
      ? { left: Math.max(r.left, limit.left), right: Math.min(r.right, limit.right), top: r.top, bottom: r.bottom, width: Math.min(r.right, limit.right) - Math.max(r.left, limit.left) }
      : r)).filter(r => r.width > 1);
    const said = `${name(node)} "${text.textContent.trim().slice(0, 24)}"`;
    for (let box = node; box && box !== root.parentElement; box = box.parentElement) {
      const style = getComputedStyle(box);
      const clips = style.overflowX !== 'visible' || style.overflowY !== 'visible';
      const framed = box.tagName === 'BUTTON' || parseFloat(style.borderTopWidth) > 0;
      // A badge is placed over the corner of its card: it answers to the screen and to other text only.
      if (!clips && !framed) { if (style.position === 'absolute') break; continue; }
      const b = box.getBoundingClientRect();
      // A glyph box is a little taller than a tight line: only a clear spill counts up and down.
      if (rects.some(r => r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 4 * scale || r.bottom > b.bottom + 4 * scale)) {
        faults.push(`${said} spills ${name(box)}`);
      }
    }
    if (rects.some(r => r.right > width + 1 || r.left < -1)) faults.push(`${said} is cut at the side`);
    texts.push({ node, said, rects });
  }
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      if (a.node === b.node || a.node.contains(b.node) || b.node.contains(a.node)) continue;
      if (a.rects.some(r => b.rects.some(s => Math.min(r.right, s.right) - Math.max(r.left, s.left) > 3
        && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 8 * scale))) faults.push(`${a.said} lies on ${b.said}`);
    }
  }
  for (const button of scope.querySelectorAll('button:enabled')) {
    if (!shown(button)) continue;
    button.scrollIntoView({ block: 'center' });
    const r = button.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || !button.contains(hit)) faults.push(`${name(button)} "${button.textContent.slice(0, 24)}" cannot be tapped (${hit ? name(hit) : 'off screen'})`);
  }
  window.scrollTo(0, 0);
  return faults;
}

for (const size of SIZES.filter(s => only('PLAY_FIT_SIZES', s.id))) {
  test(`eight games fit ${size.id}`, { skip, timeout: 900000 }, async t => {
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
    const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, locale: 'ko-KR', serviceWorkers: 'block' });
    await stillPage(context);
    await context.addInitScript(self => {
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true }));
      localStorage.setItem('lumi:anonId', 'anon_play_fit');
      localStorage.setItem('lumi:ageConfirmed', '1');
      localStorage.setItem('lumi:selfBirth', '1990-01-01');
      localStorage.setItem('lumi:selfName', self);
      localStorage.setItem('lumi:selfGender', 'male');
    }, NAMES[0]);
    const page = await context.newPage();
  paceTaps(page);
    page.setDefaultTimeout(10000);
    const errors = [], found = new Map(), unfinished = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(`${base}/public/index.html#/party`);
    await page.click('[data-act="create"]');
    await page.waitForSelector('[data-act="openBoard"]');
    const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
    let joined = 1;
    const fill = async count => {
      for (; joined < count; joined++) {
        await fetch(`${base}/api/room.php?action=join`, {
          method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({ roomId, birth: `199${joined}-0${joined}-1${joined}`, nickname: NAMES[joined] }),
        });
      }
      await page.waitForFunction(n => document.querySelectorAll('[data-role="member"]').length === n, count);
    };
    const list = page.locator('.play-root .games').first();
    let seen = '';
    /** Inspects the screen if it differs from the last one inspected. */
    const check = async game => {
      const at = await page.evaluate(() => document.querySelector('.play-root').innerHTML.replace(/ style="[^"]*"/g, ''));
      if (at === seen) return;
      seen = at;
      const faults = await page.evaluate(inspectScreen, size.scale);
      if (!faults.length) return;
      const title = await page.evaluate(() => document.querySelector('.play-root h3, .play-root h2')?.textContent ?? '');
      for (const fault of faults) if (!found.has(`${game} | ${fault}`)) found.set(`${game} | ${fault}`, title.slice(0, 30));
    };
    const press = turn => page.evaluate(turn => {
      const root = document.querySelector('.play-root');
      const buttons = [...root.querySelectorAll('button:not(.back)')];
      if (root.querySelector('.sum')) return { done: true };
      const main = root.querySelector('.sheet .btn') ?? root.querySelector('.foot .btn:enabled');
      // A card that is read by holding it also opens for 5 seconds with a press.
      const open = buttons.find(b => b.textContent.includes('5초만'));
      if (!main && open) { open.click(); return { wait: 6000 }; }
      // In a mafia revote the holder's own tile is refused (frame 53: it only says so): then take the other one.
      const refused = root.textContent.includes('나를 고를 수는 없어요');
      const given = root.querySelector('.deck button:enabled, .last button:enabled, .lr button:enabled')
        ?? [...root.querySelectorAll('.two .tile:enabled')].at(refused ? 0 : -1);
      // Some names may not be picked: take a different one each time.
      const choices = [...root.querySelectorAll('.body button:enabled')].filter(b => b.getAttribute('aria-pressed') !== 'true');
      (main ?? given ?? choices[turn % Math.max(choices.length, 1)] ?? root.querySelector('.foot button:enabled'))?.click();
      return { wait: 500 };
    }, turn);

    await page.clock.install();
    for (const [count, games] of TABLES) {
      const wanted = games.filter(game => only('PLAY_FIT_GAMES', game));
      if (!wanted.length) continue;
      await fill(count);
      for (const game of wanted) {
        await page.locator('[data-act="play"]').click();
        await list.waitFor();
        await check('list');
        await page.locator('.play-root button', { hasText: game }).click();
        await list.waitFor({ state: 'detached' });
        const order = page.locator('.play-root button', { hasText: '이 순서가 맞아요' });
        if (await order.count()) {
          await check(game);
          for (const name of NAMES.slice(0, count)) await page.locator('.play-root button.name', { hasText: name }).click();
          await check(game);
          await order.click();
        }
        let done = false;
        for (let i = 0; i < 2000 && !done; i++) {
          await check(game);
          const at = await press(i);
          done = Boolean(at.done);
          if (!done) await page.clock.fastForward(at.wait);
        }
        if (!done) unfinished.push(`${game}: ${(await page.locator('.play-root').innerText()).slice(0, 200)}`);
        // Out to the room, so the next game is seated afresh with the table it needs.
        await page.reload();
        await page.getByRole('button', { name: '진행 중인 모임 이어하기' }).click();
        await page.waitForSelector('[data-act="play"]');
        await page.clock.install();
        seen = '';
      }
    }
    assert.deepEqual([...found].map(([fault, title]) => `${fault} [${title}]`), []);
    assert.deepEqual(unfinished, []);
    assert.deepEqual(errors, []);
  });
}
