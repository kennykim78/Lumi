/** Person detail week row: at large text the day labels wrap instead of widening the page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('the weekday row can wrap', () => {
  const source = readFileSync(new URL('./screens/people-detail.js', import.meta.url), 'utf8');
  assert.match(source, /data-role="days" style="display:flex;flex-wrap:wrap;gap:0 4px;/);
});
