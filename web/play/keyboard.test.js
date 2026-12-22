/* Keyboard and screen-reader behaviour of the play shell and the shared header tag.
 * Observes: shell.js and handover.js in Chromium, 360 wide, served by tools/dev-server.mjs.
 * Does not observe: a real screen reader, or the whole games (their screens have their own tests). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { /* skipped below */ }
const skip = chromium ? false : 'playwright is not installed';

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

async function open(t) {
  const port = await freePort();
  const child = spawn(process.execPath, ['tools/dev-server.mjs', '--port', String(port)], { cwd: ROOT, stdio: 'ignore' });
  t.after(() => child.kill());
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(`${base}/public/index.html`)).ok) break; } catch { /* not up yet */ }
    await new Promise(done => setTimeout(done, 250));
  }
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
  // any file of the server gives the origin; the shell is mounted on an empty page of it
  await page.goto(`${base}/public/assets/play.css`);
  await page.evaluate(async () => {
    const { mountShell } = await import('/web/play/shell.js');
    const { whoTag } = await import('/web/play/screens/handover.js');
    const host = document.body.appendChild(document.createElement('div'));
    const shell = mountShell({ host, doc: document, backLabel: '뒤로' });
    const gathered = selected => shell.show({
      title: '결과', tag: selected ? shell.countTag(3, '3명') : whoTag({ doc: document, t: () => '지우 님, 1번째', name: '지우', seat: 0, at: 1, total: 3 }),
      paint(body) {
        body.innerHTML = '<div class="whos"></div><h3>제목</h3>';
        ['지우', '서연', '민호'].forEach((name, i) => {
          const who = body.firstChild.appendChild(document.createElement('button'));
          who.type = 'button';
          who.textContent = name;
          who.setAttribute('aria-pressed', String(i === selected));
          who.addEventListener('click', () => gathered(i));
        });
      },
    });
    gathered(0);
  });
  return page;
}
const focused = page => page.evaluate(() => [document.activeElement.tagName, document.activeElement.textContent,
  getComputedStyle(document.activeElement).outlineStyle]);

test('choosing another person by keyboard keeps the focus on that person, with a ring', { skip }, async t => {
  const page = await open(t);
  assert.deepEqual((await focused(page)).slice(0, 2), ['H3', '제목'], 'a first paint starts at the heading');
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  assert.deepEqual((await focused(page)).slice(0, 2), ['BUTTON', '서연']);
  await page.keyboard.press('Enter');
  assert.deepEqual(await focused(page), ['BUTTON', '서연', 'solid']);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  assert.deepEqual(await focused(page), ['BUTTON', '민호', 'solid']);
});

test('the header tags have a name a screen reader is given, and nothing is announced by itself', { skip }, async t => {
  const page = await open(t);
  assert.equal(await page.getByRole('img', { name: '지우 님, 1번째' }).count(), 1);
  await page.getByRole('button', { name: '서연' }).click();
  assert.equal(await page.getByRole('img', { name: '3명' }).count(), 1);
  assert.equal(await page.locator('.play-root').getAttribute('aria-live'), 'off');
});
