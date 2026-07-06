import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AXIS_DIRECTION,
  axisDirection,
  bandDot,
  BAND_DOT,
  axesToBarItems,
  directionCounts,
} from './signal.js';

test('axisDirection: maps known structure keys per axis', () => {
  assert.equal(axisDirection('zodiac', 'samhap'), 'up');
  assert.equal(axisDirection('zodiac', 'chung'), 'down');
  assert.equal(axisDirection('element', 'aFeedsB'), 'up');
  assert.equal(axisDirection('element', 'aControlsB'), 'down');
  assert.equal(axisDirection('saju', 'complement'), 'up');
  assert.equal(axisDirection('saju', 'amplify'), 'flat');
  assert.equal(axisDirection('star', 'tension'), 'down');
  assert.equal(axisDirection('tarot', 'upright'), 'up');
  assert.equal(axisDirection('tarot', 'reversed'), 'down');
});

test('axisDirection: unknown axis/key falls back to flat', () => {
  assert.equal(axisDirection('zodiac', 'nope'), 'flat');
  assert.equal(axisDirection('mystery', 'samhap'), 'flat');
  assert.equal(axisDirection(undefined, undefined), 'flat');
});

test('AXIS_DIRECTION: mirrors engine shape (5 axes)', () => {
  assert.deepEqual(
    Object.keys(AXIS_DIRECTION).sort(),
    ['element', 'saju', 'star', 'tarot', 'zodiac']
  );
});

test('bandDot: distinct dot per band + safe fallback', () => {
  assert.equal(bandDot('good'), BAND_DOT.good);
  assert.equal(bandDot('mid'), BAND_DOT.mid);
  assert.equal(bandDot('caution'), BAND_DOT.caution);
  assert.equal(bandDot('unknown'), BAND_DOT.mid);
  assert.notEqual(bandDot('good'), bandDot('caution'));
});

test('axesToBarItems: converts relationAxes axes → labeled directional items', () => {
  const rax = {
    axes: [
      { axis: 'zodiac', key: 'samhap', text: 'x' },
      { axis: 'element', key: 'aControlsB', text: '' },
      { axis: 'tarot', key: 'reversed' },
    ],
  };
  const items = axesToBarItems(rax, (a) => 'L:' + a);
  assert.deepEqual(items, [
    { label: 'L:zodiac', direction: 'up' },
    { label: 'L:element', direction: 'down' },
    { label: 'L:tarot', direction: 'down' },
  ]);
});

test('axesToBarItems: empty/malformed input → []', () => {
  assert.deepEqual(axesToBarItems(null, (a) => a), []);
  assert.deepEqual(axesToBarItems({}, (a) => a), []);
});

test('directionCounts: tallies up/flat/down', () => {
  const items = [
    { direction: 'up' },
    { direction: 'up' },
    { direction: 'flat' },
    { direction: 'down' },
    { direction: 'weird' },
  ];
  assert.deepEqual(directionCounts(items), { up: 2, flat: 2, down: 1 });
});
