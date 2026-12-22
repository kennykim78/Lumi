// 우리 모두 이상형: battles, name reveals, ranking and the gathered page (frames 76-87), on top of
// ideal-type.js. Pure: the random source () => [0, 1) is passed in. Returns ids, chips and lines only.
// Secrecy: nothing here gives a screen a card's owner before that chooser opens the winner (frame 80).

import { choose, faces, ideal, mutual, ownOrder, phase, ranking } from './ideal-type.js';

const PRIVATE = Object.freeze(['flaw', 'close']); // never shown about another person after the battles

/** The two cards without their owners, or null when this player has no pick left. */
export function battleView(state, player) {
  const pair = faces(state, player);
  if (!pair) return null;
  return { step: pair.step, of: pair.of, last: pair.step === pair.of, cards: pair.cards.map(({ rows }) => ({ rows })) };
}

/** side: 0 or 1, the card tapped in battleView. */
export function pick(state, player, side) {
  const pair = faces(state, player);
  if (!pair) throw new Error('no pick is waiting');
  if (side !== 0 && side !== 1) throw new TypeError('side must be 0 or 1');
  return choose(state, player, pair.cards[side].id);
}

const opened = (state, player) => Boolean(state.opened?.[player]);
const published = (state, player) => Boolean(state.published?.[player]);

function needOpened(state, player) {
  if (!opened(state, player)) throw new Error('the name is not open yet');
}

/** Frame 79 -> 80: the chooser's press-and-hold. */
export function openName(state, player) {
  if (ideal(state, player) === null) throw new Error('this player has not finished');
  return { ...state, opened: { ...state.opened, [player]: true } };
}

export function winner(state, player) {
  needOpened(state, player);
  return ideal(state, player);
}

/** Frame 80 "tell everyone"; keeping it private is simply not calling this. */
export function publish(state, player) {
  needOpened(state, player);
  return { ...state, published: { ...state.published, [player]: true } };
}

/** Frame 81, for this player's screen only. */
export function myOrder(state, player) {
  needOpened(state, player);
  return ownOrder(state, player);
}

/** Frame 82: pairs who chose each other AND both told everyone. */
export function mutualPairs(state) {
  return state.players.flatMap((a, i) => state.players.slice(i + 1)
    .filter(b => published(state, a) && published(state, b) && mutual(state, a, b))
    .map(b => [a, b]));
}

function draw(count, random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return Math.floor(r * count);
}

/**
 * Frames 83-85: the ranking with a title line and one tease chip per person, dealt once per game.
 * bank: the pack buckets with rank-first, rank-middle and rank-last.
 */
export function dealRanking(state, bank, random) {
  if (phase(state) !== 'done' || !state.players.every(id => opened(state, id))) {
    throw new Error('not every name is open yet');
  }
  const rows = ranking(state);
  const bottom = rows.at(-1).rank;
  const counts = rows.some(row => 'votes' in row);
  const left = {};
  return rows.map(row => {
    const bucket = row.rank === 1 ? 'rank-first'
      : row.votes === 0 || row.rank === bottom ? 'rank-last' : 'rank-middle';
    // A line that names a number of votes would give the hidden count away.
    left[bucket] ??= (bank?.[bucket]?.items ?? []).filter(item => counts || !item.text.includes('표'));
    if (!left[bucket].length) throw new TypeError(`too few lines: ${bucket}`);
    const [line] = left[bucket].splice(draw(left[bucket].length, random), 1);
    const chips = state.categories.filter(name => !PRIVATE.includes(name))
      .flatMap(name => (state.cards[row.id][name] ?? []).map(chip => ({ category: name, chip })));
    return { ...row, title: { bucket, n: line.n, text: line.text }, tease: chips[draw(chips.length, random)] };
  });
}

/** Rows open from the bottom one at a time; a closed row carries its rank only. */
export function revealRanking(rows, count) {
  if (!Number.isInteger(count) || count < 0) throw new TypeError('count must be 0 or more');
  return rows.map((row, i) => (i >= rows.length - count ? { ...row, open: true } : { rank: row.rank, open: false }));
}

/**
 * Frame 87 for one player: their ideal, whether it is mutual (both told), the ideal's charm chips
 * (no weak point, no close item) and the group ranking. The own order is never part of it.
 */
export function gathered(state, player, rows) {
  const id = winner(state, player);
  return {
    player,
    ideal: id,
    mutual: mutualPairs(state).some(pair => pair.includes(player) && pair.includes(id)),
    charms: state.categories.filter(name => !PRIVATE.includes(name))
      .flatMap(category => (state.cards[id][category] ?? []).map(chip => ({ category, chip }))),
    ranking: rows,
  };
}
