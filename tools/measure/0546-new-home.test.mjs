import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newHome, newHomeHash, beforeNewHome } from './0546-new-home.mjs';
import { beforeKennyCopy } from './0548-kenny-copy.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0546 restores the base bytes of every registered file', () => {
  for (const [file, [before, after]] of Object.entries(newHome.rows)) {
    assert.equal(newHomeHash(beforeKennyCopy(file, read(file))), after, file); // 0548 is reversed first
    assert.equal(newHomeHash(beforeNewHome(file, read(file))), before, file);
  }
});

test('0546 never turns an unregistered edit into the base bytes', () => {
  for (const [file, [before]] of Object.entries(newHome.rows)) {
    assert.notEqual(newHomeHash(beforeNewHome(file, read(file) + ' ')), before, file);
    assert.equal(beforeNewHome(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeNewHome('engine/seed.js', 'untouched'), 'untouched');
});

test('0546 reverses parsed JSON and keeps unrelated values', () => {
  for (const file of Object.keys(newHome.rows).filter(name => name.endsWith('.json'))) {
    const old = JSON.parse(beforeNewHome(file, read(file)));
    assert.deepEqual(beforeNewHome(file, JSON.parse(read(file))), old, file);
    assert.deepEqual(beforeNewHome(file, { ...JSON.parse(read(file)), unrelated: 1 }), { ...old, unrelated: 1 }, file);
  }
});
