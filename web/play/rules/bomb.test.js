import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOMB_END_MS, createRound, isExploded, paceAt, targets, tick, pass, summary } from './bomb.js';

// pace ranges are test values only; the sources give none (the caller passes them)
const PACE = { fastAt: [10000, 20000], fastFor: [5000, 8000] };
const seq = (...values) => {
  let i = 0;
  return () => {
    assert.ok(i < values.length, 'random source over-used');
    return values[i++];
  };
};
const LAST = 1 - 2 ** -53;
const round = (values = [0.5, 0, 0], players = ['a', 'b', 'c', 'd'], starter = 'a', pace = PACE) =>
  createRound({ players, starter, pace }, seq(...values));
const passes = (state, ...to) => to.reduce((s, id) => pass(s, id, 0), state);

test('end time spans 60 to 120 s inclusive', () => {
  assert.deepEqual(BOMB_END_MS, [60000, 120000]);
  assert.equal(round([0, 0, 0]).endMs, 60000);
  assert.equal(round([LAST, 0, 0]).endMs, 120000);
});

test('end time is drawn apart from the pace', () => {
  const a = round([0.25, 0, 0]);
  const b = round([0.25, LAST, LAST]);
  const c = round([0.25, 0, 0], undefined, 'a', { fastAt: [90000, 90000], fastFor: [1, 1] });
  assert.equal(a.endMs, b.endMs);
  assert.equal(a.endMs, c.endMs);
  assert.notEqual(a.fastAtMs, b.fastAtMs);
  const d = round([0.75, 0, 0]);
  assert.equal(d.fastAtMs, a.fastAtMs);
  assert.equal(d.againAtMs, a.againAtMs);
});

test('pace goes slow, fast, slow again', () => {
  const s = round([0.5, 0, 0]);
  assert.equal(paceAt(s, 0), 'slow');
  assert.equal(paceAt(s, 9999), 'slow');
  assert.equal(paceAt(s, 10000), 'fast');
  assert.equal(paceAt(s, 14999), 'fast');
  assert.equal(paceAt(s, 15000), 'again');
  assert.equal(paceAt(s, 89999), 'again');
});

test('with againFor the three paces follow one another, drawn anew, past the longest end', () => {
  const pace = { fastAt: [4000, 9000], fastFor: [3000, 6000], againFor: [4000, 9000] };
  const lit = seed => {
    let n = seed;
    const random = () => (n = (n * 48271) % 2147483647) / 2147483647;
    return createRound({ players: ['a', 'b'], starter: 'a', pace }, random);
  };
  const a = lit(1), b = lit(2);
  assert.notDeepEqual(a.changes, b.changes);
  assert.ok(a.changes.at(-1) >= BOMB_END_MS[1]);
  const lengths = a.changes.map((at, i) => at - (a.changes[i - 1] ?? 0));
  lengths.forEach((length, i) => {
    const [min, max] = [pace.fastAt, pace.fastFor, pace.againFor][i % 3];
    assert.ok(length >= min && length <= max, `length ${i}`);
  });
  assert.ok(new Set(lengths.filter((_, i) => i % 3 === 1)).size > 1, 'the fast phase is not always as long');
  a.changes.slice(0, 6).forEach((at, i) => assert.equal(paceAt(a, at), ['fast', 'again', 'slow'][i % 3]));
  // The same pace whatever the end time is.
  const same = first => {
    let i = 0;
    return createRound({ players: ['a', 'b'], starter: 'a', pace }, () => (i++ ? 0.5 : first)).changes;
  };
  assert.deepEqual(same(0), same(0.99));
  assert.throws(() => round([0, 0, 0], undefined, 'a', { ...PACE, againFor: [0, 0] }), TypeError);
});

test('explodes at the end time in any pace, on the holder', () => {
  const s = round([0, 0, 0], undefined, 'a', { fastAt: [90000, 90000], fastFor: [5000, 5000] });
  assert.equal(isExploded(s, 59999), false);
  assert.equal(isExploded(s, 60000), true);
  assert.equal(tick(s, 59999).loser, null);
  assert.equal(tick(s, 60000).loser, 'a');
});

test('pass moves the holder; a late pass is not counted', () => {
  const s = round([0, 0, 0]);
  const next = pass(s, 'b', 1000);
  assert.equal(next.holder, 'b');
  assert.equal(s.holder, 'a', 'input state is not changed');
  assert.equal(s.passes.length, 0);
  const late = pass(next, 'c', 60000);
  assert.equal(late.loser, 'b');
  assert.equal(late.passes.length, 1);
  assert.equal(pass(late, 'c', 0), late, 'nothing moves after the explosion');
});

test('targets are everyone else, including the one who just passed', () => {
  const s = passes(round(), 'b');
  assert.deepEqual(targets(s), ['a', 'c', 'd']);
  assert.throws(() => pass(s, 'b', 0));
  assert.throws(() => pass(s, 'z', 0));
});

test('rejects bad input', () => {
  assert.throws(() => round(undefined, ['a']));
  assert.throws(() => round(undefined, [...'abcdefghi']));
  assert.throws(() => round(undefined, ['a', 'a']));
  assert.throws(() => round(undefined, ['a', 'b'], 'z'));
  assert.throws(() => round(undefined, undefined, 'a', null));
  assert.throws(() => round(undefined, undefined, 'a', { fastAt: [2, 1], fastFor: [1, 1] }));
  assert.throws(() => round([1, 0, 0]));
  assert.throws(() => round([NaN, 0, 0]));
  assert.throws(() => paceAt(round(), -1));
  assert.throws(() => pass(round(), 'b', undefined));
});

test('pair counts add both directions; per player counts keep zeros', () => {
  // a>b b>a a>b b>a a>b b>a a>c c>d
  const s = tick(passes(round(), 'b', 'a', 'b', 'a', 'b', 'a', 'c', 'd'), 120000);
  const r = summary(s);
  assert.equal(r.total, 8);
  assert.equal(r.loser, 'd');
  assert.deepEqual(r.pairs, [
    { a: 'a', b: 'b', count: 6 },
    { a: 'a', b: 'c', count: 1 },
    { a: 'c', b: 'd', count: 1 },
  ]);
  assert.deepEqual(r.topPairs, [{ a: 'a', b: 'b', count: 6 }]);
  assert.deepEqual(r.byPlayer.a, { gave: 4, got: 3, to: { b: 3, c: 1, d: 0 }, mostTo: ['b'] });
  assert.deepEqual(r.byPlayer.d, { gave: 0, got: 1, to: { a: 0, b: 0, c: 0 }, mostTo: [] });
  assert.deepEqual(r.topGivers, ['a']);
});

test('ties keep every tied entry, in seat order', () => {
  // d>c c>d d>b b>a a>b
  const r = summary(passes(round(undefined, undefined, 'd'), 'c', 'd', 'b', 'a', 'b'));
  assert.deepEqual(r.topPairs, [
    { a: 'a', b: 'b', count: 2 },
    { a: 'c', b: 'd', count: 2 },
  ]);
  assert.deepEqual(r.byPlayer.d.mostTo, ['b', 'c']);
  assert.deepEqual(r.topGivers, ['d']);
  const even = summary(passes(round(), 'b', 'a'));
  assert.deepEqual(even.topGivers, ['a', 'b']);
});

test('no passes: empty lists, two players work', () => {
  const s = round(undefined, ['a', 'b']);
  const r = summary(s);
  assert.deepEqual([r.total, r.loser, r.pairs, r.topPairs, r.topGivers], [0, null, [], [], []]);
  assert.deepEqual(targets(s), ['b']);
});
