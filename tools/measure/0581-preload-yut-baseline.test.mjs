import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforePreloadBaseline, preloadBaselineLayer } from './0581-preload-yut-baseline.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('0581 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  const file = 'public/index.html', row = preloadBaselineLayer.rows[file];
  const source = read(file);
  assert.ok(!source.includes('\r'), file);
  const old = beforePreloadBaseline(file, source);
  const [now, previous] = row.reverse[0];
  assert.notEqual(old, source);
  assert.equal(old.replace(previous, () => now), source);
  assert.equal(beforePreloadBaseline(file, old), old);
  const edited = source.replace(now, () => 'unregistered\n');
  assert.equal(beforePreloadBaseline(file, edited), edited);
  assert.equal(beforePreloadBaseline(file, source + ' '), old + ' ');
  assert.equal(beforePreloadBaseline('unrelated', 'untouched'), 'untouched');
});

test('0581 removes only the registered baseline keys from parsed JSON', () => {
  const file = 'tools/copy-plain.baseline.json', { addedAt, added } = preloadBaselineLayer.rows[file];
  const at = tree => addedAt.reduce((part, key) => part[key], tree);
  const current = JSON.parse(read(file));
  const expected = structuredClone(current);
  for (const key of Object.keys(added)) delete at(expected)[key];
  assert.notDeepEqual(current, expected);
  assert.deepEqual(beforePreloadBaseline(file, current), expected);
  const edited = structuredClone(current);
  at(edited)['/yut.filled.hello'] = 'label';
  assert.equal(at(beforePreloadBaseline(file, edited))['/yut.filled.hello'], 'label');
});
