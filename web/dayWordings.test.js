// Kenny 12/25 item 3: the 953 sentences of the page 2026-12-25_repeat7-wordings, so that the same line does not
// come back within 7 days where there are 7 wordings. Consecutive days walk through the wordings in order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORDING_GROUPS, rowsOf, sentenceStarts, withDayWordings, wordingIndex } from './dayWordings.js';

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const table = read('../content/ko/_talk/wordings.json');
const approved = read('./dayWordings.approved.json');
const pack = file => read(`../content/ko/_talk/${file}`);

const FILES = {
  decide: ['decide-talk.json'], focus: ['focus-talk.json'], collab: ['collab-talk.json'], coworker: ['coworker-talk.json'],
  class: ['class-talk.json'], project: ['project-talk.json'], schoolmate: ['schoolmate-talk.json'],
  school: ['class-talk.json', 'project-talk.json', 'schoolmate-talk.json'], today: ['today-talk.json', 'today-extras.json'],
};
const COUNTS = { decide: 133, focus: 91, collab: 73, coworker: 69, class: 87, project: 140, schoolmate: 52, school: 20, today: 288 };
const days = Array.from({ length: 14 }, (_, i) => new Date(Date.UTC(2026, 11, 26 + i)).toISOString().slice(0, 10));

test('all 953 approved sentences are accounted for: placed byte for byte, or listed as left out', () => {
  assert.equal(approved.total, 953);
  let total = 0;
  for (const [talk, expected] of Object.entries(COUNTS)) {
    const entry = approved.talks[talk];
    const left = approved.leftOut.filter(slot => slot.talk === talk).reduce((sum, slot) => sum + slot.added.length, 0);
    assert.equal(entry.count, expected, `${talk} count on the page`);
    assert.equal(entry.placed.length + left, expected, `${talk} placed + left out`);
    const listed = new Set((table[talk] || []).flatMap(row => row.s.slice(row.e)));
    for (const sentence of entry.placed) assert.ok(listed.has(sentence), `${talk}: missing "${sentence}"`);
    total += entry.placed.length + left;
  }
  assert.equal(total, 953);
  // 892 placed; the 61 sentences of 18 slots stay out because their existing wordings are whole leaves of another shape.
  assert.equal(approved.leftOut.length, 18);
  assert.equal(Object.values(approved.talks).reduce((sum, entry) => sum + entry.placed.length, 0), 892);
  for (const slot of approved.leftOut) for (const sentence of slot.added) {
    assert.ok(!Object.values(table).some(rows => Array.isArray(rows) && rows.some(row => row.s.includes(sentence))), sentence);
  }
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
