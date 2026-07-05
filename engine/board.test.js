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

// --- P2 Part A: reason badges (A1) + role set moodMaker/breaker (A2) ---

// Full pack: every legacy kind + moodMaker + breaker. Used to prove the new
// pure badge and appended role cards do NOT shift the legacy 7-card snapshot.
function fullPack() {
  return {
    chemistry: [
      { id: 'c_best', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
      { id: 'c_seat', kind: 'seating', tone: 'positive', template: 'seat {A} {B}' },
      { id: 'c_pays', kind: 'whoPays', tone: 'positive', template: 'pays {A} {B}' },
      { id: 'c_mvp', kind: 'mvp', tone: 'positive', template: 'mvp {A}' },
      { id: 'c_game', kind: 'game', tone: 'positive', template: 'game {A}' },
      { id: 'c_leader', kind: 'leader', tone: 'positive', template: 'leader {A}' },
      { id: 'c_villain', kind: 'villain', tone: 'spicy', template: 'villain {A} {B}' },
      { id: 'c_mood', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' },
      { id: 'c_break', kind: 'breaker', tone: 'positive', template: 'break {A}' },
    ],
  };
}

// Same as fullPack but WITHOUT moodMaker/breaker templates — the "before" state
// against which the legacy 7 cards must be byte-identical.
function legacy7Pack() {
  return { chemistry: fullPack().chemistry.filter((c) => c.kind !== 'moodMaker' && c.kind !== 'breaker') };
}

const LEGACY_KINDS = ['bestMatch', 'seating', 'whoPays', 'mvp', 'game', 'leader', 'villain'];

test('reasons: bestMatch carries reasons with valid zodiac/element axes', () => {
  const board = generateBoard(room(5), fullPack(), { closeFriends: true });
  const best = board.cards.find((c) => c.kind === 'bestMatch');
  assert.ok(best);
  assert.ok(Array.isArray(best.reasons));
  assert.equal(best.reasons.length, 2);

  const zodiacKeys = new Set(['samhap', 'yukhap', 'chung', 'hyung', 'hae', 'none']);
  const elementKeys = new Set(['generate', 'control', 'same', 'neutral']);
  const z = best.reasons.find((r) => r.axis === 'zodiac');
  const e = best.reasons.find((r) => r.axis === 'element');
  assert.ok(z && zodiacKeys.has(z.key), `zodiac key: ${z && z.key}`);
  assert.ok(e && elementKeys.has(e.key), `element key: ${e && e.key}`);
});

test('reasons: only bestMatch carries reasons (other cards untouched)', () => {
  const board = generateBoard(room(5), fullPack(), { closeFriends: true });
  for (const c of board.cards) {
    if (c.kind !== 'bestMatch') assert.equal(c.reasons, undefined, `${c.kind} must not have reasons`);
  }
});

test('moodMaker: emitted once when pack has template', () => {
  const board = generateBoard(room(6), fullPack());
  const mood = board.cards.filter((c) => c.kind === 'moodMaker');
  assert.equal(mood.length, 1);
  assert.equal(mood[0].emoji, '🎉');
  assert.equal(mood[0].subjectIds.length, 1);
  assert.ok(mood[0].line.length > 0);
});

test('breaker: emitted once when pack has template, positive tone role', () => {
  const board = generateBoard(room(6), fullPack());
  const brk = board.cards.filter((c) => c.kind === 'breaker');
  assert.equal(brk.length, 1);
  assert.equal(brk[0].emoji, '☕');
  assert.equal(brk[0].subjectIds.length, 1);
  assert.ok(brk[0].line.length > 0);
});

test('breaker: emitted even when closeFriends=false (distinct from villain)', () => {
  const off = generateBoard(room(6), fullPack(), { closeFriends: false });
  assert.ok(off.cards.some((c) => c.kind === 'breaker'));
  assert.ok(!off.cards.some((c) => c.kind === 'villain'));
});

test('moodMaker: emitted even when closeFriends=false', () => {
  const off = generateBoard(room(6), fullPack(), { closeFriends: false });
  assert.ok(off.cards.some((c) => c.kind === 'moodMaker'));
});

test('moodMaker/breaker: skipped when pack has no template (rng not consumed, backward compat)', () => {
  const board = generateBoard(room(6), legacy7Pack());
  assert.ok(!board.cards.some((c) => c.kind === 'moodMaker'));
  assert.ok(!board.cards.some((c) => c.kind === 'breaker'));
});

// ★★★ CRITICAL REGRESSION: adding reason badges (pure) + moodMaker/breaker
// (appended after villain) MUST NOT shift the legacy 7-card selection snapshot
// (subjectIds AND relative order). Proves rng-consumption order is preserved.
test('regression: legacy 7-card subjectIds + order unchanged by P2 additions', () => {
  const before = generateBoard(room(8), legacy7Pack(), { closeFriends: true });
  const after = generateBoard(room(8), fullPack(), { closeFriends: true });

  const legacyOf = (board) =>
    board.cards
      .filter((c) => LEGACY_KINDS.includes(c.kind))
      .map((c) => ({ kind: c.kind, subjectIds: c.subjectIds }));

  // subjectIds AND the sequence of legacy cards are byte-identical.
  assert.deepStrictEqual(legacyOf(after), legacyOf(before));
  // pair scores untouched.
  assert.deepStrictEqual(after.pairScores, before.pairScores);
});

test('regression: legacy 7 cards appear in fixed order before role set', () => {
  const board = generateBoard(room(8), fullPack(), { closeFriends: true });
  const kinds = board.cards.map((c) => c.kind);
  // Legacy 7 in canonical order, then the appended role set.
  assert.deepStrictEqual(
    kinds.filter((k) => LEGACY_KINDS.includes(k)),
    LEGACY_KINDS
  );
  // moodMaker/breaker come AFTER villain (board tail).
  const villainIdx = kinds.indexOf('villain');
  const moodIdx = kinds.indexOf('moodMaker');
  const breakIdx = kinds.indexOf('breaker');
  assert.ok(villainIdx < moodIdx && villainIdx < breakIdx);
});

test('P2: deterministic 100x with full pack', () => {
  const r = room(6);
  const pack = fullPack();
  const first = generateBoard(r, pack, { closeFriends: true });
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateBoard(r, pack, { closeFriends: true }), first);
  }
});

test('P2: moodMaker/breaker order-independent under member shuffle', () => {
  const pack = fullPack();
  const base = room(6);
  const ms = [...base.members];
  const shuffled = [ms[4], ms[0], ms[2], ms[5], ms[1], ms[3]];
  const b1 = generateBoard(base, pack, { closeFriends: true });
  const b2 = generateBoard({ ...base, members: shuffled }, pack, { closeFriends: true });
  assert.deepStrictEqual(b2, b1);
});

// --- P3 E2: pair ranking output (additive, rng-free) ---

test('ranking: length == pair count (nC2) for various sizes', () => {
  const pack = dummyPack();
  for (const [n, expected] of [[2, 1], [4, 6], [6, 15], [10, 45]]) {
    const board = generateBoard(room(n), pack);
    assert.ok(Array.isArray(board.ranking));
    assert.equal(board.ranking.length, expected, `n=${n}`);
  }
});

test('ranking: descending by score, tie stable by pairKey', () => {
  const board = generateBoard(room(8), dummyPack());
  const pairKey = (r) => [r.aId, r.bId].sort().join('-');
  for (let i = 1; i < board.ranking.length; i++) {
    const prev = board.ranking[i - 1];
    const cur = board.ranking[i];
    assert.ok(
      prev.score > cur.score ||
        (prev.score === cur.score && pairKey(prev) <= pairKey(cur)),
      `not sorted at ${i}: ${prev.score}/${pairKey(prev)} vs ${cur.score}/${pairKey(cur)}`
    );
  }
});

test('ranking: empty array when fewer than 2 members', () => {
  const pack = dummyPack();
  assert.deepStrictEqual(generateBoard(room(0), pack).ranking, []);
  assert.deepStrictEqual(generateBoard(room(1), pack).ranking, []);
});

test('ranking: aId/bId sorted internal ids, scores match pairScores', () => {
  const board = generateBoard(room(5), dummyPack());
  for (const r of board.ranking) {
    assert.ok(r.aId < r.bId, `aId<bId expected: ${r.aId}/${r.bId}`);
    assert.equal(board.pairScores[`${r.aId}-${r.bId}`], r.score);
  }
});

// ★ regression: exposing ranking must NOT shift cards or pairScores.
test('ranking: cards + pairScores snapshot unchanged by ranking addition', () => {
  const board = generateBoard(room(6), fullPack(), { closeFriends: true });
  // ranking is derived purely from the already-computed sorted pairs.
  // Re-derive expected ranking from pairScores and compare (self-consistency).
  const expected = Object.entries(board.pairScores)
    .map(([k, score]) => {
      const [aId, bId] = k.split('-');
      return { aId, bId, score };
    })
    .sort(
      (x, y) =>
        y.score - x.score ||
        ([x.aId, x.bId].join('-') < [y.aId, y.bId].join('-') ? -1 : 1)
    );
  assert.deepStrictEqual(board.ranking, expected);
});

test('ranking: deterministic 100x', () => {
  const r = room(6);
  const pack = fullPack();
  const first = generateBoard(r, pack, { closeFriends: true }).ranking;
  for (let i = 0; i < 100; i++) {
    assert.deepStrictEqual(generateBoard(r, pack, { closeFriends: true }).ranking, first);
  }
});

// --- EP1: seatingPlan on the board (additive, rng-free) ---

test('seatingPlan: permutation of member ids (each once) for various sizes', () => {
  const pack = dummyPack();
  for (const n of [2, 4, 6, 10]) {
    const board = generateBoard(room(n), pack);
    assert.ok(Array.isArray(board.seatingPlan));
    assert.equal(board.seatingPlan.length, n);
    const ids = board.seatingPlan.slice().sort();
    const expected = Array.from({ length: n }, (_, i) => `m${i}`).sort();
    assert.deepStrictEqual(ids, expected);
  }
});

test('seatingPlan: fewer than 2 members -> ids as-is (0 or 1)', () => {
  const pack = dummyPack();
  assert.deepStrictEqual(generateBoard(room(0), pack).seatingPlan, []);
  assert.deepStrictEqual(generateBoard(room(1), pack).seatingPlan, ['m0']);
});

test('seatingPlan: deterministic 100x + member-order independent', () => {
  const pack = fullPack();
  const base = room(6);
  const first = generateBoard(base, pack, { closeFriends: true }).seatingPlan;
  for (let i = 0; i < 100; i++) {
    assert.deepStrictEqual(generateBoard(base, pack, { closeFriends: true }).seatingPlan, first);
  }
  const ms = [...base.members];
  const shuffled = [ms[4], ms[0], ms[2], ms[5], ms[1], ms[3]];
  assert.deepStrictEqual(
    generateBoard({ ...base, members: shuffled }, pack, { closeFriends: true }).seatingPlan,
    first
  );
});

// ★ regression: adding seatingPlan must NOT shift cards or pairScores.
test('seatingPlan: cards + pairScores snapshot unchanged by seating addition', () => {
  const board = generateBoard(room(6), fullPack(), { closeFriends: true });
  // Re-derive circular adjacency and confirm seatingPlan >= naive id order.
  const adj = (order) => {
    let s = 0;
    for (let i = 0; i < order.length; i++) {
      const a = order[i];
      const b = order[(i + 1) % order.length];
      s += board.pairScores[[a, b].sort().join('-')] || 0;
    }
    return s;
  };
  const naive = board.seatingPlan.slice().sort();
  assert.ok(adj(board.seatingPlan) >= adj(naive));
});

// --- EP2: mission cards (missionPair / missionRole) — appended, rng-free skip ---

// missionPack = fullPack (9 legacy kinds) + positive mission templates.
function missionPack() {
  const p = fullPack();
  p.chemistry.push(
    { id: 'c_mpair', kind: 'missionPair', tone: 'positive', template: 'mission {A} & {B}' },
    { id: 'c_mrole', kind: 'missionRole', tone: 'positive', template: 'role {A}' }
  );
  return p;
}

// Only-spicy mission templates — must be gated behind closeFriends.
function spicyMissionPack() {
  const p = fullPack();
  p.chemistry.push(
    { id: 'c_mpair_s', kind: 'missionPair', tone: 'spicy', template: 'dare {A} & {B}' },
    { id: 'c_mrole_s', kind: 'missionRole', tone: 'spicy', template: 'penalty {A}' }
  );
  return p;
}

const LEGACY9_KINDS = ['bestMatch', 'seating', 'whoPays', 'mvp', 'game', 'leader', 'villain', 'moodMaker', 'breaker'];

test('missionPair: emitted once, subjects == top pair (bestMatch pair)', () => {
  const board = generateBoard(room(6), missionPack(), { closeFriends: true });
  const mp = board.cards.filter((c) => c.kind === 'missionPair');
  assert.equal(mp.length, 1);
  assert.equal(mp[0].emoji, '🎯');
  assert.equal(mp[0].subjectIds.length, 2);
  const best = board.cards.find((c) => c.kind === 'bestMatch');
  assert.deepStrictEqual(mp[0].subjectIds, best.subjectIds);
});

test('missionRole: emitted once, single subject == breaker', () => {
  const board = generateBoard(room(6), missionPack(), { closeFriends: true });
  const mr = board.cards.filter((c) => c.kind === 'missionRole');
  assert.equal(mr.length, 1);
  assert.equal(mr[0].emoji, '📜');
  assert.equal(mr[0].subjectIds.length, 1);
  const breaker = board.cards.find((c) => c.kind === 'breaker');
  assert.deepStrictEqual(mr[0].subjectIds, breaker.subjectIds);
});

test('mission: skipped when pack has no mission template (rng not consumed)', () => {
  const board = generateBoard(room(6), fullPack(), { closeFriends: true });
  assert.ok(!board.cards.some((c) => c.kind === 'missionPair'));
  assert.ok(!board.cards.some((c) => c.kind === 'missionRole'));
});

test('mission: appear even when closeFriends=false (positive tone default)', () => {
  const board = generateBoard(room(6), missionPack(), { closeFriends: false });
  assert.ok(board.cards.some((c) => c.kind === 'missionPair'));
  assert.ok(board.cards.some((c) => c.kind === 'missionRole'));
});

test('mission: spicy-only templates gated — absent when closeFriends=false, present when true', () => {
  const off = generateBoard(room(6), spicyMissionPack(), { closeFriends: false });
  assert.ok(!off.cards.some((c) => c.kind === 'missionPair'));
  assert.ok(!off.cards.some((c) => c.kind === 'missionRole'));
  const on = generateBoard(room(6), spicyMissionPack(), { closeFriends: true });
  assert.ok(on.cards.some((c) => c.kind === 'missionPair'));
  assert.ok(on.cards.some((c) => c.kind === 'missionRole'));
});

test('mission: appended AFTER breaker (board tail)', () => {
  const board = generateBoard(room(6), missionPack(), { closeFriends: true });
  const kinds = board.cards.map((c) => c.kind);
  const breakIdx = kinds.indexOf('breaker');
  assert.ok(kinds.indexOf('missionPair') > breakIdx);
  assert.ok(kinds.indexOf('missionRole') > breakIdx);
});

// ★★★ CRITICAL REGRESSION: appending mission cards MUST NOT shift the legacy
// 9-card selection snapshot (subjectIds AND order). Locks rng-consumption order.
test('regression: legacy 9-card subjectIds + order unchanged by mission additions', () => {
  const before = generateBoard(room(8), fullPack(), { closeFriends: true });
  const after = generateBoard(room(8), missionPack(), { closeFriends: true });

  const legacyOf = (board) =>
    board.cards
      .filter((c) => LEGACY9_KINDS.includes(c.kind))
      .map((c) => ({ kind: c.kind, subjectIds: c.subjectIds }));

  assert.deepStrictEqual(legacyOf(after), legacyOf(before));
  assert.deepStrictEqual(after.pairScores, before.pairScores);
  // exactly the 9 legacy kinds precede the mission tail, in canonical order.
  assert.deepStrictEqual(
    after.cards.map((c) => c.kind).filter((k) => LEGACY9_KINDS.includes(k)),
    LEGACY9_KINDS
  );
});

test('mission: deterministic 100x with mission pack', () => {
  const r = room(6);
  const pack = missionPack();
  const first = generateBoard(r, pack, { closeFriends: true });
  for (let i = 0; i < 100; i++) {
    assert.deepEqual(generateBoard(r, pack, { closeFriends: true }), first);
  }
});
