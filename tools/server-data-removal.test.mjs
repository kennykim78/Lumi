/**
 * Server data removal (plan section 4, T1-T3). Reads the PHP and SQL text only: it does not prove that
 * rows are removed. tools/server-data-removal-harness.mjs runs the real PHP and a throwaway MariaDB.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r/g, '');

/** Body of a top-level PHP function, without comment lines. Throws when the function is missing. */
function body(rel, name) {
  const text = src(rel);
  const from = text.indexOf('\nfunction ' + name + '(');
  assert.ok(from >= 0, name + ' is missing in ' + rel);
  const to = text.indexOf('\n}', from);
  assert.ok(to > from, name + ' has no closing brace');
  return text.slice(from, to).split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
}
/** Position of a needle that must be there. */
function at(text, needle) {
  const i = text.indexOf(needle);
  assert.ok(i >= 0, 'missing: ' + needle);
  return i;
}

test('T1 share_create removes expired cards on every share, after the rate limit, before the insert', () => {
  const fn = body('api/share.php', 'share_create');
  const del = at(fn, "\n    q('DELETE FROM lumi_shares WHERE expires_at < NOW()');");
  assert.ok(!fn.includes('random_int'), 'the delete is still left to chance');
  assert.ok(at(fn, "rate_limit('share_create'") < del);
  assert.ok(del < at(fn, 'INSERT INTO lumi_shares'));
});
