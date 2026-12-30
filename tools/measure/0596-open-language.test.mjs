import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeOpenLanguage, openLanguageAdded, OPEN_LANGUAGE_BLOCKS, OPEN_LANGUAGE_DICT } from './0596-open-language.mjs';
import { sortedBars } from '../../web/ui/charts.js';

const ROOT = new URL('../../', import.meta.url);
const read = file => readFileSync(new URL(file, ROOT), 'utf8').replaceAll('\r\n', '\n');

test('0596 reverses exact blocks and keys, leaves unregistered edits alone', () => {
  for (const file of [...Object.keys(OPEN_LANGUAGE_BLOCKS), OPEN_LANGUAGE_DICT]) {
    const source = read(file);
    const old = beforeOpenLanguage(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeOpenLanguage(file, old), old, file);
  }
  const vi = JSON.parse(read(OPEN_LANGUAGE_DICT));
  const edited = structuredClone(vi);
  edited.move.title = 'edited';
  assert.equal(beforeOpenLanguage(OPEN_LANGUAGE_DICT, edited).move.title, 'edited');
  assert.equal(beforeOpenLanguage(OPEN_LANGUAGE_DICT, vi).move, undefined);
  assert.equal(openLanguageAdded.length, 22);
  assert.equal(beforeOpenLanguage('unrelated', 'untouched'), 'untouched');
});

test('0596 Korean bar charts render as before; long other-language labels stack', () => {
  const items = [{ label: '오행으로 본 관계를 살펴봐요.', direction: 'up' }, { label: '띠 궁합', keyLabel: '조심', direction: 'flat' }];
  assert.ok(!sortedBars({ items }).includes('textLength'));
  const long = sortedBars({ items: [{ label: 'Совместимость по знакам восточного гороскопа', direction: 'up' }] });
  assert.match(long, /textLength="288"/);
});
