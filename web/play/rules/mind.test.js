// 내 마음 맞히기 rules (job B7). Observes rules/mind.js only; no screens, no content.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bet, callable, canBet, choose, createGame, guess, isOver, phase, noCall, pick, rest, reveal, shown, steps, summary, waiting } from './mind.js';

test('resting: no guess, no bet, no score for that question', () => {
  let s = choose(createGame({ players: [0, 1, 2, 3], questions: [1, 2, 3, 4], partners: { 0: 2 } }), 3);
  s = rest(s, 1);
  assert.deepEqual(waiting(s), [2, 3]);
  assert.throws(() => rest(s, 1));
  assert.throws(() => guess(s, 1, 3), 'a rested player does not answer');
  assert.throws(() => rest(s, 0), 'the main player never rests');
  s = guess(s, 2, 3);
  s = bet(guess(s, 3, 3), 3, true);
  s = pick(s, 2);
  while (phase(s) === 'reveal') s = reveal(s);
  assert.deepEqual(s.log[0].right, [2, 3]);
  assert.equal(s.scores[1], 0);
});

test('a resting partner: nobody is asked to bet, placed bets count for nothing, no match reveal', () => {
  let s = choose(createGame({ players: [0, 1, 2, 3], questions: [1, 2, 3, 4], partners: { 0: 2 } }), 3);
  s = bet(guess(s, 1, 0), 1, false);
  s = rest(s, 2);
  assert.equal(canBet(s, 3), false);
  s = guess(s, 3, 3);
  s = pick(s, 3);
  assert.deepEqual(steps(s), ['answer', 'counter']);
  while (phase(s) === 'reveal') s = reveal(s);
  assert.equal(s.log[0].partner, null);
  assert.equal(s.log[0].matched, null);
  assert.deepEqual(s.scores, { 0: 2, 1: 0, 2: 0, 3: 1 });
});

const questions = [1, 2, 3, 4, 5, 6, 7, 8].map(id => ({ kind: 'inner', id }));
const make = (players, partners = {}) => createGame({ players, questions, partners });

/** Seats 1..3 answer for main 0; 1 and 2 are right. Partner of 0 is seat 2. */
function guessed() {
  let s = choose(make([0, 1, 2, 3], { 0: 2 }), 3);
  s = bet(guess(s, 1, 3), 1, true);
  s = guess(s, 2, 3);
  return bet(guess(s, 3, 0), 3, false);
}

test('three reveals in order, and the points come with the last one', () => {
  let s = guessed();
  assert.equal(phase(s), 'counter');
  assert.throws(() => reveal(s));
  s = pick(s, 1);
  assert.equal(phase(s), 'reveal');
  assert.deepEqual(shown(s), []);
  s = reveal(s);
  assert.deepEqual(shown(s), ['answer']);
  s = reveal(s);
  assert.deepEqual(shown(s), ['answer', 'match']);
  assert.deepEqual(s.scores, { 0: 0, 1: 0, 2: 0, 3: 0 });
  s = reveal(s);
  const [entry] = s.log;
  assert.deepEqual(entry.right, [1, 2]);
  assert.equal(entry.matched, true);
  assert.equal(entry.called, true);
  // 1: right 1 + bet 1; 2: the partner gets 2; 3: lost the bet; main: called it, 2.
  assert.deepEqual(s.scores, { 0: 2, 1: 2, 2: 2, 3: 0 });
  assert.equal(phase(s), 'hide');
  assert.deepEqual(shown(s), []);
});

test('the partner does not bet on themselves and the main player never bets', () => {
  const s = choose(make([0, 1, 2, 3], { 0: 2 }), 0);
  assert.equal(canBet(s, 2), false);
  assert.equal(canBet(s, 0), false);
  assert.equal(canBet(s, 1), true);
  assert.throws(() => bet(s, 1, true), 'a bet comes after the own guess');
  assert.deepEqual(waiting(guess(s, 1, 0)), [1, 2, 3]);
  assert.throws(() => guess(s, 0, 1));
  assert.throws(() => guess(s, 1, 4));
});

test('two players: no bet, no partner reveal, the main says right or wrong', () => {
  let s = choose(make([0, 1], { 0: 1, 1: 0 }), 1);
  assert.equal(canBet(s, 1), false);
  s = guess(s, 1, 0);
  assert.equal(phase(s), 'counter');
  s = pick(s, false);
  s = reveal(reveal(s));
  assert.equal(s.log.length, 1);
  assert.equal(s.log[0].partner, null);
  assert.deepEqual(s.scores, { 0: 2, 1: 0 });
});

test('no partner (no birthday): no bet and two reveals', () => {
  let s = choose(make([0, 1, 2], { 0: null }), 2);
  s = guess(guess(s, 1, 2), 2, 0);
  s = pick(s, 2);
  s = reveal(s);
  assert.deepEqual(shown(s), ['answer']);
  s = reveal(s);
  assert.equal(s.log.length, 1);
  assert.equal(s.log[0].called, false);
  assert.deepEqual(s.scores, { 0: 0, 1: 1, 2: 0 });
});

test('everyone is the main player once; today\'s pair prefers the named partner, then a mutual guess', () => {
  let s = make([0, 1, 2], { 0: 2, 1: 2 });
  const turn = (main, answers, called) => {
    s = choose(s, 0);
    for (const seat of [0, 1, 2].filter(p => p !== main)) {
      s = guess(s, seat, answers[seat]);
      if (canBet(s, seat)) s = bet(s, seat, true);
    }
    s = pick(s, called);
    while (phase(s) === 'reveal') s = reveal(s);
  };
  turn(0, { 1: 0, 2: 0 }, 1);
  turn(1, { 0: 0, 2: 1 }, 0);
  turn(2, { 0: 1, 1: 1 }, 0);
  assert.equal(isOver(s), true);
  const { byPlayer, ranking } = summary(s);
  assert.equal(byPlayer[0].today, 2, 'the partner guessed right');
  assert.equal(byPlayer[0].agree, true);
  assert.equal(byPlayer[1].today, 0);
  assert.equal(byPlayer[1].agree, false);
  assert.equal(byPlayer[2].today, null, 'nobody was right');
  assert.equal(ranking.length, 3);
  assert.throws(() => choose(s, 0));
});

test('2 to 8 players, one question each', () => {
  assert.throws(() => make([0]));
  assert.throws(() => createGame({ players: [0, 1], questions: [questions[0]] }));
});

test('a rested guesser cannot be called as the one who was right', () => {
  let s = choose(createGame({ players: [0, 1, 2], questions: [1, 2, 3], partners: { 0: 2 } }), 3);
  s = rest(s, 1);
  s = guess(s, 2, 3);
  assert.deepEqual(callable(s), [2]);
  assert.throws(() => pick(s, 1));
});

test('two players and the friend rests: no right or wrong call, no point for anyone', () => {
  let s = choose(createGame({ players: [0, 1], questions: [1, 2] }), 3);
  s = rest(s, 1);
  assert.equal(noCall(s), true);
  assert.equal(phase(s), 'reveal');
  assert.throws(() => pick(s, false));
  assert.deepEqual(steps(s), ['answer']);
  s = reveal(s);
  assert.deepEqual(s.scores, { 0: 0, 1: 0 });
  assert.equal(s.log.length, 1);
  assert.equal(phase(s), 'hide');
});

test('three players, all guessers rest: no call, no point for anyone, the game ends at 0', () => {
  let s = createGame({ players: [0, 1, 2], questions: [1, 2, 3], partners: { 0: 2, 1: 0, 2: 1 } });
  while (!isOver(s)) {
    s = choose(s, 3);
    for (const id of waiting(s)) s = rest(s, id);
    assert.equal(noCall(s), true);
    assert.equal(phase(s), 'reveal');
    assert.deepEqual(callable(s), []);
    assert.throws(() => pick(s, 1));
    assert.deepEqual(steps(s), ['answer']);
    s = reveal(s);
  }
  assert.deepEqual(s.scores, { 0: 0, 1: 0, 2: 0 });
  assert.ok(s.log.every(entry => Object.values(entry.points).every(n => n === 0)));
});

test('three players, one rests: the call is still asked', () => {
  let s = choose(createGame({ players: [0, 1, 2], questions: [1, 2, 3] }), 3);
  s = guess(rest(s, 1), 2, 3);
  assert.equal(noCall(s), false);
  assert.equal(phase(s), 'counter');
});
