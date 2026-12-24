import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BALLOONS, createGame, choose, expire, save, next, canSave, publicView, summary } from './balloon.js';

const IDS = ['a', 'b', 'c', 'd'];
/* Every step takes two numbers: crow or stars, then how many. */
const CROW = [0, 0];
const stars = n => [0.99, (n - 3) / 8 + 0.001];
const seq = (...steps) => { const list = steps.flat(); return () => (list.length ? list.shift() : 0.99); };

test('two to eight players, different ids, a real random', () => {
  assert.throws(() => createGame({ players: ['a'] }, seq()));
  assert.throws(() => createGame({ players: [...'abcdefghi'] }, seq()));
  assert.throws(() => createGame({ players: ['a', 'a'] }, seq()));
  assert.throws(() => createGame({ players: IDS }, () => 1));
  const s = createGame({ players: ['a', 'b'] }, seq(stars(4)));
  assert.deepEqual([s.phase, s.balloon, s.riders.length, s.tickets.a], ['choose', 1, 2, 1]);
});

test('stars are split equally and the rest stays on board (135)', () => {
  const s = createGame({ players: IDS }, seq(stars(9)));
  assert.deepEqual(s.event, { kind: 'stars', n: 9 });
  assert.deepEqual([s.carried.a, s.left], [2, 1]);
});

test('those who get off keep their stars and share the rest (137)', () => {
  const r = seq(stars(9), stars(8));
  let s = createGame({ players: IDS }, r);
  for (const id of IDS) s = choose(s, id, 'go', r);
  for (const id of IDS) s = choose(s, id, id === 'b' ? 'off' : 'go', r);
  assert.equal(s.phase, 'moved');
  assert.deepEqual(s.off, ['b']);
  // 9 -> 2 each and 1 left; 8 -> 2 each, 1 left; b takes 4 + 1
  assert.deepEqual([s.bank.b, s.left, s.riders], [5, 0, ['a', 'c', 'd']]);
});

test('no answer in time counts as getting off', () => {
  let s = createGame({ players: IDS }, seq(stars(8)));
  s = choose(s, 'a', 'go', seq());
  s = expire(s, seq());
  assert.deepEqual([s.phase, s.riders, s.off], ['moved', ['a'], ['b', 'c', 'd']]);
});

test('only a rider may choose, once', () => {
  let s = createGame({ players: IDS }, seq(stars(8)));
  s = choose(s, 'a', 'go', seq());
  assert.throws(() => choose(s, 'a', 'off', seq()));
  assert.throws(() => choose(s, 'z', 'go', seq()));
  assert.throws(() => choose(s, 'b', 'stay', seq()));
});

test('the second crow pops and takes this balloon\'s stars (136, 138)', () => {
  const r = seq(stars(8), CROW, CROW);
  let s = createGame({ players: IDS }, r);
  for (const id of IDS) s = choose(s, id, 'go', r);
  assert.deepEqual([s.event.kind, s.crows, s.phase], ['crow', 1, 'choose']);
  for (const id of IDS) s = choose(s, id, 'go', r);
  assert.equal(s.phase, 'pop');
  assert.deepEqual([s.fallen, s.lost.a, s.bank.a, s.carried.a], [IDS, 2, 0, 0]);
});

/* a and b get off, c and d meet two crows. */
function popped(r = seq(stars(8), CROW, CROW)) {
  let s = createGame({ players: IDS }, r);
  for (const id of IDS) s = choose(s, id, id < 'c' ? 'off' : 'go', r);
  s = next(s, r);
  for (const id of ['c', 'd']) s = choose(s, id, 'go', r);
  assert.equal(s.phase, 'pop');
  return s;
}

test('a ticket saves one other person: half rounded up, the helper one star (139, 140)', () => {
  let s = popped(seq(stars(10), CROW, CROW)); // 2 each, 2 left for a and b: a holds 3
  assert.equal(canSave(s, 'a'), true);
  assert.throws(() => save(s, 'c', 'c', seq()));
  assert.throws(() => save(s, 'a', 'b', seq()));
  s = save(s, 'a', 'c', seq());
  assert.deepEqual([s.bank.c, s.bank.a, s.tickets.a, s.saves], [1, 4, 0, [{ by: 'a', who: 'c' }]]);
  assert.equal(canSave(s, 'a'), false);
  // the second helper for the same person keeps the ticket and may still help somebody else
  const same = save(s, 'b', 'c', seq());
  assert.deepEqual([same.tickets.b, canSave(same, 'b')], [1, true]);
});

test('half of an odd number is rounded up', () => {
  const r = seq(stars(9), CROW, CROW); // 3 each
  let s = createGame({ players: ['a', 'b', 'c'] }, r);
  for (const id of ['a', 'b', 'c']) s = choose(s, id, id === 'a' ? 'off' : 'go', r);
  s = next(s, r);
  for (const id of ['b', 'c']) s = choose(s, id, 'go', r);
  assert.equal(save(s, 'a', 'b', seq()).bank.b, 2);
});

test('the window closes when every holder answered, or when the time is over', () => {
  let s = popped();
  for (const id of IDS) if (canSave(s, id)) s = save(s, id, null, seq(stars(5)));
  assert.deepEqual([s.phase, s.balloon, s.riders], ['choose', 2, IDS]);
  assert.equal(expire(popped(), seq(stars(5))).balloon, 2);
  const saved = expire(save(popped(), 'a', 'c', seq()), seq());
  assert.equal(saved.phase, 'saved');
  assert.equal(next(saved, seq(stars(5))).balloon, 2);
});

test('the pop page stays even when nobody can save, and the popped balloon is in the history (138)', () => {
  const r = seq(stars(8), CROW, CROW, stars(5), CROW, CROW, stars(6));
  let s = createGame({ players: ['a', 'b'] }, r);
  const ride = () => { for (const id of ['a', 'b']) s = choose(s, id, 'go', r); };
  ride(); ride();
  s = save(save(s, 'a', 'b', r), 'b', 'a', r); // both tickets used
  s = next(s, r);
  ride(); ride();
  assert.deepEqual([s.phase, s.balloon, canSave(s, 'a'), canSave(s, 'b')], ['pop', 2, false, false]);
  s = next(s, r);
  assert.deepEqual([s.phase, s.balloon], ['choose', 3]);
  assert.deepEqual(s.history.map(row => [row.balloon, row.last]), [[1, []], [2, []]]);
});

test('the value those who got off had carried is told (137)', () => {
  let s = createGame({ players: IDS }, seq(stars(9)));
  s = expire(choose(s, 'a', 'go', seq()), seq());
  assert.deepEqual([s.took, s.gained.b, s.left], [2, 0, 1]);
});

test('three balloons, equal scores win together', () => {
  const r = seq();
  let s = createGame({ players: ['a', 'b'] }, r);
  for (let k = 0; k < BALLOONS; k += 1) {
    for (const id of ['a', 'b']) s = choose(s, id, 'off', r);
    assert.equal(s.phase, 'moved');
    s = next(s, r);
  }
  assert.equal(s.phase, 'over');
  assert.deepEqual(summary(s).winners, ['a', 'b']);
});

test('summary: who rode together longest, the lone climb, the comeback', () => {
  const r = seq(stars(4), stars(4), stars(10), stars(4), stars(4));
  let s = createGame({ players: ['a', 'b'] }, r);
  s = choose(choose(s, 'a', 'off', r), 'b', 'go', r); // a keeps 2
  assert.equal(s.phase, 'moved');
  s = next(s, r);
  s = choose(s, 'b', 'off', r); // b keeps 2 + 4
  s = next(s, r);
  s = choose(choose(s, 'a', 'off', r), 'b', 'off', r);
  s = next(s, r);
  s = choose(choose(s, 'a', 'off', r), 'b', 'off', r);
  s = next(s, r);
  const sum = summary(s);
  assert.equal(sum.longest.n, 3);
  assert.deepEqual(sum.longest.pair, ['a', 'b']);
  assert.equal(sum.partner.a.other, 'b');
  assert.deepEqual(sum.winners, ['b']);
});

test('the public view keeps the choices of the others hidden', () => {
  let s = createGame({ players: IDS }, seq(stars(8)));
  s = choose(s, 'a', 'off', seq());
  const view = publicView(s, 'b');
  assert.equal('choices' in view, false);
  assert.equal(view.mine, null);
  assert.equal(publicView(s, 'a').mine, 'off');
  assert.equal(publicView(popped(), 'a').waiting, true);
  assert.equal(view.waiting, false);
});
