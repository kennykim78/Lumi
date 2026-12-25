// Star joining places: 2 to 8 people stay as they were, 9 to 12 follow the approved drawing
// (2026-12-25-stars-9-to-12, Kenny 12/25). Numbers only; no browser layout, so text size is not seen here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FakeNode, byClass } from './boardQueueHarness.js';
import { createStarJoin } from './starJoin.js';

function places(total) {
  globalThis.document = { createElement: (tag) => new FakeNode(tag) };
  const people = Array.from({ length: total }, (_, i) => ({ id: String(i), nickname: String(i) }));
  const el = createStarJoin((key) => key, people, null);
  return byClass(el, 'board-star__star').map((b) => [parseFloat(b.style.left), parseFloat(b.style.top)]);
}

const UP_TO_EIGHT = {
  2: '50 10, 50 82',
  3: '50 10, 81.18 64, 18.82 64',
  4: '50 10, 86 46, 50 82, 14 46',
  5: '50 10, 84.24 34.88, 71.16 75.12, 28.84 75.12, 15.76 34.88',
  6: '50 10, 81.18 28, 81.18 64, 50 82, 18.82 64, 18.82 28',
  7: '50 10, 78.15 23.55, 85.1 54.01, 65.62 78.43, 34.38 78.43, 14.9 54.01, 21.85 23.55',
  8: '50 10, 75.46 20.54, 86 46, 75.46 71.46, 50 82, 24.54 71.46, 14 46, 24.54 20.54',
};

const NINE_UP = {
  9: '50 6, 74 13, 88 37, 85 62, 67 87, 33 87, 15 62, 12 37, 26 13',
  10: '50 6, 74 12.5, 88 35, 88 58, 74 80.5, 50 87, 26 80.5, 12 58, 12 35, 26 12.5',
  11: '50 6, 73 11, 86 30, 89 49, 84 68, 66 87, 34 87, 16 68, 11 49, 14 30, 27 11',
  12: '50 6, 73 10.6, 86 28.6, 89 46.5, 86 64.4, 73 82.4, 50 87, 27 82.4, 14 64.4, 11 46.5, 14 28.6, 27 10.6',
};

test('star places: 2 to 8 people are unchanged, 9 to 12 are the drawn places', () => {
  for (const [total, want] of Object.entries({ ...UP_TO_EIGHT, ...NINE_UP })) {
    assert.equal(places(Number(total)).map((p) => p.join(' ')).join(', '), want, `${total} people`);
  }
});

test('star places 9 to 12: two-line names do not touch and stay inside the card', () => {
  // Sky width x height at 320, 360 and 390 wide screens (height is at least 480).
  const skies = [[258, 480], [286, 480], [316, 505.6]];
  const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const [w, h] of skies) {
    for (const total of [9, 10, 11, 12]) {
      const parts = places(total).map(([left, top]) => {
        const x = left * w / 100;
        const y = top * h / 100 - 26;
        // The 44x46 star, then a two-line name (14px, line height 1.3): four Korean letters and 6px padding
        // make a line about 58px wide inside the 64px button.
        return [[x - 22, y, x + 22, y + 46], [x - 29, y + 46, x + 29, y + 46 + 38.4]];
      });
      parts.forEach((mine, i) => {
        for (const [x0, y0, x1, y1] of mine) {
          // The card gives 12px of side padding around the sky.
          assert.ok(x0 >= -12 && x1 <= w + 12 && y0 >= 0 && y1 <= h, `${total} people, star ${i}, sky ${w}: outside`);
        }
        parts.slice(i + 1).forEach((other, j) => {
          assert.ok(!mine.some((a) => other.some((b) => meet(a, b))), `${total} people, sky ${w}: ${i} and ${i + 1 + j} meet`);
        });
      });
    }
  }
});
