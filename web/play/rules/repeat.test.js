/* Repeats over 26 sessions in the guess-my-mind and pick-together banks.
 * Observes: the real packs; guess-my-mind through draw.js (the seen list the screen uses); for pick-together
 * only the number of usable items per card kind and repeated texts.
 * Does not observe: screens, and the pick-together draw itself. together.js takes each card at random with no
 * seen list, so a card can come again early however large its bank is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDraw } from '../draw.js';
import { pickForMood } from '../screens/mind.js';
import { DECIDED_SKIP, KINDS, PLAYERS } from './together.js';

const load = game => JSON.parse(readFileSync(new URL(`../../../content/ko/_play/${game}.json`, import.meta.url), 'utf8'));
const mind = load('guess-my-mind'), together = load('together');
const SESSIONS = 26;
const QUESTIONS = ['inner', 'seen', 'if', 'likes', 'number'];

test('guess my mind: no question comes twice in 26 sessions of the largest group, with or without romance', () => {
  for (const romance of [false, true]) {
    const buckets = romance ? [...QUESTIONS, 'romance'] : QUESTIONS;
    for (let run = 0; run < 20; run += 1) {
      const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
      const seen = new Set();
      for (let session = 0; session < SESSIONS; session += 1) {
        const draw = createDraw({ pack: mind, buckets, storage, seed: run * 100 + session, romance });
        const items = draw.pick(PLAYERS.max);
        assert.equal(items.length, PLAYERS.max);
        for (const item of items) {
          draw.mark(item);
          assert.ok(!seen.has(item.text), `romance ${romance}, run ${run}, session ${session + 1}: "${item.text}" again`);
          seen.add(item.text);
        }
      }
    }
  }
});

test('guess my mind: each mood gives half from its buckets and still repeats nothing', () => {
  const liked = { fun: ['likes', 'number'], tease: ['seen', 'if'], heart: ['inner', 'if'] };
  for (const [mood, buckets] of Object.entries(liked)) {
    for (const count of [2, 4, PLAYERS.max]) {
      for (let run = 0; run < 10; run += 1) {
        const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
        const seen = new Set();
        for (let session = 0; session < SESSIONS; session += 1) {
          const draw = createDraw({ pack: mind, buckets: QUESTIONS, storage, seed: run * 100 + session });
          const items = pickForMood(draw, mood, count);
          const where = `${mood}, ${count} players, run ${run}, session ${session + 1}`;
          assert.equal(items.length, count, where);
          assert.ok(items.filter(item => buckets.includes(item.bucket)).length >= Math.ceil(count / 2), where);
          for (const item of items) {
            draw.mark(item);
            assert.ok(!seen.has(item.text), `${where}: "${item.text}" again`);
            seen.add(item.text);
          }
        }
      }
    }
  }
});

test('guess my mind: no mood preference draws as before', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const make = () => createDraw({ pack: mind, buckets: QUESTIONS, storage, seed: 7 });
  for (const mood of [null, 'auto']) assert.deepEqual(pickForMood(make(), mood, 5), make().pick(5));
});

test('pick together: every card kind and the closing line have an item for each of 26 sessions', () => {
  const items = bucket => together.buckets[bucket].items;
  const groups = Object.fromEntries(Object.entries(KINDS).map(([kind, buckets]) => [kind, buckets.flatMap(items)]));
  groups.decided = items('decided').filter(item => !DECIDED_SKIP.includes(item.n));
  for (const [name, list] of Object.entries(groups)) {
    const texts = new Set(list.map(item => item.text));
    assert.equal(texts.size, list.length, `${name}: a text is in the bank twice`);
    assert.ok(texts.size >= SESSIONS, `${name}: ${texts.size} usable items for ${SESSIONS} sessions`);
  }
});
