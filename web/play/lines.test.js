// web/play/lines.js: lines that do not come back in the next games; only numbers are kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLines } from './lines.js';

const items = Array.from({ length: 5 }, (_, i) => ({ n: i + 1, text: `line ${i + 1}` }));
const memory = () => { const data = new Map(); return { data, getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }; };

test('five games, five lines; the sixth starts over', () => {
  const storage = memory(), got = [];
  for (let seed = 1; seed <= 6; seed += 1) got.push(createLines({ game: 'x', storage, seed })('a', items).n);
  assert.equal(new Set(got.slice(0, 5)).size, 5);
  assert.ok(items.some(i => i.n === got[5]));
  assert.doesNotMatch([...storage.data.values()].join(''), /line \d/);
});

test('within one game a bucket is used up before a line comes back; buckets do not touch each other', () => {
  const line = createLines({ game: 'x', storage: memory(), seed: 1 });
  const got = Array.from({ length: 11 }, () => line('a', items).n);
  assert.equal(new Set(got.slice(0, 5)).size, 5);
  assert.equal(new Set(got.slice(5, 10)).size, 5);
  assert.equal(line('b', items.slice(0, 1)).n, 1);
});

test('a phone that keeps nothing still gets lines; an empty bucket is an error', () => {
  const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  assert.ok(createLines({ game: 'x', storage: broken, seed: 1 })('a', items).text);
  assert.throws(() => createLines({ game: 'x', storage: memory() })('a', []), /too few lines/);
});
