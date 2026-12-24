import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, createGame, currentRound, play, waiting, reveal, isOver, summary } from './nunchi.js';

// chances are test values only; the sources give none (the caller passes them)
const NONE = { cloud: 0, reverse: 0, double: 0 };
const LAST = 1 - 2 ** -53;
const star = (value) => ({ kind: 'star', value });
const cloud = (value) => ({ kind: 'cloud', value });
const round = (prize, rule = 'normal') => ({ rule, prizes: Array.isArray(prize) ? prize : [prize] });

// a game with a fixed deck in place of the drawn one
function game(deck, players = ['a', 'b', 'c', 'd'], phones = 'each') {
  const state = createGame({ players, phones, mix: NONE }, () => 0);
  return { ...state, rounds: deck };
}
const turn = (state, ...cards) =>
  reveal(state.players.reduce((s, id, i) => play(s, id, cards[i]), state));
const last = (state) => state.log.at(-1);

test('seven rounds on own phones, six on one phone', () => {
  const each = createGame({ players: ['a', 'b'], phones: 'each', mix: NONE }, () => 0);
  const one = createGame({ players: ['a', 'b'], phones: 'one', mix: NONE }, () => 0);
  assert.equal(each.rounds.length, 7);
  assert.equal(one.rounds.length, 6);
  assert.deepEqual(CARDS, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(each.hands, { a: CARDS.slice(), b: CARDS.slice() });
  assert.deepEqual(each.scores, { a: 0, b: 0 });
});

test('2 to 8 players, on one phone and on own phones', () => {
  const make = (n, phones) => createGame(
    { players: Array.from({ length: n }, (_, i) => `p${i}`), phones, mix: NONE }, () => 0);
  assert.doesNotThrow(() => make(8, 'one'));
  assert.throws(() => make(9, 'one'), TypeError);
  assert.doesNotThrow(() => make(8, 'each'));
  assert.throws(() => make(9, 'each'), TypeError);
  assert.throws(() => make(1, 'each'), TypeError);
  assert.throws(() => createGame({ players: ['a', 'a'], phones: 'each', mix: NONE }, () => 0), TypeError);
  assert.throws(() => make(2, 'two'), TypeError);
});

test('prizes and round rules come from the random source', () => {
  const make = (mix, value) => createGame({ players: ['a', 'b'], phones: 'one', mix }, () => value).rounds[0];
  assert.deepEqual(make(NONE, 0), round(star(1)));
  assert.deepEqual(make(NONE, LAST), round(star(8)));
  assert.deepEqual(make({ cloud: 1, reverse: 0, double: 0 }, 0.5), round(cloud(5)));
  assert.deepEqual(make({ cloud: 0, reverse: 1, double: 0 }, 0), round(star(1), 'reverse'));
  assert.deepEqual(make({ cloud: 0, reverse: 0, double: 1 }, 0), round([star(1), star(1)], 'double'));
  assert.throws(() => make(NONE, 1), RangeError);
  assert.throws(() => make({ cloud: 2, reverse: 0, double: 0 }, 0), TypeError);
  assert.throws(() => make({ cloud: 0, reverse: 0.6, double: 0.6 }, 0), TypeError);
  assert.throws(() => make(undefined, 0), TypeError);
});

test('a sealed card: once per player, only from the hand, reveal waits for all', () => {
  const start = game([round(star(3)), round(star(1))], ['a', 'b']);
  assert.deepEqual(waiting(start), ['a', 'b']);
  const one = play(start, 'a', 5);
  assert.deepEqual(waiting(one), ['b']);
  assert.deepEqual(start.sealed, {}, 'the old state is untouched');
  assert.throws(() => reveal(one), Error);
  assert.throws(() => play(one, 'a', 4), Error);
  assert.throws(() => play(start, 'a', 9), TypeError);
  assert.throws(() => play(start, 'x', 1), TypeError);
  const next = turn(start, 5, 2);
  assert.deepEqual(next.hands.a, [1, 2, 3, 4, 6, 7, 8]);
  assert.deepEqual(next.sealed, {});
  assert.throws(() => play(next, 'a', 5), TypeError);
});

test('clash: equal cards drop out and the highest card left takes the stars', () => {
  const s = turn(game([round(star(3))]), 4, 3, 2, 4);
  assert.deepEqual(last(s).clashed, ['a', 'd']);
  assert.equal(last(s).starsTo, 'b');
  assert.deepEqual(s.scores, { a: 0, b: 3, c: 0, d: 0 });
  assert.deepEqual(s.pot, []);
});

test('all clash carries the prize over, also with two players', () => {
  const four = turn(game([round(star(5)), round(star(2))]), 5, 6, 6, 5);
  assert.equal(last(four).starsTo, null);
  assert.deepEqual(four.pot, [star(5)]);
  assert.deepEqual(currentRound(four), { number: 2, total: 2, rule: 'normal', prizes: [star(5), star(2)] });
  const won = turn(four, 1, 2, 3, 4);
  assert.equal(won.scores.d, 7);
  assert.deepEqual(won.pot, []);
  const two = turn(game([round(star(4)), round(star(1))], ['a', 'b']), 8, 8);
  assert.deepEqual(two.pot, [star(4)]);
});

test('dark cloud goes to the lowest card that is not a clash', () => {
  const start = { ...game([round(cloud(3))]), scores: { a: 4, b: 4, c: 4, d: 4 } };
  const s = turn(start, 1, 1, 2, 7);
  assert.equal(last(s).cloudTo, 'c');
  assert.equal(last(s).starsTo, null);
  assert.deepEqual(last(s).delta, { c: -3 });
  assert.equal(s.scores.c, 1);
});

test('dark cloud moves on when all clash', () => {
  const s = turn(game([round(cloud(3)), round(star(2))]), 1, 1, 2, 2);
  assert.equal(last(s).cloudTo, null);
  assert.deepEqual(s.pot, [cloud(3)]);
});

test('a carried cloud and new stars each go their own way', () => {
  const start = { ...game([round(cloud(3)), round(star(2))]), scores: { a: 5, b: 0, c: 0, d: 0 } };
  const s = turn(turn(start, 8, 8, 7, 7), 1, 2, 3, 4);
  assert.equal(last(s).cloudTo, 'a');
  assert.equal(last(s).starsTo, 'd');
  assert.deepEqual(s.scores, { a: 2, b: 0, c: 0, d: 2 });
});

test('a score never goes below 0', () => {
  const s = turn({ ...game([round(cloud(8))]), scores: { a: 2, b: 0, c: 0, d: 0 } }, 1, 5, 6, 7);
  assert.equal(s.scores.a, 0);
  assert.deepEqual(last(s).delta, { a: -2 });
});

test('reverse round: the lowest card that is not a clash takes the prize', () => {
  const s = turn(game([round(star(3), 'reverse')]), 1, 1, 4, 6);
  assert.equal(last(s).starsTo, 'c');
  assert.equal(s.scores.c, 3);
});

test('two prizes at once go to one winner', () => {
  const s = turn(game([round([star(3), star(4)], 'double')]), 1, 2, 3, 4);
  assert.equal(s.scores.d, 7);
});

test('a prize left after the last round goes to nobody', () => {
  const s = turn(game([round(star(6))]), 3, 3, 5, 5);
  assert.ok(isOver(s));
  assert.deepEqual(s.pot, [star(6)]);
  assert.deepEqual(s.scores, { a: 0, b: 0, c: 0, d: 0 });
  assert.equal(currentRound(s), null);
  assert.deepEqual(waiting(s), []);
  assert.throws(() => play(s, 'a', 1), Error);
  assert.throws(() => reveal(s), Error);
});

test('summary: equal scores win together; clash pairs and best cards are plain counts', () => {
  let s = game([round(star(3)), round(star(3)), round(star(2))]);
  s = turn(s, 8, 2, 1, 8); // b +3
  s = turn(s, 7, 3, 4, 7); // c +3
  s = turn(s, 6, 6, 2, 3); // d +2
  const sum = summary(s);
  assert.deepEqual(sum.scores, { a: 0, b: 3, c: 3, d: 2 });
  assert.deepEqual(sum.winners, ['b', 'c']);
  assert.deepEqual(sum.ranking, ['b', 'c', 'd', 'a']);
  assert.deepEqual(sum.pairs, [{ a: 'a', b: 'd', count: 2 }, { a: 'a', b: 'b', count: 1 }]);
  assert.deepEqual(sum.topPairs, [{ a: 'a', b: 'd', count: 2 }]);
  assert.deepEqual(sum.byPlayer.a, { cards: [8, 7, 6], best: [] });
  assert.deepEqual(sum.byPlayer.b, { cards: [2, 3, 6], best: [{ round: 1, card: 2, stars: 3 }] });
});
