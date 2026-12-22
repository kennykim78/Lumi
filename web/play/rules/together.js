// 같이 할 일 정하기 rules. Pure: the random source () => [0, 1) is passed in.
// Four cards of four kinds; each player wants one and vetoes one; the most vetoed card drops and two
// reach the final, where a player whose wanted card did not get there has two votes.

export const PLAYERS = Object.freeze({ min: 2, max: 8 });
/** kind -> buckets of content/ko/_play/together.json, in the order the cards are shown. */
export const KINDS = Object.freeze({
  do: Object.freeze(['now', 'eat', 'outside', 'inside', 'next-time', 'bet', 'share']),
  where: Object.freeze(['where']),
  how: Object.freeze(['how']),
  what: Object.freeze(['what']),
});
/** 'decided' lines that claim a vote count, a tie, a veto or a runner-up: not true every time. */
export const DECIDED_SKIP = Object.freeze([4, 5, 11, 15]);

function draw(random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return r;
}
const oneOf = (list, random) => list[Math.floor(draw(random) * list.length)];

/**
 * players: ids in seat order. bank: the buckets of the together pack.
 * pair: the two ids that fit best (they settle a tie), or null (a wheel does).
 */
export function createGame({ players, bank, pair = null }, random) {
  if (!Array.isArray(players) || players.length < PLAYERS.min || players.length > PLAYERS.max
    || new Set(players).size !== players.length) {
    throw new TypeError('players must be 2 to 8 different ids');
  }
  if (pair !== null && (pair.length !== 2 || pair[0] === pair[1] || !pair.every(id => players.includes(id)))) {
    throw new TypeError('pair must be two of the players, or null');
  }
  const cards = Object.entries(KINDS).map(([kind, buckets]) => {
    const all = buckets.flatMap(bucket => (bank?.[bucket]?.items ?? []).map(({ n, text }) => ({ kind, bucket, n, text })));
    if (!all.length) throw new TypeError(`no cards of the kind "${kind}"`);
    return oneOf(all, random);
  });
  const decided = (bank?.decided?.items ?? []).filter(item => !DECIDED_SKIP.includes(item.n));
  return {
    players: [...players],
    pair: pair ? [...pair] : null,
    cards,
    line: decided.length ? oneOf(decided, random).text : '',
    picks: {}, // id -> { want, veto }: card indexes
    dropped: null,
    finalists: null,
    doubles: [],
    finals: {}, // id -> card index, or null for either
    winner: null,
    by: null, // 'votes' | 'pair' | 'wheel'
  };
}

/** 'pick' -> 'final' -> ('tie' ->) 'done'. */
export function phase(state) {
  if (state.winner !== null) return 'done';
  if (state.finalists === null) return 'pick';
  return Object.keys(state.finals).length < state.players.length ? 'final' : 'tie';
}

/** Who still has to answer, in seat order; in a tie, the pair. */
export function waiting(state) {
  switch (phase(state)) {
    case 'pick': return state.players.filter(id => !Object.hasOwn(state.picks, id));
    case 'final': return state.players.filter(id => !Object.hasOwn(state.finals, id));
    case 'tie': return [...state.pair];
    default: return [];
  }
}

function need(state, name) {
  if (phase(state) !== name) throw new Error(`not the ${name} phase`);
}
function needWaiting(state, player) {
  if (!state.players.includes(player)) throw new TypeError('not a player');
  if (!waiting(state).includes(player)) throw new Error('this player has already answered');
}

export const count = (picks, key, card) => Object.values(picks).filter(pick => pick[key] === card).length;

function eliminate(state, random) {
  const luck = state.cards.map(() => draw(random));
  const all = state.cards.map((_, i) => i);
  const wants = i => count(state.picks, 'want', i), vetoes = i => count(state.picks, 'veto', i);
  const dropped = [...all].sort((a, b) => vetoes(b) - vetoes(a) || wants(a) - wants(b) || luck[a] - luck[b])[0];
  const finalists = all.filter(i => i !== dropped)
    .sort((a, b) => wants(b) - wants(a) || vetoes(a) - vetoes(b) || luck[a] - luck[b])
    .slice(0, 2).sort((a, b) => a - b);
  const doubles = state.players.filter(id => !finalists.includes(state.picks[id].want));
  return { ...state, dropped, finalists, doubles };
}

export function pick(state, player, { want, veto }, random) {
  need(state, 'pick');
  needWaiting(state, player);
  const valid = card => Number.isInteger(card) && card >= 0 && card < state.cards.length;
  if (!valid(want) || !valid(veto)) throw new TypeError('want and veto are card indexes');
  if (want === veto) throw new TypeError('want and veto cannot be the same card');
  const next = { ...state, picks: { ...state.picks, [player]: { want, veto } } };
  return Object.keys(next.picks).length < next.players.length ? next : eliminate(next, random);
}

export const weight = (state, id) => (state.doubles.includes(id) ? 2 : 1);

/** { [card]: votes } of the two finalists. */
export function votes(state) {
  return Object.fromEntries((state.finalists ?? []).map(card => [card,
    Object.entries(state.finals).filter(([, chosen]) => chosen === card)
      .reduce((sum, [id]) => sum + weight(state, state.players.find(p => String(p) === id)), 0)]));
}

/** card: one of the finalists, or null for "either is fine". */
export function choose(state, player, card, random) {
  need(state, 'final');
  needWaiting(state, player);
  if (card !== null && !state.finalists.includes(card)) throw new TypeError('not a finalist');
  const next = { ...state, finals: { ...state.finals, [player]: card } };
  if (Object.keys(next.finals).length < next.players.length) return next;
  const [a, b] = next.finalists, total = votes(next);
  if (total[a] !== total[b]) return { ...next, winner: total[a] > total[b] ? a : b, by: 'votes' };
  return next.pair ? next : { ...next, winner: oneOf(next.finalists, random), by: 'wheel' };
}

/** The best pair settles a tie. card: null when the two disagree, then the wheel decides. */
export function settle(state, card, random) {
  need(state, 'tie');
  if (card === null) return { ...state, winner: oneOf(state.finalists, random), by: 'wheel' };
  if (!state.finalists.includes(card)) throw new TypeError('not a finalist');
  return { ...state, winner: card, by: 'pair' };
}

/** turned: the double-vote players who chose the winner, when one vote each would not have won it. */
export function result(state) {
  need(state, 'done');
  const winner = state.winner, loser = state.finalists.find(card => card !== winner);
  const single = card => Object.values(state.finals).filter(chosen => chosen === card).length;
  const flipped = state.by === 'votes' && single(winner) <= single(loser);
  const turned = flipped ? state.doubles.filter(id => state.finals[id] === winner) : [];
  return { winner, loser, votes: votes(state), by: state.by, turned };
}

/**
 * The roles of the group, from the roles the shared ending already gives. Nothing is scored here.
 * seats: ids in seat order; roleOf(id) -> 'mvp' | 'leader' | 'moodMaker' | ... | null.
 */
export function pickRoles(seats, roleOf = () => null) {
  const guide = seats.find(id => roleOf(id) === 'leader') ?? seats.find(id => roleOf(id) === 'mvp') ?? seats[0];
  const others = seats.filter(id => id !== guide);
  const mood = others.find(id => roleOf(id) === 'moodMaker') ?? others[0];
  return { guide, mood };
}
