// 마음 눈금 rules. Pure: the random source () => [0, 1) is passed in.
// state.target is the main player's secret pin: screens must not show it before reveal().
export const STEPS = 10; // pins sit on steps 0..STEPS
export const PLAYERS = Object.freeze({ min: 2, max: 8 });
const POINTS = Object.freeze([3, 2, 1]); // by distance from the main pin
const NEAR = 2; // base points from which a guess counts for the main player

function draw(random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return r;
}

function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(draw(random) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const isStep = (n) => Number.isInteger(n) && n >= 0 && n <= STEPS;

/** Two or three players are the main player twice. */
export const turnCount = (players) => (players <= 3 ? players * 2 : players);

/** players: ids in seat order. scales: { kind: [scale ids] }. */
export function createGame({ players, scales }, random) {
  if (!Array.isArray(players) || players.length < PLAYERS.min || players.length > PLAYERS.max
    || new Set(players).size !== players.length) {
    throw new TypeError('players must be 2 to 8 different ids');
  }
  const mains = Array.from({ length: turnCount(players.length) }, (_, i) => players[i % players.length]);
  const kinds = shuffle(Object.keys(scales ?? {}).filter((k) => scales[k].length > 0), random);
  const decks = Object.fromEntries(kinds.map((k) => [k, shuffle(scales[k], random)]));
  let previous;
  const turns = mains.map((main, i) => {
    // Rotate through the kinds, skipping used-up ones; repeat the last kind only when no other has scales.
    const left = kinds.map((_, k) => kinds[(i + k) % kinds.length]).filter((k) => decks[k].length);
    const kind = left.find((k) => k !== previous) ?? left[0];
    previous = kind;
    const id = decks[kind]?.pop();
    if (id === undefined) throw new TypeError('not enough scales for every turn');
    return { main, scale: { kind, id } };
  });
  return {
    players: [...players],
    turns,
    scores: Object.fromEntries(players.map((id) => [id, 0])),
    target: null,
    pins: {},
    hint: null,
    done: [], // guessers who have chosen to move or to hold
    held: [],
    log: [],
  };
}

export function isOver(state) {
  return state.log.length >= state.turns.length;
}

export function currentTurn(state) {
  if (isOver(state)) return null;
  const number = state.log.length + 1;
  return { number, total: state.turns.length, ...state.turns[number - 1], last: number === state.turns.length };
}

const guessers = (state) => state.players.filter((id) => id !== currentTurn(state).main);

/** 'hide' -> 'guess' -> 'hint' -> 'move' -> 'reveal', then the next turn or 'over'. */
export function phase(state) {
  if (isOver(state)) return 'over';
  if (state.target === null) return 'hide';
  if (guessers(state).some((id) => !Object.hasOwn(state.pins, id))) return 'guess';
  if (state.hint === null) return 'hint';
  return guessers(state).some((id) => !state.done.includes(id)) ? 'move' : 'reveal';
}

export function waiting(state) {
  switch (phase(state)) {
    case 'hide':
    case 'hint': return [currentTurn(state).main];
    case 'guess': return guessers(state).filter((id) => !Object.hasOwn(state.pins, id));
    case 'move': return guessers(state).filter((id) => !state.done.includes(id));
    default: return [];
  }
}

function need(state, name) {
  if (phase(state) !== name) throw new Error(`not the ${name} phase`);
}

function needWaiting(state, player) {
  if (!guessers(state).includes(player)) throw new TypeError('not a guesser this turn');
  if (!waiting(state).includes(player)) throw new Error('this player has already answered');
}

export function setTarget(state, step) {
  need(state, 'hide');
  if (!isStep(step)) throw new TypeError(`a pin is a step from 0 to ${STEPS}`);
  return { ...state, target: step };
}

export function guess(state, player, step) {
  need(state, 'guess');
  needWaiting(state, player);
  if (!isStep(step)) throw new TypeError(`a pin is a step from 0 to ${STEPS}`);
  return { ...state, pins: { ...state.pins, [player]: step } };
}

/** The exact average of the guessers' pins (not rounded). Fixed once the hint is given. */
export function average(state) {
  const at = phase(state);
  if (at !== 'hint' && at !== 'move' && at !== 'reveal') throw new Error('not every guess is in');
  if (state.hint !== null) return state.average;
  const ids = guessers(state);
  return ids.reduce((sum, id) => sum + state.pins[id], 0) / ids.length;
}

/** 'left' | 'right' | 'middle': where the main pin is, seen from the average. */
export function giveHint(state) {
  need(state, 'hint');
  const middle = average(state);
  const hint = state.target < middle ? 'left' : state.target > middle ? 'right' : 'middle';
  return { ...state, hint, average: middle };
}

export function stay(state, player) {
  need(state, 'move');
  needWaiting(state, player);
  return { ...state, done: [...state.done, player], held: [...state.held, player] };
}

export function move(state, player, step) {
  need(state, 'move');
  needWaiting(state, player);
  const from = state.pins[player];
  const allowed = isStep(step)
    && ((state.hint === 'left' && step < from) || (state.hint === 'right' && step > from));
  if (!allowed) throw new TypeError('a pin moves only the hinted way');
  return { ...state, pins: { ...state.pins, [player]: step }, done: [...state.done, player] };
}

/** Scores the turn. Holding doubles a guess, the last turn doubles everything. */
export function reveal(state) {
  need(state, 'reveal');
  const { main, scale, last } = currentTurn(state);
  const { target, pins, hint, held } = state;
  const ids = guessers(state);
  const times = last ? 2 : 1;
  const distance = (id) => Math.abs(pins[id] - target);
  const base = (id) => POINTS[distance(id)] ?? 0;
  const points = Object.fromEntries(state.players.map((id) => [id, id === main
    ? ids.filter((other) => base(other) >= NEAR).length * times
    : base(id) * (held.includes(id) ? 2 : 1) * times]));
  const far = Math.max(...ids.map(distance));
  const entry = {
    main, scale, target, pins: { ...pins }, hint, average: state.average, held: [...held], points,
    farthest: far === 0 ? [] : ids.filter((id) => distance(id) === far),
  };
  return {
    ...state,
    scores: Object.fromEntries(state.players.map((id) => [id, state.scores[id] + points[id]])),
    target: null,
    pins: {},
    hint: null,
    done: [],
    held: [],
    log: [...state.log, entry],
  };
}

/**
 * winners: every id with the top score. ranking: by score, ties in seat order.
 * byPlayer[id]: who was closest to (best) and farthest from (worst) that player's own pins,
 * by total distance over their turns; every tied id.
 */
export function summary(state) {
  const { players, scores, log } = state;
  const top = Math.max(...players.map((id) => scores[id]));
  const byPlayer = Object.fromEntries(players.map((main) => {
    const own = log.filter((entry) => entry.main === main);
    if (own.length === 0) return [main, { best: [], worst: [] }];
    const others = players.filter((id) => id !== main);
    const off = Object.fromEntries(others.map((id) => (
      [id, own.reduce((sum, e) => sum + Math.abs(e.pins[id] - e.target), 0)])));
    const pick = (value) => others.filter((id) => off[id] === value);
    return [main, { best: pick(Math.min(...Object.values(off))), worst: pick(Math.max(...Object.values(off))) }];
  }));
  return {
    scores: { ...scores },
    winners: players.filter((id) => scores[id] === top),
    ranking: [...players].sort((a, b) => scores[b] - scores[a]),
    byPlayer,
  };
}
