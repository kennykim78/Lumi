/** Balloon on several phones: the log replays to the same game on every phone. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, choose, publicView } from './balloon.js';
import { DRAW_SCALE, ROUND_SECS, SHORT_SECS, replay } from './balloon-log.js';

/* Every step takes two numbers: crow or stars, then how many. */
const CROW = [0, 0];
const stars = n => [Math.round(0.99 * DRAW_SCALE), Math.round(((n - 3) / 8 + 0.001) * DRAW_SCALE)];
const random = list => { const rest = list.map(n => n / DRAW_SCALE); return () => rest.shift(); };

/** Builds a log round by round from what replay says is next, as the server would hold it. */
function game(count, first) {
  const log = { seats: count, draws: first, rounds: [] };
  return {
    log,
    get now() { return replay(log); },
    /** moves: [[seat, value]]; fewer than `need` means the time limit closed the round. */
    close(moves, draws = stars(5)) {
      const { n, round } = replay(log);
      log.rounds.push({ n, wait: round.wait, need: round.need, moves, draws, closed: true });
      return replay(log);
    },
  };
}
const all = (g, value, draws) => g.close(g.now.round.wait.map(seat => [seat, value]), draws);

test('choices: the replay equals direct rule calls, in arrival order', () => {
  const g = game(3, stars(9));
  assert.deepEqual(g.now.round, { wait: [0, 1, 2], need: 3, secs: ROUND_SECS });
  g.close([[2, 'go'], [0, 'off'], [1, 'go']], stars(6));
  const r = random([...stars(9), ...stars(6)]);
  let direct = createGame({ players: [0, 1, 2] }, r);
  for (const [seat, value] of [[2, 'go'], [0, 'off'], [1, 'go']]) direct = choose(direct, seat, value, r);
  assert.deepEqual(g.now.state, direct);
  assert.equal(g.now.n, 1);
});

test('the same log is the same state twice, and an open round changes nothing', () => {
  const g = game(2, stars(8));
  g.close([[0, 'go'], [1, 'go']], stars(4));
  const before = g.now.state;
  g.log.rounds.push({ n: 1, wait: [0, 1], need: 2, moves: [], closed: false });
  assert.deepEqual(replay(g.log).state, before);
  assert.equal(replay(g.log).n, 1);
});

test('a page turn takes any one phone, and passes when nobody taps', () => {
  const g = game(2, stars(8));
  g.close([[0, 'off'], [1, 'go']]);
  assert.equal(g.now.state.phase, 'moved');
  assert.deepEqual(g.now.round, { wait: [0, 1], need: 1, secs: ROUND_SECS });
  g.close([], stars(7));
  assert.equal(g.now.state.phase, 'choose');
  assert.deepEqual(g.now.round.wait, [1]);
});

test('no answer in time gets off; two misses in a row shorten the limit until that seat moves', () => {
  const g = game(3, stars(9));
  g.close([[0, 'go'], [1, 'go']], stars(5));
  assert.deepEqual(g.now.state.off, [2]);

  const h = game(2, stars(9));
  h.close([], stars(5)); // both miss once and get off; the next balloon takes off
  assert.equal(h.now.round.secs, ROUND_SECS);
  h.close([], stars(5)); // the page that tells it: no miss
  h.close([], stars(5));
  assert.equal(h.now.state.phase, 'moved');
  h.close([[0, 'next']], stars(5));
  assert.equal(h.now.state.phase, 'choose');
  assert.equal(h.now.round.secs, SHORT_SECS);
  h.close([[0, 'go'], [1, 'go']], stars(5));
  assert.equal(h.now.round.secs, ROUND_SECS);
});

test('two tickets for one person: the second is kept and asked again', () => {
  const g = game(4, stars(8));
  g.close([[0, 'go'], [1, 'go'], [2, 'off'], [3, 'off']], CROW); // 0 and 1 stay on
  g.close([[0, 'next']], CROW);                                  // first crow
  all(g, 'go', CROW);                                            // second crow: the balloon pops
  assert.equal(g.now.state.phase, 'pop');
  assert.deepEqual(g.now.round, { wait: [0, 1, 2, 3], need: 4, secs: ROUND_SECS });
});

test('keeping the ticket, and a value the rules do not take', () => {
  const popped = () => {
    const g = game(3, stars(9));
    g.close([[0, 'go'], [1, 'go'], [2, 'off']], CROW);
    g.close([[0, 'next']], CROW);
    all(g, 'go', CROW);
    return g;
  };
  const g = popped();
  assert.equal(g.now.state.phase, 'pop');
  assert.deepEqual(g.now.round.wait, [0, 1, 2]);
  g.close([[0, '1'], [1, '0'], [2, '1']], stars(5));
  assert.equal(g.now.state.phase, 'saved');
  assert.deepEqual(g.now.state.saves, [{ by: 0, who: 1 }, { by: 1, who: 0 }]);
  assert.equal(g.now.state.tickets[2], 1); // 1 was saved already: that ticket stays

  const k = popped();
  k.close([[0, 'keep'], [1, 'keep'], [2, 'keep']], stars(5));
  assert.equal(k.now.state.balloon, 2);
  assert.equal(k.now.state.tickets[2], 1);

  const two = popped();
  two.close([[2, '0'], [0, '1'], [1, 'fly']], stars(5));
  assert.equal(two.now.state.phase, 'saved'); // nobody left with somebody to save

  const dup = popped();
  dup.close([[1, 'keep'], [0, '1'], [2, '1']], stars(5)); // two tickets for seat 1: the second is kept
  assert.equal(dup.now.state.phase, 'pop');
  assert.equal(dup.now.state.tickets[2], 1);
  assert.deepEqual(dup.now.round, { wait: [2], need: 1, secs: ROUND_SECS });
  dup.close([[2, '0']], stars(5));
  assert.deepEqual(dup.now.state.saves, [{ by: 0, who: 1 }, { by: 2, who: 0 }]);

  const odd = game(3, stars(9));
  odd.close([[0, 'fly'], [1, 'go'], [2, 'go']], stars(5)); // as if seat 0 had not answered
  assert.deepEqual(odd.now.state.off, [0]);
});

test('a round that does not match what the rules ask for stops the replay', () => {
  const g = game(3, stars(9));
  g.log.rounds.push({ n: 0, wait: [0], need: 1, moves: [[0, 'go']], draws: stars(5), closed: true });
  assert.throws(() => replay(g.log), /round 0/);
  assert.throws(() => replay({ seats: 2, draws: [1], rounds: [] }), /random/);
});

test('three balloons end with no further round', () => {
  const g = game(2, stars(8));
  for (let i = 0; i < 20 && g.now.round; i++) all(g, g.now.state.phase === 'choose' ? 'off' : 'next', stars(6));
  assert.equal(g.now.state.phase, 'over');
  assert.equal(g.now.round, null);
  assert.equal(publicView(g.now.state, 0).balloon, 3);
});
