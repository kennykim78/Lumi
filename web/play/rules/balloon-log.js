// Balloon, played on several phones: the shared log replayed through rules/balloon.js. Pure: the server holds
// the moves and the random numbers, each phone computes the game. Player ids are seat indexes.
import { createGame, choose, save, next, expire, canSave } from './balloon.js';

/** Sent with a new game; a phone with other rules does not join it. */
export const RULES = 1;
/** Random numbers in the log are integers in [0, DRAW_SCALE). */
export const DRAW_SCALE = 1e9;
export const ROUND_SECS = 60;
export const SHORT_SECS = 10;
const MISSES = 2;

function randomFrom(draws) {
  let at = 0;
  return () => {
    if (!Array.isArray(draws) || at >= draws.length) throw new Error('balloon log: no random number left');
    return draws[at++] / DRAW_SCALE;
  };
}

/** Whom the next round waits for, or null when the game is over. */
function awaited(state) {
  if (state.phase === 'over') return null;
  if (state.phase === 'choose') return { wait: [...state.riders], need: state.riders.length };
  const savers = state.phase === 'pop' ? state.players.filter(id => canSave(state, id)) : [];
  if (savers.length) return { wait: savers, need: savers.length };
  return { wait: [...state.players], need: 1 }; // a page turn: any one phone
}

/** One move as the rules take it; a move they do not take counts as no answer. */
function apply(state, seat, value, random) {
  if (state.phase === 'choose') {
    if (!state.riders.includes(seat) || seat in state.choices || (value !== 'go' && value !== 'off')) return state;
    return choose(state, seat, value, random);
  }
  if (!canSave(state, seat)) return state;
  if (value === 'keep') return save(state, seat, null, random);
  const who = state.fallen.find(id => String(id) === value);
  return who === undefined || who === seat ? state : save(state, seat, who, random);
}

function closeRound(state, round, random) {
  const timedOut = round.moves.length < round.need;
  if (state.phase !== 'choose' && !state.players.some(id => canSave(state, id))) return next(state, random);
  const { phase, balloon, turn } = state;
  let out = state;
  for (const [seat, value] of round.moves) {
    if (out.phase !== phase || out.balloon !== balloon || out.turn !== turn) break;
    out = apply(out, seat, value, random);
  }
  const still = out.phase === phase && out.balloon === balloon && out.turn === turn;
  /* A choice round with everybody in but a value refused must still end; a second ticket for the same person is asked again. */
  return still && (timedOut || phase === 'choose') ? expire(out, random) : out;
}

const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * @param {{ seats: number, draws: number[], rounds: { n: number, wait: number[], need: number,
 *   moves: [number, string][], draws?: number[], closed: boolean }[] }} log
 * @returns {{ state: object, n: number, round: { wait: number[], need: number, secs: number } | null }}
 *   `n` and `round` describe the next round to close.
 */
export function replay({ seats, draws, rounds }) {
  let state = createGame({ players: Array.from({ length: seats }, (_, i) => i) }, randomFrom(draws));
  const misses = new Array(seats).fill(0);
  let n = 0;
  for (const round of rounds) {
    if (!round.closed) break;
    const want = awaited(state);
    if (!want || round.n !== n || round.need !== want.need || !same(round.wait, want.wait)) {
      throw new Error(`balloon log: round ${n} is not what the rules ask for`);
    }
    for (const [seat] of round.moves) misses[seat] = 0;
    /* A page turn needs no particular phone, so nobody misses it. */
    if (want.need === want.wait.length) {
      const moved = new Set(round.moves.map(([seat]) => seat));
      for (const seat of want.wait) if (!moved.has(seat)) misses[seat]++;
    }
    state = closeRound(state, round, randomFrom(round.draws));
    n++;
  }
  const want = awaited(state);
  const short = want && want.need === want.wait.length && want.wait.some(seat => misses[seat] >= MISSES);
  return { state, n, round: want && { ...want, secs: short ? SHORT_SECS : ROUND_SECS } };
}
