import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforePushOn, pushOnLayer } from './0598-push-on.mjs';

const read = (file) => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0598 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(pushOnLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = read(file);
    const old = beforePushOn(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforePushOn(file, old), old, file);
    let restored = old;
    for (const [now, previous, count] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, count + 1, file);
      restored = restored.replaceAll(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforePushOn(file, edited), edited, file);
    assert.equal(beforePushOn(file, source + ' '), old + ' ', file);
    if (!file.endsWith('.json')) continue;
    const value = JSON.parse(source); // Read as an object by older tests.
    assert.deepEqual(beforePushOn(file, value), JSON.parse(old), file);
    assert.deepEqual(beforePushOn(file, { ...value, unrelated: 1 }), { ...JSON.parse(old), unrelated: 1 }, file);
  }
  assert.equal(beforePushOn('unrelated', 'untouched'), 'untouched');
});

test('push is on in kr and vn together with its privacy text', () => {
  const on = (country) => JSON.parse(read(`locale/${country}/config.json`)).features.v2Push;
  assert.equal(on('kr'), true);
  assert.equal(on('vn'), true); // Kenny 2027-01-01: the vn screens match kr.
  for (const file of ['content/vi/legal.json', 'public/privacy.vi.html']) assert.ok(read(file).includes('Firebase'), file);
  for (const file of ['content/ko/legal.json', 'public/privacy.html']) {
    const source = read(file);
    for (const text of ['(14) 앱 알림', '앱 알림 전달을 위한 목적으로만', '알림 주소는 방을 만들 때', 'Firebase를 통한 앱 알림 전달']) {
      assert.ok(source.includes(text), `${file}: ${text}`);
    }
  }
});
