// Pure presentation rules only; no claims about real people or browser layout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pairDice, pairTopic, closingKey, pairPackReady } from './groupPair.js';
const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/group-talk.json', import.meta.url), 'utf8'));

test('pair dice are stable for sorted ids and day, without mutating the pair', () => {
  const ids = Object.freeze(['host', 'a']);
  const dice = pairDice(ids, '2026-12-22');
  assert.deepEqual(dice, [0, 4], 'groupDice namespace and canonical pair encoding are locked');
  assert.deepEqual(pairDice(ids, '2026-12-23'), [4, 2]);
  assert.deepEqual(dice, pairDice(['a', 'host'], '2026-12-22'));
  assert.deepEqual(dice, pairDice(ids, '2026-12-22'));
  const outcomes = new Set();
  for (let day = 1; day <= 28; day++) {
    const faces = pairDice(ids, `2026-12-${String(day).padStart(2, '0')}`);
    assert.equal(faces.length, 2);
    assert.ok(faces.every(n => Number.isInteger(n) && n >= 0 && n < 6));
    outcomes.add(faces.join(','));
  }
  assert.ok(outcomes.size > 1);
  assert.notDeepEqual(pairDice(['a', 'b'], '2026-12-22'), dice);
});

test('invalid pair ids, dates and dice fail closed', () => {
  for (const ids of [null, [], ['a'], ['a', 'a'], ['', 'b'], ['a', 'b', 'c'], [, 'a'], new Array(2)]) assert.equal(pairDice(ids, '2026-12-22'), null);
  for (const day of [undefined, '', 'today', '2026-13-01', '2026-02-30']) assert.equal(pairDice(['a', 'b'], day), null);
  for (const faces of [null, [], [0], [0, 6], [-1, 0], [0, 1.5], ['1', 2], [, 1], new Array(2)]) assert.equal(pairTopic(faces), null);
});

test('all 36 dice pairs map to a reviewed topic, symmetrically', () => {
  const seen = new Set();
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) {
    const key = pairTopic([a, b]);
    assert.equal(key, pairTopic([b, a]));
    assert.ok(pack[key]); seen.add(key);
  }
  assert.equal(seen.size, 6);
  assert.equal(pairTopic([0, 0]), 'pair.topic.0');
  assert.equal(pairTopic([0, 5]), 'pair.topic.5');
  assert.equal(pairTopic([5, 5]), 'pair.topic.4');
});

test('closing follows the existing element relation and never adds a fallback or score', () => {
  assert.equal(closingKey('wood', 'fire'), 'pair.close.generate');
  assert.equal(closingKey('wood', 'earth'), 'pair.close.control');
  assert.equal(closingKey('wood', 'wood'), 'pair.close.same');
  for (const a of ['wood', 'fire', 'earth', 'metal', 'water']) for (const b of ['wood', 'fire', 'earth', 'metal', 'water']) {
    assert.equal(closingKey(a, b), closingKey(b, a)); assert.ok(pack[closingKey(a, b)]);
  }
  assert.equal(closingKey(null, 'wood'), null);
  assert.equal(closingKey(undefined, undefined), null);
  assert.ok(pack['pair.close.neutral']);
});

test('every required pair copy key is checked, including untranslated Vietnamese', () => {
  assert.equal(pairPackReady(pack), true);
  assert.equal(pairPackReady(JSON.parse(readFileSync(new URL('../content/vi/_talk/group-talk.json', import.meta.url), 'utf8'))), false);
  for (const key of Object.keys(pack).filter(k => k.startsWith('pair.'))) {
    for (const value of [undefined, '', ' ', 1]) assert.equal(pairPackReady({ ...pack, [key]: value }), false, key);
  }
  assert.equal(pairPackReady(null), false);
});

test('topics and closings have an exact reviewed positive or neutral wording', () => {
  const reviewed = {
    'topic.0': '요즘 가장 웃겼던 일을 이야기해 주세요.',
    'topic.1': '좋아하는 계절과 그 까닭을 이야기해 주세요.',
    'topic.2': '최근에 재미있게 본 영상을 이야기해 주세요.',
    'topic.3': '쉬는 날 즐겨 하는 일을 이야기해 주세요.',
    'topic.4': '한 번 배워 보고 싶은 취미를 이야기해 주세요.',
    'topic.5': '좋아하는 동물과 그 까닭을 이야기해 주세요.',
    'close.generate': '두 분은 새로운 일을 시작할 때 서로 응원해 줄 수 있어요.',
    'close.same': '두 분은 비슷한 점을 찾으며 편하게 이야기할 수 있어요.',
    'close.control': '두 분은 서로 다른 점을 알아가며 도와줄 수 있어요.',
    'close.neutral': '두 분은 서로의 이야기를 들으며 더 알아갈 수 있어요.',
  };
  for (const [key, value] of Object.entries(reviewed)) assert.equal(pack[`pair.${key}`], value);
  assert.deepEqual(Object.keys(pack).filter(k => /^pair\.(topic|close)\./.test(k)).sort(), Object.keys(reviewed).map(k => `pair.${k}`).sort());
});
