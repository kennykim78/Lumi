// web/play/rules/ideal-battle.js: hidden names, reveals, ranking titles, gathered page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rng } from '../../../engine/seed.js';
import { createGame, tray, take, phase } from './ideal-type.js';
import { battleView, pick, openName, winner, publish, myOrder, mutualPairs, dealRanking, RANK_SKIP,
  revealRanking, gathered, shownBefore } from './ideal-battle.js';

const read = name => JSON.parse(readFileSync(new URL(`../../../content/ko/_play/${name}.json`, import.meta.url), 'utf8')).buckets;
const bank = { ...read('ideal-type'), ...read('ideal-type.close') };
const ids = count => Array.from({ length: count }, (_, i) => 'p' + i);

function cards(n, random) {
  let state = createGame({ players: ids(n), bank, close: true }, random);
  for (const player of state.players) {
    for (const category of state.categories) {
      const count = category === 'strength' ? 3 : 1;
      state = take(state, player, category, tray(state, category).slice(0, count).map(chip => chip.id), random);
    }
  }
  return state;
}

function finish(state, random) {
  for (const player of state.players) {
    for (let view = battleView(state, player); view; view = battleView(state, player)) {
      state = pick(state, player, Math.floor(random() * 2));
    }
  }
  return state;
}

const openAll = state => state.players.reduce(openName, state);

test('battle cards carry no owner and names stay shut until opened', () => {
  const random = rng(3);
  let state = cards(6, random);
  const view = battleView(state, 'p0');
  assert.deepEqual([view.step, view.of, view.last], [1, 4, false]);
  assert.ok(view.cards.every(card => Object.keys(card).join() === 'rows'));
  assert.doesNotMatch(JSON.stringify(view), /"p\d"/);
  assert.throws(() => pick(state, 'p0', 2), TypeError);
  assert.throws(() => openName(state, 'p0'), /finished/);
  state = finish(state, random);
  assert.equal(phase(state), 'done');
  assert.throws(() => winner(state, 'p0'), /not open/);
  assert.throws(() => myOrder(state, 'p0'), /not open/);
  assert.throws(() => publish(state, 'p0'), /not open/);
  assert.throws(() => dealRanking(state, bank, random), /not every name/);
  state = openName(state, 'p0');
  assert.equal(myOrder(state, 'p0')[0].id, winner(state, 'p0'));
});

test('the earlier contents are the ones the reigning card showed before, never the one on it now', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const random = rng(seed);
    let state = cards(7, random), run = [];
    for (let view = battleView(state, 'p0'); view; view = battleView(state, 'p0')) {
      const now = view.cards[0].rows.find(row => row.category === 'strength').chip;
      const before = shownBefore(state, 'p0');
      assert.deepEqual(before.strength.map(chip => chip.id).sort(), [...new Set(run)].filter(id => id !== now.id).sort());
      const side = Math.floor(random() * 2), kept = view.cards[side].rows.find(row => row.category === 'strength').chip.id;
      run = side ? [kept] : [...run, kept];
      state = pick(state, 'p0', side);
    }
    assert.throws(() => shownBefore(state, 'p0'), /no pick/);
  }
});

test('a mutual pair shows only when both told everyone', () => {
  let found = false;
  for (let seed = 1; seed < 40 && !found; seed += 1) {
    const random = rng(seed);
    let state = openAll(finish(cards(3, random), random));
    const a = state.players.find(id => winner(state, winner(state, id)) === id);
    if (!a) continue;
    found = true;
    const b = winner(state, a);
    state = publish(state, a);
    assert.deepEqual(mutualPairs(state), []);
    assert.equal(gathered(state, a, []).mutual, false);
    state = publish(state, b);
    assert.deepEqual(mutualPairs(state), [[a, b].sort()]);
    assert.equal(gathered(state, a, []).mutual, true);
  }
  assert.ok(found);
});

test('ranking: counts only with 5+, unique titles, bottom opens first, gathered page stays clean', () => {
  for (let n = 3; n <= 8; n += 1) {
    for (let seed = 1; seed <= 20; seed += 1) {
      const random = rng(seed * 10 + n);
      const state = openAll(finish(cards(n, random), random));
      const rows = dealRanking(state, bank, random);
      assert.equal(rows.length, n);
      assert.equal(rows.every(row => 'votes' in row), n >= 5);
      assert.equal(rows.some(row => 'votes' in row), n >= 5);
      if (n < 5) assert.ok(rows.every(row => !row.title.text.includes('표')));
      assert.equal(new Set(rows.map(row => `${row.title.bucket}#${row.title.n}`)).size, n);
      assert.ok(rows.every(row => !['flaw', 'close'].includes(row.tease.category)));
      assert.ok(rows.every(row => !RANK_SKIP[row.title.bucket]?.includes(row.title.n)));
      const shown = revealRanking(rows, 1);
      assert.equal(shown.at(-1).id, rows.at(-1).id);
      assert.deepEqual(shown[0], { rank: 1, open: false });
      assert.ok(revealRanking(rows, n).every(row => row.open));
      const closed = gathered(state, 'p0', rows);
      assert.deepEqual([closed.told, closed.ideal, closed.charms], [false, null, []]);
      const page = gathered(publish(state, 'p0'), 'p0', rows);
      assert.equal(page.ideal, winner(state, 'p0'));
      assert.ok(page.charms.length && page.charms.every(item => !['flaw', 'close'].includes(item.category)));
      assert.ok(!('order' in page));
    }
  }
});

// 번호표 is a queue ticket, not a vote.
const VOTE = { ko: /(?<!번호)표/, en: /\bvot(es?|ed|ing)\b/i, ja: /票/, ru: /голос/i, 'zh-Hans': /票/, vi: /phiếu/i };

/** The title lines dealRanking may choose from, per bucket, over many games of one size. */
function offered(lang, players) {
  const from = name => JSON.parse(readFileSync(new URL(`../../../content/${lang}/_play/${name}.json`, import.meta.url), 'utf8')).buckets;
  const all = { ...from('ideal-type'), ...from('ideal-type.close') };
  const seen = {};
  for (let seed = 1; seed <= 30; seed += 1) {
    const random = rng(seed * 10 + players);
    const state = openAll(finish(cards(players, random), random));
    dealRanking(state, all, random, (bucket, items) => {
      seen[bucket] ??= new Map();
      for (const item of items) seen[bucket].set(item.n, item.text);
      return items[0];
    });
  }
  return { all, seen };
}

test('hidden votes: no title offered speaks of a vote, in any language', () => {
  for (const [lang, word] of Object.entries(VOTE)) {
    for (const players of [3, 4]) {
      for (const [bucket, lines] of Object.entries(offered(lang, players).seen)) {
        for (const [n, text] of lines) assert.ok(!word.test(text), `${lang} ${bucket} ${n}: ${text}`);
      }
    }
  }
});

test('hidden votes: the Korean lines offered are the ones offered before', () => {
  const { all, seen } = offered('ko', 4);
  for (const [bucket, lines] of Object.entries(seen)) {
    const before = all[bucket].items.filter(item => !RANK_SKIP[bucket]?.includes(item.n) && !item.text.includes('표'));
    assert.deepEqual([...lines.keys()].sort((a, b) => a - b), before.map(item => item.n), bucket);
  }
});
