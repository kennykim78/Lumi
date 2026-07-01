/**
 * engine/board unit tests (lumi-plan-v2 section 3.4 — board safety, villain gate, skip).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateBoard } from './board.js';

// Dummy chemistry pack: only 3 kinds (bestMatch, whoPays, villain) — mirrors content/ko.
// seating/mvp/game have NO template -> must be skipped, not thrown.
function dummyPack() {
  return {
    chemistry: [
      { id: 'c_best', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
      { id: 'c_pays', kind: 'whoPays', tone: 'positive', template: 'pays {A} {B}' },
      { id: 'c_villain', kind: 'villain', tone: 'spicy', template: 'villain {A} {B}' },
    ],
  };
}

// Pack WITH a leader template (superset of dummyPack). Used to assert leader emit
// AND that adding leader does not shift the whoPays/game subject selection.
function packWithLeader() {
  const p = dummyPack();
  p.chemistry.push(
    { id: 'c_leader', kind: 'leader', tone: 'positive', template: 'leader {A}' },
    // give game/whoPays enough context is unnecessary; leader only.
  );
  return p;
}

function room(n) {
  const members = [];
  // Spread birth years so elements/zodiacs vary.
  for (let i = 0; i < n; i++) {
    const year = 1980 + i;
    members.push({ id: `m${i}`, nickname: `N${i}`, birth: `${year}-06-15` });
  }
  return {
    id: 'room-x',
    code: 'ABCD',
    hostId: 'm0',
    members,
    createdAt: 0,
    ttl: 3600,
    country: 'KR',
    locale: 'ko',
  };
}

test('safety: 2, 5, 10 members do not throw', () => {
  const pack = dummyPack();
  for (const n of [2, 5, 10]) {
    assert.doesNotThrow(() => generateBoard(room(n), pack));
  }
});

// G2 boundary: spec §3.4 board safety 2..10, but n outside the range must stay
// graceful (no throw, no upper-bound enforcement).
test('safety boundary: n=0 and n=1 do not throw; pair-based cards skipped', () => {
  const pack = dummyPack();
  assert.doesNotThrow(() => generateBoard(room(0), pack));
  let board;
  assert.doesNotThrow(() => {
    board = generateBoard(room(1), pack);
  });
  // 1 member -> 0 pairs -> no pair-based cards (bestMatch/whoPays/villain).
  assert.equal(Object.keys(board.pairScores).length, 0);
  const kinds = new Set(board.cards.map((c) => c.kind));
  assert.ok(!kinds.has('bestMatch'));
  assert.ok(!kinds.has('whoPays'));
  assert.ok(!kinds.has('villain'));
});

test('safety boundary: n=11 (above 10) does not throw, no upper-bound block', () => {
  const pack = dummyPack();
  let board;
  assert.doesNotThrow(() => {
    board = generateBoard(room(11), pack);
  });
  assert.equal(Object.keys(board.pairScores).length, 55); // 11C2
});

test('determinism: same room -> identical 100x', () => {
  const pack = dummyPack();
  const r = room(5);
  const first = generateBoard(r, pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateBoard(r, pack), first);
  }
});

// G1 regression: member ARRAY ORDER must not affect the board.
// PHP host-polling returns members in append order; a reversed/shuffled roster
// must yield a byte-identical board (whoPays subject, game pick included).
test('order-independent: reversed members -> identical board', () => {
  const pack = dummyPack();
  const base = room(5);
  const reversed = { ...base, members: [...base.members].reverse() };
  const b1 = generateBoard(base, pack, { closeFriends: true });
  const b2 = generateBoard(reversed, pack, { closeFriends: true });
  assert.deepStrictEqual(b2, b1);
});

test('order-independent: arbitrary shuffle -> identical board', () => {
  const pack = dummyPack();
  const base = room(6);
  // Deterministic non-trivial permutation (not just reverse): rotate + swap.
  const ms = [...base.members];
  const shuffled = [ms[3], ms[1], ms[5], ms[0], ms[4], ms[2]];
  const b1 = generateBoard(base, pack, { closeFriends: true });
  const b2 = generateBoard({ ...base, members: shuffled }, pack, { closeFriends: true });
  assert.deepStrictEqual(b2, b1);
});

test('order-independent: generateBoard does not mutate room.members', () => {
  const pack = dummyPack();
  const base = room(5);
  const snapshot = base.members.map((m) => m.id);
  generateBoard(base, pack);
  assert.deepStrictEqual(base.members.map((m) => m.id), snapshot);
});

test('missing kinds (seating/mvp/game) are skipped, not thrown', () => {
  const pack = dummyPack();
  const board = generateBoard(room(5), pack);
  const kinds = new Set(board.cards.map((c) => c.kind));
  assert.ok(kinds.has('bestMatch'));
  assert.ok(kinds.has('whoPays'));
  assert.ok(!kinds.has('seating'));
  assert.ok(!kinds.has('mvp'));
  assert.ok(!kinds.has('game'));
});

test('villain only appears when closeFriends:true', () => {
  const pack = dummyPack();
  const off = generateBoard(room(5), pack, { closeFriends: false });
  const on = generateBoard(room(5), pack, { closeFriends: true });
  assert.ok(!off.cards.some((c) => c.kind === 'villain'));
  assert.ok(on.cards.some((c) => c.kind === 'villain'));
});

test('villain absent by default (opts omitted)', () => {
  const pack = dummyPack();
  const board = generateBoard(room(5), pack);
  assert.ok(!board.cards.some((c) => c.kind === 'villain'));
});

test('pairScores indexed + all clamped [1,100]', () => {
  const pack = dummyPack();
  const board = generateBoard(room(6), pack);
  const keys = Object.keys(board.pairScores);
  assert.equal(keys.length, 15); // 6C2
  for (const k of keys) {
    const s = board.pairScores[k];
    assert.ok(s >= 1 && s <= 100, `${k}=${s}`);
  }
});

test('board accepts RawMember members (defensive personFromRaw)', () => {
  const pack = dummyPack();
  // members already only have id/birth (RawMember) — board must derive internally.
  const board = generateBoard(room(3), pack);
  assert.ok(board.cards.length > 0);
});

test('cards carry emoji + filled line', () => {
  const pack = dummyPack();
  const board = generateBoard(room(4), pack, { closeFriends: true });
  for (const c of board.cards) {
    assert.ok(c.emoji.length > 0);
    assert.ok(c.line.length > 0);
    assert.ok(Array.isArray(c.subjectIds) && c.subjectIds.length > 0);
  }
});

// --- leader card (Track B) ---

test('leader: emitted exactly once when pack has leader template', () => {
  const board = generateBoard(room(5), packWithLeader());
  const leaders = board.cards.filter((c) => c.kind === 'leader');
  assert.equal(leaders.length, 1);
  assert.equal(leaders[0].emoji, '🧭');
  assert.ok(leaders[0].line.length > 0);
  assert.equal(leaders[0].subjectIds.length, 1); // single subject pick
});

test('leader: skipped when pack has no leader template (backward compat)', () => {
  const board = generateBoard(room(5), dummyPack());
  assert.ok(!board.cards.some((c) => c.kind === 'leader'));
});

test('leader: independent of closeFriends (emitted in both modes)', () => {
  const off = generateBoard(room(5), packWithLeader(), { closeFriends: false });
  const on = generateBoard(room(5), packWithLeader(), { closeFriends: true });
  assert.ok(off.cards.some((c) => c.kind === 'leader'));
  assert.ok(on.cards.some((c) => c.kind === 'leader'));
});

// ★ determinism regression: adding a leader card MUST NOT shift the rng-driven
// whoPays/game subject selection (leader's addCard appends after game, before
// villain). With/without a leader template, whoPays & game subjects are identical.
test('leader: does not alter whoPays/game subject snapshot', () => {
  const withoutLeader = generateBoard(room(6), dummyPack());
  const withLeader = generateBoard(room(6), packWithLeader());

  const subj = (board, kind) => {
    const c = board.cards.find((x) => x.kind === kind);
    return c ? c.subjectIds : null;
  };
  // whoPays exists in both packs; its subjects must be byte-identical.
  assert.deepStrictEqual(subj(withLeader, 'whoPays'), subj(withoutLeader, 'whoPays'));
  // game has no template in either pack -> both null (skipped), still consistent.
  assert.deepStrictEqual(subj(withLeader, 'game'), subj(withoutLeader, 'game'));
  // pair scores untouched.
  assert.deepStrictEqual(withLeader.pairScores, withoutLeader.pairScores);
});

test('leader: deterministic 100x with leader pack', () => {
  const r = room(5);
  const pack = packWithLeader();
  const first = generateBoard(r, pack);
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateBoard(r, pack), first);
  }
});

test('leader: subject differs from mvp when both present (2nd-ranked pick)', () => {
  // Use a pack that also has an mvp template so both cards render.
  const pack = packWithLeader();
  pack.chemistry.push({ id: 'c_mvp', kind: 'mvp', tone: 'positive', template: 'mvp {A}' });
  const board = generateBoard(room(6), pack);
  const mvp = board.cards.find((c) => c.kind === 'mvp');
  const leader = board.cards.find((c) => c.kind === 'leader');
  assert.ok(mvp && leader);
  // With >=2 members, leader is the 2nd-ranked (not the mvp).
  assert.notDeepStrictEqual(leader.subjectIds, mvp.subjectIds);
});
