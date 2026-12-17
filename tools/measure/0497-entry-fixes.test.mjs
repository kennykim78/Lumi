import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { entryFixRows, beforeEntryFixes, beforeEntryFixesSource } from './0497-entry-fixes.mjs';
import { loadBaseline } from '../copy-plain.mjs';

const read = file => beforeViNight(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'));
const json = file => JSON.parse(read(file));

test('0497 copy: exact ko/vi leaves, classification and strict reversal', () => {
  assert.deepEqual(Object.keys(entryFixRows['i18n/ko.json']), Object.keys(entryFixRows['i18n/vi.json']));
  for (const [file, rows] of Object.entries(entryFixRows)) {
    const current = json(file);
    const before = beforeEntryFixes(file, current);
    assert.deepEqual(beforeEntryFixes(file, before), before);
    for (const [key, value] of Object.entries(rows)) {
      assert.equal(current.entry.today[key], value);
      assert.equal(before.entry.today[key], undefined);
      assert.ok(loadBaseline().files['i18n/ko.json'][`/entry/today/${key}`]);
      const bad = structuredClone(current); bad.entry.today[key] += '!';
      assert.throws(() => beforeEntryFixes(file, bad), /0497 registered copy/);
    }
  }
});

test('0497 source reversals retain original digests and reject changed wiring', () => {
  const wiring = json('tools/measure/fixtures/0497-entry-fixes-wiring.json');
  for (const [file, row] of Object.entries(json('tools/measure/fixtures/0497-entry-fixes-source.json'))) {
    const source = read(file).replaceAll('\r\n', '\n');
    const before = beforeEntryFixesSource(file, source);
    assert.equal(createHash('sha256').update(before).digest('hex'), row.beforeSha256, file);
    assert.equal(beforeEntryFixesSource(file, before), before, 'idempotent: ' + file);
    for (const [next] of wiring[file].pairs) {
      const bad = source.replace(next, () => next + ' /* changed */' + next);
      assert.notEqual(bad, source);
      assert.throws(() => beforeEntryFixesSource(file, bad), /0497 (registered|unregistered) wiring/);
    }
  }
});
