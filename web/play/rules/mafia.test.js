import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  roleCounts, createGame, nightTargets, blocked, resolveNight, morning,
  listClues, drawClue, dayTargets, resolveVote, summary, MAX_ROUNDS } from './mafia.js';

const IDS = 'abcdefgh'.split('');
const LAST = 1 - 2 ** -53;
const never = () => assert.fail('random must not be used');
const seq = (...values) => {
  let i = 0;
  return () => {
    assert.ok(i < values.length, 'random source over-used');
    return values[i++];
  };
};

// every role table for n seats
function layouts(n) {
  const c = roleCounts(n);
  const out = [];
  const fill = (roles, left, i) => {
    if (i === n) return out.push(roles);
    for (const role of Object.keys(left)) {
      if (left[role] > 0) fill({ ...roles, [IDS[i]]: role }, { ...left, [role]: left[role] - 1 }, i + 1);
    }
    return undefined;
  };
  fill({}, { ...c, citizen: n - c.mafia - c.detective - c.doctor }, 0);
  return out;
}

const subsets = (items) => items.reduce((all, x) => [...all, ...all.map((s) => [...s, x])], [[]]);

const game = (roles, onePhone = true) => ({
  ...createGame({ players: Object.keys(roles), onePhone }, () => 0),
  roles,
});

const living = (s) => s.players.filter((id) => !s.out.some((o) => o.id === id));

// taps for everyone; `picks` overrides single players
function taps(s, picks = {}) {
  return Object.fromEntries(living(s).map((id) => [id,
    picks[id] ?? nightTargets(s, id).find((t) => !blocked(s, id).includes(t))]));
}

// every living voter suspects `target`; the target suspects `back`
function ballots(s, target, back) {
  return Object.fromEntries(living(s).map((id) => {
    const suspect = id === target ? back : target;
    const trust = living(s).find((t) => t !== id && t !== suspect);
    return [id, s.phase === 'revote' ? { suspect } : { trust, suspect }];
  }));
}

// a day after a night in which everyone alive tapped
function dayState(roles, out, onePhone = true) {
  const s = {
    ...game(roles, onePhone),
    out: out.map((id) => ({ id, by: 'vote', round: 1 })),
    phase: 'day',
    round: 2,
  };
  return { ...s, nights: [{ night: 2, taps: taps(s), out: 'unknown' }] };
}

const playable = (roles, alive) => {
  const mafia = alive.filter((id) => roles[id] === 'mafia').length;
  return mafia > 0 && mafia < alive.length - mafia;
};

const neighbours = (players, id) => {
  const i = players.indexOf(id);
  return [players[(i + players.length - 1) % players.length], players[(i + 1) % players.length]];
};

function assertTrueAndSafe(s, clue) {
  const alive = living(s);
  const need = alive.length >= 5 ? 3 : 2;
  assert.ok(clue.ids.every((id) => alive.includes(id)), 'names living players only');
  assert.deepEqual(Object.keys(clue).sort(), ['ids', 'kind'], 'no role or answer in a clue');
  const mafia = (id) => s.roles[id] === 'mafia';
  if (clue.kind === 'one-of-three') {
    assert.equal(clue.ids.length, 3);
    assert.equal(clue.ids.filter(mafia).length, 1);
  } else if (clue.kind === 'answered') {
    assert.ok(clue.ids.length === 2 && clue.ids.length >= need);
    assert.ok(clue.ids.some((id) => s.roles[id] === 'citizen'));
  } else {
    assert.equal(clue.kind, 'next-to');
    assert.ok(s.onePhone, 'seat clue only on one phone');
    const near = neighbours(s.players, clue.ids[0]).filter((id) => alive.includes(id));
    assert.ok(near.length >= need);
    assert.ok(near.some(mafia));
  }
}

const key = (c) => `${c.kind}:${c.ids.join('')}`;

test('role counts: 4-5 have no doctor, 6-8 have two mafia', () => {
  for (const n of [4, 5]) assert.deepEqual(roleCounts(n), { mafia: 1, detective: 1, doctor: 0 });
  for (const n of [6, 7, 8]) assert.deepEqual(roleCounts(n), { mafia: 2, detective: 1, doctor: 1 });
  for (const n of [3, 9, 4.5]) assert.throws(() => roleCounts(n), TypeError);
});

test('createGame deals the counted roles from the random source', () => {
  for (let n = 4; n <= 8; n += 1) {
    for (const r of [0, 0.37, LAST]) {
      const s = createGame({ players: IDS.slice(0, n), onePhone: true }, () => r);
      const c = roleCounts(n);
      const count = (role) => Object.values(s.roles).filter((x) => x === role).length;
      assert.equal(count('mafia'), c.mafia);
      assert.equal(count('detective'), 1);
      assert.equal(count('doctor'), c.doctor);
      assert.equal(count('citizen'), n - c.mafia - 1 - c.doctor);
      assert.deepEqual([s.phase, s.round, s.winner], ['night', 1, null]);
    }
  }
  const players = IDS.slice(0, 6);
  assert.notDeepEqual(createGame({ players }, () => 0).roles, createGame({ players }, () => LAST).roles);
  assert.throws(() => createGame({ players: ['a', 'a', 'b', 'c'] }, () => 0), TypeError);
  assert.throws(() => createGame({ players }, () => 1), RangeError);
});

test('every role has the same number of names at night', () => {
  for (let n = 4; n <= 8; n += 1) {
    const s = game(layouts(n)[0]);
    for (const id of s.players) {
      assert.equal(nightTargets(s, id).length, n - 1);
      assert.ok(!nightTargets(s, id).includes(id));
    }
  }
});

test('every layout: nobody is out on the first night, the detective still checks', () => {
  for (let n = 4; n <= 8; n += 1) {
    for (const roles of layouts(n)) {
      const s = game(roles);
      const next = resolveNight(s, taps(s), never);
      assert.deepEqual(next.out, []);
      assert.deepEqual(morning(next), { night: 1, out: null });
      assert.equal(next.phase, 'day');
      assert.equal(s.phase, 'night', 'input not changed');
    }
  }
});

test('every layout and every living set: each clue is true and safe', () => {
  const seen = new Set();
  for (let n = 4; n <= 8; n += 1) {
    for (const roles of layouts(n)) {
      for (const out of subsets(IDS.slice(0, n))) {
        const alive = IDS.slice(0, n).filter((id) => !out.includes(id));
        if (!playable(roles, alive)) continue;
        for (const onePhone of [true, false]) {
          const s = dayState(roles, out, onePhone);
          const list = listClues(s);
          assert.ok(list.length > 0, 'a playable day always has a clue');
          for (const clue of list) {
            assertTrueAndSafe(s, clue);
            seen.add(clue.kind);
          }
          assert.equal(new Set(list.map(key)).size, list.length);
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(), ['answered', 'next-to', 'one-of-three']);
});

// draws one clue a day until none is left; after each, what a listener can still believe
function drawAll(start, all, random, days = 8) {
  let s = start;
  const drawn = [];
  const alive = living(s);
  let believable = all.filter((t) => s.out
    .every(({ id }) => (t[id] === 'mafia') === (s.roles[id] === 'mafia')));
  // 8 days is more than a game of 8 can last
  for (let round = 2; round < 2 + days; round += 1) {
    s = { ...s, round, nights: [{ ...start.nights[0], night: round }] };
    if (listClues(s).length === 0) return { s, drawn };
    const res = drawClue(s, random);
    assertTrueAndSafe(s, res.clue);
    const again = drawClue(res.state, never);
    assert.equal(again.state, res.state);
    assert.deepEqual(again.clue, res.clue);
    s = res.state;
    drawn.push(key(res.clue));
    const { kind, ids } = res.clue;
    believable = believable.filter((t) => {
      if (kind === 'one-of-three') return ids.filter((id) => t[id] === 'mafia').length === 1;
      if (kind === 'answered') return ids.some((id) => t[id] === 'citizen');
      return neighbours(s.players, ids[0]).some((id) => alive.includes(id) && t[id] === 'mafia');
    });
    for (const role of ['detective', 'doctor']) {
      for (const id of alive) assert.ok(!believable.every((t) => t[id] === role), `${role} shown`);
    }
  }
  return { s, drawn };
}

test('clues heard one after another never single out the detective or doctor', () => {
  for (let n = 4; n <= 8; n += 1) {
    const all = layouts(n);
    // every layout at 4 and 5, an even sample of 12 above
    const step = n <= 5 ? 1 : Math.floor(all.length / 12);
    for (let i = 0; i < all.length; i += step) {
      // nobody out, one non-mafia out, one mafia out
      const ids = IDS.slice(0, n);
      for (const out of [[], [ids.find((id) => all[i][id] !== 'mafia')], [ids.find((id) => all[i][id] === 'mafia')]]) {
        if (!playable(all[i], ids.filter((id) => !out.includes(id)))) continue;
        drawAll(dayState(all[i], out), all, () => [0, 0.5, LAST][i % 3]);
      }
    }
  }
});

test('drawn clues are never repeated; null when no safe statement is left', () => {
  const roles = { a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' };
  const start = dayState(roles, []);
  for (const r of [0, 0.3, 0.7, LAST]) {
    // 20 days: more than the 14 statements 4 players can ever have
    const { s, drawn } = drawAll(start, layouts(4), () => r, 20);
    assert.equal(new Set(drawn).size, drawn.length);
    assert.ok(drawn.length < listClues(start).length, 'some statements are held back');
    assert.equal(drawClue({ ...s, round: 99 }, never).clue, null);
  }
  assert.throws(() => drawClue(game(roles), never), TypeError);
});

test('a citizen who did not answer does not make the answered clue', () => {
  const roles = { a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' };
  const s = dayState(roles, []);
  const silent = { ...s, nights: [{ night: 2, taps: { a: 'b', b: 'a', c: 'a' }, out: null }] };
  const pairs = listClues(silent).filter((c) => c.kind === 'answered');
  assert.ok(pairs.length > 0 && pairs.every((c) => c.ids.includes('c')));
});

const SIX = { a: 'mafia', b: 'mafia', c: 'detective', d: 'doctor', e: 'citizen', f: 'citizen' };
const secondNight = (roles, picks = {}) => {
  const first = resolveNight(game(roles), taps(game(roles), picks), never);
  return { ...first, phase: 'night', round: 2 };
};

test('from the second night the mafia removes one; two picks that differ are drawn', () => {
  const s = secondNight(SIX);
  const night = (random) => resolveNight(s, taps(s, { a: 'e', b: 'f', d: 'c' }), random);
  assert.equal(morning(night(seq(0))).out.id, 'e');
  assert.equal(morning(night(seq(LAST))).out.id, 'f');
  const same = resolveNight(s, taps(s, { a: 'e', b: 'e', d: 'c' }), never);
  assert.deepEqual(morning(same), { night: 2, out: { id: 'e', mafia: false } });
});

test('the doctor saves, not themselves and not the same person twice', () => {
  const s = secondNight(SIX, { d: 'e' });
  assert.deepEqual(blocked(s, 'd'), [], 'the first night protected nobody');
  const saved = resolveNight(s, taps(s, { a: 'e', b: 'e', d: 'e' }), never);
  assert.equal(morning(saved).out, null);
  const third = { ...saved, phase: 'night', round: 3 };
  assert.deepEqual(blocked(third, 'd'), ['e']);
  assert.throws(() => resolveNight(third, taps(third, { d: 'e' }), never), TypeError);
  assert.throws(() => resolveNight(s, taps(s, { d: 'd' }), never), TypeError);
});

test('mafia cannot take each other; every living player must tap', () => {
  const s = secondNight(SIX);
  assert.deepEqual(blocked(s, 'a'), ['b']);
  assert.throws(() => resolveNight(s, taps(s, { a: 'b' }), never), TypeError);
  const missing = taps(s);
  delete missing.e;
  assert.throws(() => resolveNight(s, missing, never), TypeError);
});

test('vote: one trusted, one suspect; one revote among the tied; then nobody is out', () => {
  const s = dayState({ a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' }, []);
  const split = {
    a: { trust: 'b', suspect: 'c' }, b: { trust: 'a', suspect: 'c' },
    c: { trust: 'b', suspect: 'd' }, d: { trust: 'b', suspect: 'a' },
  };
  const even = { ...split, b: { trust: 'c', suspect: 'd' }, d: { trust: 'b', suspect: 'c' } };
  const revote = resolveVote(s, even);
  assert.deepEqual([revote.phase, revote.tied], ['revote', ['c', 'd']]);
  const tiedAgain = { a: { suspect: 'c' }, b: { suspect: 'd' }, c: { suspect: 'd' }, d: { suspect: 'c' } };
  const none = resolveVote(revote, tiedAgain);
  assert.deepEqual([none.phase, none.round, none.out], ['night', 3, []]);
  assert.throws(() => resolveVote(revote, { ...tiedAgain, a: { suspect: 'b' } }), TypeError);
  assert.throws(() => resolveVote(s, { ...split, a: { trust: 'b', suspect: 'a' } }), TypeError);
  assert.throws(() => resolveVote(s, { ...split, a: { trust: 'c', suspect: 'c' } }), TypeError);
  assert.deepEqual(dayTargets(revote, 'a'), ['c', 'd']);
  assert.deepEqual(resolveVote(s, split).out, [{ id: 'c', by: 'vote', round: 2 }]);
});

test('all mafia out: citizens win; mafia as many as the others: mafia wins', () => {
  const roles = { a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' };
  const s = dayState(roles, []);
  const caught = resolveVote(s, ballots(s, 'a', 'b'));
  assert.deepEqual([caught.phase, caught.winner], ['over', 'citizens']);
  const wrong = resolveVote(s, ballots(s, 'c', 'a'));
  assert.equal(wrong.phase, 'night');
  const taken = resolveNight(wrong, taps(wrong, { a: 'd' }), never);
  assert.deepEqual([taken.phase, taken.winner], ['over', 'mafia']);
});

test('out players guess the mafia; their tap changes nothing', () => {
  const s = secondNight(SIX);
  const gone = { ...s, out: [{ id: 'f', by: 'vote', round: 1 }] };
  const next = resolveNight(gone, { ...taps(gone, { a: 'e', b: 'e', d: 'c' }), f: 'a' }, never);
  assert.deepEqual(next.nights.at(-1).guesses, { f: 'a' });
  assert.ok(!('f' in next.nights.at(-1).taps));
});

test('summary only at the end; suspicion and trust leave out the mafia target', () => {
  const roles = { a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' };
  const start = game(roles);
  assert.throws(() => summary(start), TypeError);
  const day = resolveNight(start, taps(start, { b: 'a' }), never);
  const over = resolveVote(day, {
    a: { trust: 'b', suspect: 'c' }, b: { trust: 'c', suspect: 'a' },
    c: { trust: 'b', suspect: 'a' }, d: { trust: 'c', suspect: 'a' },
  });
  const end = summary(over);
  assert.equal(end.winner, 'citizens');
  assert.deepEqual(end.suspicion, { a: 4, b: 0, c: 1, d: 0 });
  assert.deepEqual(end.trust, { a: 0, b: 2, c: 2, d: 0 });
  assert.deepEqual(end.roles, roles);

  const s = secondNight(SIX, { c: 'a' });
  const n2 = resolveNight(s, taps(s, { a: 'e', b: 'e', c: 'b', d: 'f' }), never);
  const counts = summary({ ...n2, phase: 'over', winner: 'mafia' });
  assert.deepEqual(counts.suspicion, { a: 1, b: 1, c: 0, d: 0, e: 0, f: 0 });
  assert.deepEqual(counts.trust, { a: 0, b: 0, c: 0, d: 0, e: 0, f: 1 });
});

test('a quiet night counts: the clues never add up to the doctor', () => {
  const roles = { a: 'detective', b: 'citizen', c: 'mafia', d: 'citizen', e: 'mafia', f: 'doctor' };
  const heard = [
    { kind: 'one-of-three', ids: ['a', 'b', 'c'], round: 1 },
    { kind: 'answered', ids: ['a', 'b'], round: 2 },
    { kind: 'one-of-three', ids: ['b', 'c', 'f'], round: 3 },
  ];
  const s = {
    ...dayState(roles, []), round: 4, clues: heard,
    out: [{ id: 'e', by: 'vote', round: 1 }, { id: 'd', by: 'night', round: 2 }, { id: 'a', by: 'night', round: 3 }],
  };
  s.nights = [{ night: 4, taps: { b: 'c', c: 'b', f: 'b' }, out: null }];
  assert.ok(!listClues(s).some((c) => key(c) === key({ kind: 'answered', ids: ['b', 'c'] })));
});

test('suspecting nobody is allowed; no name at all puts nobody out without a revote', () => {
  const roles = { a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' };
  const s = dayState(roles, []);
  const ballots = { a: { trust: 'b', suspect: null }, b: { trust: 'c', suspect: null },
    c: { trust: 'd', suspect: null }, d: { trust: 'a', suspect: null } };
  const next = resolveVote(s, ballots);
  assert.equal(next.phase, 'night');
  assert.deepEqual(next.out, []);
  assert.throws(() => resolveVote(s, { ...ballots, a: { trust: 'b' } }), TypeError);
});

test('a game still open after the last round ends for the mafia', () => {
  const roles = { a: 'mafia', b: 'detective', c: 'citizen', d: 'citizen' };
  const s = { ...dayState(roles, []), round: MAX_ROUNDS };
  const ballots = Object.fromEntries(['a', 'b', 'c', 'd'].map((id) => [id,
    { trust: id === 'b' ? 'c' : 'b', suspect: null }]));
  const next = resolveVote(s, ballots);
  assert.equal(next.phase, 'over');
  assert.equal(next.winner, 'mafia');
});

test('a saved target is not the doctor to the mafia who picked it', () => {
  const roles = { a: 'mafia', b: 'mafia', c: 'doctor', d: 'detective', e: 'citizen', f: 'citizen', g: 'citizen' };
  const base = dayState(roles, ['b', 'd', 'g']);
  // alive a c e f: the doctor cannot protect themselves, so a saved f leaves c or e to the mafia
  const night = { night: base.round, taps: { a: 'f', c: 'f', e: 'a', f: 'a' }, guesses: {}, out: null };
  const named = listClues({ ...base, nights: [night] })
    .filter((clue) => clue.kind === 'answered' && clue.ids.join(' ') === 'a e');
  assert.deepEqual(named, [], 'that clue would leave only the doctor');
});
