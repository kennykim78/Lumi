import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { datePagingRows, beforeDatePaging, beforeDatePagingSource } from './0496-date-paging-copy.mjs';
import { audit, readDocuments, loadBaseline } from '../copy-plain.mjs';

const read = f => beforeViNight(f, readFileSync(new URL('../../' + f, import.meta.url), 'utf8'));
const json = f => JSON.parse(read(f));
test('0496 exact ko/vi leaves, parity, plain copy classification and mutation rejection', () => {
  assert.deepEqual(Object.keys(datePagingRows['i18n/ko.json']), Object.keys(datePagingRows['i18n/vi.json']));
  assert.equal(Object.keys(datePagingRows['i18n/ko.json']).length, 14);
  for (const [file, rows] of Object.entries(datePagingRows)) {
    const current = json(file);
    const before = beforeDatePaging(file, current);
    assert.equal(before.datePaging, undefined);
    assert.deepEqual(beforeDatePaging(file, before), before);
    for (const [key, value] of Object.entries(rows)) {
      assert.equal(current.datePaging[key], value);
      assert.ok(loadBaseline().files['i18n/ko.json']['/datePaging/' + key]);
      assert.doesNotMatch(value, /·|\uFFFD/);
      const bad = structuredClone(current); bad.datePaging[key] += '!';
      assert.throws(() => beforeDatePaging(file, bad), /0496 registered copy/);
    }
  }
  assert.equal(audit(readDocuments(), loadBaseline()).ok, true);
});
test('0496 source reversal retains all prior hashes; every wiring mutation fails', () => {
  const wiring = json('tools/measure/fixtures/0496-date-paging-wiring.json');
  for (const [file, row] of Object.entries(json('tools/measure/fixtures/0496-date-paging-source.json'))) {
    const current = read(file);
    const before = beforeDatePagingSource(file, current);
    assert.equal(createHash('sha256').update(before).digest('hex'), row.beforeSha256, file);
    assert.equal(beforeDatePagingSource(file, before), before);
    for (const [next] of wiring[file]) {
      const bad = current.replace(next, next.slice(0, 1) + '/* mutation */' + next.slice(1));
      assert.notEqual(bad, current);
      assert.throws(() => beforeDatePagingSource(file, bad), /0496 registered wiring/);
    }
  }
});
test('0496 dark launch, existing style tokens, module classification and LF', () => {
  for (const file of ['locale/kr/config.json', 'locale/vn/config.json']) assert.equal(json(file).features.v2DatePaging, false);
  const css = read('public/assets/date-paging.css');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  const tokens = read('public/assets/tokens.css') + read('public/assets/tokens-v2.css');
  for (const [, token] of css.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(tokens.includes(token + ':'), token);
  assert.ok(loadBaseline()._datePagingModules['web/datePaging.js']);
  for (const file of ['web/datePaging.js', 'public/assets/date-paging.css', ...Object.keys(json('tools/measure/fixtures/0496-date-paging-source.json'))]) assert.doesNotMatch(read(file), /\r/, file);
});
