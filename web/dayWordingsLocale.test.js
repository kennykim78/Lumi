// Day wordings in the other languages: a row works only when its base sentences stand word for word in that
// language's chat. Rows that cannot be matched (one translated sentence for two Korean ones) are listed below.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sentenceStarts } from './dayWordings.js';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const FILES = {
  decide: ['decide-talk.json'], focus: ['focus-talk.json'], collab: ['collab-talk.json'], coworker: ['coworker-talk.json'],
  class: ['class-talk.json'], project: ['project-talk.json'], schoolmate: ['schoolmate-talk.json'],
  school: ['class-talk.json', 'project-talk.json', 'schoolmate-talk.json'], today: ['today-talk.json', 'today-extras.json'],
};

/** Rows allowed to stay unmatched, per language: `<group>#<row index>`, or the key of a whole-leaf row. */
const UNMATCHED = {
  en: ['today#51'], // ask.question: sentenceStarts does not accept the preceding ASCII closing quote.
  ja: [],
  ru: ['focus#3', 'focus#4'], // time.25.reply combines the two Korean sentences.
  'zh-Hans': ['today#39', 'today#40', 'today#41', 'today#42', 'today#61', 'today#62'], // size.none, why, shuffle.enough combine sentence pairs.
  vi: ['today#41', 'today#42'], // why combines the topic and time sentences.
};

const korean = read('../content/ko/_talk/wordings.json');

for (const [lang, allowed] of Object.entries(UNMATCHED)) {
  test(`rotation ${lang}`, () => {
    const table = read(`../content/${lang}/_talk/wordings.json`);
    const pack = file => read(`../content/${lang}/_talk/${file}`);
    const missing = [];
    for (const [group, files] of Object.entries(FILES)) {
      assert.equal(table[group].length, korean[group].length, `${group}: row count`);
      const packs = files.map(pack);
      table[group].forEach((row, index) => {
        const stands = row.s.slice(0, row.e).every((sentence, i) => packs.some(words => Object.entries(words).some(
          ([name, text]) => typeof text === 'string' && (row.e === 1 || name.endsWith(`.w${i + 1}`) === (i > 0))
            && sentenceStarts(text, sentence).length > 0)));
        if (!stands) missing.push(`${group}#${index}`);
      });
    }
    const today = { ...pack('today-talk.json'), ...pack('today-extras.json') };
    assert.equal(table.todayLeaf.length, korean.todayLeaf.length, 'todayLeaf: row count');
    for (const row of table.todayLeaf) {
      const keys = [row.key, `${row.key}.w2`, `${row.key}.w3`];
      if (!keys.every((key, i) => today[key] === row.s[i])) missing.push(row.key);
    }
    const unexpected = missing.filter(id => !allowed.includes(id));
    assert.equal(unexpected.length, 0, `${unexpected.length} rows do not match: ${unexpected.slice(0, 8).join(' ')}`);
  });
}
