#!/usr/bin/env node
/**
 * Server data removal (plan 1-3): manual check against real PHP and a throwaway MariaDB. Not part of npm test.
 *
 * Node runs on Windows; mariadbd, its client and PHP run inside WSL as the normal user (no sudo, no
 * service). Starts its own mariadbd (fresh data folder under WSL /tmp, port 3307) and `php -S` (working
 * tree, and OLD_REF for the old-PHP-on-new-table check). A temp config is injected with auto_prepend_file,
 * so api/config.local.php is never read. It stops if a port is already taken and ends only the processes it
 * started, by the process id each one wrote into the data folder.
 *
 * Exit code 0 only when there is no FAIL and no INVALID. INVALID = a database read came back without its
 * end mark, so nothing can be concluded (mysql.exe can return empty output).
 *
 * Does not see: the live server (versions, time zone, column list, cron), concurrent requests,
 * the client, a 1-year boundary that crosses 29 February differently on the live clock.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname, normalize, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THROWAWAY, assertThrowawayTarget } from './server-data-removal-guard.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OLD_REF = process.env.LUMI_HARNESS_OLD || '6dbeb1c4';
const DISTRO = process.env.LUMI_WSL_DISTRO || 'Ubuntu';
const MYSQLD = '/usr/sbin/mariadbd';
const MYSQL = '/usr/bin/mariadb';
const INSTALL_DB = '/usr/bin/mariadb-install-db';
const PHP = '/usr/bin/php';
/** Arguments for wsl.exe that run one Linux program without a shell in between. */
const inWsl = (args) => ['-d', DISTRO, '--exec', ...args];
const wsl = (args, opts = {}) => spawnSync('wsl.exe', inWsl(args), { encoding: 'utf8', ...opts });
/** A Windows drive path as WSL sees it. */
const wslPath = (p) => p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (m, d) => '/mnt/' + d.toLowerCase());
const DB_HOST = THROWAWAY.host;
const DB_PORT = THROWAWAY.port;
const NEW_PORT = 8801;
const OLD_PORT = 8802;
const [DB] = THROWAWAY.dbs;
const TMP_PREFIX = THROWAWAY.tmpPrefix;
const END = '__END__';

const children = [];
let tmp = null; // Windows temp folder: config, prepend file, old PHP tree.
let dbDir = null; // WSL temp folder: data folder, socket, process id files.
const pidFiles = [];
const counts = { PASS: 0, FAIL: 0, INVALID: 0 };
let badReads = [];

function check(name, ok, detail = '') {
  const status = badReads.length ? 'INVALID' : (ok ? 'PASS' : 'FAIL');
  counts[status] += 1;
  console.log(status + ' ' + name + (badReads.length ? ' [' + badReads.join(' | ') + ']' : '') + (status === 'PASS' || !detail ? '' : ' | ' + detail));
  badReads = [];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function portTaken(port) {
  return new Promise((resolve) => {
    const s = createConnection({ host: '127.0.0.1', port });
    s.once('connect', () => { s.destroy(); resolve(true); });
    s.once('error', () => resolve(false));
  });
}

function mysql(sql, db = DB) {
  const args = [MYSQL, '--no-defaults', '--protocol=tcp', '-h', DB_HOST, '-P', String(DB_PORT), '-u', 'root', '--batch', '--skip-column-names', '--default-character-set=utf8mb4'];
  if (db) args.push(db);
  const r = wsl(args, { input: sql });
  return { code: r.status, out: (r.stdout || '').replace(/\r/g, '').trim(), err: (r.stderr || '').trim() };
}

/** A read that can tell "no rows" from "no answer". */
function read(sql, db = DB) {
  const r = mysql(sql.replace(/;?\s*$/, ';') + "\nSELECT '" + END + "';", db);
  const lines = r.out.split('\n');
  if (r.code !== 0 || lines.pop() !== END) {
    badReads.push('read failed: ' + sql.slice(0, 60) + ' ' + r.err.slice(0, 120));
    return '';
  }
  return lines.join('\n');
}

/** A write that must succeed, otherwise the run has no meaning. */
function write(sql, db = DB) {
  const r = mysql(sql, db);
  if (r.code !== 0) throw new Error('setup SQL failed: ' + sql.slice(0, 100) + ' ' + r.err);
}

function gitShow(rel, ref) {
  const r = spawnSync('git', ['show', ref + ':' + rel], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('git show ' + ref + ':' + rel + ' failed: ' + r.stderr);
  return r.stdout;
}

/** Starts a WSL program that first writes its own process id to `name`.pid in the data folder. */
function start(name, args) {
  const pidFile = dbDir + '/' + name + '.pid';
  pidFiles.push(pidFile);
  const c = spawn('wsl.exe', inWsl(['sh', '-c', 'echo $$ > "$0"; exec "$@"', pidFile, ...args]), { stdio: 'ignore', windowsHide: true });
  children.push(c);
  return c;
}

/** Listening inside WSL, which the Windows side cannot be relied on to see. */
const wslPortTaken = (port) => wsl(['ss', '-ltnH', 'sport = :' + port]).stdout.trim() !== '';

async function waitFor(fn, what) {
  for (let i = 0; i < 60; i += 1) {
    if (await fn()) return;
    await sleep(500);
  }
  throw new Error(what + ' did not start');
}

async function api(port, file, action, body) {
  const res = await fetch('http://127.0.0.1:' + port + '/api/' + file + '?action=' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { json = null; }
  return { status: res.status, body: json || {}, text };
}
const save = (action, body, port = NEW_PORT) => api(port, 'save.php', action, body);
const share = (body) => api(NEW_PORT, 'share.php', 'create', body);

const OWNER = 'anon_harness-owner-1';
const OTHER = 'anon_harness-owner-2';
const pid = (n) => 'p_00000000-0000-4000-8000-' + String(n).padStart(12, '0');
const q = (v) => (v === null ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'");

/** Ages are days, or null to leave updated_at empty. */
function insertPerson({ n, owner = OWNER, birth = '1990-01-01', nickname = 'n' + n, created = 0, updated }) {
  const cols = ['id', 'owner_id', 'birth', 'nickname', 'relation', 'created_at'];
  const vals = [q(pid(n)), q(owner), q(birth), q(nickname), "'friend'", 'NOW() - INTERVAL ' + Number(created) + ' DAY'];
  if (updated !== undefined) {
    cols.push('updated_at');
    vals.push(updated === null ? 'NULL' : 'NOW() - INTERVAL ' + Number(updated) + ' DAY');
  }
  write('INSERT INTO saved_people (' + cols.join(',') + ') VALUES (' + vals.join(',') + ');');
}
const exists = (n) => read('SELECT COUNT(*) FROM saved_people WHERE id = ' + q(pid(n))) === '1';
const birthOf = (n) => read('SELECT birth FROM saved_people WHERE id = ' + q(pid(n)));
/** Age of updated_at in days, 'NULL' when empty. */
const ageOf = (n) => read("SELECT IFNULL(TIMESTAMPDIFF(DAY, updated_at, NOW()), 'NULL') FROM saved_people WHERE id = " + q(pid(n)));

/** One schema fact as text, for both the old table and a fresh one. */
const newSchema = (db) => read("SELECT CONCAT((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='" + db
  + "' AND table_name='saved_people' AND column_name='updated_at' AND is_nullable='YES'), ':', (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema='"
  + db + "' AND table_name='saved_people' AND index_name='idx_saved_age'))", db);

async function setup() {
  assertThrowawayTarget({ host: DB_HOST, port: DB_PORT, db: DB });
  console.log('TARGET host=' + DB_HOST + ' port=' + DB_PORT + ' db=' + DB);
  for (const p of [MYSQLD, MYSQL, INSTALL_DB, PHP]) if (wsl(['test', '-x', p]).status !== 0) throw new Error('missing in WSL: ' + p);
  for (const port of [DB_PORT, NEW_PORT, OLD_PORT]) if (wslPortTaken(port) || await portTaken(port)) throw new Error('port ' + port + ' is already in use');

  tmp = mkdtempSync(join(tmpdir(), TMP_PREFIX));
  const made = wsl(['mktemp', '-d', '/tmp/' + TMP_PREFIX + 'XXXXXX']);
  if (made.status !== 0) throw new Error('mktemp failed: ' + made.stderr);
  dbDir = made.stdout.trim();
  const datadir = dbDir + '/mdb';
  const inst = wsl([INSTALL_DB, '--no-defaults', '--datadir=' + datadir, '--auth-root-authentication-method=normal', '--skip-test-db']);
  if (inst.status !== 0) throw new Error('mariadb-install-db failed: ' + inst.stderr);
  start('mariadbd', [MYSQLD, '--no-defaults', '--datadir=' + datadir, '--port=' + DB_PORT, '--bind-address=127.0.0.1',
    '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  await waitFor(() => mysql('SELECT 1;', null).code === 0, 'mariadbd');
  // The server that answers must be the one started above, before anything is written to it.
  const [seenPort, seenDir] = read('SELECT @@port, @@datadir', null).split('\t');
  assertThrowawayTarget({ host: DB_HOST, port: Number(seenPort), db: DB, tmpRoot: dbDir, datadir: seenDir || '' });
  console.log('SERVER port=' + seenPort + ' datadir=' + seenDir);
  write('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);

  const cfg = join(tmp, 'cfg.php');
  const limits = ['share_create', 'save_create', 'save_list', 'save_clear', 'save_invite', 'save_upgrade']
    .map((k) => "'" + k + "' => ['limit' => 100000, 'window' => 3600]").join(', ');
  writeFileSync(cfg, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DB
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev', 'ratelimit' => [" + limits + "]];\n");
  const prepend = join(tmp, 'prepend.php');
  writeFileSync(prepend, "<?php\nfunction lumi_config_path(): string { return '" + wslPath(cfg) + "'; }\n");

  const oldTree = join(tmp, 'old');
  const files = spawnSync('git', ['ls-tree', '-r', '--name-only', OLD_REF, 'api', 'cron'], { cwd: ROOT, encoding: 'utf8' })
    .stdout.trim().split('\n').filter((f) => f.endsWith('.php') && !f.includes('config.local'));
  for (const rel of files) {
    mkdirSync(dirname(join(oldTree, rel)), { recursive: true });
    writeFileSync(join(oldTree, rel), gitShow(rel, OLD_REF));
  }

  for (const [port, root] of [[NEW_PORT, ROOT], [OLD_PORT, oldTree]]) {
    start('php' + port, [PHP, '-d', 'auto_prepend_file=' + wslPath(prepend), '-d', 'display_errors=0', '-S', '127.0.0.1:' + port, '-t', wslPath(root)]);
    await waitFor(() => wslPortTaken(port) && portTaken(port), 'php ' + port);
  }
  return prepend;
}

async function checkSchema() {
  write(gitShow('sql/schema.sql', OLD_REF));
  write(gitShow('sql/migrate.sql', OLD_REF));
  insertPerson({ n: 900, created: 10 });
  const migrate = readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8');
  /** The old columns of every row, and the whole database (columns, indexes, rows) as text. */
  const oldRows = () => read('SELECT id, owner_id, birth, nickname, relation, upgrade_token, created_at FROM saved_people ORDER BY id');
  const state = () => [
    "SELECT table_name, column_name, ordinal_position, column_type, is_nullable, column_default, extra FROM information_schema.columns WHERE table_schema='" + DB + "' ORDER BY 1, 3",
    "SELECT table_name, index_name, seq_in_index, column_name, non_unique FROM information_schema.statistics WHERE table_schema='" + DB + "' ORDER BY 1, 2, 3",
    'SELECT * FROM saved_people ORDER BY id',
  ].map((sql) => read(sql)).join('\n');
  const before = oldRows();
  const a = mysql(migrate);
  const once = state();
  const b = mysql(migrate);
  check('schema: migrate.sql twice on the old table', a.code === 0 && b.code === 0, a.err + b.err);
  check('schema: the second migrate.sql run changes nothing', once === state() && once.trim() !== '');
  check('schema: old rows keep their data through migrate', before !== '' && oldRows() === before);
  check('schema: updated_at column and idx_saved_age after migrate', newSchema(DB) === '1:2', newSchema(DB));

  const fresh = DB + '_fresh';
  write('CREATE DATABASE ' + fresh + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  write(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'), fresh);
  write(migrate, fresh);
  check('schema: fresh schema.sql then migrate.sql gives the same', newSchema(fresh) === '1:2', newSchema(fresh));

  const hasColumn = newSchema(DB).startsWith('1:');
  if (hasColumn) check('schema: an old row keeps updated_at empty', ageOf(900) === 'NULL', ageOf(900));
  return hasColumn;
}

async function checkOldPhp() {
  const c = await save('create', { ownerId: OWNER, id: pid(800), birth: '1990-01-01', nickname: 'old' }, OLD_PORT);
  const list = await save('list', { ownerId: OWNER }, OLD_PORT);
  const inv = await save('invite', { ownerId: OWNER, personId: pid(800) }, OLD_PORT);
  const up = await save('upgrade', { personId: pid(800), token: inv.body.token, birth: '1991-01-01' }, OLD_PORT);
  check('old PHP on the new table: create, list, invite, upgrade',
    c.status === 200 && list.status === 200 && inv.status === 200 && up.status === 200,
    [c, list, inv, up].map((r) => r.status).join('/'));
}

async function checkShares() {
  const insert = (code, hours) => write('INSERT INTO lumi_shares (id, code, name_a, name_b, score, tier, expires_at) VALUES ('
    + q('h' + code) + ', ' + q(code) + ", 'a', 'b', 50, 't', NOW() + INTERVAL " + hours + ' HOUR);');
  const count = (code) => read('SELECT COUNT(*) FROM lumi_shares WHERE code = ' + q(code));
  insert('keepkeep', 24);
  // Three rounds: a 1-in-20 delete must not pass by luck.
  for (let i = 1; i <= 3; i += 1) {
    const code = 'gonegon' + i;
    insert(code, -1);
    const r = await share({ nameA: 'x', nameB: 'y', score: 70, tier: 't1' });
    check('shares ' + i + ': the expired card is gone after one share', r.status === 200 && count(code) === '0', r.status + ' left=' + count(code));
  }
  check('shares: the unexpired card stays', count('keepkeep') === '1', count('keepkeep'));
}

async function checkClear() {
  insertPerson({ n: 1, nickname: 'Jun' });
  const other = await save('clear', { ownerId: OTHER, id: pid(1), nickname: 'Jun' });
  check('clear: another owner has no effect', other.status === 200 && other.body.cleared === false && birthOf(1) === '1990-01-01', other.text);

  for (const [name, body, error] of [
    ['owner', { ownerId: 'short', id: pid(1) }, 'invalid_owner'],
    ['id', { ownerId: OWNER, id: 'nope' }, 'invalid_id'],
    ['relation', { ownerId: OWNER, id: pid(1), relation: 'family' }, 'invalid_relation'],
  ]) {
    const r = await save('clear', body);
    check('clear: bad ' + name + ' is refused', r.status === 400 && r.body.error === error, r.status + ' ' + r.text);
  }

  await save('invite', { ownerId: OWNER, personId: pid(1) });
  const done = await save('clear', { ownerId: OWNER, id: pid(1), nickname: 'Jun', relation: 'work' });
  check('clear: the date is blanked', done.status === 200 && done.body.cleared === true && exists(1) && birthOf(1) === '', done.text);
  check('clear: the open invite link is closed', read('SELECT COUNT(*) FROM saved_people WHERE id = ' + q(pid(1)) + ' AND upgrade_token IS NULL') === '1');
  const list = await save('list', { ownerId: OWNER });
  const row = (list.body.people || []).find((p) => p.id === pid(1));
  check('clear: list returns an empty date', !!row && row.birth === '', list.text.slice(0, 200));

  // Same name, different case: the server comparison ignores case, so the second blank row is refused.
  insertPerson({ n: 2, birth: '', nickname: 'Mina' });
  insertPerson({ n: 3, nickname: 'Other' });
  const same = await save('clear', { ownerId: OWNER, id: pid(3), nickname: 'mina' });
  check('clear: same-name case leaves no date', same.status === 200 && same.body.cleared === true && !exists(3) && exists(2), same.text);

  const none = await save('clear', { ownerId: OWNER, id: pid(4), nickname: 'ghost' });
  check('clear: an unknown id creates no row', none.status === 200 && none.body.cleared === false && !exists(4), none.text);
}

async function checkAge(prepend) {
  insertPerson({ n: 10, updated: 364 });
  insertPerson({ n: 11, updated: 366 });
  insertPerson({ n: 12, created: 364, updated: null });
  insertPerson({ n: 13, created: 366, updated: null });
  insertPerson({ n: 14, created: 500, updated: 10 });
  const list = await save('list', { ownerId: OWNER });
  const ids = (list.body.people || []).map((p) => p.id);
  check('age: 364 days stays (updated_at set)', list.status === 200 && exists(10), list.text.slice(0, 200));
  check('age: 366 days is removed (updated_at set)', !exists(11) && !ids.includes(pid(11)));
  check('age: 364 days stays (updated_at empty)', list.status === 200 && exists(12));
  check('age: 366 days is removed (updated_at empty)', !exists(13) && !ids.includes(pid(13)));
  check('age: an old row edited recently stays', list.status === 200 && exists(14));

  insertPerson({ n: 15, updated: 366 });
  const made = await save('create', { ownerId: OTHER, id: pid(16), birth: '1990-01-01', nickname: 'new' });
  check('age: create also removes old rows', made.status === 200 && !exists(15), made.text);
  check('age: create sets updated_at', ageOf(16) === '0', ageOf(16));

  insertPerson({ n: 20, nickname: 'same', updated: 300 });
  await save('create', { ownerId: OWNER, id: pid(20), birth: '1990-01-01', nickname: 'same' });
  check('age: saving the same values again moves the date', ageOf(20) === '0', ageOf(20));

  insertPerson({ n: 21, updated: 100 });
  await save('create', { ownerId: OTHER, id: pid(21), birth: '1980-01-01', nickname: 'intruder' });
  check('age: another owner cannot move the date', ageOf(21) === '100', ageOf(21));

  const inv = await save('invite', { ownerId: OWNER, personId: pid(21) });
  check('age: invite does not move the date', inv.status === 200 && ageOf(21) === '100', ageOf(21));
  await save('list', { ownerId: OWNER });
  check('age: list does not move the date', ageOf(21) === '100', ageOf(21));
  const up = await save('upgrade', { personId: pid(21), token: inv.body.token, birth: '1991-01-01' });
  check('age: upgrade moves the date', up.status === 200 && ageOf(21) === '0', up.status + ' age=' + ageOf(21));

  insertPerson({ n: 22, updated: 200 });
  await save('clear', { ownerId: OWNER, id: pid(22), nickname: 'n22' });
  check('age: clear moves the date', ageOf(22) === '0', ageOf(22));

  insertPerson({ n: 23, updated: 366 });
  const cron = wsl([PHP, '-d', 'auto_prepend_file=' + wslPath(prepend), wslPath(join(ROOT, 'cron', 'cleanup.php'))]);
  check('age: cron/cleanup.php removes old rows too', cron.status === 0 && !exists(23), (cron.stdout || '') + (cron.stderr || ''));
}

async function stop() {
  // Kill inside WSL by process id, and only a process whose command line names one of this run's folders.
  const mine = (pid) => {
    const line = wsl(['cat', '/proc/' + pid + '/cmdline']).stdout || '';
    return line.includes(basename(dbDir)) || line.includes(basename(tmp));
  };
  const pids = pidFiles.map((f) => (wsl(['cat', f]).stdout || '').trim()).filter((p) => /^[0-9]+$/.test(p));
  for (const pid of pids.reverse()) if (mine(pid)) wsl(['kill', pid]);
  for (let i = 0; i < 40 && pids.some(mine); i += 1) await sleep(500);
  const left = pids.filter(mine);
  for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill();
  console.log('STOPPED pids=' + pids.join(',') + (left.length ? ' still running=' + left.join(',') : ''));
  if (dbDir && !left.length && dbDir.startsWith('/tmp/' + TMP_PREFIX)) wsl(['rm', '-r', '--', dbDir]);
  if (tmp && basename(tmp).startsWith(TMP_PREFIX)) {
    try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch (e) { console.log('temp folder left: ' + tmp + ' ' + e.message); }
  }
}

let fatal = null;
try {
  const prepend = await setup();
  const hasColumn = await checkSchema();
  await checkOldPhp();
  await checkShares();
  await checkClear();
  // Without the column the age rows cannot be written; count that as a failure, not a skip.
  if (hasColumn) await checkAge(prepend);
  else check('age: all age checks', false, 'saved_people.updated_at does not exist');
} catch (e) {
  fatal = e;
  console.log('FATAL ' + e.message);
} finally {
  await stop();
}
console.log('PASS ' + counts.PASS + ' | FAIL ' + counts.FAIL + ' | INVALID ' + counts.INVALID + (fatal ? ' | FATAL' : ''));
process.exit(fatal || counts.FAIL || counts.INVALID ? 1 : 0);
