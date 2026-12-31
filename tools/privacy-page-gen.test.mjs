// The store policy page must say exactly what the in-app policy says, and must be reachable at /privacy/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGS, PAGE, generate, pagePath } from './privacy-page-gen.mjs';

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
    assert.equal(rewrites.find((r) => r.source === source && !r.has)?.destination, `/${PAGE}`, source);
  }
});

const unescape = (page) => page.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

test('the five other languages carry their own policy text, html lang and no script', () => {
  assert.deepEqual([...LANGS].sort(), ['en', 'ja', 'ko', 'ru', 'vi', 'zh-Hans']);
  for (const lang of LANGS.filter((l) => l !== 'ko')) {
    const raw = read(pagePath(lang));
    assert.equal(raw, generate({ lang }), 'run: node tools/privacy-page-gen.mjs --write');
    assert.ok(raw.includes(`<html lang="${lang}">`), lang);
    assert.equal(raw.includes('<script'), false, lang);
    assert.equal(raw.includes('<button'), false, lang);
    const page = unescape(raw);
    const { privacy } = json(`content/${lang}/legal.json`);
    const line = json(`content/${lang}/_talk/keep.json`)['privacy.line'];
    const sections = privacy.sections.flatMap((s, i) => [s.heading, s.body, ...(i === 3 ? [line] : [])]);
    let at = 0;
    for (const part of [json(`i18n/${lang}.json`).legal.privacyTitle, privacy.updatedAt, privacy.intro, ...sections]) {
      const found = page.indexOf(part, at);
      assert.ok(found >= at, `${lang}: ${part.slice(0, 40)}`);
      at = found + part.length;
    }
  }
});

test('the first Accept-Language tag picks the page; no header stays Korean', () => {
  const { rewrites } = json('vercel.json');
  const open = (source, header) => rewrites.find((r) => r.source === source && (!r.has
    || (header !== undefined && r.has.every((h) => h.key === 'accept-language' && new RegExp(h.value).test(header))))).destination;
  for (const source of ['/privacy', '/privacy/']) {
    const rules = rewrites.filter((r) => r.source === source);
    assert.equal(rules.findIndex((r) => !r.has), rules.length - 1, 'language rules come before the plain one');
    for (const [header, lang] of [
      [undefined, 'ko'], ['ko-KR,ko;q=0.9,en;q=0.8', 'ko'], ['ko', 'ko'], ['vi-VN,vi;q=0.9', 'vi'], ['ja', 'ja'], ['ru-RU', 'ru'],
      ['zh', 'zh-Hans'], ['zh-CN,zh;q=0.9', 'zh-Hans'], ['zh-SG', 'zh-Hans'], ['zh-Hans-CN', 'zh-Hans'], ['zh-CN,zh-TW;q=0.5', 'zh-Hans'],
      ['zh-TW,zh;q=0.9', 'en'], ['zh-HK', 'en'], ['zh-Hant-CN', 'en'], ['en-US,ko;q=0.9', 'en'], ['fr-FR', 'en'], ['kok-IN', 'en'],
    ]) assert.equal(open(source, header), `/${pagePath(lang)}`, `${source} ${header}`);
  }
});
