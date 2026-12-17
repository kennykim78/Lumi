import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fillOrMark } from '../../web/v2ReportKeys.js';

const root = new URL('../../', import.meta.url);
const read = path => beforeViNight(path, readFileSync(new URL(path, root), 'utf8'));
const json = path => JSON.parse(read(path));
const counts = { board: 4, couplealt: 248, ganji: 44, report: 38, step: 207, tarot: 150 };
const tokens = value => [...value.matchAll(/\{[^{}]+\}/gu)].map(m => m[0]).sort();
const hangul = /[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\uac00-\ud7af\ud7b0-\ud7ff]/u;

// These checks preserve structure and tokens; they cannot establish translation
// quality or layout. The source's one Korean-named token is syntax, not copy.
for (const [name, count] of Object.entries(counts)) {
  test(`0490 ${name}: Korean structure, placeholder multiset, Vietnamese copy and LF`, () => {
    const path = `content/vi/_v2/${name}.json`;
    const ko = json(`content/ko/_v2/${name}.json`), vi = json(path);
    assert.equal(Object.keys(ko).length, count);
    assert.deepEqual(Object.keys(vi).sort(), Object.keys(ko).sort());
    assert.doesNotMatch(read(path), /\r/u, path);
    for (const [key, source] of Object.entries(ko)) {
      assert.equal(typeof source, 'string', key);
      assert.equal(typeof vi[key], 'string', key);
      assert.ok(vi[key].trim().length, key);
      assert.deepEqual(tokens(vi[key]), tokens(source), key);
      if (!key.startsWith('_')) {
        // Do not blanket-strip tokens: only this exact source token is exempt.
        const copy = name === 'report' && key === 'report.r_input.1'
          ? vi[key].replace('{받은 항목}', '') : vi[key];
        assert.doesNotMatch(copy, hangul, key);
        assert.doesNotMatch(copy, /\[VI-TODO\]|·/u, key);
      }
    }
  });
}

test('0490 all six packs are present, with standard Can Chi and existing tarot names', () => {
  assert.deepEqual(readdirSync(new URL('content/vi/_v2/', root)).filter(f => f.endsWith('.json')).sort(),
    Object.keys(counts).map(n => `${n}.json`).sort());
  const ganji = json('content/vi/_v2/ganji.json');
  assert.deepEqual(Array.from({ length: 10 }, (_, i) => ganji[`ganji.stem.${i}`]),
    ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý']);
  assert.deepEqual(Array.from({ length: 12 }, (_, i) => ganji[`ganji.branch.${i}`]),
    ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi']);
  const tarot = json('content/vi/_v2/tarot.json');
  for (const [id, card] of Object.entries(json('content/vi/tarot.json').cards)) {
    assert.equal(tarot[`tarot.${id}.display.name`], card.name, id);
  }
});

test('0490 couple alternatives stay distinct within each rotation group', () => {
  const step = json('content/vi/_v2/step.json');
  const groups = new Map();
  for (const [key, value] of Object.entries(json('content/vi/_v2/couplealt.json'))) {
    const base = key.slice('couplealt.'.length).replace(/\.\d+$/u, '');
    assert.equal(typeof step[base], 'string', base);
    if (!groups.has(base)) groups.set(base, [step[base]]);
    groups.get(base).push(value);
  }
  assert.equal(groups.size, 46);
  for (const [key, values] of groups) assert.equal(new Set(values).size, values.length, key);
});

test('0490 source and translation bytes match the registered content lock', () => {
  const lock = json('tools/measure/fixtures/0490-vi-v2-lock.json');
  assert.deepEqual(lock.counts, counts);
  assert.ok(Object.keys(lock.files).length >= 12);
  for (const [path, expected] of Object.entries(lock.files)) {
    assert.equal(createHash('sha256').update(read(path)).digest('hex'), expected, path);
  }
});

test('0490 report tokens resolve to Vietnamese without Korean particle handling', () => {
  const values = {
    birthDate: '1975-03-14', when: '2026-12-16', pillar: 'Giáp Tý',
    startAge: 40, endAge: 49, dayStem: 'Giáp Mộc',
    engineVersion: '1', savedAt: '2026-12-16',
    '받은 항목': 'Ngày sinh đã nhập là 1975-03-14.',
  };
  for (const [key, copy] of Object.entries(json('content/vi/_v2/report.json'))) {
    const rendered = fillOrMark(copy, values);
    assert.deepEqual(rendered.unfilled, [], key);
    assert.doesNotMatch(rendered.text, hangul, key);
    assert.doesNotMatch(rendered.text, /[{}]/u, key);
  }
});
