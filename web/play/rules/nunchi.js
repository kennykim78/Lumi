// 눈치 한 장 rules. Pure: the random source () => [0, 1) is passed in.
// Who has sealed which card is in state.sealed: screens must not show it before reveal().
export const CARDS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
export const ROUNDS = Object.freeze({ one: 6, each: 7 });
export const MAX_PLAYERS = Object.freeze({ one: 8, each: 8 });
export const PRIZE_VALUES = Object.freeze([1, 8]);

const isChance = (n) => typeof n === 'number' && n >= 0 && n <= 1;

function draw(random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return r;
}

function drawRound(mix, random) {
  const r = draw(random);
  const rule = r < mix.reverse ? 'reverse' : r < mix.reverse + mix.double ? 'double' : 'normal';
  const [min, max] = PRIZE_VALUES;
  const prize = () => ({
    kind: draw(random) < mix.cloud ? 'cloud' : 'star',
    value: min + Math.floor(draw(random) * (max - min + 1)),
  });
  return { rule, prizes: rule === 'double' ? [prize(), prize()] : [prize()] };
}

/**
 * players: ids in seat order. phones: 'one' | 'each'.
 * mix: { cloud, reverse, double }: chance of a dark cloud per prize, and of each changed rule per round.
 */
export function createGame({ players, phones, mix }, random) {
  if (!Object.hasOwn(ROUNDS, phones)) throw new TypeError("phones must be 'one' or 'each'");
  if (!Array.isArray(players) || players.length < 2 || players.length > MAX_PLAYERS[phones]
    || new Set(players).size !== players.length) {
    throw new TypeError(`players must be 2 to ${MAX_PLAYERS[phones]} different ids`);
  }
  if (![mix?.cloud, mix?.reverse, mix?.double].every(isChance) || mix.reverse + mix.double > 1) {
    throw new TypeError('mix must hold chances: cloud, reverse, double');
  }
  return {
    players: [...players],
    rounds: Array.from({ length: ROUNDS[phones] }, () => drawRound(mix, random)),
    hands: Object.fromEntries(players.map((id) => [id, [...CARDS]])),
    scores: Object.fromEntries(players.map((id) => [id, 0])),
    sealed: {},
    pot: [], // prizes carried over; after the last round they belong to nobody
    log: [],
  };
}

export function isOver(state) {
  return state.log.length >= state.rounds.length;
}

/** The round being played, with the carried prizes first; null after the last one. */
export function currentRound(state) {
  if (isOver(state)) return null;
  const { rule, prizes } = state.rounds[state.log.length];
  return {
    number: state.log.length + 1, total: state.rounds.length,
    rule, prizes: [...state.pot, ...prizes],
  };
}

export function waiting(state) {
  return isOver(state) ? [] : state.players.filter((id) => !Object.hasOwn(state.sealed, id));
}

export function play(state, player, card) {
  if (isOver(state)) throw new Error('the game is over');
  if (!state.players.includes(player)) throw new TypeError('not a player');
  if (Object.hasOwn(state.sealed, player)) throw new Error('this player has already played');
  if (!state.hands[player].includes(card)) throw new TypeError('card is not in the hand');
  return { ...state, sealed: { ...state.sealed, [player]: card } };
}

/**
 * Turns all cards. Equal cards are out. Of the cards left, the highest takes the stars and the
 * lowest takes the dark clouds; in a reverse round the lowest takes both. With no card left
 * everything on the table moves on.
 */
export function reveal(state) {
  if (isOver(state) || waiting(state).length > 0) throw new Error('not every player has played');
  const { players, sealed: cards } = state;
  const { rule, prizes } = currentRound(state);
  const clashed = players.filter((id) => players.some((other) => other !== id && cards[other] === cards[id]));
  const left = players.filter((id) => !clashed.includes(id)).sort((a, b) => cards[a] - cards[b]);
  const lowest = left[0] ?? null;
  const highest = left.at(-1) ?? null;
  const total = (kind) => prizes.reduce((sum, p) => sum + (p.kind === kind ? p.value : 0), 0);
  const stars = total('star');
  const clouds = total('cloud');
  const starsTo = stars ? (rule === 'reverse' ? lowest : highest) : null;
  const cloudTo = clouds ? lowest : null;
  const scores = { ...state.scores };
  const delta = {};
  for (const id of players) {
    const change = (id === starsTo ? stars : 0) - (id === cloudTo ? clouds : 0);
    if (change === 0) continue;
    scores[id] = Math.max(0, scores[id] + change);
    delta[id] = scores[id] - state.scores[id];
  }
  return {
    ...state,
    scores,
    sealed: {},
    pot: left.length === 0 ? prizes : [],
    hands: Object.fromEntries(players.map((id) => [id, state.hands[id].filter((c) => c !== cards[id])])),
    log: [...state.log, { rule, prizes, cards: { ...cards }, clashed, starsTo, cloudTo, delta }],
  };
}

/**
 * winners: every id with the top score. ranking: by score, ties in seat order.
 * pairs: rounds in which the two played the same number, most first. best: the player's
 * rounds with the most stars taken (every tied one; empty without any).
 */
export function summary(state) {
  const { players, scores, log } = state;
  const top = Math.max(...players.map((id) => scores[id]));
  const pairs = players
    .flatMap((a, i) => players.slice(i + 1).map((b) => (
      { a, b, count: log.filter((entry) => entry.cards[a] === entry.cards[b]).length })))
    .filter((pair) => pair.count > 0)
    .sort((x, y) => y.count - x.count);
  const byPlayer = Object.fromEntries(players.map((id) => {
    const took = log.flatMap((entry, i) => (entry.starsTo === id
      ? [{
        round: i + 1,
        card: entry.cards[id],
        stars: entry.prizes.reduce((sum, p) => sum + (p.kind === 'star' ? p.value : 0), 0),
      }]
      : []));
    const most = Math.max(0, ...took.map((t) => t.stars));
    return [id, { cards: log.map((entry) => entry.cards[id]), best: took.filter((t) => t.stars === most) }];
  }));
  return {
    scores: { ...scores },
    winners: players.filter((id) => scores[id] === top),
    ranking: [...players].sort((a, b) => scores[b] - scores[a]),
    pairs,
    topPairs: pairs.filter((pair) => pair.count === pairs[0].count),
    byPlayer,
  };
}
