/**
 * Share sheet keyboard and double-tap behaviour, in Chromium.
 * Observes: web/screens/share-sheet.js mounted on an empty page.
 * Does not observe: app.js openShareSheet wiring, real share/download, screen readers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

test('share sheet: focus moves in, Tab stays inside, one save at a time, focus returns on close', async () => {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') { res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><body></body>'); return; }
    let body;
    try { body = await readFile(normalize(join(ROOT, path))); } catch { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': extname(path) === '.js' ? 'text/javascript' : 'application/json' });
    res.end(body);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await (await import('playwright')).chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const out = await page.evaluate(async () => {
      const { mountShareSheet } = await import('/web/screens/share-sheet.js');
      const opener = document.createElement('button');
      const host = document.createElement('div');
      document.body.replaceChildren(opener, host);
      opener.focus();
      let saves = 0;
      let done;
      const api = mountShareSheet(host, {}, { onSaveImage: () => { saves += 1; return new Promise((res) => { done = res; }); } });
      const seen = [host.contains(document.activeElement)];
      for (let i = 0; i < 8; i += 1) {
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: i > 5, bubbles: true, cancelable: true }));
        seen.push(host.contains(document.activeElement));
      }
      const save = host.querySelector('[data-act="saveImage"]');
      save.click();
      save.click();
      const during = saves;
      done();
      await new Promise((res) => setTimeout(res, 0));
      save.click();
      api.close();
      return { allInside: seen.every(Boolean), during, after: saves, back: document.activeElement === opener };
    });
    assert.deepEqual(out, { allInside: true, during: 1, after: 2, back: true });
  } finally {
    await browser.close();
    server.close();
  }
});
