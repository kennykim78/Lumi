/**
 * engine/element unit tests (lumi-plan-v2 section 3.4 — five elements).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { elementOf, relation, REL_WEIGHT } from './element.js';

test('elementOf: heavenly stem -> element (by year)', () => {
  assert.equal(elementOf('1984-01-01'), 'wood'); // 1984 = jia (wood)
  assert.equal(elementOf('1986-06-06'), 'fire'); // 1986 = bing (fire)
  assert.equal(elementOf('1999-03-15'), 'earth'); // 1999 = ji (earth)
  assert.equal(elementOf('1990-01-01'), 'metal'); // 1990 = geng (metal)
  assert.equal(elementOf('1992-12-31'), 'water'); // 1992 = ren (water)
});

test('relation: wood-fire=generate, wood-earth=control, wood-wood=same', () => {
  assert.equal(relation('wood', 'fire'), 'generate');
  assert.equal(relation('wood', 'earth'), 'control');
  assert.equal(relation('wood', 'wood'), 'same');
});

test('relation: symmetric + neutral cases', () => {
  assert.equal(relation('fire', 'wood'), 'generate'); // both directions
  assert.equal(relation('earth', 'wood'), 'control');
  assert.equal(relation('wood', 'metal'), 'control'); // metal controls wood
  assert.equal(relation('wood', 'water'), 'generate'); // water generates wood
});

test('REL_WEIGHT: generate/same positive, control negative', () => {
  assert.ok(REL_WEIGHT.generate > 0);
  assert.ok(REL_WEIGHT.same > 0);
  assert.equal(REL_WEIGHT.neutral, 0);
  assert.ok(REL_WEIGHT.control < 0);
});
