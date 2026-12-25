/**
 * Group room: near-equal names and room times (plan 12/25, section 3). Reads the PHP source with
 * comments removed; it does not run PHP (tools/group-room-harness.mjs does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/** Block and line comments out, strings kept (same order of alternatives as a PHP reader would take). */
const code = readFileSync(new URL('../api/room.php', import.meta.url), 'utf8')
  .replace(/('(?:\\[\s\S]|[^'\\])*'|"(?:\\[\s\S]|[^"\\])*")|\/\*[\s\S]*?\*\/|(?:\/\/|#)[^\n]*/g, (m, str) => str ?? '');

const body = (name) => {
  const from = code.indexOf('function ' + name + '(');
  assert.notEqual(from, -1, name + ' not found');
  const to = code.indexOf('\nfunction ', from + 1);
  return code.slice(from, to === -1 ? code.length : to);
};

test('RN1 a returning guest is matched by the exact bytes of the name', () => {
  const join = body('room_join');
  assert.match(join, /CAST\(nickname AS BINARY\)\s*<=>\s*CAST\(\? AS BINARY\)/);
  assert.doesNotMatch(join, /\bnickname\s*<=>\s*\?/);
});

test('RN2 room.php reads no database time with the PHP clock', () => {
  assert.deepEqual(code.match(/strtotime\(/g) ?? [], []);
});

test('RN3 the database converts created, expires and opened times', () => {
  for (const column of ['created_at', 'expires_at']) {
    assert.match(body('room_get'), new RegExp('UNIX_TIMESTAMP\\(' + column + '\\)'), 'get ' + column);
  }
  assert.match(body('room_get'), /UNIX_TIMESTAMP\(opened_at\)/, 'get opened_at');
  assert.match(body('room_update'), /UNIX_TIMESTAMP\(opened_at\)/, 'update opened_at');
});
