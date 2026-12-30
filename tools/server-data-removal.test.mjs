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

test('T2 save_clear only updates or deletes the owner\'s own row, it never inserts', () => {
  const fn = body('api/save.php', 'save_clear');
  at(src('api/save.php'), "case 'clear':");
  at(fn, 'UPDATE IGNORE saved_people');
  at(fn, 'DELETE FROM saved_people');
  assert.equal((fn.match(/owner_id = \?/g) || []).length, 2, 'both statements must be scoped to the owner');
  assert.ok(!/INSERT/i.test(fn), 'clear can create a row');
  assert.ok(at(fn, "rate_limit('save_clear'") < at(fn, 'UPDATE IGNORE'));
  at(src('api/ratelimit.php'), "'save_clear'");
});

test('T3 saved people are removed 1 year after the last save or edit, on create and list', () => {
  const clean = body('cron/cleanup.php', 'cleanup_old_saved_people');
  at(clean, 'DELETE FROM saved_people');
  at(clean, 'WHERE updated_at < NOW() - INTERVAL 1 YEAR');
  at(clean, 'OR (updated_at IS NULL AND created_at < NOW() - INTERVAL 1 YEAR)');
  assert.ok(!/\b(date|time|strtotime)\(/.test(clean), 'the PHP clock is used');
  at(src('cron/cleanup.php'), '= cleanup_old_saved_people();');

  at(src('api/save.php'), "require_once __DIR__ . '/../cron/cleanup.php';");
  const create = body('api/save.php', 'save_create');
  const inCreate = at(create, 'cleanup_old_saved_people();');
  assert.ok(at(create, "rate_limit('save_create'") < inCreate);
  assert.ok(inCreate < at(create, 'INSERT INTO saved_people'));
  at(create, 'relation, updated_at)');
  at(create, 'updated_at = IF(owner_id = VALUES(owner_id), NOW(), updated_at)');

  const list = body('api/save.php', 'save_list');
  const inList = at(list, 'cleanup_old_saved_people();');
  assert.ok(at(list, "rate_limit('save_list'") < inList);
  assert.ok(inList < at(list, 'FROM saved_people'));

  at(body('api/save.php', 'save_upgrade'), 'updated_at = NOW()');
  assert.ok(!body('api/save.php', 'save_invite').includes('updated_at'), 'invite moves the date');

  const schema = src('sql/schema.sql');
  const table = schema.slice(at(schema, 'CREATE TABLE IF NOT EXISTS saved_people'));
  const def = table.slice(0, at(table, 'ENGINE='));
  assert.match(def, /\n\s*updated_at\s+DATETIME\s+DEFAULT NULL,/);
  at(def, 'KEY idx_saved_age (updated_at, created_at)');
  const migrate = src('sql/migrate.sql');
  at(migrate, 'ALTER TABLE saved_people ADD COLUMN IF NOT EXISTS updated_at DATETIME DEFAULT NULL;');
  at(migrate, 'ALTER TABLE saved_people ADD INDEX IF NOT EXISTS idx_saved_age (updated_at, created_at);');
});

test('T5 unanswered invites expire after 30 days, at most 30 open per owner', () => {
  const clean = body('cron/cleanup.php', 'cleanup_old_saved_people');
  // empty invite rows are deleted; the other rows only lose the link
  assert.match(clean, /DELETE FROM saved_people\s+WHERE upgrade_token IS NOT NULL AND invited_at < NOW\(\) - INTERVAL 30 DAY\s+AND birth = '' AND nickname IS NULL/);
  assert.match(clean, /UPDATE saved_people SET upgrade_token = NULL, push_token = NULL\s+WHERE upgrade_token IS NOT NULL AND invited_at < NOW\(\) - INTERVAL 30 DAY'/);
  at(clean, 'SET invited_at = NOW() WHERE upgrade_token IS NOT NULL AND invited_at IS NULL');

  at(body('api/save.php', 'save_upgrade'), 'AND (invited_at IS NULL OR invited_at >= NOW() - INTERVAL 30 DAY)');

  at(src('api/save.php'), 'const INVITE_OPEN_MAX = 30;');
  const invite = body('api/save.php', 'save_invite');
  const swept = at(invite, 'cleanup_old_saved_people();');
  const cut = at(invite, '>= INVITE_OPEN_MAX');
  assert.ok(swept < cut && cut < at(invite, 'SET upgrade_token = ?, invited_at = NOW()'));
  at(invite, 'ORDER BY invited_at LIMIT');
});

test('T1 share_create removes expired cards on every share, after the rate limit, before the insert', () => {
  const fn = body('api/share.php', 'share_create');
  const del = at(fn, "\n    q('DELETE FROM lumi_shares WHERE expires_at < NOW()');");
  assert.ok(!fn.includes('random_int'), 'the delete is still left to chance');
  assert.ok(at(fn, "rate_limit('share_create'") < del);
  assert.ok(del < at(fn, 'INSERT INTO lumi_shares'));
});

test('T4 request-limit rows (IP address and count) are due for removal after 2 HOURS', () => {
  const limit = src('api/ratelimit.php');
  at(body('api/ratelimit.php', 'rate_limit'), "'DELETE FROM lumi_rate_limits WHERE window_start < ?',");
  at(limit, '[$now - (2 * $window)]');
  const windows = [...limit.matchAll(/'window' => (\d+)\]/g)].map((m) => m[1]);
  assert.ok(windows.length > 0 && windows.every((w) => w === '3600'), windows.join());
  for (const file of ['report', 'room', 'save', 'share']) {
    const calls = [...src(`api/${file}.php`).matchAll(/rate_limit\('\w+', \d+, (\d+)\)/g)].map((m) => m[1]);
    assert.ok(calls.length > 0 && calls.every((w) => w === '3600'), file + ': ' + calls.join());
  }
});
