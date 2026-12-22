import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGame, hand, placeBox, callRange, callNumber, pass, openTargets, openBox, loseBox,
  openedCount, guessWinner, publicView, summary, TIME_LIMIT_MS, MIDDLE } from './surprise-box.js';

const IDS = ['a', 'b', 'c'];
const zero = () => 0; // special = double
const high = () => 1 - 2 ** -53; // special = undo
const game = (random = zero) => createGame({ players: IDS }, random, 1000);
const placeAll = (s, boxes = {}) => IDS.reduce((st) => placeBox(st, st.turn, boxes[st.turn] ?? 'gift'), s);

test('setup limits', () => {
  assert.throws(() => createGame({ players: ['a', 'b'] }, zero, 0));
  assert.throws(() => createGame({ players: [...'abcdefg'] }, zero, 0));
  assert.throws(() => createGame({ players: IDS }, zero));
  assert.deepEqual(hand(game(), 'a'), { gift: 3, surprise: 1 });
});

test('everyone places one box before a call', () => {
  let s = game();
  assert.deepEqual(callRange(s, 'a'), []);
  s = placeBox(placeBox(s, 'a', 'gift'), 'b', 'gift');
  assert.throws(() => callNumber(s, 'c', 1));
  s = placeBox(s, 'c', 'gift');
  assert.equal(s.phase, 'turn');
  assert.deepEqual(callRange(s, 'a'), [1, 2, 3]);
  s = placeBox(s, 'a', 'surprise');
  assert.throws(() => placeBox(s, 'a', 'gift'));
});

test('calls only go up, passers stay out, the maximum opens at once', () => {
  let s = callNumber(placeAll(game()), 'a', 1);
  assert.throws(() => callNumber(s, 'b', 1));
  assert.throws(() => callNumber(s, 'b', 4));
  s = pass(s, 'b');
  s = callNumber(s, 'c', 2);
  assert.equal(s.turn, 'a');
  s = pass(s, 'a');
  assert.deepEqual([s.phase, s.turn], ['open', 'c']);
  const max = callNumber(placeAll(game()), 'a', 3);
  assert.deepEqual([max.phase, max.turn], ['open', 'a']);
});

test('own boxes first, all of them; then others and the middle box', () => {
  let s = placeAll(game());
  s = placeBox(s, 'a', 'gift');
  s = callNumber(s, 'b', 1);
  s = pass(pass(s, 'c'), 'a');
  assert.deepEqual(openTargets(s), ['b']);
  assert.throws(() => openBox(s, 'b', 'a', zero, 1000));
  s = openBox(s, 'b', 'b', zero, 1000);
  assert.equal(s.wins.b, 1);
  assert.deepEqual([s.round, s.starter, s.phase], [2, 'b', 'place']);
});

test('double box counts two and two wins end the game', () => {
  let s = game();
  for (let k = 0; k < 2; k += 1) {
    s = placeAll(s);
    s = callNumber(s, s.turn, 3);
    s = openBox(s, 'a', 'a', zero, 1000);
    assert.ok(openTargets(s).includes(MIDDLE));
    s = openBox(s, 'a', MIDDLE, zero, 1000);
  }
  assert.deepEqual([s.phase, s.winners], ['over', ['a']]);
  assert.equal(summary(s).rounds.length, 2);
});

test("another's surprise: its owner draws face down; own surprise: opener picks", () => {
  let s = callNumber(placeAll(game(), { b: 'surprise' }), 'a', 2);
  s = pass(pass(s, 'b'), 'c');
  s = openBox(s, 'a', 'a', zero, 1000);
  s = openBox(s, 'a', 'b', zero, 1000);
  assert.deepEqual([s.phase, s.loss.chooser, s.loss.loser], ['lose', 'b', 'a']);
  assert.equal(publicView(s).loss.count, 4);
  assert.equal(publicView(s).loss.boxes, undefined);
  assert.throws(() => loseBox(s, 'a', 0, zero, 1000));
  s = loseBox(s, 'b', 0, zero, 1000);
  assert.equal(s.boxes.a.gift + s.boxes.a.surprise, 3);
  assert.equal(summary({ ...s, phase: 'over', winners: ['c'] }).tricked.a.b, 1);

  let own = callNumber(placeAll(game(), { a: 'surprise' }), 'a', 3);
  own = openBox(own, 'a', 'a', zero, 1000);
  assert.deepEqual([own.loss.chooser, own.loss.boxes], ['a', ['gift', 'gift', 'gift', 'surprise']]);
  own = loseBox(own, 'a', 3, zero, 1000);
  assert.deepEqual(own.boxes.a, { gift: 3, surprise: 0 });
});

test('undo box saves the boxes', () => {
  let s = callNumber(placeAll(game(high), { b: 'surprise' }), 'a', 3);
  s = openBox(s, 'a', 'a', high, 1000);
  s = openBox(s, 'a', MIDDLE, high, 1000);
  assert.equal(openedCount(s), 2);
  s = openBox(s, 'a', 'b', high, 1000);
  assert.equal(s.rounds[0].result, 'undone');
  assert.deepEqual(s.boxes.a, { gift: 3, surprise: 1 });
});

test('out players guess and are skipped; the last one standing wins', () => {
  const start = game();
  const boxes = { ...start.boxes, a: { gift: 0, surprise: 1 }, b: { gift: 0, surprise: 0 } };
  let s = { ...start, boxes, turn: 'c', starter: 'c' };
  s = guessWinner(s, 'b', 'c');
  assert.throws(() => guessWinner(s, 'a', 'c'));
  s = placeBox(placeBox(s, 'c', 'gift'), 'a', 'surprise');
  assert.equal(s.turn, 'c');
  s = callNumber(s, 'c', 1);
  s = callNumber(s, 'a', 2); // a has no box left in hand
  s = openBox(s, 'a', 'a', zero, 1000);
  s = loseBox(s, 'a', 0, zero, 1000);
  assert.deepEqual([s.phase, s.winners], ['over', ['c']]);
  assert.equal(publicView(s).seats.a.out, true);
});

test('after 15 minutes the round ends the game on most wins, ties together', () => {
  const run = (wins, now) => {
    let s = callNumber(placeAll({ ...game(), wins }), 'a', 1);
    s = pass(pass(s, 'b'), 'c');
    return openBox(s, 'a', 'a', zero, now);
  };
  const none = { a: 0, b: 0, c: 0 };
  assert.equal(run(none, 1000 + TIME_LIMIT_MS - 1).phase, 'place');
  assert.deepEqual(run(none, 1000 + TIME_LIMIT_MS).winners, ['a']);
  assert.deepEqual(run({ a: 0, b: 1, c: 0 }, 1000 + TIME_LIMIT_MS).winners, ['a', 'b']);
});
