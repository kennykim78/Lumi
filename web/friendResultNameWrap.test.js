// Job 149: a long unbroken partner name in the pair result hero must wrap, not widen the page (measured at 320px: 390px before).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./screens/friend.js', import.meta.url), 'utf8');

test('pair result hero: the name column is capped to its parent and the name breaks anywhere', () => {
  const line = src.split('\n').find((l) => l.includes('${esc(c.partnerName)}</div></div>') && l.includes('couple.bondHeadline'));
  assert.ok(line, 'hero name line not found');
  assert.match(line, /<div style="text-align:center;max-width:100%;">/);
  assert.match(line, /font-size:26px;[^"]*overflow-wrap:anywhere;">\$\{esc\(c\.partnerName\)\}/);
});
