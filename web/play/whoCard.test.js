/* "Who plays" cards, approved mockup 2026-12-23_mock-who-plays.html (frames 3-6): a card that is not picked is
 * 104px high (face, name), a picked one 128px (face, name, turn number). Observes: Chromium on the mock backend
 * at 390, ko. Does not observe: real phones, or other widths. */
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

test('who plays: cards are 104px high, 128px once picked', { skip, timeout: 90000 }, async t => {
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
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', serviceWorkers: 'block' });
  await context.addInitScript(() => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Play: true }));
    for (const [key, value] of [['anonId', 'anon_play_who'], ['ageConfirmed', '1'], ['selfBirth', '1990-01-01'], ['selfName', '지우'], ['selfGender', 'male']]) {
      localStorage.setItem(`lumi:${key}`, value);
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await page.goto(`${base}/public/index.html#/party`);
  await page.click('[data-act="create"]');
  await page.waitForSelector('[data-act="openBoard"]');
  const { roomId } = await page.evaluate(() => JSON.parse(sessionStorage.getItem('lumi:activeParty')));
  for (let i = 1; i < 10; i++) {
    await fetch(`${base}/api/room.php?action=join`, {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ roomId, birth: `199${i - 1}-0${i}-1${i - 1}`, nickname: `친구${i}` }),
    });
  }
  await page.waitForFunction(() => document.querySelectorAll('[data-role="member"]').length === 10);
  await page.click('[data-act="play"]');
  await page.locator('.play-root .game', { hasText: '내 안의 마피아' }).click();
  // Own phones are on in Korea (Kenny 12/25): the game first asks how to use the phones.
  await page.locator('.play-root button.tile', { hasText: '하나를 돌려 가며 쓸게요' }).click();
  const cards = page.locator('.play-root .names.who button.name');
  await cards.first().waitFor();
  const heights = () => cards.evaluateAll(nodes => nodes.map(node => node.offsetHeight));
  assert.deepEqual(await heights(), Array(10).fill(104));
  await cards.first().click();
  // The picked card grows; the two beside it stretch with their row.
  assert.deepEqual(await heights(), [128, 128, 128, ...Array(7).fill(104)]);
});
