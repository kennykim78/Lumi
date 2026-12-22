import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, currentTurn, phase, waiting, setTarget, guess, average, giveHint,
  stay, move, reveal, isOver, summary,
} from './gauge.js';

// ids are test values only
const SCALES = { self: ['s1', 's2', 's3', 's4'], food: ['f1', 'f2', 'f3', 'f4'] };
const game = (players = ['a', 'b', 'c', 'd']) => createGame({ players, scales: SCALES }, () => 0);
const hide = (state, target, ...pins) => {
  const { main } = currentTurn(state);
  return state.players.filter((id) => id !== main)
    .reduce((s, id, i) => guess(s, id, pins[i]), setTarget(state, target));
};
const holdAll = (state) => waiting(state).reduce((s, id) => stay(s, id), state);
const turn = (state, target, ...pins) => reveal(holdAll(giveHint(hide(state, target, ...pins))));
const last = (state) => state.log.at(-1);

test('everyone is the main player once; 2 and 3 players twice', () => {
  const mains = (ids) => game(ids).turns.map((t) => t.main);
  assert.deepEqual(mains(['a', 'b']), ['a', 'b', 'a', 'b']);
  assert.deepEqual(mains(['a', 'b', 'c']), ['a', 'b', 'c', 'a', 'b', 'c']);
  assert.deepEqual(mains(['a', 'b', 'c', 'd']), ['a', 'b', 'c', 'd']);
  assert.equal(game(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']).turns.length, 8);
  assert.throws(() => game(['a']), TypeError);
  assert.throws(() => game(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']), TypeError);
  assert.throws(() => game(['a', 'a']), TypeError);
});

test('an emptied kind is skipped while other kinds still have scales', () => {
  for (const r of [0, 0.5, 0.9]) {
    const scales = { a: ['a1'], b: ['b1', 'b2'], c: ['c1'] };
    const { turns } = createGame({ players: ['a', 'b', 'c', 'd'], scales }, () => r);
    assert.equal(new Set(turns.map((t) => t.scale.id)).size, 4);
  }
});

test('scales come from the random source: no repeat, the kind changes from turn to turn', () => {
  const { turns } = game();
  assert.equal(new Set(turns.map((t) => t.scale.id)).size, turns.length);
  turns.slice(1).forEach((t, i) => assert.notEqual(t.scale.kind, turns[i].scale.kind));
  for (const t of turns) assert.ok(SCALES[t.scale.kind].includes(t.scale.id));
  assert.throws(() => createGame({ players: ['a', 'b'], scales: SCALES }, () => 1), RangeError);
  assert.throws(() => createGame({ players: ['a', 'b'], scales: { self: ['s1'] } }, () => 0), TypeError);
});

test('phases run in order and pins are steps 0 to 10', () => {
  const start = game(['a', 'b', 'c', 'd']);
  assert.equal(phase(start), 'hide');
  assert.deepEqual(waiting(start), ['a']);
  assert.throws(() => guess(start, 'b', 3), Error);
  for (const bad of [-1, 11, 2.5, '3']) assert.throws(() => setTarget(start, bad), TypeError);
  const hidden = setTarget(start, 7);
  assert.equal(phase(hidden), 'guess');
  assert.deepEqual(waiting(hidden), ['b', 'c', 'd']);
  assert.throws(() => guess(hidden, 'a', 3), TypeError);
  const one = guess(hidden, 'b', 3);
  assert.throws(() => guess(one, 'b', 4), Error);
  assert.throws(() => giveHint(one), Error);
  assert.equal(phase(guess(guess(one, 'c', 1), 'd', 2)), 'hint');
  assert.equal(phase(start), 'hide');
});

test('the hint compares the main pin with the exact average of the other pins', () => {
  const hint = (target) => giveHint(hide(game(), target, 2, 5, 6)).hint;
  assert.equal(average(hide(game(), 9, 2, 5, 6)), 13 / 3);
  assert.equal(hint(4), 'left');
  assert.equal(hint(5), 'right');
  assert.equal(giveHint(hide(game(), 5, 3, 5, 7)).hint, 'middle');
  assert.throws(() => average(setTarget(game(), 5)), Error);
});

test('a pin moves only the hinted way; with the exact middle nobody moves', () => {
  const right = giveHint(hide(game(), 8, 4, 5, 6));
  assert.equal(phase(right), 'move');
  assert.throws(() => move(right, 'b', 3), TypeError);
  assert.throws(() => move(right, 'b', 4), TypeError);
  assert.throws(() => move(right, 'b', 11), TypeError);
  assert.throws(() => move(right, 'a', 8), TypeError);
  const moved = move(right, 'b', 7);
  assert.equal(moved.pins.b, 7);
  assert.throws(() => stay(moved, 'b'), Error);
  assert.deepEqual(waiting(moved), ['c', 'd']);
  const left = giveHint(hide(game(), 1, 4, 5, 6));
  assert.throws(() => move(left, 'b', 5), TypeError);
  assert.equal(move(left, 'b', 0).pins.b, 0);
  const middle = giveHint(hide(game(), 5, 4, 5, 6));
  assert.throws(() => move(middle, 'b', 3), TypeError);
  assert.throws(() => move(middle, 'b', 7), TypeError);
});

test('3, 2, 1 by distance; holding doubles; the main player counts the near guessers', () => {
  let s = giveHint(hide(game(), 7, 6, 3, 9));
  assert.throws(() => reveal(s), Error);
  s = reveal(stay(stay(move(s, 'b', 7), 'c'), 'd'));
  assert.deepEqual(last(s).points, { a: 1, b: 3, c: 0, d: 2 });
  assert.deepEqual(last(s).held, ['c', 'd']);
  assert.deepEqual(last(s).farthest, ['c']);
  assert.deepEqual(s.scores, { a: 1, b: 3, c: 0, d: 2 });
  assert.equal(phase(s), 'hide');
  assert.equal(currentTurn(s).main, 'b');
});

test('the last turn is double: at most 4x, and the main player is doubled too', () => {
  let s = game();
  for (let i = 0; i < 3; i++) s = turn(s, 5, 0, 0, 0);
  assert.equal(currentTurn(s).last, true);
  s = turn(s, 2, 2, 0, 9);
  assert.deepEqual(last(s).points, { a: 12, b: 4, c: 0, d: 2 });
  assert.equal(isOver(s), true);
  assert.equal(phase(s), 'over');
  assert.equal(currentTurn(s), null);
  assert.deepEqual(waiting(s), []);
  assert.throws(() => setTarget(s, 1), Error);
});

test('summary: winners, ranking, and who guessed each player best and worst', () => {
  let s = game(['a', 'b']);
  s = turn(s, 5, 5);
  s = turn(s, 5, 0);
  s = turn(s, 5, 5);
  s = turn(s, 5, 0);
  const end = summary(s);
  assert.deepEqual(end.winners, ['b']);
  assert.deepEqual(end.ranking, ['b', 'a']);
  assert.deepEqual(end.byPlayer.a, { best: ['b'], worst: ['b'] });
  let t = game(['a', 'b', 'c']);
  for (let i = 0; i < 6; i++) t = turn(t, 5, 5, 1);
  assert.deepEqual(summary(t).byPlayer.a, { best: ['b'], worst: ['c'] });
});
