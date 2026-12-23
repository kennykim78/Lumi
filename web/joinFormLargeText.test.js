/** Join form: with large text the two join modes stack and the invite code wraps instead of being cut. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./screens/join-form.js', import.meta.url), 'utf8');

test('the mode cells and the shown code can wrap', () => {
  assert.match(source, /data-role="modes"[^`]*?style="display:flex;flex-wrap:wrap;/);
  assert.match(source, /data-act="mode"[\s\S]{0,120}style="flex:1 1 6\.5em;/);
  assert.match(source, /class="join-form__code" style="padding:0 var\(--space-xs\);overflow-wrap:anywhere;"/);
});

test('the room nickname keeps its own width next to the default-name tag', () => {
  const create = readFileSync(new URL('./screens/room-create.js', import.meta.url), 'utf8');
  assert.match(create, /display:flex;flex-wrap:wrap;gap:0 8px;[\s\S]{0,80}flex:1 1 4em;/);
});
