/* The podium of frame 84: equal places stand on blocks of equal height.
 * Observes: the SVG text of stage.js. Does not observe: real layout or painting. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { podium } from './stage.js';

const names = ['bear', 'rose', 'sun'];
/** Block tops and number baselines, in the order first, second, third. */
function read(ranks) {
  const out = podium(names, ranks);
  const top = x => Number(out.match(new RegExp(`<path d="M${x} (\\d+)h`))[1]);
  const text = x => Number(out.match(new RegExp(`<text x="${x}" y="(\\d+)">`))[1]);
  return { tops: [top(110), top(20), top(206)], texts: [text(160), text(65), text(253)] };
}

test('three different places keep the blocks of the mockup', () => {
  assert.deepEqual(read([1, 2, 3]), { tops: [140, 168, 180], texts: [184, 203, 209] });
});

test('equal places get equal blocks', () => {
  assert.deepEqual(read([1, 1, 1]), { tops: [140, 140, 140], texts: [184, 184, 184] });
  assert.deepEqual(read([1, 1, 3]), { tops: [140, 140, 180], texts: [184, 184, 209] });
  assert.deepEqual(read([1, 2, 2]), { tops: [140, 168, 168], texts: [184, 203, 203] });
});
