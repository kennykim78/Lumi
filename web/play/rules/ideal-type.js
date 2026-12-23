// 우리 모두 이상형 rules. Pure: the random source () => [0, 1) is passed in.
// Everyone builds a card from shared trays (a chip taken once is gone), then compares the other players'
// cards two at a time: the winner stays, so n players make n - 2 picks. Names are the screens' business.

export const PLAYERS = Object.freeze({ min: 3, max: 8 });
export const TRAY = 6; // chips shown at a time
export const EXTRAS = 4; // drawn categories next to strength and flaw
export const COUNTS_FROM = 5; // below this, vote counts would tell who chose whom
export const EXTRA_POOL =Object.freeze(['habit', 'contact', 'friend', 'food', 'animal', 'hobby', 'dayoff', 'place',
  'joy', 'season', 'music', 'flutter', 'either']);
/** One question with two answers: chips 1 and 2 go together, then 3 and 4, and so on. */
const PAIRED = 'either';
const pairOf = chip => Math.ceil(chip.n / 2);
const CLOSE = Object.freeze(['close-look', 'close-money', 'close-health']);
/** How many chips one player takes from a tray. */
const TAKE = Object.freeze({ strength: [3, 3], flaw: [0, 2], close: [0, 2] });
const takeRange = category => TAKE[category] ?? [0, 1];

function draw(random) {
  const r = random();
  if (!(r >= 0 && r < 1)) throw new RangeError('random() must return [0, 1)');
  return r;
}
function shuffle(list, random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(draw(random) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The order of a tray: as it is, except that the two answers of one question stay side by side. */
export function trayOrder(category, chips) {
  if (category !== PAIRED) return chips;
  const pairs = new Map();
  for (const chip of chips) pairs.set(pairOf(chip), [...(pairs.get(pairOf(chip)) ?? []), chip]);
  return [...pairs.values()].filter(pair => pair.length === 2).flatMap(pair => pair.sort((a, b) => a.n - b.n));
}

/**
 * players: ids in seat order. bank: the buckets of the ideal-type pack; with the close pack's buckets
 * added and `close` true, the card has one more tray. last: the extra categories of the previous game.
 */
export function createGame({ players, bank, close = false, last = [] }, random) {
  if (!Array.isArray(players) || players.length < PLAYERS.min || players.length > PLAYERS.max
    || new Set(players).size !== players.length) {
    throw new TypeError('players must be 3 to 8 different ids');
  }
  const chips = buckets => buckets.flatMap(bucket => (bank?.[bucket]?.items ?? [])
    .map(item => ({ ...item, id: `${bucket}#${item.n}` })));
  const present = EXTRA_POOL.filter(name => bank?.[name]?.items?.length);
  const fresh = shuffle(present.filter(name => !last.includes(name)), random);
  const stale = shuffle(present.filter(name => last.includes(name)), random);
  const extras = [...fresh, ...stale].slice(0, EXTRAS);
  if (extras.length < EXTRAS) throw new TypeError('not enough categories');
  const categories = ['strength', 'flaw', ...extras, ...(close ? ['close'] : [])];
  const trays = Object.fromEntries(categories.map(category => {
    const all = chips(category === 'close' ? CLOSE : [category]);
    const used = category === PAIRED ? 2 : takeRange(category)[1]; // chips gone from the tray after one player
    if (all.length < players.length * used + TRAY) throw new TypeError(`too few chips: ${category}`);
    return [category, trayOrder(category, shuffle(all, random))];
  }));
  return {
    players: [...players],
    categories,
    extras,
    trays,
    cards: Object.fromEntries(players.map(id => [id, {}])), // id -> { category: chip[] }
    battles: null, // id -> { queue, champion, wins, out, step }
  };
}

/** 'card' -> 'battle' -> 'done'. */
export function phase(state) {
  if (!state.battles) return 'card';
  return Object.values(state.battles).some(battle => battle.queue.length) ? 'battle' : 'done';
}

function need(state, name, player) {
  if (phase(state) !== name) throw new Error(`not the ${name} phase`);
  if (!state.players.includes(player)) throw new TypeError('not a player');
}

/** The chips to show: untaken ones, TRAY at a time; `page` counts "show me others" and wraps. An answered pair is gone whole. */
export function tray(state, category, page = 0) {
  const all = state.trays[category];
  if (!all) throw new TypeError('not a category of this game');
  const key = chip => (category === PAIRED ? pairOf(chip) : chip.id);
  const taken = new Set(state.players.flatMap(id => (state.cards[id][category] ?? []).map(key)));
  const open = all.filter(chip => !taken.has(key(chip)));
  const start = (page * TRAY) % open.length;
  return [...open.slice(start), ...open.slice(0, start)].slice(0, TRAY);
}

/** ids: the chips taken in this category; an empty list skips it. Each category is answered once. */
export function take(state, player, category, ids, random) {
  need(state, 'card', player);
  const all = state.trays[category];
  if (!all) throw new TypeError('not a category of this game');
  if (Object.hasOwn(state.cards[player], category)) throw new Error('this category is already answered');
  const [min, max] = takeRange(category);
  if (!Array.isArray(ids) || ids.length < min || ids.length > max || new Set(ids).size !== ids.length) {
    throw new TypeError(`${category} takes ${min} to ${max} chips`);
  }
  const chosen = ids.map(id => {
    const chip = all.find(item => item.id === id);
    if (!chip) throw new TypeError('not a chip of this tray');
    if (state.players.some(other => state.cards[other][category]?.some(item => item.id === id))) {
      throw new Error('this chip is already taken');
    }
    return chip;
  });
  const cards = { ...state.cards, [player]: { ...state.cards[player], [category]: chosen } };
  const next = { ...state, cards };
  if (!state.players.every(id => state.categories.every(name => Object.hasOwn(cards[id], name)))) return next;
  next.battles = Object.fromEntries(state.players.map(id => {
    const [champion, ...queue] = shuffle(state.players.filter(other => other !== id), random);
    return [id, { champion, queue, wins: {}, out: [], step: 0 }];
  }));
  return next;
}

/**
 * The two cards this player compares now, or null when finished. Both have the same categories: one a
 * side left empty is left off both. Strength and flaw show one chip, another one each step.
 */
export function faces(state, player) {
  const battle = state.battles?.[player];
  if (!battle?.queue.length) return null;
  const ids = [battle.champion, battle.queue[0]];
  const shared = state.categories.filter(name => ids.every(id => state.cards[id][name]?.length));
  return {
    step: battle.step + 1,
    of: state.players.length - 2,
    cards: ids.map(id => ({
      id,
      rows: shared.map(category => {
        const list = state.cards[id][category];
        return { category, chip: list[battle.step % list.length] };
      }),
    })),
  };
}

export function choose(state, player, winner) {
  need(state, 'battle', player);
  const battle = state.battles[player];
  if (!battle.queue.length) throw new Error('this player has finished');
  const [challenger, ...queue] = battle.queue;
  if (winner !== battle.champion && winner !== challenger) throw new TypeError('not one of the two cards');
  const next = {
    champion: winner,
    queue,
    wins: { ...battle.wins, [winner]: (battle.wins[winner] ?? 0) + 1 },
    out: [...battle.out, winner === challenger ? battle.champion : challenger],
    step: battle.step + 1,
  };
  return { ...state, battles: { ...state.battles, [player]: next } };
}

/** Competition ranks: equal scores share one, the next rank skips. `list` is already in order. */
function ranked(list, score) {
  let rank = 0;
  return list.map((id, i) => {
    if (i === 0 || score(id) !== score(list[i - 1])) rank = i + 1;
    return { id, rank };
  });
}

/** One player's own order, for that player's screen only: the ideal, the last one beaten, then by wins. */
export function ownOrder(state, player) {
  const battle = state.battles?.[player];
  if (!battle || battle.queue.length) throw new Error('this player has not finished');
  const second = battle.out.at(-1);
  const wins = id => battle.wins[id] ?? 0;
  const rest = battle.out.slice(0, -1).reverse().sort((a, b) => wins(b) - wins(a));
  const score = id => (id === battle.champion ? 'first' : id === second ? 'second' : wins(id));
  return ranked([battle.champion, second, ...rest], score);
}

export const ideal = (state, player) => {
  const battle = state.battles?.[player];
  return battle && !battle.queue.length ? battle.champion : null;
};

export const mutual = (state, a, b) => ideal(state, a) === b && ideal(state, b) === a;

/** Everyone, by how many chose them; `votes` is there only from COUNTS_FROM players. */
export function ranking(state) {
  if (phase(state) !== 'done') throw new Error('not the done phase');
  const votes = Object.fromEntries(state.players.map(id => [id, 0]));
  for (const id of state.players) votes[state.battles[id].champion] += 1;
  const list = [...state.players].sort((a, b) => votes[b] - votes[a]);
  const show = state.players.length >= COUNTS_FROM;
  return ranked(list, id => votes[id]).map(row => (show ? { ...row, votes: votes[row.id] } : row));
}
