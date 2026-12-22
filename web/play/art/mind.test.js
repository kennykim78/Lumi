/* Pictures of frames 145-166. Observes the markup text only: balance, tokens, no words. Not how it looks. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FACE_NAMES, prop } from './base.js';
import { ICON_NAMES, answers, equal, icon, party, spotlight, torn } from './mind.js';

const tokens = readFileSync(new URL('../../../public/assets/play-tokens.css', import.meta.url), 'utf8');
const [a, b] = FACE_NAMES;
const all = [...ICON_NAMES.map(name => icon(name)), spotlight(a), equal(a, b), party(a, b), torn(prop('askFood')), ...answers('inner', 1)];

test('every picture is one well formed svg with token colours and no words', () => {
  for (const markup of all) {
    assert.match(markup, /^<svg viewBox="0 0 \d+ \d+" width="\d+" height="\d+" aria-hidden="true">.*<\/svg>$/);
    assert.equal(markup.match(/<svg/g).length, 1);
    const stack = [];
    for (const [, close, name, self] of markup.matchAll(/<(\/?)([a-zA-Z]+)[^<>]*?(\/?)>/g)) {
      if (close) assert.equal(stack.pop(), name);
      else if (!self) stack.push(name);
    }
    assert.deepEqual(stack, []);
    assert.doesNotMatch(markup, /undefined|NaN|\sid="|url\(|>[^<>]+</);
    for (const [, value] of markup.matchAll(/(?:fill|stroke)="([^"]*)"/g)) assert.match(value, /^(none|var\(--[a-z0-9-]+\))$/);
    for (const [, name] of markup.matchAll(/var\((--[a-z0-9-]+)\)/g)) assert.ok(tokens.includes(`${name}:`), name);
  }
});

test('an unknown icon throws', () => assert.throws(() => icon('nothing'), /nothing/));

test('a question has four answer pictures or none', () => {
  assert.equal(answers('inner', 1).length, 4);
  assert.equal(new Set(answers('inner', 1)).size, 4);
  assert.equal(answers('inner', 2), null);
  const pack = JSON.parse(readFileSync(new URL('../../../content/ko/_play/guess-my-mind.json', import.meta.url), 'utf8'));
  for (const [bucket, { items }] of Object.entries(pack.buckets)) {
    for (const item of items) {
      const pictures = answers(bucket, item.n);
      if (pictures) assert.equal(pictures.length, item.options.length);
    }
  }
});
