// The table of a game on several phones, as screens/balloon.js takes it: view, summary, start, choose, save, next,
// subscribe. The server keeps the moves and the random numbers; this phone replays them (rules/balloon-log.js).
import { apiUrl } from '../apiBase.js';
import { startPolling } from '../poller.js';
import { publicView, summary } from './rules/balloon.js';
import { RULES, replay } from './rules/balloon-log.js';

const TIMEOUT_MS = 18000;
/** The room is gone or this phone may not be in it: asking again cannot help. */
const FINAL = [403, 404, 410];

async function send(body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(apiUrl('../../api/play.php', import.meta.url), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal,
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * This phone's secret for one room. It is written before the first request, so a lost answer and a reload do not
 * lock the seat out. It goes only in the request body, and 'delete my data' removes it with the other lumi: keys.
 * keep(): the server answered. drop(): 404 — a key written by this call and never answered is removed.
 */
export function deviceKey(roomId) {
  const name = `lumi:playKey:${roomId}`;
  let key = null, unanswered = false;
  try { key = localStorage.getItem(name); } catch { /* storage blocked: a key for this visit */ }
  if (!/^[0-9a-f]{32}$/.test(key ?? '')) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(name, key); unanswered = true; } catch { /* as above */ }
  }
  return {
    key,
    keep() { unanswered = false; },
    drop() { if (unanswered) try { localStorage.removeItem(name); } catch { /* as above */ } },
  };
}

/**
 * @param {object} options
 * @param {string} options.roomId
 * @param {string} options.memberId
 * @param {string} options.key 32 hex characters, the same on this phone for this room
 * @param {() => string[]} options.seats member ids in seat order, asked when this phone starts a game
 * @param {(error: Error & { status?: number }) => void} [options.onError]
 * @param {() => void} [options.onAnswer] after each answer the server gave this phone
 * @param {(body: object) => Promise<{ status: number, body: object }>} [options.post]
 * @param {typeof startPolling} [options.poll]
 */
export function openTable({ roomId, memberId, key, seats, onError = () => {}, onAnswer = () => {}, post = send,
  poll = startPolling }) {
  const heard = new Set();
  let live = null;     // the newest game the server told: { game, seats, draws, rounds, dead? }
  let now = null;      // replay(live)
  let kept = null;     // a finished game this phone still shows while a newer one runs
  let wanting = false; // this phone asked for a new game
  let mine = null;     // my move in the round now.n: { value, sent }
  let opened = false;  // the server has the round now.n open
  let refused = false; // the last request was not taken: look before asking again
  let chain = Promise.resolve();
  let handle = null;

  const running = () => !!now && now.state.phase !== 'over';
  const seat = () => (live ? live.seats.indexOf(memberId) : -1);
  const shown = () => (wanting ? null : kept ?? now?.state ?? null);
  const stamp = () => JSON.stringify([live?.game, now?.n, mine?.value, wanting, !!kept]);
  const emit = () => heard.forEach(fn => fn());

  /* The log of one game with what the reply adds, played through. Throws when this phone cannot replay it. */
  function follow(reply) {
    let next = live;
    if (!live || reply.game !== live.game) {
      if (reply.rules !== RULES) throw new Error('play: the phones have different rules');
      next = { game: reply.game, seats: reply.seats, draws: reply.draws, rounds: [] };
    }
    const rounds = [...next.rounds];
    for (const round of reply.rounds) if (round.n === rounds.length) rounds.push(round);
    next = { ...next, rounds };
    return { next, played: replay({ seats: next.seats.length, draws: next.draws, rounds }) };
  }

  function take(reply) {
    if (!reply.game || (live && (reply.game < live.game || (live.dead && reply.game === live.game)))) return;
    let next, played;
    try {
      ({ next, played } = follow(reply));
    } catch (error) {
      /* That game is not running here. Its number is kept, so the next start asks for the one after it. */
      if (reply.game !== live?.game && now && !running() && !wanting) kept ??= now.state;
      live = { game: reply.game, seats: reply.seats, rounds: [], dead: true };
      now = mine = null;
      opened = false;
      if (wanting) return; // this phone asked for a new game: once() asks for the next number at once
      throw error;
    }
    if (next.game !== live?.game) {
      if (now && !running() && !wanting) kept ??= now.state;
      mine = null;
    } else if (played.n !== now.n) mine = null;
    live = next;
    now = played;
    opened = reply.open === now.n;
    if (opened && reply.mine !== null) mine = { value: reply.mine, sent: true };
    if (wanting && running()) wanting = false;
  }

  function request() {
    const body = { roomId, memberId, key, game: live?.game ?? 0, since: live?.rounds.length ?? 0 };
    if (refused) return body;
    if (wanting) return { ...body, game: body.game + 1, since: 0, start: { seats: seats(), rules: RULES } };
    if (seat() < 0 || !now?.round) return body;
    if (!opened) body.open = { n: now.n, ...now.round };
    if (mine && !mine.sent) body.move = { n: now.n, value: mine.value };
    return body;
  }

  /** One request and what it brought. Returns true when there is something more to send at once. */
  async function once() {
    const body = request();
    const before = stamp();
    const { status, body: reply } = await post(body);
    refused = status === 409;
    if (refused) {
      if (body.move) mine = null;
    } else if (status !== 200) {
      if (FINAL.includes(status)) handle?.stop();
      if (status < 500) wanting = false;
      throw Object.assign(new Error(`play: ${status}`), { status });
    } else {
      onAnswer();
      try {
        take(reply);
      } catch (error) {
        if (stamp() !== before) emit();
        throw error;
      }
    }
    if (stamp() !== before) emit();
    /* A new game asked for too low a number, a round that just closed, or a move made while this one was out. */
    const again = refused || (wanting && (!body.start || body.game <= (live?.game ?? 0)))
      || (!opened && body.open?.n !== now?.n && seat() >= 0 && !!now?.round)
      || (mine && !mine.sent && !body.move);
    return { again, nextPollMs: reply.nextPollMs };
  }

  async function exchange() {
    let result;
    try {
      for (let i = 0; i < 4; i++) {
        result = await once();
        if (!result.again) break;
      }
    } catch (error) {
      onError(error);
      throw error;
    }
    return result;
  }

  /** Requests go one after another, so an older answer never lands after a newer one. */
  function sync() {
    const done = chain.then(exchange);
    chain = done.catch(() => {});
    return done;
  }

  /** A move of this phone: shown at once, sent with the next request. */
  function act(value, allowed) {
    if (kept || wanting || mine || seat() < 0 || !now?.round?.wait.includes(seat()) || !allowed(now.state)) return;
    mine = { value, sent: false };
    emit();
    sync().catch(() => {});
  }

  handle = poll(sync);

  return {
    /** The newest game the server told of: its number (0: none), seat order and this phone's seat in it. */
    info: () => ({ game: live?.game ?? 0, seats: live?.seats ?? [], seat: seat(), running: running() }),
    view(me) {
      const state = shown();
      if (!state) return null;
      const view = publicView(state, me);
      if (kept || !mine || me !== seat()) return view;
      if (state.phase === 'choose') return { ...view, mine: mine.value };
      if (state.phase === 'pop') return { ...view, targets: [], tickets: view.tickets - (mine.value === 'keep' ? 0 : 1) };
      return view;
    },
    summary: () => summary(shown()),
    /* For a phone that was not on the older game: drops the finished one it would otherwise keep showing. */
    fresh() { kept = null; },
    start() {
      kept = null;
      wanting = !running();
      emit();
      sync().catch(() => {});
    },
    choose: (_, choice) => act(choice, state => state.phase === 'choose'),
    save: (_, who) => act(who === null ? 'keep' : String(who), state => state.phase === 'pop'),
    /* A page turn needs any one phone. */
    next: () => act('next', () => now.round.need === 1 && now.round.wait.length > 1),
    subscribe(fn) { heard.add(fn); return () => heard.delete(fn); },
    sync,
    stop: () => handle?.stop(),
  };
}
