#!/usr/bin/env node
/**
 * Group room against real PHP and a throwaway MariaDB. Manual, not part of npm test.
 * The way of starting the database follows lane A's server-data-removal-harness.mjs.
 *
 * Node runs on Windows; mariadbd, its client and PHP run inside WSL as the normal user. Own ports, own
 * fresh data folder, target checked before the first write, only its own processes are stopped (by pid).
 * A temp config is injected with auto_prepend_file, so api/config.local.php is never read.
 *
 * TEST lines are the wanted behaviour (FAIL on today's room.php). DIFF lines list where real PHP and
 * tools/mock-api.mjs answer the same call differently. Exit 0 only with no FAIL and no FATAL.
 *
 * Does not see: the live server, concurrent requests, the client, response key order.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname, normalize, basename, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { handleMockApi } from './mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DISTRO = process.env.LUMI_WSL_DISTRO || 'Ubuntu';
const MYSQLD = '/usr/sbin/mariadbd';
const MYSQL = '/usr/bin/mariadb';
const INSTALL_DB = '/usr/bin/mariadb-install-db';
const PHP = '/usr/bin/php';
const HOST = '127.0.0.1';
const DB_PORT = 3317;
const DB = 'lumi_groom';
const PREFIX = 'lumi-groom-db-';
const DB_ZONE = '+09:00';
/** One PHP server in another zone than the database, one in the same zone (control). */
const PHP_SERVERS = { other: { port: 8811, zone: 'UTC' }, same: { port: 8812, zone: 'Asia/Seoul' } };

const inWsl = (args) => ['-d', DISTRO, '--exec', ...args];
const wsl = (args, opts = {}) => spawnSync('wsl.exe', inWsl(args), { encoding: 'utf8', ...opts });
const wslPath = (p) => p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (m, d) => '/mnt/' + d.toLowerCase());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const children = [];
const pidFiles = [];
let tmp = null;
let dbDir = null;
let mock = null;
const counts = { PASS: 0, FAIL: 0, DIFF: 0, SAME: 0 };

function check(name, ok, detail) {
  const status = ok ? 'PASS' : 'FAIL';
  counts[status] += 1;
  console.log(status + ' ' + name + ' | ' + detail);
}

function mysql(sql, db = DB) {
  const args = [MYSQL, '--no-defaults', '--protocol=tcp', '-h', HOST, '-P', String(DB_PORT), '-u', 'root',
    '--batch', '--skip-column-names', '--default-character-set=utf8mb4'];
  if (db) args.push(db);
  const r = wsl(args, { input: sql });
  return { code: r.status, out: (r.stdout || '').replace(/\r/g, '').trim(), err: (r.stderr || '').trim() };
}
function write(sql, db = DB) {
  const r = mysql(sql, db);
  if (r.code !== 0) throw new Error('setup SQL failed: ' + sql.slice(0, 100) + ' ' + r.err);
}

function start(name, args) {
  const pidFile = dbDir + '/' + name + '.pid';
  pidFiles.push(pidFile);
  children.push(spawn('wsl.exe', inWsl(['sh', '-c', 'echo $$ > "$0"; exec "$@"', pidFile, ...args]), { stdio: 'ignore', windowsHide: true }));
}
const portTaken = (port) => new Promise((resolve) => {
  const s = createConnection({ host: HOST, port });
  s.once('connect', () => { s.destroy(); resolve(true); });
  s.once('error', () => resolve(false));
});
const wslPortTaken = (port) => wsl(['ss', '-ltnH', 'sport = :' + port]).stdout.trim() !== '';
async function waitFor(fn, what) {
  for (let i = 0; i < 60; i += 1) {
    if (await fn()) return;
    await sleep(500);
  }
  throw new Error(what + ' did not start');
}

async function setup() {
  for (const p of [MYSQLD, MYSQL, INSTALL_DB, PHP]) if (wsl(['test', '-x', p]).status !== 0) throw new Error('missing in WSL: ' + p);
  for (const port of [DB_PORT, ...Object.values(PHP_SERVERS).map((s) => s.port)]) {
    if (wslPortTaken(port) || await portTaken(port)) throw new Error('port ' + port + ' is already in use');
  }
  tmp = mkdtempSync(join(tmpdir(), PREFIX));
  const made = wsl(['mktemp', '-d', '/tmp/' + PREFIX + 'XXXXXX']);
  if (made.status !== 0) throw new Error('mktemp failed: ' + made.stderr);
  dbDir = made.stdout.trim();
  const datadir = dbDir + '/mdb';
  const inst = wsl([INSTALL_DB, '--no-defaults', '--datadir=' + datadir, '--auth-root-authentication-method=normal', '--skip-test-db']);
  if (inst.status !== 0) throw new Error('mariadb-install-db failed: ' + inst.stderr);
  start('mariadbd', [MYSQLD, '--no-defaults', '--datadir=' + datadir, '--port=' + DB_PORT, '--bind-address=' + HOST,
    '--default-time-zone=' + DB_ZONE, '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  await waitFor(() => mysql('SELECT 1;', null).code === 0, 'mariadbd');

  // The server that answers must be the one started above, before anything is written to it.
  const [port, seen] = mysql('SELECT @@port, @@datadir;', null).out.split('\t');
  if (Number(port) !== DB_PORT || !basename(dbDir).startsWith(PREFIX)
    || !posix.normalize(seen || '').startsWith(dbDir + '/')) throw new Error('refused: port ' + port + ' datadir ' + seen);
  console.log('TARGET ' + HOST + ':' + port + ' db=' + DB + ' datadir=' + seen + ' dbZone=' + DB_ZONE);
  write('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  for (const file of ['schema.sql', 'migrate.sql', 'migrate-opened_at.sql']) write(readFileSync(join(ROOT, 'sql', file), 'utf8'));

  const cfg = join(tmp, 'cfg.php');
  const limits = ['room_create', 'room_join'].map((k) => "'" + k + "' => ['limit' => 100000, 'window' => 3600]").join(', ');
  writeFileSync(cfg, "<?php\nreturn ['host' => '" + HOST + "', 'port' => " + DB_PORT + ", 'dbname' => '" + DB
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev', 'ratelimit' => [" + limits + ']];\n');
  const prepend = join(tmp, 'prepend.php');
  writeFileSync(prepend, "<?php\nfunction lumi_config_path(): string { return '" + wslPath(cfg) + "'; }\n");
  for (const [name, { port: p, zone }] of Object.entries(PHP_SERVERS)) {
    start('php-' + name, [PHP, '-d', 'auto_prepend_file=' + wslPath(prepend), '-d', 'display_errors=0',
      '-d', 'date.timezone=' + zone, '-S', HOST + ':' + p, '-t', wslPath(ROOT)]);
    await waitFor(async () => wslPortTaken(p) && portTaken(p), 'php ' + name);
  }

  mock = createServer((req, res) => { handleMockApi(req, res, new URL(req.url, 'http://' + HOST)); });
  await new Promise((r) => mock.listen(0, HOST, r));
}

async function api(port, action, body) {
  const res = await fetch('http://' + HOST + ':' + port + '/api/room.php?action=' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* left null */ }
  return { status: res.status, body: json ?? { notJson: text.slice(0, 200) } };
}

async function checkNames() {
  const { port } = PHP_SERVERS.same;
  const room = (await api(port, 'create', { kind: 'party' })).body;
  const join1 = async (nickname) => (await api(port, 'join', { code: room.code, birth: '1990-01-01', nickname })).body.memberId;
  const names = ['Ha', 'ha', 'Hà', 'Ha '];
  const ids = [];
  for (const n of names) ids.push(await join1(n));
  const again = await join1('Ha');
  check('TEST names: ' + JSON.stringify(names) + ' with one birth date are four members', ids.every(Boolean) && new Set(ids).size === 4,
    'distinct ids=' + new Set(ids).size);
  check('TEST names: the same name again is the same member', !!again && again === ids[0], 'same=' + (again === ids[0]));
}

async function checkClock(label, { port, zone }) {
  const t0 = Date.now();
  const room = (await api(port, 'create', { kind: 'party', birth: '1990-01-01' })).body;
  const opened = (await api(port, 'update', { roomId: room.roomId, closeFriends: false, opened: true })).body;
  const got = (await api(port, 'get', { roomId: room.roomId })).body;
  const off = (ms) => Math.round((ms - t0) / 1000);
  const near = (ms) => typeof ms === 'number' && Math.abs(off(ms)) <= 120;
  const tag = label + ' (PHP ' + zone + ', DB ' + DB_ZONE + '): ';
  check(tag + 'get createdAt is now', near(got.createdAt), 'off by ' + off(got.createdAt) + ' s');
  check(tag + 'get ttl is 6 hours', Math.abs(got.ttl - 21600) <= 120, 'ttl=' + got.ttl);
  check(tag + 'update openedAt is now', near(opened.openedAt), 'off by ' + off(opened.openedAt) + ' s');
  check(tag + 'get openedAt is now', near(got.openedAt), 'off by ' + off(got.openedAt) + ' s');
}

/** The same calls against one backend. Each step returns [label, status, body] with ids and times named. */
async function script(port) {
  const out = [];
  const names = new Map();
  const tag = (v, name) => { if (typeof v === 'string' && v && !names.has(v)) names.set(v, name); };
  const clean = (v, key) => {
    if (Array.isArray(v)) return v.map((x) => clean(x));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x, k)]));
    if ((key === 'createdAt' || key === 'openedAt') && typeof v === 'number') return Math.abs(v - Date.now()) <= 120000 ? '<now>' : '<other time>';
    if (key === 'ttl' && typeof v === 'number') return Math.abs(v - 21600) <= 120 ? '<6h>' : v;
    return names.get(v) ?? v;
  };
  const call = async (label, action, body) => {
    const r = await api(port, action, body);
    tag(r.body.roomId, label + ':room');
    tag(r.body.code, label + ':code');
    tag(r.body.memberId, label + ':member');
    tag(r.body.id, label + ':room');
    tag(r.body.hostId, label + ':host');
    // Named by what was sent, not by list position: the two backends may order members differently.
    (r.body.members ?? []).forEach((m) => tag(m.id, 'member ' + m.birth + ' ' + JSON.stringify(m.nickname)));
    out.push([label, r.status, clean(r.body)]);
    return r.body;
  };
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

  const a = await call('create party', 'create', { kind: 'party', birth: '1990-01-01', nickname: 'host', country: 'kr', locale: 'KO' });
  await call('create without birth', 'create', {});
  await call('create bad kind', 'create', { kind: 'team', birth: '1990-01-01' });
  await call('create bad birth', 'create', { birth: '1990-02-30' });
  await call('create party with day', 'create', { kind: 'party', day: today });
  await call('get party', 'get', { roomId: a.roomId });
  await call('join by code', 'join', { code: a.code, birth: '1991-02-02', nickname: 'guest' });
  await call('join by roomId', 'join', { roomId: a.roomId, birth: '1992-03-03' });
  await call('join no name again', 'join', { roomId: a.roomId, birth: '1992-03-03' });
  await call('join empty name', 'join', { roomId: a.roomId, birth: '1992-03-03', nickname: '' });
  await call('join number name', 'join', { code: a.code, birth: '1993-04-04', nickname: 7 });
  await call('join object name', 'join', { code: a.code, birth: '1993-05-05', nickname: { x: 1 } });
  await call('join long name', 'join', { code: a.code, birth: '1993-06-06', nickname: '가'.repeat(45) });
  await call('join newline birth', 'join', { code: a.code, birth: '1993-07-07\n' });
  await call('join without birth', 'join', { code: a.code });
  await call('join bad birth', 'join', { code: a.code, birth: 'x' });
  await call('join without room', 'join', { birth: '1990-01-01' });
  await call('join unknown code', 'join', { code: '000000x', birth: '1990-01-01' });
  await call('join party with cal', 'join', { code: a.code, birth: '1994-01-01', cal: 'bad', hour: 3 });
  for (let i = 1; i <= 8; i += 1) await api(port, 'join', { code: a.code, birth: '1980-01-0' + i });
  await call('join full party', 'join', { code: a.code, birth: '1970-01-01' });
  await call('update true', 'update', { roomId: a.roomId, closeFriends: true });
  await call('update string 0', 'update', { roomId: a.roomId, closeFriends: '0' });
  await call('update number 1', 'update', { roomId: a.roomId, closeFriends: 1 });
  await call('update bad flag', 'update', { roomId: a.roomId, closeFriends: 'maybe' });
  await call('update without flag', 'update', { roomId: a.roomId });
  await call('update without room', 'update', { closeFriends: true });
  await call('update unknown room', 'update', { roomId: 'nope', closeFriends: true });
  await call('update opened', 'update', { roomId: a.roomId, closeFriends: true, opened: true });
  await call('get full party', 'get', { roomId: a.roomId });
  await call('get without room', 'get', {});
  await call('get unknown room', 'get', { roomId: 'nope' });

  const p = await call('create pair', 'create', { kind: 'pair', birth: '1990-01-01', nickname: 'one', hour: 5, cal: '', day: today });
  await call('create pair bad cal', 'create', { kind: 'pair', birth: '1990-01-01', cal: 'bad' });
  await call('create pair bad day', 'create', { kind: 'pair', birth: '1990-01-01', day: '2001-01-01' });
  await call('join pair bad cal', 'join', { code: p.code, birth: '1991-01-01', cal: 'bad' });
  await call('join pair', 'join', { code: p.code, birth: '1991-01-01', nickname: 'two', hour: '23', cal: 'lunar:1991-01-01:leap' });
  await call('join full pair', 'join', { code: p.code, birth: '1992-01-01' });
  await call('get pair', 'get', { roomId: p.roomId });
  await call('unknown action', 'nothing', {});
  return out;
}

async function checkMock() {
  const real = await script(PHP_SERVERS.same.port);
  const fake = await script(mock.address().port);
  real.forEach(([label, status, body], i) => {
    const [, mStatus, mBody] = fake[i];
    if (status === mStatus && isDeepStrictEqual(body, mBody)) { counts.SAME += 1; return; }
    counts.DIFF += 1;
    const keys = [...new Set([...Object.keys(body), ...Object.keys(mBody)])].filter((k) => !isDeepStrictEqual(body[k], mBody[k]));
    const show = (b) => JSON.stringify(Object.fromEntries(keys.map((k) => [k, b[k]]))).slice(0, 300);
    const sorted = (b) => ({ ...b, members: [...(b.members ?? [])].sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y))) });
    const orderOnly = status === mStatus && isDeepStrictEqual(sorted(body), sorted(mBody));
    console.log('DIFF ' + label + (orderOnly ? ' (member order only)' : '') + ' | php ' + status + ' ' + show(body) + ' | mock ' + mStatus + ' ' + show(mBody));
  });
}

async function stop() {
  if (mock) mock.close();
  if (!dbDir) return;
  const mine = (pid) => {
    const line = wsl(['cat', '/proc/' + pid + '/cmdline']).stdout || '';
    return line.includes(basename(dbDir)) || line.includes(basename(tmp));
  };
  const pids = pidFiles.map((f) => (wsl(['cat', f]).stdout || '').trim()).filter((p) => /^[0-9]+$/.test(p));
  for (const pid of [...pids].reverse()) if (mine(pid)) wsl(['kill', pid]);
  for (let i = 0; i < 40 && pids.some(mine); i += 1) await sleep(500);
  const left = pids.filter(mine);
  for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill();
  console.log('STOPPED pids=' + pids.join(',') + (left.length ? ' still running=' + left.join(',') : ''));
  if (!left.length && dbDir.startsWith('/tmp/' + PREFIX)) wsl(['rm', '-r', '--', dbDir]);
  if (tmp && basename(tmp).startsWith(PREFIX)) rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}

let fatal = null;
try {
  await setup();
  await checkNames();
  await checkClock('TEST clock', PHP_SERVERS.other);
  await checkClock('CONTROL clock', PHP_SERVERS.same);
  await checkMock();
} catch (e) {
  fatal = e;
  console.log('FATAL ' + e.message);
} finally {
  await stop();
}
console.log('PASS ' + counts.PASS + ' | FAIL ' + counts.FAIL + ' | mock same ' + counts.SAME + ' | mock DIFF ' + counts.DIFF + (fatal ? ' | FATAL' : ''));
process.exit(fatal || counts.FAIL ? 1 : 0);
