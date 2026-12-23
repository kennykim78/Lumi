// Guess-my-mind rules. Pure: questions arrive already drawn, so no random source is needed.
// Everyone is the main player once. state.answer is the main player's secret: screens must not show it
// before the first reveal.
export const PLAYERS = Object.freeze({ min: 2, max: 8 });
export const OPTIONS = 4;
const RIGHT = 1;    // a guesser who is right
const PARTNER = 2;  // the named partner who is right (instead of RIGHT)
const BET = 1;      // a bet on the partner that comes true
const CALL = 2;     // the main player calls who was right

/** partners: { seat: seat | null }, who the compatibility names. Ignored with two players. */
export function createGame({ players, questions, partners = {} }) {
  if (!Array.isArray(players) || players.length < PLAYERS.min || players.length > PLAYERS.max
    || new Set(players).size !== players.length) {
    throw new TypeError('players must be 2 to 8 different ids');
  }
  if (!Array.isArray(questions) || questions.length < players.length) throw new TypeError('one question for every player');
  const partnerOf = main => {
    const other = partners[main] ?? null;
    return players.length > 2 && other !== main && players.includes(other) ? other : null;
  };
  return fresh({
    players: [...players],
    turns: players.map((main, i) => ({ main, question: questions[i], partner: partnerOf(main) })),
    scores: Object.fromEntries(players.map(id => [id, 0])),
    log: [],
  });
}

function fresh(state) {
  return { ...state, answer: null, guesses: {}, bets: {}, rests: [], call: null, opened: 0 };
}

export const isOver = state => state.log.length >= state.turns.length;

export function currentTurn(state) {
  if (isOver(state)) return null;
  const number = state.log.length + 1;
  return { number, total: state.turns.length, ...state.turns[number - 1], last: number === state.turns.length };
}

const guessers = state => state.players.filter(id => id !== currentTurn(state).main);

/** The partner of this question, null once the partner rests: then there is no bet and no match reveal. */
const partnerIn = state => {
  const { partner } = currentTurn(state);
  return state.rests.includes(partner) ? null : partner;
};

/** Whether this guesser bets on the partner: never the partner, never the main player, never a resting one. */
export function canBet(state, player) {
  const turn = currentTurn(state);
  return !!turn && partnerIn(state) !== null && !state.rests.includes(player) && player !== turn.main && player !== turn.partner && state.players.includes(player);
}

const done = (state, id) => state.rests.includes(id) || Object.hasOwn(state.guesses, id) && (!canBet(state, id) || Object.hasOwn(state.bets, id));

/** 'hide' -> 'guess' -> 'counter' -> 'reveal', then the next turn or 'over'. */
export function phase(state) {
  if (isOver(state)) return 'over';
  if (state.answer === null) return 'hide';
  if (guessers(state).some(id => !done(state, id))) return 'guess';
  return state.call === null && !noCall(state) ? 'counter' : 'reveal';
}

/** Two players and the friend rested: there is nothing to call, and nobody gets a point. */
export const noCall = state => state.players.length === 2 && state.rests.length === 1;

export function waiting(state) {
  switch (phase(state)) {
    case 'hide':
    case 'counter': return [currentTurn(state).main];
    case 'guess': return guessers(state).filter(id => !done(state, id));
    default: return [];
  }
}

function need(state, name) {
  if (phase(state) !== name) throw new Error(`not the ${name} phase`);
}
const isOption = n => Number.isInteger(n) && n >= 0 && n < OPTIONS;

export function choose(state, option) {
  need(state, 'hide');
  if (!isOption(option)) throw new TypeError('no such option');
  return { ...state, answer: option };
}

export function guess(state, player, option) {
  need(state, 'guess');
  if (!guessers(state).includes(player)) throw new TypeError('not a guesser this turn');
  if (Object.hasOwn(state.guesses, player) || state.rests.includes(player)) throw new Error('this player has already answered');
  if (!isOption(option)) throw new TypeError('no such option');
  return { ...state, guesses: { ...state.guesses, [player]: option } };
}

/** A guesser rests for this question: no answer, no bet, no score. */
export function rest(state, player) {
  need(state, 'guess');
  if (!guessers(state).includes(player)) throw new TypeError('not a guesser this turn');
  if (done(state, player) || Object.hasOwn(state.guesses, player)) throw new Error('this player has already answered');
  return { ...state, rests: [...state.rests, player] };
}

/** right: the player says the partner will be right. */
export function bet(state, player, right) {
  need(state, 'guess');
  if (!canBet(state, player)) throw new TypeError('this player does not bet');
  if (!Object.hasOwn(state.guesses, player)) throw new Error('guess first');
  if (Object.hasOwn(state.bets, player)) throw new Error('this player has already bet');
  return { ...state, bets: { ...state.bets, [player]: right === true } };
}

/** Who the main player can call right: a rested guesser is left out, unless everyone rested. */
export function callable(state) {
  const all = guessers(state);
  const awake = all.filter(id => !state.rests.includes(id));
  return awake.length ? awake : all;
}

/** The main player's counter: a guesser who was right, or with two players whether the friend was right. */
export function pick(state, call) {
  need(state, 'counter');
  const two = state.players.length === 2;
  if (two ? typeof call !== 'boolean' : !callable(state).includes(call)) throw new TypeError('not a possible call');
  return { ...state, call };
}

/** The reveals of the current turn, in order. */
export const steps = state => (noCall(state) ? ['answer']
  : partnerIn(state) === null ? ['answer', 'counter'] : ['answer', 'match', 'counter']);

/** The reveals already open. */
export const shown = state => (isOver(state) ? [] : steps(state).slice(0, state.opened));

/** What the turn comes to, once the call is in. */
export function outcome(state) {
  need(state, 'reveal');
  const { main, question } = currentTurn(state);
  const partner = partnerIn(state);
  const { answer, guesses, bets, call } = state;
  const right = guessers(state).filter(id => guesses[id] === answer);
  const matched = partner === null ? null : right.includes(partner);
  const winners = partner === null ? [] : Object.keys(bets).map(key => state.players.find(id => String(id) === key))
    .filter(id => bets[id] === matched);
  const called = state.players.length === 2 ? call === (right.length === 1) : right.includes(call);
  const points = Object.fromEntries(state.players.map(id => [id, id === main
    ? (called ? CALL : 0)
    : (right.includes(id) ? (id === partner ? PARTNER : RIGHT) : 0) + (winners.includes(id) ? BET : 0)]));
  return { main, partner, question, answer, guesses: { ...guesses }, right, matched, winners, call, called, points };
}

/** Opens the next reveal. The last one scores the turn and moves it to the log. */
export function reveal(state) {
  need(state, 'reveal');
  if (state.opened + 1 < steps(state).length) return { ...state, opened: state.opened + 1 };
  const entry = outcome(state);
  return fresh({
    ...state,
    scores: Object.fromEntries(state.players.map(id => [id, state.scores[id] + entry.points[id]])),
    log: [...state.log, entry],
  });
}

/**
 * byPlayer[id], for the turn where id was the main player: entry, partner, today (the guesser of today's
 * pair, or null when nobody was right) and agree (today is the partner).
 * Among several who were right: the partner, else one whom the main player also guessed, else seat order.
 */
export function summary(state) {
  const { players, scores, log } = state;
  const top = Math.max(...players.map(id => scores[id]));
  const turnOf = main => log.find(entry => entry.main === main);
  const byPlayer = Object.fromEntries(players.map(main => {
    const entry = turnOf(main) ?? null;
    const partner = entry?.partner ?? null;
    const right = entry?.right ?? [];
    const today = right.includes(partner) ? partner
      : right.find(id => turnOf(id)?.right.includes(main)) ?? right[0] ?? null;
    return [main, { entry, partner, today, agree: partner !== null && today === partner }];
  }));
  return {
    scores: { ...scores },
    winners: players.filter(id => scores[id] === top),
    ranking: [...players].sort((a, b) => scores[b] - scores[a]),
    byPlayer,
  };
}
