import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { entryScreenRows, beforeEntryScreens, beforeEntryScreensSource } from './0495-entry-screens-copy.mjs';
import { beforeDatePagingSource } from './0496-date-paging-copy.mjs';
import { audit, readDocuments, loadBaseline, leaves } from '../copy-plain.mjs';

const read = file => beforeViNight(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const json = file => JSON.parse(read(file));
const hash = source => createHash('sha256').update(source).digest('hex');

test('0495 ko/vi copy: exact registered leaves, parity, classification and strict reversal', () => {
  const ko = leaves(entryScreenRows['i18n/ko.json']);
  const vi = leaves(entryScreenRows['i18n/vi.json']);
  assert.equal(ko.length, 17);
  assert.deepEqual(ko.map(row => row.key), vi.map(row => row.key));
  for (const file of Object.keys(entryScreenRows)) {
    const current = json(file);
    const before = beforeEntryScreens(file, current);
    assert.deepEqual(beforeEntryScreens(file, before), before);
    for (const [group, keys] of Object.entries(entryScreenRows[file])) for (const [key, value] of Object.entries(keys)) {
      assert.equal(current.entry[group][key], value);
      assert.equal(before.entry[group]?.[key], undefined);
      assert.ok(loadBaseline().files['i18n/ko.json'][`/entry/${group}/${key}`]);
      assert.doesNotMatch(value, /·|\uFFFD|\?\?\?/u);
      const bad = structuredClone(current); bad.entry[group][key] += '!';
      assert.throws(() => beforeEntryScreens(file, bad), /0495 registered copy/);
    }
    assert.equal(before.entry.today.title, current.entry.today.title, 'existing entry title stays unchanged');
    assert.equal(before.v2steps.toStep2, current.v2steps.toStep2, 'legacy off copy stays unchanged');
  }
  assert.equal(audit(readDocuments(), loadBaseline()).ok, true);
});

test('0495 source reversals retain original digests and reject each changed hunk mutation', () => {
  const wiring = json('tools/measure/fixtures/0495-entry-screens-wiring.json');
  for (const [file, row] of Object.entries(json('tools/measure/fixtures/0495-entry-screens-source.json'))) {
    const source = beforeDatePagingSource(file, read(file));
    const before = beforeEntryScreensSource(file, source);
    assert.equal(hash(before), row.beforeSha256, file);
    assert.equal(beforeEntryScreensSource(file, before), before, 'idempotent: ' + file);
    for (const [next] of wiring[file]) {
      const bad = source.replace(next, next.replace('\n', '\n// unregistered change\n'));
      assert.notEqual(bad, source);
      assert.throws(() => beforeEntryScreensSource(file, bad), /0495 registered wiring/);
    }
  }
});

test('0495 styles use existing tokens, contain no hex, and all source additions use LF', () => {
  const css = read('public/assets/entry-screens.css');
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  const tokens = read('public/assets/tokens.css') + read('public/assets/tokens-v2.css');
  for (const [, token] of css.matchAll(/var\((--[\w-]+)\)/g)) assert.ok(tokens.includes(token + ':'), token);
  for (const file of ['web/entryScreen.js', 'web/todayEntry.js', 'web/coupleEntry.js', 'web/groupEntryOrder.js', 'public/assets/entry-screens.css']) {
    assert.doesNotMatch(read(file), /\r/);
    if (file.endsWith('.js')) assert.ok(loadBaseline()._entryScreenModules[file]);
  }
});
