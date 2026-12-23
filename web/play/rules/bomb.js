// Bomb game rules. Pure: the random source () => [0, 1) and the elapsed time in ms are passed in.
export const BOMB_END_MS = Object.freeze([60000, 120000]);

const isCount = (n) => Number.isInteger(n) && n >= 0;

function draw([min, max], random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return min + Math.floor(r * (max - min + 1));
}

function checkRange(range) {
  if (!Array.isArray(range) || !range.every(isCount) || range.length !== 2 || range[0] > range[1]) {
    throw new TypeError('pace range must be [minMs, maxMs]');
  }
}

/**
 * players: ids in seat order (2-8). pace: { fastAt: [min, max], fastFor: [min, max], againFor?: [min, max] }
 * in ms: how long the slow phase, the fast phase and the slow-again phase last. With againFor the three
 * follow one another, drawn anew each time, up to the longest possible end; without it "again" stays.
 * The end time is drawn first and on its own: no pace value changes it, and the pace does not depend on it.
 */
export function createRound({ players, starter, pace }, random) {
  if (!Array.isArray(players) || players.length < 2 || players.length > 8
    || new Set(players).size !== players.length) {
    throw new TypeError('players must be 2 to 8 different ids');
  }
  if (!players.includes(starter)) throw new TypeError('starter must be a player');
  checkRange(pace?.fastAt);
  checkRange(pace?.fastFor);
  const endMs = draw(BOMB_END_MS, random);
  const fastAtMs = draw(pace.fastAt, random);
  const againAtMs = fastAtMs + draw(pace.fastFor, random);
  /* The times at which the pace changes: slow, fast, again, slow, ... */
  const changes = [fastAtMs, againAtMs];
  if (pace.againFor) {
    checkRange(pace.againFor);
    if (pace.againFor[0] === 0) throw new TypeError('againFor must be longer than 0');
    for (let i = 0, at = againAtMs; at < BOMB_END_MS[1]; i++) {
      at += draw([pace.againFor, pace.fastAt, pace.fastFor][i % 3], random);
      changes.push(at);
    }
  }
  return {
    players: [...players], holder: starter, passes: [],
    endMs, fastAtMs, againAtMs, changes, loser: null,
  };
}

function checkElapsed(elapsedMs) {
  if (!(elapsedMs >= 0)) throw new RangeError('elapsedMs must be 0 or more');
}

export function isExploded(state, elapsedMs) {
  checkElapsed(elapsedMs);
  return state.loser !== null || elapsedMs >= state.endMs;
}

/** 'slow' | 'fast' | 'again' (slow once more). Says nothing about the time left. */
export function paceAt(state, elapsedMs) {
  checkElapsed(elapsedMs);
  return ['slow', 'fast', 'again'][state.changes.filter(at => at <= elapsedMs).length % 3];
}

/** Returns the same state until the end time; then the holder is the loser. */
export function tick(state, elapsedMs) {
  if (!isExploded(state, elapsedMs) || state.loser !== null) return state;
  return { ...state, loser: state.holder };
}

export function targets(state) {
  return state.players.filter((id) => id !== state.holder);
}

/** A pass at or after the end time is not counted: the bomb goes off on the current holder. */
export function pass(state, to, elapsedMs) {
  if (isExploded(state, elapsedMs)) return tick(state, elapsedMs);
  if (!targets(state).includes(to)) throw new TypeError('cannot pass to this id');
  return { ...state, holder: to, passes: [...state.passes, [state.holder, to]] };
}

// every id with the highest non-zero score, in the order given
function top(items, score) {
  const max = Math.max(0, ...items.map(score));
  return max === 0 ? [] : items.filter((item) => score(item) === max);
}

/**
 * pairs: both directions added, most first, ties in seat order (a sits before b).
 * topPairs, topGivers and mostTo hold every tied entry; they are empty without passes.
 */
export function summary(state) {
  const { players, passes } = state;
  const count = (from, to) => passes.filter(([f, t]) => f === from && t === to).length;
  const pairs = players
    .flatMap((a, i) => players.slice(i + 1).map((b) => ({ a, b, count: count(a, b) + count(b, a) })))
    .filter((pair) => pair.count > 0)
    .sort((x, y) => y.count - x.count);
  const byPlayer = Object.fromEntries(players.map((id) => {
    const others = players.filter((other) => other !== id);
    const to = Object.fromEntries(others.map((other) => [other, count(id, other)]));
    return [id, {
      gave: passes.filter(([from]) => from === id).length,
      got: passes.filter(([, target]) => target === id).length,
      to,
      mostTo: top(others, (other) => to[other]),
    }];
  }));
  return {
    total: passes.length,
    loser: state.loser,
    pairs,
    topPairs: top(pairs, (pair) => pair.count),
    topGivers: top(players, (id) => byPlayer[id].gave),
    byPlayer,
  };
}
