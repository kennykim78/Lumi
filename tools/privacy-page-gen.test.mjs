// The store policy page must say exactly what the in-app policy says, and must be reachable at /privacy/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGE, generate } from './privacy-page-gen.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const json = (path) => JSON.parse(read(path));

test('the page on disk is the generated page', () => {
  assert.equal(read(PAGE), generate(), 'run: node tools/privacy-page-gen.mjs --write');
});

test('every policy text is on the page, in order, and nothing runs there', () => {
  const page = read(PAGE).replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const { privacy } = json('content/ko/legal.json');
  let at = 0;
  for (const part of [privacy.updatedAt, privacy.intro, ...privacy.sections.flatMap((s) => [s.heading, s.body])]) {
    const found = page.indexOf(part, at);
    assert.ok(found >= at, part.slice(0, 40));
    at = found + part.length;
  }
  assert.equal(page.includes('<script'), false);
});

test('the card line follows the v2Keep flag; missing text stops the build', () => {
  const line = json('content/ko/_talk/keep.json')['privacy.line'];
  assert.equal(generate({ config: { features: { v2Keep: true } } }).includes(line), true);
  assert.equal(generate({ config: { features: {} } }).includes(line), false);
  assert.throws(() => generate({ ui: { legal: {} } }), /missing text/);
});

test('/privacy and /privacy/ are served from the page', () => {
  const { rewrites } = json('vercel.json');
  for (const source of ['/privacy', '/privacy/']) {
    assert.equal(rewrites.find((r) => r.source === source)?.destination, `/${PAGE}`, source);
  }
});
