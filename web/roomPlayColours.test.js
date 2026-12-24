// The waiting room never loads play-tokens.css (web/play/shell.js does, only when a play opens),
// so the flame centre colour must also be in tokens.css, or the SVG fill paints black.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const value = (css, name) => css.match(new RegExp(`(?<![\\w(-])${name}\\s*:\\s*([^;{}]+);`))?.[1].trim();

test('the waiting room flame centre colour is in tokens.css with the approved value', () => {
  assert.ok(read('web/screens/room-waiting.js').includes('fill="var(--wood)"'), 'the flame is observed');
  const approved = value(read('public/assets/play-tokens.css'), '--wood');
  assert.ok(approved);
  assert.equal(value(read('public/assets/tokens.css'), '--wood'), approved);
});

// approved frames 167/168 (2026-12-22_mock-group.html): `.tag{color:var(--party-ink)}`, the head count.
test('the waiting room head count colour is in tokens.css with the approved value', () => {
  assert.ok(read('web/screens/join-waiting.js').includes('color: var(--party-ink)'), 'the count is observed');
  const approved = value(read('public/assets/play-tokens.css'), '--party-ink');
  assert.ok(approved);
  assert.equal(value(read('public/assets/tokens.css'), '--party-ink'), approved);
});
