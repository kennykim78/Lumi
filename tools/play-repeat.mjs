// Does a group game show the same content twice within 7 gatherings on one phone? Run: node tools/play-repeat.mjs
// One gathering = one game of 8 players (bomb: 8 rounds), romance and close-friend banks off, the seen list kept.
// Uses the real packs, draw.js, lines.js and the games' own deal functions. Not observed: screens; "show others",
// "another question" beyond the counts below, and redrawn ideal-type cards. The counts per game are assumptions.
// Exit code 1 when a game repeats.
import { readFileSync } from 'node:fs';
import { createDraw } from '../web/play/draw.js';
import { createLines } from '../web/play/lines.js';
import { dealScales } from '../web/play/screens/gauge.js';
import { pickForMood, bucketsOf } from '../web/play/screens/mind.js';
import { dealKinds } from '../web/play/screens/ideal-type.js';
import { CAUGHT_LINES, WRONG_LINES } from '../web/play/screens/mafia-day.js';
import { createGame as createCards, take, tray } from '../web/play/rules/ideal-type.js';
import { turnCount } from '../web/play/rules/gauge.js';
import { KINDS, DECIDED_SKIP } from '../web/play/rules/together.js';
import { rng } from '../engine/seed.js';

const GATHERINGS = 7, PLAYERS = 8, RUNS = 5;
const BOMB = { rounds: 8, questions: 20 };
const MAFIA = { questions: 21, caught: 2, wrong: 3 };
const RANKS = { 'rank-first': 8, 'rank-middle': 6, 'rank-last': 7 };

const load = name => JSON.parse(readFileSync(new URL(`../content/ko/_play/${name}.json`, import.meta.url), 'utf8'));
const seats = Array.from({ length: PLAYERS }, (_, i) => i);

/** Draws `count` items and shows them; a short draw is a fault of its own. */
function deal(draw, count, show) {
  const items = draw.pick(count);
  if (items.length < count) throw new Error(`only ${items.length} of ${count} items`);
  for (const item of items) { draw.mark(item); show(item.text); }
}

/* Each game: (options of this gathering, show(key)) => void. `show` gets everything that reaches the screen. */
const games = {
  bomb({ storage, seed }, show) {
    const pack = load('bomb'), penalty = load('penalty');
    const questions = createDraw({ pack, buckets: ['naming', 'letters', 'us', 'imagine', 'sound', 'opposite', 'body',
      'three', 'pick', 'slot'], storage, seed, freshFirst: true });
    for (let i = 0; i < BOMB.rounds * BOMB.questions; i += 1) deal(questions, 1, show);
    for (let round = 0; round < BOMB.rounds; round += 1) {
      deal(createDraw({ pack: penalty, buckets: ['body', 'act', 'sound', 'each-other', 'until-next', 'draw', 'talk'],
        storage, seed: seed + round }), 1, show);
    }
  },
  nunchi() { /* no text bank: the cards are numbers */ },
  gauge({ storage, seed }, show) {
    const pack = load('gauge');
    const { scales, mark } = dealScales(pack, turnCount(PLAYERS), { storage, seed });
    for (const [kind, ids] of Object.entries(scales)) {
      for (const id of ids) { mark({ kind, id }); show(pack.buckets[kind].items.find(item => item.n === id).text); }
    }
  },
  together({ storage, seed }, show) {
    const pack = load('together');
    const closing = { decided: { items: pack.buckets.decided.items.filter(item => !DECIDED_SKIP.includes(item.n)) } };
    [...Object.values(KINDS).map(names => [names, pack.buckets]), [['decided'], closing]].forEach(([names, buckets], i) => {
      deal(createDraw({ pack: { game: 'together', buckets }, buckets: names, storage, seed: seed + i }), 1, show);
    });
  },
  mind({ storage, seed, gathering }, show) {
    const pack = load('guess-my-mind');
    const buckets = bucketsOf(pack, null);
    const draw = createDraw({ pack: { game: pack.game, buckets }, buckets: Object.keys(buckets), storage, seed });
    for (const item of pickForMood(draw, ['auto', 'fun', 'tease', 'heart'][gathering % 4], PLAYERS)) {
      draw.mark(item);
      show(item.text);
    }
  },
  mafia({ storage, seed }, show) {
    const pack = load('mafia');
    deal(createDraw({ pack, buckets: ['trust', 'together', 'thanks', 'imagine', 'tonight'], storage, seed }), MAFIA.questions, show);
    const line = createLines({ game: pack.game, storage, seed });
    const some = numbers => pack.buckets['day-out'].items.filter(item => numbers.includes(item.n));
    show(line('first-night', pack.buckets['first-night'].items).text);
    for (let i = 0; i < MAFIA.caught; i += 1) show(line('day-out-caught', some(CAUGHT_LINES)).text);
    for (let i = 0; i < MAFIA.wrong; i += 1) show(line('day-out-wrong', some(WRONG_LINES)).text);
  },
  'ideal-type'({ storage, seed, memory }, show) {
    const pack = load('ideal-type'), random = rng(seed);
    const bank = dealKinds(pack.buckets, { last: memory.extras, storage, seed });
    let state = createCards({ players: seats, bank, last: memory.extras }, random);
    memory.extras = state.extras;
    for (const category of state.categories) {
      const chips = new Map(state.trays[category].map(chip => [chip.id, chip]));
      const buckets = { [category]: { items: [...chips.values()] } };
      const draw = createDraw({ pack: { game: pack.game, buckets }, buckets: [category], storage, seed });
      state.trays[category] = draw.pick(chips.size).map(item => chips.get(item.id));
      if (category === 'either') state.trays[category] = pairsTogether(state.trays[category]);
      const shown = new Map();
      for (const seat of seats) {
        const deck = tray(state, category);
        for (const chip of deck) shown.set(chip.id, chip);
        const most = category === 'strength' ? 3 : category === 'flaw' ? 2 : 1;
        state = take(state, seat, category, deck.slice(0, most).map(chip => chip.id), random);
      }
      for (const chip of shown.values()) { draw.mark({ ...chip, bucket: category }); show(`${category}: ${chip.text}`); }
    }
    const line = createLines({ game: pack.game, storage, seed });
    for (const [bucket, count] of Object.entries(RANKS)) {
      const items = pack.buckets[bucket].items.filter(item => !item.text.includes('표'));
      for (let i = 0; i < count; i += 1) show(line(bucket, items).text);
    }
  },
  'surprise-box'() { /* no text bank: the boxes and special cards are rules */ },
};

/* The two answers of one question side by side, in the order the pairs were first drawn. */
function pairsTogether(chips) {
  const pairs = new Map();
  for (const chip of chips) {
    const key = Math.ceil(chip.n / 2);
    pairs.set(key, [...(pairs.get(key) ?? []), chip]);
  }
  return [...pairs.values()].flatMap(pair => pair.sort((a, b) => a.n - b.n));
}

for (const [name, play] of Object.entries(games)) {
  let reason = '';
  for (let run = 0; run < RUNS && !reason; run += 1) {
    const data = new Map(), storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
    const memory = { extras: [] }, seen = new Map();
    let gathering = 0;
    try {
      for (; gathering < GATHERINGS && !reason; gathering += 1) {
        play({ storage, seed: run * 100 + gathering, gathering, memory }, text => {
          if (seen.has(text)) reason ||= `run ${run}: "${text}" in gathering ${seen.get(text)} and again in ${gathering + 1}`;
          else seen.set(text, gathering + 1);
        });
      }
    } catch (error) {
      reason = `run ${run}, gathering ${gathering + 1}: ${error.message}`;
    }
  }
  console.log(`${name}: ${reason || 0}`);
  if (reason) process.exitCode = 1;
}
