// Kenny 12/25 item 3: the 953 sentences of the page 2026-12-25_repeat7-wordings, so that the same line does not
// come back within 7 days where there are 7 wordings. Consecutive days walk through the wordings in order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORDING_GROUPS, rowsOf, sentenceStarts, withDayWordings, wordingIndex } from './dayWordings.js';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const table = read('../content/ko/_talk/wordings.json');
const approved = read('../tools/measure/fixtures/dayWordings-approved.json');
const leafRows = table.todayLeaf;
const pack = file => read(`../content/ko/_talk/${file}`);

const FILES = {
  decide: ['decide-talk.json'], focus: ['focus-talk.json'], collab: ['collab-talk.json'], coworker: ['coworker-talk.json'],
  class: ['class-talk.json'], project: ['project-talk.json'], schoolmate: ['schoolmate-talk.json'],
  school: ['class-talk.json', 'project-talk.json', 'schoolmate-talk.json'], today: ['today-talk.json', 'today-extras.json'],
};
const COUNTS = { decide: 133, focus: 91, collab: 73, coworker: 69, class: 87, project: 140, schoolmate: 52, school: 20, today: 288 };
const days = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));

test('all 953 approved sentences are placed, byte for byte', () => {
  assert.equal(approved.total, 953);
  assert.equal(approved.source, '2026-12-25_repeat7-wordings.html');
  assert.deepEqual(approved.leftOut, []);
  let total = 0;
  for (const [talk, expected] of Object.entries(COUNTS)) {
    const entry = approved.talks[talk];
    assert.equal(entry.count, expected, `${talk} count on the page`);
    assert.equal(entry.placed.length, expected, `${talk} placed`);
    // A sentence stands as a wording of a row, or (today) inside a whole new leaf of a leaf row.
    const listed = new Set((table[talk] || []).flatMap(row => row.s.slice(row.e)));
    const leaves = talk === 'today' ? leafRows.flatMap(row => row.s.slice(row.e)) : [];
    for (const sentence of entry.placed) assert.ok(listed.has(sentence) || leaves.some(leaf => sentenceStarts(leaf, sentence).length), `${talk}: missing "${sentence}"`);
    total += entry.placed.length;
  }
  assert.equal(total, 953);
});

test('every row keeps the wordings of the app first, then the new ones, and each existing one stands in its pack', () => {
  for (const [talk, files] of Object.entries(FILES)) {
    const packs = files.map(pack);
    for (const row of table[talk]) {
      assert.ok(row.e >= 1 && row.e <= row.s.length, `${talk}: ${row.s[0]}`);
      assert.equal(new Set(row.s).size, row.s.length, `${talk}: repeated wording in ${row.s[0]}`);
      row.s.slice(0, row.e).forEach((sentence, i) => {
        const found = packs.some(words => Object.entries(words).some(([name, text]) => typeof text === 'string'
          && (row.e === 1 || name.endsWith(`.w${i + 1}`) === (i > 0)) && sentenceStarts(text, sentence).length > 0));
        assert.ok(found, `${talk}: existing wording not in the pack: ${sentence}`);
      });
    }
  }
});

test('over 14 consecutive days each sentence walks its wordings in order and repeats no earlier than min(n, 7) days', () => {
  let rows = 0;
  for (const [talk, files] of Object.entries(FILES)) {
    for (const file of files) {
      const base = pack(file);
      for (const row of table[talk]) {
        const anchors = Object.entries(base).filter(([, text]) => typeof text === 'string' && sentenceStarts(text, row.s[0]).length);
        for (const [name] of anchors) {
          if (row.e > 1 && /\.w\d+$/.test(name)) continue;
          // A key that only shares the first sentence (no birth day) has no family of wordings and stays as it is.
          if (row.e > 1 && !row.s.slice(0, row.e).every((sentence, i) => typeof base[i ? `${name}.w${i + 1}` : name] === 'string'
            && sentenceStarts(base[i ? `${name}.w${i + 1}` : name], sentence).length)) continue;
          const seen = days.map(day => {
            const varied = withDayWordings(base, day, rowsOf(table, [talk]))[name];
            const present = row.s.map((sentence, i) => (sentenceStarts(varied, sentence).length ? i : -1)).filter(i => i >= 0);
            assert.equal(present.length, 1, `${talk} ${name} ${day}: ${present}`);
            assert.equal(present[0], wordingIndex(row, day), `${talk} ${name} ${day}`);
            return present[0];
          });
          const n = row.s.length, gap = Math.min(n, 7);
          seen.forEach((index, d) => {
            for (let back = 1; back < gap && d - back >= 0; back += 1) assert.notEqual(seen[d - back], index, `${talk} ${name}: repeat after ${back} days`);
            if (d) assert.equal(index, (seen[d - 1] + 1) % n, `${talk} ${name}: not walking in order`);
          });
          rows += 1;
        }
      }
    }
  }
  assert.ok(rows >= 180, `rows walked: ${rows}`);
});

test('a pack without the listed sentences, or without the list, is returned as it is', () => {
  const vi = { greeting: 'Xin chào.', other: 'Một câu khác.' };
  assert.equal(withDayWordings(vi, days[0], rowsOf(table, WORDING_GROUPS.today)).other, vi.other);
  assert.deepEqual(withDayWordings(vi, days[0], rowsOf(table, WORDING_GROUPS.today)), vi);
  const korean = pack('decide-talk.json');
  assert.equal(withDayWordings(korean, days[0], rowsOf(null, WORDING_GROUPS.v2DecideTalk)), korean);
  assert.deepEqual(rowsOf(undefined, ['decide']), []);
});

test('a sentence inside a longer sentence is not replaced, and the pack given is not changed', () => {
  const rows = [{ e: 1, s: ['괜찮아요.', '문제없어요.'] }];
  const pack0 = { a: '그래도 괜찮아요.', b: '괜찮아요. 그럼 해 봐요.', c: '네. 괜찮아요.' };
  const day = days.find(d => wordingIndex(rows[0], d) === 1);
  const out = withDayWordings(pack0, day, rows);
  assert.equal(out.a, '그래도 괜찮아요.');
  assert.equal(out.b, '문제없어요. 그럼 해 봐요.');
  assert.equal(out.c, '네. 문제없어요.');
  assert.equal(pack0.b, '괜찮아요. 그럼 해 봐요.');
});

test('the work chats and the groups of the wordings file match', () => {
  for (const groups of Object.values(WORDING_GROUPS)) for (const group of groups) assert.ok(Array.isArray(table[group]), group);
});

test('whole-leaf rows: the leaves of the pack come first and unchanged, and the day picks one leaf for key, .w2 and .w3', () => {
  const today = { ...pack('today-talk.json'), ...pack('today-extras.json') };
  assert.equal(leafRows.length, 13);
  const rows = rowsOf(table, WORDING_GROUPS.today);
  for (const row of leafRows) {
    assert.equal(row.e, 3);
    assert.equal(new Set(row.s).size, row.s.length, row.key);
    [row.key, `${row.key}.w2`, `${row.key}.w3`].forEach((key, i) => assert.equal(today[key], row.s[i], `${key}: leaf of the app`));
    for (const leaf of row.s) for (const slot of ['{slot}', '{tool}']) {
      if (row.s[0].includes(slot)) assert.ok(leaf.includes(slot), `${row.key}: ${slot} kept`);
    }
    const seen = days.map(day => {
      const varied = withDayWordings(pack('today-talk.json'), day, rows);
      const shown = [varied[row.key], varied[`${row.key}.w2`], varied[`${row.key}.w3`]];
      assert.equal(new Set(shown).size, 1, `${row.key} ${day}: one leaf for all three keys`);
      assert.equal(shown[0], row.s[wordingIndex(row, day)], `${row.key} ${day}`);
      return row.s.indexOf(shown[0]);
    });
    const n = row.s.length, gap = Math.min(n, 7);
    seen.forEach((index, d) => {
      for (let back = 1; back < gap && d - back >= 0; back += 1) assert.notEqual(seen[d - back], index, `${row.key}: repeat after ${back} days`);
      if (d) assert.equal(index, (seen[d - 1] + 1) % n, `${row.key}: not walking in order`);
    });
  }
  // The sentence rows never touch the keys of a leaf row, so the two kinds of rows cannot meet.
  const taken = new Set(leafRows.flatMap(row => [row.key, `${row.key}.w2`, `${row.key}.w3`]));
  const sentenceOnly = rows.filter(row => !row.key);
  const base = pack('today-talk.json');
  for (const key of taken) for (const row of sentenceOnly) for (const sentence of row.s) assert.equal(sentenceStarts(base[key], sentence).length, 0, `${key}: ${sentence}`);
});

test('Japanese and Chinese full stops end a sentence with no space; Korean text reads as before', () => {
  assert.deepEqual(sentenceStarts('一つ目。二つ目。三つ目！', '二つ目。'), [4]);
  assert.deepEqual(sentenceStarts('真的吗？好的。', '好的。'), [4]);
  assert.deepEqual(sentenceStarts('とても二つ目。', '二つ目。'), []);
  assert.deepEqual(sentenceStarts('二つ目の話。', '二つ目'), []);
  assert.deepEqual(sentenceStarts('그래요.괜찮아요.', '괜찮아요.'), []);
});
