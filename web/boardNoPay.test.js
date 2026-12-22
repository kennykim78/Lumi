/**
 * The group board never shows a card that names who pays (12/21 plan).
 * Observes: computeBoard with the real Korean chemistry pack. Does not observe: rendered screens.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { computeBoard } from './boardView.js';

const pack = { chemistry: JSON.parse(readFileSync(new URL('../content/ko/chemistry.json', import.meta.url), 'utf8')) };

test('computeBoard returns other cards but no whoPays card', () => {
  const members = [['a', '1990-05-17'], ['b', '1992-03-04'], ['c', '1988-11-23'], ['d', '1995-07-01']]
    .map(([id, birth]) => ({ id, birth, nickname: id }));
  const kinds = computeBoard({ id: 'no-pay', members }, pack).cards.map((c) => c.kind);
  assert.ok(kinds.includes('bestMatch'), `board is empty: ${kinds}`);
  assert.ok(!kinds.includes('whoPays'), `pay card shown: ${kinds}`);
});
