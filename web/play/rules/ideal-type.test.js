// web/play/rules/ideal-type.js: trays, cards, two-card picks, ranking.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rng } from '../../../engine/seed.js';
import { createGame, tray, take, faces, choose, phase, ideal, ownOrder, ranking, mutual, EXTRAS } from './ideal-type.js';

const read = name => JSON.parse(readFileSync(new URL(`../../../content/ko/_play/${name}.json`, import.meta.url), 'utf8')).buckets;
const bank = { ...read('ideal-type'), ...read('ideal-type.close') };
const ids = count => Array.from({ length: count }, (_, i) => 'p' + i);

function fill(state, random, skip = () => false) {
  for (const player of state.players) {
    for (const category of state.categories) {
      const count = category === 'strength' ? 3 : skip(player, category) ? 0 : category === 'flaw' ? 2 : 1;
      state = take(state, player, category, tray(state, category).slice(0, count).map(chip => chip.id), random);
    }
  }
  return state;
}

test('3 to 8 players: n - 2 picks, no shared chip, same categories on both cards', () => {
  for (let n = 3; n <= 8; n += 1) {
    const random = rng(n);
    let state = fill(createGame({ players: ids(n), bank, close: true }, random), random,
      (player, category) => player === 'p1' && category !== 'close');
    assert.equal(phase(state), 'battle');
    const taken = state.players.flatMap(id => Object.values(state.cards[id]).flat().map(chip => chip.id));
    assert.equal(new Set(taken).size, taken.length);
    for (const player of state.players) {
      let picks = 0;
      const met = new Set();
      for (let pair = faces(state, player); pair; pair = faces(state, player)) {
        const [a, b] = pair.cards;
        assert.equal(pair.of, n - 2);
        assert.deepEqual(a.rows.map(row => row.category), b.rows.map(row => row.category));
        assert.equal(a.rows.some(row => row.category === 'flaw'), a.id !== 'p1' && b.id !== 'p1');
        met.add(a.id).add(b.id);
        state = choose(state, player, b.id);
        picks += 1;
      }
      assert.equal(picks, n - 2);
      assert.equal(met.size, n - 1);
      assert.ok(!met.has(player));
      const order = ownOrder(state, player);
      assert.equal(order.length, n - 1);
      assert.equal(order[0].id, ideal(state, player));
    }
    assert.equal(phase(state), 'done');
    const rows = ranking(state);
    assert.equal(rows.length, n);
    assert.equal(rows.every(row => 'votes' in row), n >= 5);
    assert.equal(rows.some(row => 'votes' in row), n >= 5);
    if (n >= 5) assert.equal(rows.reduce((sum, row) => sum + row.votes, 0), n);
  }
});

test('a taken chip leaves the tray and cannot be taken again', () => {
  const random = rng(1);
  let state = createGame({ players: ids(3), bank }, random);
  const first = tray(state, 'strength').slice(0, 3).map(chip => chip.id);
  state = take(state, 'p0', 'strength', first, random);
  assert.ok(tray(state, 'strength').every(chip => !first.includes(chip.id)));
  assert.notDeepEqual(tray(state, 'strength', 1), tray(state, 'strength'));
  assert.throws(() => take(state, 'p1', 'strength', first, random), /taken/);
  assert.throws(() => take(state, 'p0', 'strength', first, random), /already answered/);
  assert.throws(() => take(state, 'p1', 'strength', [], random), TypeError);
});

test('one of two: both answers of one question come together, and an answered question does not come back', () => {
  const texts = bank.either.items.map(item => item.text);
  assert.deepEqual(bank.either.items.map(item => item.n), texts.map((_, i) => i + 1), 'whole pairs, in order');
  assert.equal(texts.length % 2, 0);
  assert.equal(new Set(texts).size, texts.length);
  const others = Object.keys(bank).filter(name => !['strength', 'flaw', 'either', 'food', 'animal', 'hobby'].includes(name));
  const small = Object.fromEntries(Object.entries(bank).filter(([name]) => !others.includes(name)));
  for (let seed = 1; seed <= 20; seed += 1) {
    const random = rng(seed);
    let state = createGame({ players: ids(8), bank: small }, random);
    assert.ok(state.categories.includes('either'));
    const asked = new Set();
    state.players.forEach((player, i) => {
      const [a, b] = tray(state, 'either');
      assert.deepEqual([a.n % 2, b.n], [1, a.n + 1]);
      assert.ok(!asked.has(a.n));
      asked.add(a.n);
      state = take(state, player, 'either', [(i % 2 ? a : b).id], random);
    });
  }
});

test('the drawn categories differ from the last game and follow the injected random', () => {
  const players = ids(4);
  const one = createGame({ players, bank }, rng(5));
  assert.equal(one.extras.length, EXTRAS);
  assert.deepEqual(createGame({ players, bank }, rng(5)), one);
  const two = createGame({ players, bank, last: one.extras }, rng(5));
  assert.ok(two.extras.every(name => !one.extras.includes(name)));
  assert.throws(() => createGame({ players: ids(2), bank }, rng(1)), TypeError);
});

test('equal votes share a rank, and two who chose each other are mutual', () => {
  const random = rng(2);
  let state = fill(createGame({ players: ids(3), bank }, random), random);
  for (const [player, winner] of [['p0', 'p1'], ['p1', 'p0'], ['p2', 'p0']]) state = choose(state, player, winner);
  assert.deepEqual(ranking(state), [{ id: 'p0', rank: 1 }, { id: 'p1', rank: 2 }, { id: 'p2', rank: 3 }]);
  assert.ok(mutual(state, 'p0', 'p1'));
  assert.ok(!mutual(state, 'p0', 'p2'));
});
