/* Shared ending data (job A6) against the real engine and Korean packs, plus the pair pictures.
 * Screens are in screens/ending.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildEnding } from './ending.js';
import { endArt } from './art/base.js';
import { computeBoard } from '../boardView.js';

const ko = name => JSON.parse(readFileSync(new URL(`../../content/ko/${name}.json`, import.meta.url), 'utf8'));
const packs = {
  board: { chemistry: ko('chemistry'), relationship: ko('relationship') },
  fortune: { fragments: ko('fortune'), actions: ko('actions'), lucky: ko('lucky'), chemistry: ko('chemistry') },
};
const NAMES = ['지우', '서연', '현우', '민호', '하늘'];
const BIRTHS = ['1995-03-14', '1996-07-02', '1994-11-23', '1993-01-30', '1997-05-08'];
const people = (count, without = []) => NAMES.slice(0, count)
  .map((name, i) => ({ id: `p${i + 1}`, name, ...(without.includes(i) ? {} : { birth: BIRTHS[i] }) }));
const build = (players, extra = {}) => buildEnding({ room: { id: 'room-end' }, players, date: '2026-12-22', packs, ...extra });

test('best fit and the one to keep distance from are the ends of my rows in the board ranking', () => {
  const players = people(5);
  const board = computeBoard({ id: 'room-end', members: players.map(p => ({ id: p.id, nickname: p.name, birth: p.birth })) }, packs.board);
  build(players).people.forEach((person, seat) => {
    const mine = board.ranking.filter(r => r.aId === person.id || r.bId === person.id);
    const other = r => players.findIndex(p => p.id === (r.aId === person.id ? r.bId : r.aId));
    assert.equal(person.best.seat, other(mine[0]));
    assert.equal(person.distance.seat, other(mine.at(-1)));
    assert.equal(person.neighbour.seat, (seat + 1) % 5);
    assert.ok(person.fortune.line && person.fortune.action && person.role);
  });
});

test('the distance card exists only with four or more players', () => {
  assert.ok(build(people(2)).people.every(p => p.distance === null));
  assert.ok(build(people(3)).people.every(p => p.distance === null));
  assert.ok(build(people(4)).people.every(p => p.distance && p.distance.seat !== p.best.seat));
});

test('two players: one pair, no distance', () => {
  const ending = build(people(2));
  assert.equal(ending.pair, true);
  assert.deepEqual([ending.duo.from, ending.duo.to].sort(), [0, 1]);
  assert.ok(['feed', 'same', 'control', 'neutral'].includes(ending.duo.kind));
  assert.equal(build(people(3)).duo, null);
});

test('no birthday: nothing is computed for that player and nobody is paired with them', () => {
  const ending = build(people(5, [1]));
  assert.deepEqual(ending.people[1], { id: 'p2', name: '서연', seat: 1, ready: false, role: null, best: null, neighbour: null, distance: null, fortune: null });
  assert.equal(ending.people[0].neighbour, null);
  for (const person of ending.people) {
    assert.notEqual(person.best?.seat, 1);
    assert.notEqual(person.distance?.seat, 1);
  }
  assert.doesNotThrow(() => build(people(3, [0, 1, 2])));
  assert.equal(build(people(2, [0])).duo, null);
  assert.equal(build([{ id: 'a', name: 'A', birth: '' }, { id: 'b', name: 'B', birth: 'x' }]).people[0].ready, false);
});

test('ties say what any player is to another, and agree with the best fit', () => {
  const { ties, people: rows } = build(people(5, [4]));
  rows.forEach((row, a) => {
    if (row.best) assert.equal(ties[a][row.best.seat], row.best.kind);
    rows.forEach((_, b) => { if (a !== b) assert.equal(Boolean(ties[a][b]), a !== 4 && b !== 4, `${a} ${b}`); });
  });
});

test('tap counts never change a pair', () => {
  const plain = build(people(4));
  const tapped = build(people(4).map((p, i) => ({ ...p, passes: 9 - i, votes: i * 7, right: i })), { taps: { p1: 40 }, votes: [1, 2, 3] });
  assert.deepEqual(tapped, plain);
});

test('pair art is drawn from the two faces', () => {
  const markup = endArt('spark', ['heart', 'cloud']);
  assert.ok(markup.startsWith('<svg viewBox="0 0 280 150"'));
  assert.equal(markup.match(/<svg/g).length, 1);
  assert.notEqual(endArt('spark', ['heart', 'block']), markup);
  assert.throws(() => endArt('spark', ['nobody', 'cloud']), /nobody/);
  assert.doesNotMatch(['group', 'good', 'snack', 'heart'].map(k => endArt(k, ['sun', 'cat'])).join(''), /undefined|NaN|#[0-9a-fA-F]{3}/);
});
