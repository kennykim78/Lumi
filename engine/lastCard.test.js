/**
 * Last card ("the one the gathering came together around") lock — written BEFORE the implementation (verdict 0434 S-1 / row SEAL-TOP).
 *
 * Definition under test (ritual design G-3, verbatim in meaning):
 *   - a "link" = the other person on a REVEALED pair card (a card carrying two distinct subject ids).
 *     A sealed card is not revealed, so it is not counted (the caller passes only revealed cards).
 *   - a person's link count = number of DISTINCT partners over the revealed pair cards he/she is on.
 *   - owner = the person whose link count is the UNIQUE maximum. Tie, or max <= 1 -> no last card.
 *   - no tie-break at all (not input order, not id order).
 *
 * Locks are computed from the definition HERE (own Map/Set code) - the implementation is only called, never copied.
 * What these tests do NOT see: how the web decides which cards are revealed (web/boardSeal.test.js), and the board-level
 * distribution across rooms (tools/board-fairness.mjs "last card owner" axis).
 *
 * Engine files carry no Korean in code (invariant #1): messages are English, explanation is in comments.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import { lastCardOwner } from './lastCard.js';
import { generateBoard } from './board.js';
import { PACK, synthRoom } from '../tools/board-selection-diff.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

/** Independent definition (NOT a copy of the engine): link sets per person from revealed pair cards. */
function byDefinition(cards) {
  const partners = new Map();
  for (const c of cards) {
    const ids = c && Array.isArray(c.subjectIds) ? c.subjectIds : [];
    if (ids.length !== 2 || ids[0] === ids[1]) continue;
    for (const [me, other] of [[ids[0], ids[1]], [ids[1], ids[0]]]) {
      if (!partners.has(me)) partners.set(me, new Set());
      partners.get(me).add(other);
    }
  }
  let max = 0;
  for (const s of partners.values()) max = Math.max(max, s.size);
  const top = [...partners.entries()].filter(([, s]) => s.size === max).map(([id]) => id);
  if (max <= 1) return { shown: false, ownerId: null, links: max, code: 'low' };
  if (top.length !== 1) return { shown: false, ownerId: null, links: max, code: 'tie' };
  return { shown: true, ownerId: top[0], links: max, code: 'ok' };
}

const pair = (a, b, kind = 'bestMatch') => ({ kind, subjectIds: [a, b] });
const solo = (a, kind = 'mvp') => ({ kind, subjectIds: [a] });

test('L1 hand cases: unique max shows, tie / max<=1 / empty do not (no tie-break)', () => {
  // a is with b and c (2 distinct partners) - unique max.
  assert.deepEqual(lastCardOwner([pair('a', 'b'), pair('a', 'c', 'whoPays')]),
    { shown: true, ownerId: 'a', links: 2, code: 'ok' });
  // a-b and c-d: everybody has 1 link -> max <= 1 -> not shown.
  assert.equal(lastCardOwner([pair('a', 'b'), pair('c', 'd', 'whoPays')]).shown, false);
  assert.equal(lastCardOwner([pair('a', 'b'), pair('c', 'd', 'whoPays')]).code, 'low');
  // a-b, a-c, b-c: everybody has 2 -> tie.
  const tie = lastCardOwner([pair('a', 'b'), pair('a', 'c', 'whoPays'), pair('b', 'c', 'seating')]);
  assert.equal(tie.shown, false);
  assert.equal(tie.ownerId, null);
  assert.equal(tie.code, 'tie');
  assert.equal(tie.links, 2);
  // Empty / missing input never throws and never shows.
  for (const bad of [[], undefined, null]) assert.equal(lastCardOwner(bad).shown, false);
});

test('L2 same partner twice counts once; single-subject and same-id cards are not pair cards', () => {
  // a-b on three different cards is still ONE distinct partner.
  const r = lastCardOwner([pair('a', 'b'), pair('a', 'b', 'seating'), pair('a', 'b', 'missionPair')]);
  assert.equal(r.shown, false);
  assert.equal(r.links, 1);
  // Single-subject cards add nothing: a has one partner (b); the solo cards of c must not give c a link.
  const r2 = lastCardOwner([pair('a', 'b'), solo('c'), solo('c', 'game'), solo('a', 'leader')]);
  assert.equal(r2.links, 1);
  assert.equal(r2.shown, false);
  // A malformed "pair" with the same id twice is not a link.
  assert.equal(lastCardOwner([pair('a', 'a'), pair('a', 'b')]).links, 1);
});

test('L3 sealed card exclusion: the revealed list decides - dropping one pair card can change the owner', () => {
  const all = [pair('a', 'b'), pair('a', 'c', 'whoPays'), pair('b', 'c', 'seating'), pair('b', 'd', 'villain')];
  // All open: b has a, c, d = 3 links, unique max.
  assert.deepEqual(lastCardOwner(all), byDefinition(all));
  assert.equal(lastCardOwner(all).ownerId, 'b');
  // Seal (do not reveal) b-d: a, b, c all have 2 -> tie -> no last card.
  const sealedBD = all.filter((c) => c.kind !== 'villain');
  assert.equal(lastCardOwner(sealedBD).shown, false);
  assert.equal(lastCardOwner(sealedBD).code, 'tie');
  // Seal b-c: a has b,c = 2 ; b has a,d = 2 -> tie as well.
  assert.equal(lastCardOwner(all.filter((c) => c.kind !== 'seating')).shown, false);
  // Seal a-b: b has c,d = 2 ; a has c = 1 ; c has a,b = 2 -> tie.
  assert.equal(lastCardOwner(all.filter((c) => c.kind !== 'bestMatch')).shown, false);
  // The function must not mutate the input.
  const snap = JSON.stringify(all);
  lastCardOwner(all);
  assert.equal(JSON.stringify(all), snap);
});

test('L4 result does not depend on card order or on subject order inside a card', () => {
  const cards = [pair('a', 'b'), pair('c', 'a', 'whoPays'), pair('d', 'a', 'villain'), pair('b', 'c', 'seating')];
  const want = lastCardOwner(cards);
  assert.equal(want.ownerId, 'a');
  assert.equal(want.links, 3);
  const rev = [...cards].reverse().map((c) => ({ ...c, subjectIds: [...c.subjectIds].reverse() }));
  assert.deepEqual(lastCardOwner(rev), want);
});

test('L5 ids that look like numbers or prototype keys are plain ids', () => {
  const r = lastCardOwner([pair('__proto__', 'constructor'), pair('__proto__', 'toString', 'whoPays')]);
  assert.equal(r.ownerId, '__proto__');
  assert.equal(r.links, 2);
});

test('L6 board field: generateBoard().lastCard equals the definition over 600 synthetic boards, with both outcomes occurring', () => {
  let shown = 0; let notShown = 0; let tied = 0; let low = 0;
  for (let i = 0; i < 300; i += 1) {
    for (const cf of [false, true]) {
      const room = synthRoom(i);
      const b = generateBoard(room, PACK, { closeFriends: cf });
      const want = byDefinition(b.cards);
      assert.deepEqual(b.lastCard, want, `room ${room.id} cf=${cf}`);
      if (want.shown) { shown += 1; assert.ok(b.pairScores && room.members.some((m) => m.id === want.ownerId), 'owner must be a member'); }
      else notShown += 1;
      if (want.code === 'tie') tied += 1;
      if (want.code === 'low') low += 1;
    }
  }
  // Control: a vacuous lock (everything shown, or nothing shown) would be a lock on zero.
  assert.ok(shown > 0 && notShown > 0, `degenerate sample: shown=${shown} notShown=${notShown}`);
  assert.equal(shown + notShown, 600);
  assert.equal(tied + low, notShown, 'every not-shown board has a reason code');
});

test('L7 board field is purely additive: selection fields hash is byte-identical to HEAD before this change', () => {
  // Hash of {roomId, seed, cards, pairScores, ranking, seatingPlan, skipped} over 300 rooms x closeFriends false/true,
  // taken from the engine at f09d355 (before lastCard existed). If card selection moves, this goes red.
  const lines = [];
  for (let i = 0; i < 300; i += 1) {
    for (const cf of [false, true]) {
      const b = generateBoard(synthRoom(i), PACK, { closeFriends: cf });
      const pick = { roomId: b.roomId, seed: b.seed, cards: b.cards, pairScores: b.pairScores, ranking: b.ranking, seatingPlan: b.seatingPlan, skipped: b.skipped };
      lines.push(createHash('sha256').update(JSON.stringify(pick)).digest('hex'));
    }
  }
  const sha = createHash('sha256').update(lines.join('\n')).digest('hex');
  assert.equal(sha, 'db4b664dad420b4d3154bda466280cdd4a55591b35f609ca5945062a3ed5327d');
});

test('L8 member input order does not change the board field', () => {
  for (let i = 0; i < 40; i += 1) {
    const room = synthRoom(i);
    const a = generateBoard(room, PACK, { closeFriends: true }).lastCard;
    const b = generateBoard({ ...room, members: [...room.members].reverse() }, PACK, { closeFriends: true }).lastCard;
    assert.ok(a && typeof a.code === 'string', 'field must exist (equal-undefined would be a vacuous pass)');
    assert.deepEqual(a, b, `room ${room.id}`);
  }
});

test('L9 purity: lastCard.js has no import, no rng, no clock, no DOM, and no Korean in code', () => {
  const src = readFileSync(join(HERE, 'lastCard.js'), 'utf8');
  // Strip comments with a small state machine (a regex would be fooled by "//" inside strings).
  let code = ''; let i = 0; let quote = '';
  while (i < src.length) {
    const ch = src[i]; const nx = src[i + 1];
    if (quote) { code += ch; if (ch === '\\') { code += nx; i += 2; continue; } if (ch === quote) quote = ''; i += 1; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; code += ch; i += 1; continue; }
    if (ch === '/' && nx === '/') { while (i < src.length && src[i] !== '\n') i += 1; continue; }
    if (ch === '/' && nx === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i += 1; i += 2; continue; }
    code += ch; i += 1;
  }
  assert.ok(code.length > 50, 'comment stripper swallowed the file (zero-match guard)');
  // Hangul check by code point (no Korean literal and no range escape in this file).
  const hangul = [...code].filter((c) => { const p = c.codePointAt(0); return (p >= 0xAC00 && p <= 0xD7A3) || (p >= 0x3131 && p <= 0x318E); });
  assert.equal(hangul.length, 0, 'Korean literal in engine code');
  // Forbidden tokens are assembled from parts so this test file itself stays clean for the engine edit-guard.
  const bad = [['import'], ['rng'], ['hash', 'Seed'], ['Math', '.random'], ['Date', '.now'], ['new ', 'Date'], ['docu', 'ment'], ['win', 'dow'], ['fe', 'tch'], ['local', 'Storage']];
  for (const parts of bad) {
    assert.equal(code.includes(parts.join('')), false, `${parts.join('')} found in lastCard.js`);
  }
});
