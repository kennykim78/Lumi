/* 같이 할 일 정하기 rules (job B8). Observes: together.js with the real card bank. Does not observe: screens. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DECIDED_SKIP, KINDS, choose, createGame, phase, pick, pickRoles, result, settle, votes, waiting } from './together.js';

const bank = JSON.parse(readFileSync(new URL('../../../content/ko/_play/together.json', import.meta.url), 'utf8')).buckets;
const zero = () => 0;
const game = (n = 4, pair = null, random = zero) => createGame({ players: Array.from({ length: n }, (_, i) => i), bank, pair }, random);
/** picks: [want, veto] per player in seat order. */
const picked = (picks, pair = null) => picks.reduce((s, [want, veto], id) => pick(s, id, { want, veto }, zero), game(picks.length, pair));
const finals = (state, chosen, random = zero) => chosen.reduce((s, card, id) => choose(s, id, card, random), state);

test('every draw has four cards of four kinds, each from the bank', () => {
  for (const r of [0, 0.37, 0.999999]) {
    const { cards } = game(2, null, () => r);
    assert.deepEqual(cards.map(c => c.kind), Object.keys(KINDS));
    for (const card of cards) assert.ok(bank[card.bucket].items.some(item => item.n === card.n && item.text === card.text));
  }
});

test('the line after deciding never claims a vote count, a tie or a veto', () => {
  const lines = bank.decided.items.filter(i => DECIDED_SKIP.includes(i.n)).map(i => i.text);
  for (let i = 0; i < 20; i++) assert.ok(!lines.includes(game(2, null, () => i / 20).line));
});

test('want and veto cannot match', () => {
  assert.throws(() => pick(game(), 0, { want: 1, veto: 1 }, zero), /same card/);
  assert.throws(() => pick(game(), 0, { want: 1, veto: null }, zero), /card indexes/);
  assert.throws(() => pick(game(), 0, { want: 4, veto: 0 }, zero), /card indexes/);
  const once = pick(game(), 0, { want: 1, veto: 2 }, zero);
  assert.throws(() => pick(once, 0, { want: 0, veto: 3 }, zero), /already/);
});

test('the most vetoed card drops and the two most wanted of the rest reach the final', () => {
  const state = picked([[0, 2], [1, 2], [1, 2], [3, 0]]);
  assert.equal(state.dropped, 2);
  // Card 1 has two wants; cards 0 and 3 have one each, and card 3 has no veto.
  assert.deepEqual(state.finalists, [1, 3]);
  assert.equal(phase(state), 'final');
});

test('double vote: a player whose wanted card is not in the final counts twice and can turn it', () => {
  // wants 0, 0, 1, 2: cards 0 and 1 stay, player 3 has two votes.
  const state = picked([[0, 3], [0, 3], [1, 3], [2, 3]]);
  assert.deepEqual([state.finalists, state.doubles], [[0, 1], [3]]);
  const done = finals(state, [0, 0, 1, 1]);
  assert.deepEqual(votes(done), { 0: 2, 1: 3 });
  assert.deepEqual(result(done), { winner: 1, loser: 0, votes: { 0: 2, 1: 3 }, by: 'votes', turned: [3] });
  // The same pick without any change of outcome is not a turn.
  assert.deepEqual(result(finals(state, [1, 1, 1, 1])).turned, []);
  assert.throws(() => choose(state, 0, 2, zero), /finalist/);
});

test('a tie goes to the best pair', () => {
  const state = finals(picked([[0, 2], [1, 2], [0, 2], [1, 2]], [1, 3]), [0, 1, 0, 1]);
  assert.equal(phase(state), 'tie');
  assert.deepEqual(waiting(state), [1, 3]);
  assert.throws(() => settle(state, 2), /finalist/);
  assert.deepEqual(result(settle(state, 1)), { winner: 1, loser: 0, votes: { 0: 2, 1: 2 }, by: 'pair', turned: [] });
});

test('when the best pair disagrees the wheel decides', () => {
  const state = finals(picked([[0, 2], [1, 2]], [0, 1]), [0, 1]);
  const low = settle(state, null, () => 0), high = settle(state, null, () => 0.9);
  assert.deepEqual([low.by, low.winner, high.winner], ['wheel', 0, 1]);
});

test('a tie without a known pair goes to the wheel, also when everyone says either', () => {
  const state = picked([[0, 2], [1, 2]]);
  for (const chosen of [[0, 1], [null, null]]) {
    const low = finals(state, chosen, () => 0), high = finals(state, chosen, () => 0.9);
    assert.deepEqual([low.by, low.winner, high.winner], ['wheel', 0, 1]);
  }
});

test('roles come from the shared roles, guide and mood are two people', () => {
  const roles = ['moodMaker', 'mvp', 'leader', null];
  assert.deepEqual(pickRoles([0, 1, 2, 3], id => roles[id]), { guide: 2, mood: 0 });
  assert.deepEqual(pickRoles([3, 1]), { guide: 3, mood: 1 });
});
