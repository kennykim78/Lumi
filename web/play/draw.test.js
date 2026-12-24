// web/play/draw.js and pack.js: seen list, kind mix, pack loading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDraw, SEEN_KEY } from './draw.js';
import { loadPlayPack } from './pack.js';

function memory() {
  const data = new Map();
  return { data, getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
}
const bucket = count => ({ next: count + 1, items: Array.from({ length: count }, (_, i) => ({ n: i + 1, text: 't' + (i + 1) })) });
const pack = (game, sizes) => ({ game, buckets: Object.fromEntries(Object.entries(sizes).map(([k, v]) => [k, bucket(v)])) });
const key = item => `${item.bucket}#${item.n}`;

function play(options, count) {
  const draw = createDraw(options);
  const items = draw.pick(count);
  items.forEach(item => draw.mark(item));
  return items;
}

/** 26 sessions: nothing from the session before, nothing repeats while the bucket still has an unshown item. */
function assertFresh(source, buckets, count, seedBase) {
  const storage = memory();
  const size = Object.fromEntries(buckets.map(name => [name, source.buckets[name].items.length]));
  const cycle = Object.fromEntries(buckets.map(name => [name, new Set()]));
  let previous = new Set();
  for (let session = 0; session < 26; session += 1) {
    const items = play({ pack: source, buckets, storage, seed: seedBase + session }, count);
    assert.equal(items.length, count, `session ${session}`);
    const now = new Set(items.map(key));
    assert.equal(now.size, count, `session ${session} repeats inside itself`);
    for (const item of items) {
      assert.ok(!previous.has(key(item)), `session ${session}: ${key(item)} was in the session before`);
      const shown = cycle[item.bucket];
      if (shown.has(item.n)) {
        const unshown = size[item.bucket] - shown.size;
        const blocked = [...previous].filter(k => k.startsWith(item.bucket + '#')).length;
        assert.ok(unshown === 0 || unshown <= blocked, `session ${session}: ${key(item)} repeats with ${unshown} unshown`);
        // A new round of this bucket. What was on screen last session or in this one counts as shown in it.
        shown.clear();
        for (const other of items.slice(0, items.indexOf(item))) if (other.bucket === item.bucket) shown.add(other.n);
        for (const k of previous) if (k.startsWith(item.bucket + '#')) shown.add(Number(k.split('#')[1]));
      }
      shown.add(item.n);
    }
    previous = now;
  }
  return storage;
}

test('26 seeded sessions: no item two sessions running, no repeat before a bucket is used up', () => {
  assertFresh(pack('x', { a: 23 }), ['a'], 10, 100);
  assertFresh(pack('x', { a: 40, b: 17, c: 31 }), ['a', 'b', 'c'], 9, 7);
});

test('a bucket is shown whole before any item comes again', () => {
  const storage = memory(), source = pack('x', { a: 30 }), all = [];
  for (let session = 0; session < 3; session += 1) all.push(...play({ pack: source, buckets: ['a'], storage, seed: session }, 10).map(i => i.n));
  assert.equal(new Set(all).size, 30);
});

test('last session is left out even when that means the same bucket again', () => {
  const storage = memory(), source = pack('x', { a: 1, b: 4 });
  let previous = new Set();
  for (let seed = 0; seed < 6; seed += 1) {
    const now = new Set(play({ pack: source, buckets: ['a', 'b'], storage, seed }, 2).map(key));
    for (const k of now) assert.ok(!previous.has(k), `session ${seed}: ${k} came twice in a row`);
    previous = now;
  }
});

test('a dealt item counts as seen only after mark()', () => {
  const storage = memory(), source = pack('x', { a: 10 });
  createDraw({ pack: source, buckets: ['a'], storage, seed: 1 }).pick(5);
  assert.equal(storage.data.size, 0);
  play({ pack: source, buckets: ['a'], storage, seed: 1 }, 1);
  assert.deepEqual([...storage.data.keys()], [SEEN_KEY]);
  assert.equal(SEEN_KEY, 'lumi:play:seen:v1');
});

test('two picks in one session never give the same item', () => {
  const draw = createDraw({ pack: pack('x', { a: 12 }), buckets: ['a'], storage: memory(), seed: 3 });
  const first = draw.pick(6), second = draw.pick(6);
  assert.equal(new Set([...first, ...second].map(key)).size, 12);
});

test('same seed and same seen list give the same order', () => {
  const source = pack('x', { a: 30, b: 30 });
  const once = () => createDraw({ pack: source, buckets: ['a', 'b'], storage: memory(), seed: 42 }).pick(8).map(key);
  assert.deepEqual(once(), once());
});

test('bomb mix: limits per form, no form twice in a row, body and romance rules, slot frames differ', () => {
  const source = pack('bomb', { naming: 20, letters: 20, us: 20, sound: 20, body: 20, romance: 20, slot: 20 });
  source.buckets.slot.items.forEach((item, i) => { item.g = 'g' + (i % 4); });
  const all = Object.keys(source.buckets);
  for (let seed = 0; seed < 40; seed += 1) {
    const items = createDraw({ pack: source, buckets: all, storage: memory(), seed, romance: true, limits: { us: 2, romance: 2 }, limit: 3 }).pick(15);
    assert.equal(items.length, 15);
    const count = {};
    items.forEach((item, i) => {
      count[item.bucket] = (count[item.bucket] ?? 0) + 1;
      if (i) assert.notEqual(item.bucket, items[i - 1].bucket);
    });
    assert.ok(Object.values(count).every(n => n <= 3));
    assert.ok((count.us ?? 0) <= 2 && (count.romance ?? 0) <= 2);
    const frames = items.filter(i => i.bucket === 'slot').map(i => i.g);
    assert.equal(new Set(frames).size, frames.length);
  }
  const plain = createDraw({ pack: source, buckets: all, storage: memory(), seed: 5 }).pick(100);
  assert.ok(plain.some(i => i.bucket === 'body'), '12/24 Kenny 결정: body questions are asked whatever the phone says');
  assert.ok(!plain.some(i => i.bucket === 'romance'), 'no romance unless asked');
});

test('the form that opened one of the last three sessions does not open the next', () => {
  const source = pack('x', { a: 99, b: 99, c: 99, d: 99, e: 99 }), storage = memory(), openers = [];
  for (let s = 0; s < 20; s += 1) openers.push(play({ pack: source, buckets: Object.keys(source.buckets), storage, seed: s }, 5)[0].bucket);
  openers.forEach((name, i) => assert.ok(!openers.slice(Math.max(0, i - 3), i).includes(name), `session ${i}: ${openers}`));
});

test('broken or blocked storage loses the list and nothing else', () => {
  const source = pack('x', { a: 5 });
  for (const storage of [null, { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } },
    { getItem: () => '{not json', setItem() {} }, { getItem: () => '{"x.a":7,"x":null}', setItem() {} }]) {
    assert.equal(play({ pack: source, buckets: ['a'], storage, seed: 1 }, 3).length, 3);
  }
});

test('real packs: 26 sessions stay fresh and the list stays small', () => {
  const load = game => JSON.parse(readFileSync(new URL(`../../content/ko/_play/${game}.json`, import.meta.url), 'utf8'));
  const bomb = load('bomb');
  const storage = assertFresh(bomb, ['naming', 'letters', 'us', 'imagine', 'sound', 'opposite', 'three', 'pick', 'slot'], 20, 11);
  assert.ok(storage.getItem(SEEN_KEY).length < 2048, String(storage.getItem(SEEN_KEY).length));
});

test('loadPlayPack keeps a success, retries a failure, times out, and loads a close file only by its full name', async () => {
  const calls = [];
  const reply = body => async url => { calls.push(String(url)); return { ok: true, json: async () => body }; };
  assert.equal(await loadPlayPack('bomb', { fetch: async () => ({ ok: false }) }), null);
  assert.equal(await loadPlayPack('bomb', { fetch: () => new Promise(() => {}), timeoutMs: 5 }), null);
  assert.equal(await loadPlayPack('bomb', { fetch: reply({ nope: 1 }) }), null);
  const good = { game: 'bomb', buckets: {} };
  assert.equal(await loadPlayPack('bomb', { fetch: reply(good) }), good);
  assert.equal(await loadPlayPack('bomb', { fetch: async () => { throw new Error('unused'); } }), good);
  assert.match(calls.at(-1), /\/content\/ko\/_play\/bomb\.json$/);
  const before = calls.length;
  for (const name of ['bomb.', '.close', 'bomb.closed', 'bomb.close.close', 'bomb.open', '../bomb.close', 'bomb/close']) {
    assert.equal(await loadPlayPack(name, { fetch: reply(good) }), null, name);
  }
  assert.equal(calls.length, before);
  const close = JSON.parse(readFileSync(new URL('../../content/ko/_play/guess-my-mind.close.json', import.meta.url), 'utf8'));
  assert.equal(await loadPlayPack('guess-my-mind.close', { fetch: reply(good) }), null, 'the file of another game');
  assert.equal(await loadPlayPack('guess-my-mind.close', { fetch: reply(close) }), close);
  assert.match(calls.at(-1), /\/content\/ko\/_play\/guess-my-mind\.close\.json$/);
  assert.equal(await loadPlayPack('guess-my-mind', { fetch: async () => ({ ok: false }) }), null, 'the two are kept apart');
});
