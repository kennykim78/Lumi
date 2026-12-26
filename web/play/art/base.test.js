import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { FACE_NAMES, PROP_NAMES, face, prop, seatFace, setRoomPlaces } from './base.js';

const tokens = readFileSync(new URL('../../../public/assets/play-tokens.css', import.meta.url), 'utf8');
const source = readFileSync(new URL('./base.js', import.meta.url), 'utf8');

const all = () => [...FACE_NAMES.map((n) => face(n)), ...PROP_NAMES.map((n) => prop(n))];

/** Tags open and close in order. */
function assertBalanced(markup) {
  const stack = [];
  for (const [, close, name, self] of markup.matchAll(/<(\/?)([a-zA-Z]+)[^<>]*?(\/?)>/g)) {
    if (close) assert.equal(stack.pop(), name, `bad close </${name}>`);
    else if (!self) stack.push(name);
  }
  assert.deepEqual(stack, []);
}

test('eight faces, one per player colour, all different', () => {
  assert.equal(FACE_NAMES.length, 8);
  assert.equal(new Set(FACE_NAMES.map((n) => face(n, { delay: '0' }))).size, 8);
});

test('player order is that of the waiting room (Kenny 12/26, answer 7)', () => {
  assert.deepEqual(FACE_NAMES, ['heart', 'sun', 'cloud', 'block', 'bear', 'rose', 'cap', 'cat']);
});

test('a seat shows the face of its person\'s place in the room', () => {
  assert.equal(seatFace(1), 'sun');
  setRoomPlaces([3, 0, 1]);
  assert.deepEqual([0, 1, 2].map(seatFace), ['block', 'heart', 'sun']);
  setRoomPlaces(null);
  assert.equal(seatFace(0), 'heart');
});

test('props of frames 1-19 are all there', () => {
  assert.deepEqual([...PROP_NAMES].sort(), [
    'bomb', 'mafia', 'idealType', 'noticeCard', 'mindGauge', 'surpriseBox', 'balloon', 'mindMatch', 'decide',
    'people', 'phone', 'onePhone', 'eachPhone',
    'moodFun', 'moodParty', 'moodLove', 'moodHot',
    'handover', 'askTogether', 'askFood', 'askTalk', 'askDoor', 'hourglass', 'spotlight', 'fullTable',
    'endGroup', 'endSparkHeartCloud', 'endHeartSun', 'endGood', 'endSnack', 'endSparkHeartBlock', 'cake',
  ].sort());
});

test('every piece is a decorative, well formed svg', () => {
  for (const markup of all()) {
    assert.match(markup, /^<svg viewBox="0 0 \d+ \d+" width="\d+" height="\d+" aria-hidden="true">.*<\/svg>$/);
    assert.equal(markup.match(/<svg/g).length, 1);
    assertBalanced(markup);
    assert.doesNotMatch(markup, /undefined|NaN|\[object/);
  }
});

test('colours come from tokens only', () => {
  assert.doesNotMatch(source, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  for (const markup of all()) {
    for (const [, value] of markup.matchAll(/(?:fill|stroke)="([^"]*)"/g)) {
      assert.match(value, /^(none|currentColor|var\(--[a-z0-9-]+\))$/);
    }
    for (const [, name] of markup.matchAll(/var\((--[a-z0-9-]+)\)/g)) {
      assert.ok(tokens.includes(`${name}:`), `token ${name} is not defined`);
    }
  }
});

test('no ids to collide and no words that belong in content', () => {
  for (const markup of all()) {
    assert.doesNotMatch(markup, /\sid="|url\(|href=|aria-label/);
    for (const [, text] of markup.matchAll(/>([^<>]+)</g)) assert.match(text, /^\d$/);
  }
});

test('size and animation delay can be set by the caller', () => {
  const markup = face(FACE_NAMES[0], { width: 24, height: 24, delay: '1.5' });
  assert.match(markup, /width="24" height="24"/);
  assert.match(markup, /class="mv" style="--d:-1\.5s"/);
  assert.match(prop('mindMatch', { width: 100, height: 75 }), /width="100" height="75"/);
});

test('unknown names throw', () => {
  assert.throws(() => face('nobody'), /nobody/);
  assert.throws(() => prop('nothing'), /nothing/);
});
