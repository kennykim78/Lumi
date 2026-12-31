// Guard: content/{en,ja,ru,zh-Hans} and i18n/<l>.json keep the shape of the Korean source,
// keep its placeholders, carry no Korean text, and stay off every public path.
// It checks structure and script only, not translation quality.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const load = path => JSON.parse(read(path));
const LOCALES = ['en', 'ja', 'ru', 'zh-Hans'];
const list = dir => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? list(dir + entry.name + '/')
    : entry.name.endsWith('.json') ? [dir + entry.name] : []);
const packs = locale => list(`content/${locale}/`).map(path => path.slice(`content/${locale}/`.length))
  .filter(name => name !== '_versions.json').sort();
const kind = value => Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;

// Every leaf as [path, value]; a type or key difference shows up as a path difference.
function leaves(value, path, out) {
  if (value && typeof value === 'object') {
    out.push([path + ' ' + kind(value), null]);
    for (const [key, item] of Object.entries(value)) {
      if (!key.startsWith('_comment')) leaves(item, path + '/' + key, out);
    }
  } else out.push([path, value]);
  return out;
}
// {name} tokens. The Korean particle tokens have no counterpart in other languages.
const PARTICLES = ['{wa}', '{ga}', '{eul}', '{ro}', '{copula}'];
const holders = text => (text.match(/\{[^{}]+\}/g) || []).filter(token => !PARTICLES.includes(token)).sort();
const HANGUL = /\p{Script=Hangul}/u;
// Machine values, a placeholder name, and the screen labels that are still Korean.
const HANGUL_OK = [
  /^actions\.json \/\d+\/timeHint$/,
  /^ritual\.json \/cards\/\d+\/orthodox$/,
  /^_v2\/report\.json \/report\.r_input\.1$/,
  /^push\.json \/_seam$/,
  /^i18n \/(ageOne\/privacy|curious\/privacyNote|join\/privacyNote|share\/sheet\/privacy)$/,
  /^i18n \/settings\/(terms|privacy)$/,
];
// Cells that are empty on purpose where Korean is not (languages without that word part).
const LISTED_EMPTY = [
  /^_play\/nunchi\.json \/ui\/label\/(eul|ro|wa|ga)\.\d$/,
  /^_talk\/p1-tools\.json \/josa\/(topic|subject|object|copula|quoted|to)\/[01]$/,
  /^_play\/together-screens\.json \/buckets\/label\/items\/1\/text$/,
  /^_talk\/friend-result\.json \/join\.subject$/,
];

function check(name, ko, other, bad) {
  const a = new Map(leaves(ko, '', [])), b = new Map(leaves(other, '', []));
  for (const path of a.keys()) if (!b.has(path)) bad.push(`missing ${name} ${path}`);
  for (const path of b.keys()) if (!a.has(path)) bad.push(`extra ${name} ${path}`);
  for (const [path, value] of b) {
    if (typeof value !== 'string' || !a.has(path)) continue;
    const source = a.get(path), where = `${name} ${path}`;
    if (typeof source !== 'string') { bad.push('type ' + where); continue; }
    if (HANGUL.test(value) && !HANGUL_OK.some(rule => rule.test(where))) bad.push('hangul ' + where);
    if (holders(source).join() !== holders(value).join()) bad.push('placeholder ' + where);
    if (source.trim() && !value.trim() && !LISTED_EMPTY.some(rule => rule.test(where))) bad.push('empty ' + where);
  }
}

for (const locale of LOCALES) {
  test(`${locale} has every Korean pack`, () => {
    assert.deepEqual(packs(locale), packs('ko'));
  });

  test(`${locale} packs and UI strings match Korean`, () => {
    const bad = [];
    for (const name of packs('ko')) check(name, load('content/ko/' + name), load(`content/${locale}/${name}`), bad);
    check('i18n', load('i18n/ko.json'), load(`i18n/${locale}.json`), bad);
    assert.deepEqual(bad, []);
  });

  test(`${locale} version manifest is the Korean one`, () => {
    assert.deepEqual(load(`content/${locale}/_versions.json`), load('content/ko/_versions.json'));
  });
}

test('the new languages stay off the public paths', () => {
  const ignored = read('.vercelignore').split('\n');
  for (const locale of LOCALES) {
    assert.ok(ignored.includes(`/content/${locale}/`), `.vercelignore misses content/${locale}`);
    assert.ok(ignored.includes(`/i18n/${locale}.json`), `.vercelignore misses i18n/${locale}.json`);
  }
  // The server upload copies content/ whole, so each staging script must remove them again.
  const removal = 'rm -rf ' + LOCALES.map(locale => `._deploy/content/${locale}`).join(' ');
  for (const file of ['tools/deploy.sh', '.github/workflows/ci.yml']) {
    assert.ok(read(file).split('\n').some(line => line.trim() === removal), file + ' misses the removal line');
  }
});
