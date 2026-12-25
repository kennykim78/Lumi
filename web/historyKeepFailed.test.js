/**
 * "Keep this meetup" must not say it was kept when the history write fails.
 * Observes: history.js against a throwing localStorage stub, and the result card button in Chromium.
 * Does not observe: the full board screen or a real full phone.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const data = new Map();
let full = false;
globalThis.localStorage = {
  getItem: (k) => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => { if (full) throw new Error('QuotaExceededError'); data.set(k, String(v)); },
  removeItem: (k) => { data.delete(k); },
};
const { saveHistory, keepHistory, keepState, getHistory } = await import('./history.js');

test('full storage: keeping says failed and the meetup is not shown as kept', () => {
  saveHistory({ roomId: 'r1', date: '2026-01-15', memberNicknames: ['a', 'b'], topPairs: [], closeFriends: false });
  full = true;
  assert.equal(keepHistory('r1'), 'failed');
  assert.equal(keepState('r1'), 'open');
  assert.equal(getHistory('r1').kept, undefined);
  full = false;
  assert.equal(keepHistory('r1'), 'kept');
  assert.equal(keepState('r1'), 'kept');
});

test('result card: a failed keep leaves the button and shows the failure notice', async () => {
  const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/blank.html') { res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><body></body>'); return; }
    try {
      const body = await readFile(normalize(join(ROOT, path)));
      res.writeHead(200, { 'content-type': extname(path) === '.js' ? 'text/javascript' : 'application/json' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await (await import('playwright')).chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/blank.html`);
    await page.evaluate(async () => {
      const { createEventCard } = await import('/web/boardEvent.js');
      document.body.append(createEventCard((k) => k, { shown: true, majority: true, traitKey: 'wood', n: 2, total: 4 }, { onSave: () => 'failed' }));
    });
    const save = page.locator('.board-event__save');
    await save.click();
    assert.equal(await save.textContent(), 'board.event.save');
    assert.equal(await save.isDisabled(), false);
    assert.equal(await page.getByText('error.saveFailed').count(), 1);
  } finally {
    await browser.close();
    server.close();
  }
});
