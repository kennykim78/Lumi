/* What the shared ending of the group games says about each player (job A6). Pure: no DOM, no clock, no text.
 * Nothing new is scored: pairs come from the board ranking, roles from the board cards, the day line from
 * generateDaily. Game taps are never an input. The engine needs a birthday, so a player without one is left out. */
import { computeBoard } from '../boardView.js';
import { elementOf, elementDirection, relation } from '../../engine/element.js';
import { generateDaily } from '../../engine/fortune.js';
import { toBand } from '../../engine/score.js';

const BIRTH = /^\d{4}-\d{2}-\d{2}$/;
/** First match wins when a player holds several board cards. */
const ROLES = ['mvp', 'leader', 'moodMaker', 'breaker'];
/** The distance card needs this many players, and two partners so it is not also the best fit. */
export const DISTANCE_MIN = 4;

const kindOf = (from, to) => {
  const { key } = elementDirection(from, to);
  if (key === 'aFeedsB' || key === 'bFeedsA') return 'feed';
  return key === 'same' || key === 'neutral' ? key : 'control';
};

/** The same seen from `from`: who gives when one element feeds the other. */
const seenFrom = (from, to) => {
  const { key } = elementDirection(from, to);
  return key === 'bFeedsA' ? 'toMe' : key === 'aFeedsB' ? 'fromMe' : kindOf(from, to);
};

/** The first sentence of the day line: the card has room for one. */
const firstSentence = text => /^[^.!?]*[.!?]?/.exec(text.trim())[0].replace(/\.$/, '');

/**
 * @param {object} options
 * @param {{ id: string }} options.room the board seed is the room's
 * @param {{ id: string, name: string, birth?: string, birthHour?: number }[]} options.players in seat order
 * @param {string} options.date 'YYYY-MM-DD'
 * @param {{ board: object, fortune: object }} options.packs engine pack and fortune pack of the language
 * @param {number[]|null} [options.order] who sits where, as player indexes; without it the list order
 * @returns {{ pair: boolean, people: object[], duo: object|null, ties: (string|null)[][], relations: (string|null)[][], wellMatched: boolean }} seats are indexes into `players`
 */
export function buildEnding({ room, players, date, packs, order = null }) {
  const ready = players.map(p => BIRTH.test(p.birth ?? ''));
  const members = players.filter((_, i) => ready[i])
    .map(p => ({ id: p.id, nickname: p.name, birth: p.birth, ...(p.birthHour != null ? { birthHour: p.birthHour } : {}) }));
  const board = members.length > 1 ? computeBoard({ id: room.id, members }, packs.board) : null;
  const seatOf = id => players.findIndex(p => p.id === id);
  const elements = players.map((p, i) => (ready[i] ? elementOf(p.birth) : null));
  const pair = players.length === 2;

  const people = players.map((player, seat) => {
    const person = { id: player.id, name: player.name, seat, ready: ready[seat], role: null, best: null, neighbour: null, distance: null, fortune: null };
    if (!ready[seat]) return person;
    const card = ROLES.map(kind => board?.cards.find(c => c.kind === kind && c.subjectIds.includes(player.id))).find(Boolean);
    person.role = card?.kind ?? elements[seat];

    // Ranking is already highest first.
    const partners = (board?.ranking ?? [])
      .filter(r => r.aId === player.id || r.bId === player.id)
      .map(r => seatOf(r.aId === player.id ? r.bId : r.aId));
    if (partners.length) {
      const best = partners[0];
      person.best = { seat: best, kind: seenFrom(elements[seat], elements[best]) };
    }
    if (players.length >= DISTANCE_MIN && partners.length >= 2) person.distance = { seat: partners.at(-1) };

    const next = order ? order[(order.indexOf(seat) + 1) % order.length] : (seat + 1) % players.length;
    if (next !== seat && ready[next]) person.neighbour = { seat: next, relation: relation(elements[seat], elements[next]) };

    const day = generateDaily({ id: player.id, birth: player.birth, mode: 'general' }, date, packs.fortune);
    person.fortune = {
      line: firstSentence(day.fragments.overall),
      action: day.action.text,
      color: day.lucky?.colors[0] ?? null,
      number: day.lucky?.numbers[0] ?? null,
    };
    return person;
  });

  let duo = null;
  if (pair && ready[0] && ready[1]) {
    // `from` is the one who gives when one element feeds the other.
    const swap = elementDirection(elements[0], elements[1]).key === 'bFeedsA';
    duo = {
      from: swap ? 1 : 0,
      to: swap ? 0 : 1,
      kind: kindOf(elements[0], elements[1]),
      relation: relation(elements[0], elements[1]),
    };
  }
  // ties[a][b]: what b is to a, for games that name a pair of their own (frames 86 and 130).
  const ties = players.map((_, a) => players.map((__, b) => (a !== b && ready[a] && ready[b] ? seenFrom(elements[a], elements[b]) : null)));
  // relations[a][b]: how the two stand, for someone a game names who may not sit next to a (frame 118).
  const relations = players.map((_, a) => players.map((__, b) => (a !== b && ready[a] && ready[b] ? relation(elements[a], elements[b]) : null)));
  // Kenny 12/24 10:35: a group gets along when half or more of its pairs are in the good band.
  const scores = board?.ranking ?? [];
  // All pairs of players count: one without both birthdays is not a good pair.
  const pairs = players.length * (players.length - 1) / 2;
  const wellMatched = pairs > 0 && scores.filter(r => toBand(r.score) === 'good').length * 2 >= pairs;
  return { pair, people, duo, ties, relations, wellMatched };
}
