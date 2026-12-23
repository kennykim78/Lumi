import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kennyCopy, kennyCopyHash, beforeKennyCopy } from './0548-kenny-copy.mjs';
import { beforeMockRestore } from './0549-mock-restore.mjs';

const read = file => beforeMockRestore(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // 0549 is reversed first

test('0548 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(kennyCopy.rows)) {
    const source = read(file), old = beforeKennyCopy(file, source);
    assert.equal(kennyCopyHash(source), after, file);
    assert.equal(kennyCopyHash(old), before, file);
    assert.equal(beforeKennyCopy(file, old), old, file);
    assert.notEqual(kennyCopyHash(beforeKennyCopy(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeKennyCopy(file, edited), edited, file);
    assert.equal(beforeKennyCopy(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeKennyCopy('engine/seed.js', 'untouched'), 'untouched');
});

test('0548 reverses parsed JSON and keeps unrelated values', () => {
  for (const file of Object.keys(kennyCopy.rows).filter(name => name.endsWith('.json'))) {
    const old = JSON.parse(beforeKennyCopy(file, read(file)));
    assert.deepEqual(beforeKennyCopy(file, JSON.parse(read(file))), old, file);
    assert.deepEqual(beforeKennyCopy(file, { ...JSON.parse(read(file)), unrelated: 1 }), { ...old, unrelated: 1 }, file);
  }
});
