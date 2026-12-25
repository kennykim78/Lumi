// Balloon rules, frames 135-142. Pure: random () => [0, 1) is passed in; there is no clock, whoever holds the
// state calls expire() when a time limit is over. State holds every rider's hidden choice: phones get publicView().
// Amounts and odds are first guesses (mock notes, "Not settled"). Only the crow is drawn as a danger.

export const BALLOONS = 3;
export const CROW_ODDS = 0.25;
export const STARS = [3, 10];

function draw(random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return r;
}

const zero = ids => Object.fromEntries(ids.map(id => [id, 0]));
const pairKey = (a, b) => `${a}|${b}`;

/** The next event for those still on board. A second crow pops the balloon. */
function step(state, random) {
  const together = { ...state.together };
  state.riders.forEach((a, i) => state.riders.slice(i + 1).forEach(b => {
    together[pairKey(a, b)] = (together[pairKey(a, b)] ?? 0) + 1;
  }));
  const crow = draw(random) < CROW_ODDS;
  const [low, high] = STARS;
  const n = low + Math.floor(draw(random) * (high - low + 1));
  const next = { ...state, together, turn: state.turn + 1, phase: 'choose', choices: {}, off: [], gained: zero(state.players) };
  if (!crow) {
    const share = Math.floor(n / state.riders.length);
    const carried = { ...state.carried }, gained = zero(state.players);
    for (const id of state.riders) { carried[id] += share; gained[id] = share; }
    return { ...next, event: { kind: 'stars', n }, carried, gained, left: state.left + n - share * state.riders.length };
  }
  if (state.crows === 0) return { ...next, event: { kind: 'crow' }, crows: 1 };
  const lost = zero(state.players), carried = { ...state.carried };
  for (const id of state.riders) { lost[id] = carried[id]; carried[id] = 0; }
  return { ...next, event: { kind: 'crow' }, crows: 2, phase: 'pop', carried, lost,
    fallen: [...state.riders], riders: [], answered: [], saves: [] };
}

/** This balloon is done: a new one, or the end after the third. */
function takeOff(ended, random) {
  const state = { ...ended, history: [...ended.history,
    { balloon: ended.balloon, bank: { ...ended.bank }, last: ended.fallen.length ? [] : ended.off }] };
  if (state.balloon >= BALLOONS) return { ...state, phase: 'over', riders: [] };
  return step({ ...state, balloon: state.balloon + 1, turn: 0, riders: [...state.players], crows: 0, left: 0,
    carried: zero(state.players), lost: zero(state.players), fallen: [], saves: [], answered: [] }, random);
}

export function createGame({ players }, random) {
  if (!Array.isArray(players) || new Set(players).size !== players.length) throw new TypeError('players must be different ids');
  if (players.length < 2 || players.length > 8) throw new TypeError('balloon needs 2 to 8 players');
  return step({
    players: [...players], balloon: 1, turn: 0, riders: [...players], crows: 0, left: 0,
    carried: zero(players), bank: zero(players), lost: zero(players), tickets: Object.fromEntries(players.map(id => [id, 1])),
    fallen: [], saves: [], allSaves: [], answered: [], together: {}, history: [],
  }, random);
}

/** Everybody has chosen: those who get off keep their stars and share what stayed on board. */
function resolve(state, random) {
  const off = state.riders.filter(id => state.choices[id] !== 'go');
  if (!off.length) return step(state, random);
  const share = Math.floor(state.left / off.length);
  const bank = { ...state.bank }, carried = { ...state.carried }, gained = zero(state.players);
  const took = carried[off[0]]; // all riders carry the same number
  for (const id of off) {
    bank[id] += carried[id] + share;
    carried[id] = 0;
    gained[id] = share;
  }
  return { ...state, phase: 'moved', off, took, bank, carried, gained, left: state.left - share * off.length,
    riders: state.riders.filter(id => !off.includes(id)) };
}

/** 'go' or 'off', once per rider and step. */
export function choose(state, id, choice, random) {
  if (state.phase !== 'choose' || !state.riders.includes(id) || id in state.choices) throw new TypeError(`${id} has no choice now`);
  if (choice !== 'go' && choice !== 'off') throw new TypeError(`no such choice: ${choice}`);
  const next = { ...state, choices: { ...state.choices, [id]: choice } };
  return next.riders.every(rider => rider in next.choices) ? resolve(next, random) : next;
}

const targets = (state, id) => (state.fallen ?? []).filter(who => who !== id && !state.saves.some(s => s.who === who));

/** A ticket holder who has not answered yet and has somebody left to save. */
export function canSave(state, id) {
  return state.phase === 'pop' && state.tickets[id] > 0 && !state.answered.includes(id) && targets(state, id).length > 0;
}

export const saveTargets = (state, id) => (canSave(state, id) ? targets(state, id) : []);

function close(state, random) {
  return state.saves.length ? { ...state, phase: 'saved' } : takeOff(state, random);
}

/** who = a fallen rider, or null to keep the ticket. A second ticket for the same person is not used up. */
export function save(state, id, who, random) {
  if (!canSave(state, id)) throw new TypeError(`${id} cannot save now`);
  let next;
  if (who === null) next = { ...state, answered: [...state.answered, id] };
  else {
    if (who === id || !state.fallen.includes(who)) throw new TypeError(`${id} cannot save ${who}`);
    if (state.saves.some(s => s.who === who)) return state;
    const kept = Math.ceil(state.lost[who] / 2);
    const bank = { ...state.bank };
    bank[who] += kept;
    bank[id] += 1;
    const gained = state.saves.length ? { ...state.gained } : zero(state.players);
    gained[who] += kept;
    gained[id] += 1;
    next = { ...state, bank, gained, saves: [...state.saves, { by: id, who }], allSaves: [...state.allSaves, { by: id, who }],
      tickets: { ...state.tickets, [id]: state.tickets[id] - 1 }, answered: [...state.answered, id] };
  }
  return next.players.some(player => canSave(next, player)) ? next : close(next, random);
}

/** The time limit is over: no choice counts as getting off, no answer keeps the ticket. */
export function expire(state, random) {
  if (state.phase === 'choose') return resolve(state, random);
  return state.phase === 'pop' ? close(state, random) : state;
}

/** Leaves the page that tells what happened (137, 138 when nobody can save, 140). */
export function next(state, random) {
  if (state.phase === 'pop') return state.players.some(id => canSave(state, id)) ? state : takeOff(state, random);
  if (state.phase !== 'moved' && state.phase !== 'saved') return state;
  return state.riders.length ? step(state, random) : takeOff(state, random);
}

/** What one phone may know: no choices of the others. */
export function publicView(state, me) {
  const { choices, together, tickets, answered, ...open } = state;
  return { ...open, me, mine: choices?.[me] ?? null, tickets: tickets[me] ?? 0, targets: saveTargets(state, me),
    waiting: state.players.some(id => canSave(state, id)) }; // somebody may still use a ticket
}

export function summary(state) {
  const best = Math.max(...state.players.map(id => state.bank[id]));
  const winners = state.players.filter(id => state.bank[id] === best);
  const pairs = state.players.flatMap((a, i) => state.players.slice(i + 1).map(b => ({ pair: [a, b], n: state.together[pairKey(a, b)] ?? 0 })));
  const longest = pairs.reduce((top, row) => (row.n > top.n ? row : top));
  const partner = Object.fromEntries(state.players.map(id => {
    const mine = pairs.filter(row => row.pair.includes(id)).reduce((top, row) => (row.n > top.n ? row : top));
    return [id, { other: mine.pair.find(other => other !== id), n: mine.n }];
  }));
  /* Came from behind: not ahead of everybody when the last balloon started. */
  const before = state.history.find(row => row.balloon === BALLOONS - 1)?.bank;
  const comeback = !!before && winners.length === 1 && state.players.some(id => id !== winners[0] && before[id] >= before[winners[0]]);
  return { winners, bank: state.bank, longest, partner, saves: state.allSaves, comeback };
}
