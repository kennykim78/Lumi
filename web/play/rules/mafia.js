// Mafia game rules and clues. Pure: the random source () => [0, 1) is passed in.
// State holds the secret role table. Only morning() and, at the end, summary() are for everyone.

// A game still open after this many rounds ends: the town did not find the mafia.
export const MAX_ROUNDS = 10;

export function roleCounts(n) {
  if (!Number.isInteger(n) || n < 4 || n > 8) throw new TypeError('mafia needs 4 to 8 players');
  const big = n >= 6;
  return { mafia: big ? 2 : 1, detective: 1, doctor: big ? 1 : 0 };
}

function draw(count, random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return Math.floor(r * count);
}

/** players: ids in seat order, round the circle. onePhone: true when they share one phone. */
export function createGame({ players, onePhone = false }, random) {
  if (!Array.isArray(players) || new Set(players).size !== players.length) {
    throw new TypeError('players must be different ids');
  }
  const counts = roleCounts(players.length);
  const cards = Object.entries(counts).flatMap(([role, n]) => Array(n).fill(role));
  while (cards.length < players.length) cards.push('citizen');
  for (let i = cards.length - 1; i > 0; i -= 1) {
    const j = draw(i + 1, random);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return {
    players: [...players], onePhone: !!onePhone,
    roles: Object.fromEntries(players.map((id, i) => [id, cards[i]])),
    out: [], phase: 'night', round: 1, tied: [],
    nights: [], votes: [], clues: [], winner: null,
  };
}

const isOut = (state, id) => state.out.some((o) => o.id === id);
const living = (state) => state.players.filter((id) => !isOut(state, id));

function need(state, ...phases) {
  if (!phases.includes(state.phase)) throw new TypeError(`not allowed in the ${state.phase} phase`);
}

/** The names on a player's night screen: the same number for every role. */
export function nightTargets(state, id) {
  return living(state).filter((other) => other !== id);
}

/** Names on that screen which this player may not choose. */
export function blocked(state, id) {
  const role = state.roles[id];
  if (isOut(state, id) || state.round === 1) return [];
  if (role === 'mafia') return nightTargets(state, id).filter((other) => state.roles[other] === 'mafia');
  if (role !== 'doctor') return [];
  const last = state.nights.find((n) => n.night === state.round - 1);
  // the first night's tap protected nobody
  const protectedId = last && last.night > 1 ? last.taps[id] : null;
  return nightTargets(state, id).filter((other) => other === protectedId);
}

function end(state) {
  const alive = living(state);
  const mafia = alive.filter((id) => state.roles[id] === 'mafia').length;
  if (mafia === 0) return { ...state, phase: 'over', winner: 'citizens' };
  if (mafia >= alive.length - mafia) return { ...state, phase: 'over', winner: 'mafia' };
  return state;
}

/**
 * taps: { id: targetId } with one tap from every living player. Taps from out players are
 * their guess at the mafia and change nothing.
 */
export function resolveNight(state, taps, random) {
  need(state, 'night');
  const alive = living(state);
  for (const id of alive) {
    if (!nightTargets(state, id).includes(taps[id]) || blocked(state, id).includes(taps[id])) {
      throw new TypeError(`missing or not allowed tap from ${id}`);
    }
  }
  let victim = null;
  if (state.round > 1) {
    const picks = [...new Set(alive.filter((id) => state.roles[id] === 'mafia').map((id) => taps[id]))];
    const pick = picks.length > 1 ? picks[draw(picks.length, random)] : picks[0];
    const saved = alive.some((id) => state.roles[id] === 'doctor' && taps[id] === pick);
    victim = saved ? null : pick;
  }
  const night = {
    night: state.round,
    taps: Object.fromEntries(alive.map((id) => [id, taps[id]])),
    guesses: Object.fromEntries(state.players
      .filter((id) => isOut(state, id) && state.players.includes(taps[id]))
      .map((id) => [id, taps[id]])),
    out: victim,
  };
  return end({
    ...state,
    phase: 'day',
    nights: [...state.nights, night],
    out: victim === null ? state.out : [...state.out, { id: victim, by: 'night', round: state.round }],
  });
}

/** What everyone hears about the last night. Mafia or not, never another role. */
export function morning(state) {
  const last = state.nights.at(-1);
  if (!last) throw new TypeError('no night yet');
  return {
    night: last.night,
    out: last.out === null ? null : { id: last.out, mafia: state.roles[last.out] === 'mafia' },
  };
}

const combos = (items, size) => (size === 0 ? [[]]
  : items.flatMap((x, i) => combos(items.slice(i + 1), size - 1).map((rest) => [x, ...rest])));

const clueKey = (clue) => `${clue.kind} ${clue.ids.join(' ')}`;

const seats = (players, id) => {
  const i = players.indexOf(id);
  return [players.at(i - 1), players[(i + 1) % players.length]];
};

// role tables with the dealt counts in which the out players are mafia or not, as announced
// pairs: the mafia sets to try; the mafia themselves only need the true one
function announcedTables({ players, roles, out }, sets) {
  const outIds = new Set(out.map((o) => o.id));
  const counts = roleCounts(players.length);
  const tables = [];
  const without = (ids, taken) => ids.filter((id) => !taken.includes(id));
  for (const mafia of sets ?? combos(players, counts.mafia)) {
    if ([...outIds].some((id) => mafia.includes(id) !== (roles[id] === 'mafia'))) continue;
    for (const [detective] of combos(without(players, mafia), 1)) {
      const rest = without(players, [...mafia, detective]);
      for (const doctor of combos(rest, counts.doctor)) {
        tables.push({
          ...Object.fromEntries(players.map((id) => [id, 'citizen'])),
          ...Object.fromEntries(mafia.map((id) => [id, 'mafia'])),
          [detective]: 'detective',
          ...Object.fromEntries(doctor.map((id) => [id, 'doctor'])),
        });
      }
    }
  }
  return tables;
}

// (table) => could this clue, heard on its day, be true under that role table?
function fitting(state, { kind, ids, round }) {
  if (kind === 'one-of-three') return (table) => ids.filter((id) => table[id] === 'mafia').length === 1;
  if (kind === 'answered') return (table) => ids.some((id) => table[id] === 'citizen');
  // a day comes after that round's night and before its vote
  const gone = state.out.filter((o) => o.round < round || (o.round === round && o.by === 'night'));
  const near = seats(state.players, ids[0]).filter((id) => !gone.some((o) => o.id === id));
  return (table) => near.some((id) => table[id] === 'mafia');
}

// is one living player the detective (or the doctor) in every table that passes?
const singlesOut = (alive, tables, passes) => ['detective', 'doctor'].some((role) => {
  let only;
  for (const table of tables) {
    if (!passes(table)) continue;
    const holder = alive.find((id) => table[id] === role);
    if (holder === undefined || (only !== undefined && holder !== only)) return false;
    only = holder;
  }
  return only !== undefined;
});

/**
 * Every statement that is true, safe and not used yet. A safe statement points among at least
 * 2 living players (3 when 5 or more are alive), carries no role or answer, and, taken with
 * the earlier clues, what was announced and the quiet nights, does not single out the
 * detective or the doctor, either for the town or for the mafia who know each other.
 */
export function listClues(state) {
  need(state, 'day');
  const { players, roles } = state;
  const alive = living(state);
  const least = alive.length >= 5 ? 3 : 2;
  const mafia = (id) => roles[id] === 'mafia';
  const night = state.nights.at(-1);
  const clues = [];
  const add = (kind, ids, pointsAmong) => {
    if (pointsAmong >= least) clues.push({ kind, ids });
  };
  for (const ids of combos(alive, 3)) {
    if (ids.filter(mafia).length === 1) add('one-of-three', ids, 3);
  }
  for (const ids of combos(alive, 2)) {
    if (ids.some((id) => roles[id] === 'citizen' && night?.taps[id] !== undefined)) add('answered', ids, 2);
  }
  if (state.onePhone) {
    players.forEach((id) => {
      if (!alive.includes(id)) return;
      const near = seats(players, id).filter((other) => alive.includes(other));
      if (near.some(mafia)) add('next-to', [id], near.length);
    });
  }
  const used = new Set(state.clues.map(clueKey));
  const fresh = clues.filter((clue) => !used.has(clueKey(clue)));
  const earlier = state.clues.map((clue) => fitting(state, clue));
  // nobody out from the second night on tells everyone that the doctor was still in
  const quiet = roleCounts(players.length).doctor
    ? state.nights.filter((n) => n.night > 1 && n.out === null) : [];
  const doctorIn = (table) => quiet.every((n) => players.some((id) => table[id] === 'doctor'
    && !state.out.some((o) => o.id === id && o.round < n.night)));
  const consistent = (table) => doctorIn(table) && earlier.every((fits) => fits(table));
  // with nothing heard yet, one statement alone cannot single anyone out for the town
  const town = earlier.length || quiet.length ? announcedTables(state).filter(consistent) : [];
  // the mafia also know their own pick: a shared pick that was saved is not the doctor,
  // who cannot choose themselves
  const spared = quiet.flatMap((n) => {
    const picks = new Set(Object.keys(n.taps).filter(mafia).map((id) => n.taps[id]));
    return picks.size === 1 ? [...picks] : [];
  });
  const known = announcedTables(state, [players.filter(mafia)])
    .filter((table) => consistent(table) && spared.every((id) => table[id] !== 'doctor'));
  return fresh.filter((clue) => {
    const passes = fitting(state, { ...clue, round: state.round });
    return !singlesOut(alive, town, passes) && !singlesOut(alive, known, passes);
  });
}

/** One clue a day: { state, clue }. clue is null when no statement is left. */
export function drawClue(state, random) {
  need(state, 'day');
  const today = state.clues.find((c) => c.round === state.round);
  if (today) return { state, clue: { kind: today.kind, ids: [...today.ids] } };
  const list = listClues(state);
  if (list.length === 0) return { state, clue: null };
  const clue = list[draw(list.length, random)];
  return { state: { ...state, clues: [...state.clues, { ...clue, round: state.round }] }, clue };
}

/** Who this living player may suspect: anyone else alive, in a revote only the tied. */
export function dayTargets(state, voter) {
  need(state, 'day', 'revote');
  const pool = state.phase === 'revote' ? state.tied : living(state);
  return pool.filter((id) => id !== voter);
}

/**
 * ballots: one from every living player. Day: { trust, suspect }, two different others.
 * Revote: { suspect }. suspect null means "I suspect nobody". A tie brings one revote;
 * tied again, or no name at all, nobody is out.
 */
export function resolveVote(state, ballots) {
  need(state, 'day', 'revote');
  const alive = living(state);
  const revote = state.phase === 'revote';
  const kept = {};
  for (const voter of alive) {
    const { trust, suspect } = ballots[voter] ?? {};
    if (suspect !== null && !dayTargets(state, voter).includes(suspect)) throw new TypeError(`bad suspect from ${voter}`);
    if (!revote && (trust === voter || trust === suspect || !alive.includes(trust))) {
      throw new TypeError(`bad trust from ${voter}`);
    }
    kept[voter] = revote ? { suspect } : { trust, suspect };
  }
  const tally = (id) => alive.filter((voter) => kept[voter].suspect === id).length;
  const most = Math.max(...alive.map(tally));
  const top = most === 0 ? [] : alive.filter((id) => tally(id) === most);
  const out = top.length === 1 ? top[0] : null;
  const votes = [...state.votes, { round: state.round, revote, ballots: kept, out }];
  if (top.length > 1 && !revote) return { ...state, phase: 'revote', tied: top, votes };
  const next = end({
    ...state,
    votes,
    tied: [],
    out: out === null ? state.out : [...state.out, { id: out, by: 'vote', round: state.round }],
  });
  if (next.phase === 'over') return next;
  if (state.round >= MAX_ROUNDS) return { ...next, phase: 'over', winner: 'mafia' };
  return { ...next, phase: 'night', round: state.round + 1 };
}

/**
 * After the game only. suspicion: day votes (revotes too) and detective checks.
 * trust: trusted taps and doctor protection. The mafia's night pick counts nowhere.
 */
export function summary(state) {
  need(state, 'over');
  const zero = () => Object.fromEntries(state.players.map((id) => [id, 0]));
  const suspicion = zero();
  const trust = zero();
  for (const { ballots } of state.votes) {
    for (const ballot of Object.values(ballots)) {
      if (ballot.suspect !== null) suspicion[ballot.suspect] += 1;
      if (ballot.trust !== undefined) trust[ballot.trust] += 1;
    }
  }
  for (const { night, taps } of state.nights) {
    for (const [id, target] of Object.entries(taps)) {
      if (state.roles[id] === 'detective') suspicion[target] += 1;
      if (state.roles[id] === 'doctor' && night > 1) trust[target] += 1;
    }
  }
  return {
    winner: state.winner,
    roles: { ...state.roles },
    out: [...state.out],
    nights: [...state.nights],
    votes: [...state.votes],
    suspicion,
    trust,
  };
}
