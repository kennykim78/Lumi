import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeBusinessName, businessNameLayer } from './0597-business-name.mjs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0597 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(businessNameLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = read(file);
    const old = beforeBusinessName(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeBusinessName(file, old), old, file);
    let restored = old;
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeBusinessName(file, edited), edited, file);
    assert.equal(beforeBusinessName(file, source + ' '), old + ' ', file);
    const value = JSON.parse(source);
    assert.deepEqual(beforeBusinessName(file, value), JSON.parse(old), file);
    assert.deepEqual(beforeBusinessName(file, { ...value, unrelated: 1 }), { ...JSON.parse(old), unrelated: 1 }, file);
  }
  assert.equal(beforeBusinessName('unrelated', 'untouched'), 'untouched');
});

test('the legal text and the public privacy page carry the business name and no personal name', () => {
  const personal = businessNameLayer.rows['content/ko/legal.json'].reverse[1][1].match(/\/ (.+?),/)[1];
  for (const file of ['content/ko/legal.json', 'public/privacy.html']) {
    const source = read(file);
    assert.ok(source.includes('gluo(글루오)'), file);
    assert.ok(!source.includes(personal), file);
  }
});
