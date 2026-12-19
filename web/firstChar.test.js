// Job 150: name initials keep a whole character (emoji-first names) and no avatar site uses charAt(0) any more.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { firstChar } from './firstChar.js';

test('firstChar: whole first character, empty for missing input', () => {
  assert.equal(firstChar('😀민수'), '😀');
  assert.equal(firstChar('Nguyễn'), 'N');
  assert.equal(firstChar('민수'), '민');
  assert.equal(firstChar(null), '');
  assert.equal(firstChar(undefined), '');
  assert.equal(firstChar(''), '');
});

test('avatar sites use firstChar, not charAt(0)', () => {
  for (const f of ['./app.js', './screens/home.js', './ui/SaveRowCard.js']) {
    const src = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.ok(!/\.charAt\(0\)/.test(src), `${f} still uses charAt(0)`);
    assert.match(src, /import \{ firstChar \} from '\.{1,2}\/firstChar\.js';/, `${f} does not import firstChar`);
  }
});
