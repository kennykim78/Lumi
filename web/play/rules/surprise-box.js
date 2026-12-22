// Surprise box rules. Pure: random () => [0, 1) and the clock `now` (ms of play, pauses left out) are passed in.
// State holds every hidden box. Only publicView() is for everyone.

export const TIME_LIMIT_MS = 15 * 60 * 1000;
export const WINS_NEEDED = 2;
export const SPECIALS = ['double', 'undo'];
export const MIDDLE = 'middle';

function draw(count, random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return Math.floor(r * count);
}

function clock(now) {
  if (!Number.isFinite(now)) throw new TypeError('now must be a time in ms');
  return now;
}

const isOut = (state, id) => state.boxes[id].gift + state.boxes[id].surprise === 0;
const living = (state) => state.players.filter((id) => !isOut(state, id));
const empty = (players) => Object.fromEntries(players.map((id) => [id, []]));

// the first seat after id whose player passes the test, going round once
function after(state, id, ok) {
  const { players } = state;
  const at = players.indexOf(id);
  for (let k = 1; k < players.length; k += 1) {
    const next = players[(at + k) % players.length];
    if (ok(next)) return next;
  }
  return null;
}

function need(state, phase) {
  if (state.phase !== phase) throw new TypeError(`not allowed in the ${state.phase} phase`);
}

function needTurn(state, id) {
  if (state.turn !== id) throw new TypeError(`not the turn of ${id}`);
}

/** players: ids in seat order; the first one starts. */
export function createGame({ players }, random, now) {
  if (!Array.isArray(players) || new Set(players).size !== players.length
    || players.includes(MIDDLE)) throw new TypeError('players must be different ids');
  if (players.length < 3 || players.length > 6) throw new TypeError('surprise box needs 3 to 6 players');
  return {
    players: [...players], startedAt: clock(now), phase: 'place', round: 1,
    starter: players[0], turn: players[0],
    boxes: Object.fromEntries(players.map((id) => [id, { gift: 3, surprise: 1 }])),
    wins: Object.fromEntries(players.map((id) => [id, 0])),
    stacks: empty(players), opened: Object.fromEntries(players.map((id) => [id, 0])),
    special: SPECIALS[draw(SPECIALS.length, random)], specialOpen: false,
    call: null, passed: [], loss: null, log: [], rounds: [], guesses: {}, winners: null,
  };
}

/** The boxes a player still holds in hand this round. Secret to that player. */
export function hand(state, id) {
  const left = { ...state.boxes[id] };
  for (const box of state.stacks[id]) left[box] -= 1;
  return left;
}

export const onTable = (state) => state.players.reduce((sum, id) => sum + state.stacks[id].length, 0);

/** 'gift' or 'surprise' on the player's own stack, on their turn. */
export function placeBox(state, id, box) {
  if (state.phase !== 'place') need(state, 'turn');
  needTurn(state, id);
  if (!(box === 'gift' || box === 'surprise') || hand(state, id)[box] < 1) {
    throw new TypeError(`${id} holds no such box`);
  }
  const next = { ...state, stacks: { ...state.stacks, [id]: [...state.stacks[id], box] } };
  // nobody may call before every living player has placed one
  const phase = living(next).every((p) => next.stacks[p].length > 0) ? 'turn' : 'place';
  return { ...next, phase, turn: after(next, id, (p) => !isOut(next, p)) };
}

/** The numbers this player may call now; empty when they may not call. */
export function callRange(state, id) {
  if (!['turn', 'call'].includes(state.phase) || state.turn !== id) return [];
  const low = state.call ? state.call.n + 1 : 1;
  return Array.from({ length: Math.max(0, onTable(state) - low + 1) }, (_, i) => low + i);
}

// pass the turn to the next caller, or open when nobody else is left in
function afterCall(state, from) {
  const next = after(state, from, (p) => p !== state.call.by
    && !isOut(state, p) && !state.passed.includes(p));
  if (next === null || state.call.n === onTable(state)) {
    return { ...state, phase: 'open', turn: state.call.by };
  }
  return { ...state, phase: 'call', turn: next };
}

export function callNumber(state, id, n) {
  if (!callRange(state, id).includes(n)) throw new TypeError(`${id} may not call ${n}`);
  return afterCall({ ...state, call: { by: id, n } }, id);
}

/** A player who passed stays out of the calling until the next round. */
export function pass(state, id) {
  need(state, 'call');
  needTurn(state, id);
  return afterCall({ ...state, passed: [...state.passed, id] }, id);
}

/** How many boxes the opener has counted so far (the double box counts two). */
export function openedCount(state) {
  const own = state.players.reduce((sum, id) => sum + state.opened[id], 0);
  if (!state.specialOpen) return own;
  return own + (state.special === 'double' ? 2 : 1);
}

/** Which stacks the opener may open next: their own first, then others and the middle box. */
export function openTargets(state) {
  if (state.phase !== 'open') return [];
  const left = (p) => state.stacks[p].length > state.opened[p];
  if (left(state.turn)) return [state.turn];
  return [...state.players.filter(left), ...(state.specialOpen ? [] : [MIDDLE])];
}

function finish(state, winners) {
  return { ...state, phase: 'over', turn: null, winners };
}

// close the round: somebody may have won, the time may be up, or the next round starts
function endRound(state, result, random, now) {
  const opener = state.call.by;
  const rounds = [...state.rounds, { round: state.round, opener, call: state.call.n, result }];
  const done = { ...state, rounds, call: null, passed: [], loss: null };
  const alive = living(done);
  if (done.wins[opener] >= WINS_NEEDED) return finish(done, [opener]);
  if (alive.length === 1) return finish(done, alive);
  if (clock(now) - state.startedAt >= TIME_LIMIT_MS) {
    const most = Math.max(...alive.map((id) => done.wins[id]));
    return finish(done, alive.filter((id) => done.wins[id] === most));
  }
  const starter = isOut(done, opener) ? after(done, opener, (p) => !isOut(done, p)) : opener;
  return {
    ...done, phase: 'place', round: state.round + 1, starter, turn: starter,
    stacks: empty(state.players), opened: Object.fromEntries(state.players.map((id) => [id, 0])),
    special: SPECIALS[draw(SPECIALS.length, random)], specialOpen: false,
  };
}

/** Open the top closed box of owner's stack, or the middle box (owner = MIDDLE). */
export function openBox(state, id, owner, random, now) {
  need(state, 'open');
  needTurn(state, id);
  if (!openTargets(state).includes(owner)) throw new TypeError(`${owner} cannot be opened now`);
  let next;
  if (owner === MIDDLE) {
    next = { ...state, specialOpen: true };
  } else {
    const box = state.stacks[owner][state.stacks[owner].length - 1 - state.opened[owner]];
    next = {
      ...state,
      opened: { ...state.opened, [owner]: state.opened[owner] + 1 },
      log: [...state.log, { round: state.round, opener: id, owner, box }],
    };
    if (box === 'surprise') {
      if (state.specialOpen && state.special === 'undo') return endRound(next, 'undone', random, now);
      // own surprise: the opener picks, seeing the boxes. Another's: its owner picks face down.
      const boxes = Object.entries(state.boxes[id]).flatMap(([kind, n]) => Array(n).fill(kind));
      if (owner !== id) {
        for (let i = boxes.length - 1; i > 0; i -= 1) {
          const j = draw(i + 1, random);
          [boxes[i], boxes[j]] = [boxes[j], boxes[i]];
        }
      }
      return { ...next, phase: 'lose', turn: owner, loss: { loser: id, chooser: owner, boxes } };
    }
  }
  const ownDone = next.opened[id] === next.stacks[id].length;
  if (!ownDone || openedCount(next) < next.call.n) return next;
  return endRound({ ...next, wins: { ...next.wins, [id]: next.wins[id] + 1 } }, 'won', random, now);
}

/** chooser takes the box at index out of the loser's set. */
export function loseBox(state, chooser, index, random, now) {
  need(state, 'lose');
  needTurn(state, chooser);
  const { loser, boxes } = state.loss;
  if (!Number.isInteger(index) || index < 0 || index >= boxes.length) throw new TypeError('no such box');
  const kind = boxes[index];
  const own = { ...state.boxes[loser], [kind]: state.boxes[loser][kind] - 1 };
  return endRound({ ...state, boxes: { ...state.boxes, [loser]: own } }, 'lost', random, now);
}

/** An out player guesses who will win; the last guess counts. */
export function guessWinner(state, id, target) {
  if (state.phase === 'over' || !isOut(state, id) || !state.players.includes(target)
    || isOut(state, target)) throw new TypeError(`${id} may not guess ${target}`);
  return { ...state, guesses: { ...state.guesses, [id]: target } };
}

/** What everyone may see: counts and opened boxes, never a closed one. */
export function publicView(state) {
  const { players, phase, round, turn, call, passed, special, specialOpen, winners } = state;
  return {
    players: [...players], phase, round, turn, call: call && { ...call }, passed: [...passed],
    special, specialOpen, winners: winners && [...winners], wins: { ...state.wins },
    seats: Object.fromEntries(players.map((id) => {
      const n = state.opened[id];
      return [id, {
        boxes: state.boxes[id].gift + state.boxes[id].surprise,
        stacked: state.stacks[id].length,
        open: n ? state.stacks[id].slice(-n) : [],
        out: isOut(state, id),
      }];
    })),
    loss: state.loss && {
      loser: state.loss.loser, chooser: state.loss.chooser, count: state.loss.boxes.length,
    },
  };
}

/** After the game only. trust: gifts opened on another's stack; tricked: surprises. */
export function summary(state) {
  need(state, 'over');
  const trust = {};
  const tricked = {};
  for (const { opener, owner, box } of state.log) {
    if (opener === owner) continue;
    const table = box === 'gift' ? trust : tricked;
    table[opener] = { ...table[opener], [owner]: (table[opener]?.[owner] ?? 0) + 1 };
  }
  return {
    winners: [...state.winners],
    wins: { ...state.wins },
    rounds: state.rounds.map((r) => ({ ...r })),
    surprises: state.log.filter((o) => o.box === 'surprise').length,
    trust,
    tricked,
    guesses: { ...state.guesses },
  };
}
