#!/usr/bin/env node
/**
 * api/play.php on real PHP and MariaDB: manual check, not part of npm test. Same setup as
 * real-php-flows-browser.mjs (`php -S` and a throwaway MariaDB inside WSL, temp config by auto_prepend_file),
 * no browser: requests go from Node, and the full game is played by web/play/table.js. It ends only what it started.
 *
 * The database runs at +09:00 and PHP at America/New_York on purpose (deadlines must not depend on it).
 * PHP runs with several workers, so requests sent together really run together.
 *
 * Does not see: the live server, real phones, .htaccess routing, more than six requests at once.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname, normalize, basename } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { THROWAWAY, assertThrowawayTarget } from './server-data-removal-guard.mjs';
import { handleMockApi } from './mock-api.mjs';
import { openTable } from '../web/play/table.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DISTRO = process.env.LUMI_WSL_DISTRO || 'Ubuntu';
const MYSQLD = '/usr/sbin/mariadbd';
const MYSQL = '/usr/bin/mariadb';
const INSTALL_DB = '/usr/bin/mariadb-install-db';
const PHP = '/usr/bin/php';
const inWsl = (args) => ['-d', DISTRO, '--exec', ...args];
const wsl = (args, opts = {}) => spawnSync('wsl.exe', inWsl(args), { encoding: 'utf8', ...opts });
const wslPath = (p) => p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (m, d) => '/mnt/' + d.toLowerCase());
const DB_PORT = THROWAWAY.port;
const WEB_PORT = 8803;
const ORIGIN = 'http://127.0.0.1:' + WEB_PORT;
const WORKERS = 6;
const [DB] = THROWAWAY.dbs;
const TMP_PREFIX = THROWAWAY.tmpPrefix;
const END = '__END__';

const children = [];
const pidFiles = [];
let tmp = null;
let dbDir = null;
let cfgPath = null;
let prependPath = null;
let errorLog = null;
const counts = { PASS: 0, FAIL: 0 };
const show = (v) => JSON.stringify(v);
function check(name, ok, detail = '') {
  counts[ok ? 'PASS' : 'FAIL'] += 1;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : ' | ' + detail));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function portTaken(port) {
  return new Promise((done) => {
    const s = createConnection({ host: '127.0.0.1', port });
    s.once('connect', () => { s.destroy(); done(true); });
    s.once('error', () => done(false));
  });
}

function mysql(sql, db = DB) {
  const args = [MYSQL, '--no-defaults', '--protocol=tcp', '-h', THROWAWAY.host, '-P', String(DB_PORT), '-u', 'root', '--batch', '--raw', '--skip-column-names', '--default-character-set=utf8mb4'];
  if (db) args.push(db);
  const r = wsl(args, { input: sql });
  return { code: r.status, out: (r.stdout || '').replace(/\r/g, ''), err: (r.stderr || '').trim() };
}
/** A read that failed is never read as an empty result. */
function read(sql, db = DB) {
  const r = mysql(sql + ";\nSELECT '" + END + "';", db);
  const lines = r.out.replace(/\n+$/, '').split('\n');
  if (r.code !== 0 || lines.pop() !== END) throw new Error('read failed: ' + sql.slice(0, 80) + ' ' + r.err);
  return lines.join('\n');
}
function write(sql, db = DB) {
  const r = mysql(sql, db);
  if (r.code !== 0) throw new Error('setup SQL failed: ' + sql.slice(0, 100) + ' ' + r.err);
}
const q = (v) => "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "''") + "'";

function start(name, args) {
  const pidFile = dbDir + '/' + name + '.pid';
  pidFiles.push(pidFile);
  children.push(spawn('wsl.exe', inWsl(['sh', '-c', 'echo $$ > "$0"; exec "$@"', pidFile, ...args]), { stdio: 'ignore', windowsHide: true }));
}
const wslPortTaken = (port) => wsl(['ss', '-ltnH', 'sport = :' + port]).stdout.trim() !== '';
async function waitFor(fn, what) {
  for (let i = 0; i < 60; i += 1) {
    if (await fn()) return;
    await sleep(500);
  }
  throw new Error(what + ' did not start');
}

function writeConfig(extraLimit = '') {
  writeFileSync(cfgPath, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DB
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'ratelimit' => ['room_create' => ['limit' => 100000, 'window' => 3600], 'room_join' => ['limit' => 100000, 'window' => 3600]"
    + extraLimit + "]];\n");
}

async function setup() {
  assertThrowawayTarget({ host: THROWAWAY.host, port: DB_PORT, db: DB });
  console.log('TARGET host=' + THROWAWAY.host + ' port=' + DB_PORT + ' db=' + DB);
  for (const p of [MYSQLD, MYSQL, INSTALL_DB, PHP]) if (wsl(['test', '-x', p]).status !== 0) throw new Error('missing in WSL: ' + p);
  for (const port of [DB_PORT, WEB_PORT]) if (wslPortTaken(port) || await portTaken(port)) throw new Error('port ' + port + ' is already in use');

  tmp = mkdtempSync(join(tmpdir(), TMP_PREFIX));
  const made = wsl(['mktemp', '-d', '/tmp/' + TMP_PREFIX + 'XXXXXX']);
  if (made.status !== 0) throw new Error('mktemp failed: ' + made.stderr);
  dbDir = made.stdout.trim();
  const datadir = dbDir + '/mdb';
  const inst = wsl([INSTALL_DB, '--no-defaults', '--datadir=' + datadir, '--auth-root-authentication-method=normal', '--skip-test-db']);
  if (inst.status !== 0) throw new Error('mariadb-install-db failed: ' + inst.stderr);
  start('mariadbd', [MYSQLD, '--no-defaults', '--datadir=' + datadir, '--port=' + DB_PORT, '--bind-address=127.0.0.1',
    '--default-time-zone=+09:00', '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  await waitFor(() => mysql('SELECT 1;', null).code === 0, 'mariadbd');
  const [seenPort, seenDir] = read('SELECT @@port, @@datadir', null).split('\t');
  assertThrowawayTarget({ host: THROWAWAY.host, port: Number(seenPort), db: DB, tmpRoot: dbDir, datadir: seenDir || '' });
  console.log('SERVER port=' + seenPort + ' datadir=' + seenDir);
  write('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  write(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'));
  write(readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8'));

  cfgPath = join(tmp, 'cfg.php');
  writeConfig();
  prependPath = join(tmp, 'prepend.php');
  writeFileSync(prependPath, "<?php\nfunction lumi_config_path(): string { return '" + wslPath(cfgPath) + "'; }\n");
  errorLog = dbDir + '/php-error.log';
  start('php' + WEB_PORT, ['env', 'PHP_CLI_SERVER_WORKERS=' + WORKERS, PHP, '-d', 'auto_prepend_file=' + wslPath(prependPath),
    '-d', 'date.timezone=America/New_York', '-d', 'display_errors=0', '-d', 'log_errors=1', '-d', 'error_log=' + errorLog,
    '-S', '127.0.0.1:' + WEB_PORT, '-t', wslPath(ROOT)]);
  await waitFor(async () => wslPortTaken(WEB_PORT) && await portTaken(WEB_PORT), 'php ' + WEB_PORT);
}

async function http(file, body, { action = '', method = 'POST', raw = null } = {}) {
  const res = await fetch(ORIGIN + '/api/' + file + (action ? '?action=' + action : ''), {
    method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? raw ?? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body: json, text };
}
async function onMock(file, body, { action = '', method = 'POST', raw = null } = {}) {
  let status = 0;
  let payload = null;
  const res = { writeHead(s) { status = s; return res; }, setHeader() {}, end(s) { payload = JSON.parse(s || '{}'); } };
  const req = Readable.from(method === 'POST' ? [Buffer.from(raw ?? JSON.stringify(body))] : []);
  req.method = method;
  await handleMockApi(req, res, new URL(`http://x/api/${file}?action=${action}`));
  return { status, body: payload };
}

const key = (i) => String(i).repeat(32);
async function room(count, server = http) {
  const made = (await server('room.php', { birth: '1990-11-03', nickname: 'p0', kind: 'party' }, { action: 'create' })).body;
  const ids = [(await server('room.php', { roomId: made.roomId }, { action: 'get' })).body.hostId];
  for (let i = 1; i < count; i++) {
    ids.push((await server('room.php', { roomId: made.roomId, birth: `199${i}-01-01`, nickname: `p${i}` }, { action: 'join' })).body.memberId);
  }
  const roomId = made.roomId;
  const phone = (i, extra = {}) => server('play.php', { roomId, memberId: ids[i], key: key(i), game: 1, since: 0, ...extra });
  return { roomId, ids, phone, start: () => phone(0, { start: { seats: ids, rules: 1 } }) };
}
const stored = (roomId) => JSON.parse(read('SELECT play FROM rooms WHERE id = ' + q(roomId)) || 'null');
const rowsOf = (roomId) => read('SELECT (SELECT COUNT(*) FROM rooms WHERE id = ' + q(roomId) + ' AND play IS NOT NULL), (SELECT COUNT(*) FROM members WHERE room_id = ' + q(roomId) + ' AND play_key IS NOT NULL)').split('\t').map(Number);
const open = (n, count, secs = 60) => ({ n, wait: [...Array(count).keys()], need: count, secs });

/** The same requests on PHP and on the mock: status, error and reply keys must match. */
async function caseParity() {
  const script = async (server) => {
    const r = await room(3, server);
    const late = () => server('room.php', { roomId: r.roomId, birth: '1980-01-01', nickname: 'late' }, { action: 'join' });
    const out = [];
    const note = (label, x) => out.push([label, x.status, x.body?.error ?? Object.keys(x.body).sort().join(), x.body?.rounds?.map((row) => Object.keys(row).sort().join()) ?? null]);
    note('no game', await r.phone(1));
    for (const seats of [[r.ids[0]], [r.ids[0], r.ids[0]], [r.ids[0], 'nobody'], 'x']) note('bad start', await r.phone(0, { start: { seats, rules: 1 } }));
    note('null start', await r.phone(0, { start: null }));
    note('start', await r.start());
    note('open+move', await r.phone(0, { open: open(0, 3), move: { n: 0, value: 'go' } }));
    note('other need', await r.phone(1, { open: { ...open(0, 3), need: 1 } }));
    note('skip n', await r.phone(1, { open: open(5, 3) }));
    note('bad open', await r.phone(1, { open: { ...open(1, 3), secs: 0 } }));
    note('bad wait', await r.phone(1, { open: { ...open(1, 3), wait: [0, 0] } }));
    note('long value', await r.phone(1, { move: { n: 0, value: 'x'.repeat(9) } }));
    note('eight hangul', await r.phone(1, { move: { n: 7, value: '가'.repeat(8) } }));
    note('move', await r.phone(1, { move: { n: 0, value: 'off' } }));
    note('closing move', await r.phone(2, { move: { n: 0, value: 'go' } }));
    note('closed', await r.phone(2, { move: { n: 0, value: 'go' } }));
    note('narrow round', await r.phone(0, { open: { n: 1, wait: [0], need: 1, secs: 60 } }));
    note('not waiting', await r.phone(1, { move: { n: 1, value: 'go' } }));
    note('stale game', await r.phone(1, { game: 7, move: { n: 1, value: 'go' } }));
    const id = (await late()).body.memberId;
    note('no seat', await server('play.php', { roomId: r.roomId, memberId: id, key: 'a'.repeat(32), game: 1, since: 0, move: { n: 1, value: 'go' } }));
    note('start while open, no seat', await server('play.php', { roomId: r.roomId, memberId: id, key: 'a'.repeat(32), game: 2, since: 0, start: { seats: r.ids, rules: 1 } }));
    note('outsider', await r.phone(0, { memberId: 'nobody' }));
    note('short round', await r.phone(1, { open: { ...open(1, 3), secs: 9 } }));
    note('wrong key',await r.phone(0, { key: key(9) }));
    note('short key', await r.phone(0, { key: 'short' }));
    note('not json', await server('play.php', null, { raw: 'x' }));
    note('too big', await r.phone(0, { pad: 'x'.repeat(3000) }));
    note('get method', await server('play.php', null, { method: 'GET' }));
    note('no room', await r.phone(0, { roomId: 'gone' }));
    return out;
  };
  const php = await script(http);
  const mock = await script(onMock);
  const differ = php.map((row, i) => (show(row) === show(mock[i]) ? null : { php: row, mock: mock[i] })).filter(Boolean);
  check(`parity: ${php.length} requests give the same status, code and reply keys on PHP and mock`, differ.length === 0 && php.length === mock.length, show(differ));
}

async function caseTogether() {
  const rounds = 20;
  const bad = [];
  for (let i = 0; i < 10; i++) {
    const r = await room(2);
    const [a, b] = await Promise.all([r.start(), r.phone(1, { start: { seats: [...r.ids].reverse(), rules: 1 } })]);
    const kept = stored(r.roomId);
    if (a.status !== 200 || b.status !== 200 || show(a.body.seats) !== show(b.body.seats) || show(a.body.draws) !== show(b.body.draws)
      || kept.game !== 1 || show(kept.draws) !== show(a.body.draws)) bad.push({ a: a.body, b: b.body });
  }
  check('two starts sent at once, 10 rooms: one game, same seats and numbers', bad.length === 0, show(bad.slice(0, 2)));

  const r = await room(3);
  await r.start();
  const failures = [];
  for (let n = 0; n < rounds; n++) {
    await r.phone(0, { open: open(n, 3), move: { n, value: 'go' }, since: n });
    const [a, b] = await Promise.all([1, 2].map((i) => r.phone(i, { move: { n, value: 'off' + i }, since: n })));
    const row = stored(r.roomId).rounds[n];
    const moves = show([...(row?.moves ?? [])].sort());
    const closers = [a, b].filter((x) => x.body?.open === null);
    if (a.status !== 200 || b.status !== 200 || !row?.closed || row.draws.length !== 4 || moves !== show([[0, 'go'], [1, 'off1'], [2, 'off2']])
      || closers.length !== 1 || show(closers[0].body.rounds.at(-1).draws) !== show(row.draws)) failures.push({ n, a: a.body, b: b.body, row });
  }
  check(`two last moves sent at once, ${rounds} rounds: both kept, closed once, one set of numbers`, failures.length === 0, show(failures.slice(0, 2)));
  check('the log holds one row per round', stored(r.roomId).rounds.length === rounds);

  const claims = [];
  for (let i = 0; i < 10; i++) {
    const x = await room(2);
    const got = await Promise.all([x.phone(1, { key: 'a'.repeat(32) }), x.phone(1, { key: 'b'.repeat(32) })]);
    claims.push(got.map((g) => g.status).sort().join());
  }
  check('two claims of one member at once, 10 rooms: one 200 and one 403', claims.every((c) => c === '200,403'), show(claims));
}

async function caseDeadline() {
  const r = await room(3);
  await r.start();
  await r.phone(0, { open: open(0, 3, 10), move: { n: 0, value: 'go' } }); // 10 s: the shortest the server takes
  const early = await r.phone(0);
  check('deadline: still open before it', early.body.open === 0 && early.body.rounds.length === 0, show(early.body));
  await sleep(10600);
  const poll = await r.phone(0);
  check('deadline: one phone polling closes the round', poll.body.open === null && show(poll.body.rounds[0]?.moves) === show([[0, 'go']]) && poll.body.rounds[0].draws.length === 4, show(poll.body));
  const late = await r.phone(1, { move: { n: 0, value: 'go' } });
  check('deadline: a late move is refused', late.status === 409 && late.body.error === 'round_closed', show(late.body));
}

async function caseHidden() {
  const r = await room(3);
  await r.start();
  await r.phone(0, { open: open(0, 3), move: { n: 0, value: 'SECRET1' } });
  const other = await r.phone(1);
  check('hidden: the second phone sees only the round number', other.status === 200 && other.body.open === 0 && other.body.mine === null
    && other.body.rounds.length === 0 && !other.text.includes('SECRET1'), other.text);
  const row = stored(r.roomId).rounds[0];
  check('hidden: the open round has no numbers yet on the server', !('draws' in row), show(row));
  const seen = await http('room.php', { roomId: r.roomId }, { action: 'get' });
  check('hidden: room get carries nothing of the game or the keys', seen.status === 200 && !/SECRET1|play|draws/.test(seen.text), seen.text);
  const wrong = await r.phone(0, { key: key(9) });
  check('wrong key: 403 and nothing of the game in the reply', wrong.status === 403 && show(wrong.body) === show({ error: 'forbidden' }), wrong.text);
  const hashes = read('SELECT play_key FROM members WHERE room_id = ' + q(r.roomId) + ' AND play_key IS NOT NULL ORDER BY play_key').split('\n');
  check('key: only the SHA-256 is stored', show(hashes) === show([key(0), key(1)].map((k) => createHash('sha256').update(k).digest('hex')).sort()), show(hashes));
}

/** The client of the phones (web/play/table.js) plays whole games against PHP. */
async function caseGame() {
  const r = await room(3);
  const errors = [];
  const post = async (body) => http('play.php', body);
  const phones = r.ids.map((id, i) => openTable({ roomId: r.roomId, memberId: id, key: key(i), seats: () => r.ids, post,
    poll: () => ({ stop() {}, poke() {} }), onError: (e) => errors.push(e.message) }));
  const settle = async () => { for (let i = 0; i < 2; i++) for (const t of phones) await t.sync(); };
  await settle();
  phones[0].start(0);
  await settle();
  let steps = 0;
  for (; steps < 120 && phones[0].view(0) && phones[0].view(0).phase !== 'over'; steps++) {
    const view = phones[0].view(0);
    if (view.phase === 'choose') for (const seat of view.riders) phones[seat].choose(seat, seat === 1 || view.riders.length === 1 ? 'off' : 'go');
    else if (view.phase === 'pop') for (let seat = 0; seat < 3; seat++) phones[seat].save(seat, null);
    else phones[steps % 3].next(steps % 3);
    await settle();
  }
  const last = phones[0].view(0);
  const same = [1, 2].every((i) => show(phones[i].view(i)?.history) === show(last?.history) && show(phones[i].summary()) === show(phones[0].summary()));
  check(`game: three web/play/table.js phones play to the end on PHP (${steps} steps), same result on each`, last?.phase === 'over' && same && errors.length === 0, show({ phase: last?.phase, errors, same }));
}

async function caseExpiry() {
  const r = await room(2);
  await r.start();
  await r.phone(1);
  check('expiry: the room holds a log and two key hashes', show(rowsOf(r.roomId)) === '[1,2]', show(rowsOf(r.roomId)));
  write('UPDATE rooms SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE id = ' + q(r.roomId) + ';');
  const gone = await r.phone(0);
  check('expiry: play.php answers 410', gone.status === 410 && gone.body.error === 'room_expired', gone.text);
  const counts0 = read('SELECT (SELECT COUNT(*) FROM rooms WHERE id = ' + q(r.roomId) + '), (SELECT COUNT(*) FROM members WHERE room_id = ' + q(r.roomId) + ')');
  check('expiry: room and members rows are deleted at once, with both columns', counts0 === '0\t0', counts0);

  const s = await room(2);
  await s.start();
  write('UPDATE rooms SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE id = ' + q(s.roomId) + ';');
  const cron = wsl([PHP, '-d', 'auto_prepend_file=' + wslPath(prependPath), wslPath(join(ROOT, 'cron', 'cleanup.php'))]);
  check('cron: cleanup.php removes the expired room, its log and its hashes', cron.status === 0 && show(rowsOf(s.roomId)) === '[0,0]'
    && read('SELECT COUNT(*) FROM members WHERE room_id = ' + q(s.roomId)) === '0', cron.stdout + cron.stderr);
}

async function caseLimitsAndOldDatabase() {
  const r = await room(2);
  /* php -S keeps a compiled copy of the config and looks at the file again only after about 2 seconds. */
  writeConfig(", 'room_play' => ['limit' => 1, 'window' => 3600]");
  await sleep(3000);
  const limited = await r.phone(0);
  check('rate limit: over the limit answers 429', limited.status === 429 && limited.body.error === 'rate_limited', limited.text);
  writeConfig();
  await sleep(3000);

  write('ALTER TABLE members DROP COLUMN play_key; ALTER TABLE rooms DROP COLUMN play;');
  const old = await r.phone(0);
  check('database without the columns: play.php answers 404 not_found', old.status === 404 && old.body.error === 'not_found', old.text);
  const still = await http('room.php', { roomId: r.roomId }, { action: 'get' });
  check('database without the columns: room get still works', still.status === 200, still.text);
  write(readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8'));
  write(readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8'));
  const back = await r.start();
  check('migrate.sql twice adds the columns back and a game starts', back.status === 200 && back.body.game === 1, back.text);
}

function caseLog() {
  const log = wsl(['sh', '-c', 'cat "$0" 2>/dev/null || true', errorLog]).stdout || '';
  check('the PHP error log carries no key', ![0, 1, 2, 9].some((i) => log.includes(key(i))) && !/a{32}|b{32}/.test(log), log.slice(0, 300));
  const errors = log.split('\n').filter((line) => /uncaught|fatal|Warning|Notice|db_error|Deprecated/i.test(line));
  check('the PHP error log has no error or warning', errors.length === 0, errors.slice(0, 3).join(' | '));
}

async function stop() {
  const pidOf = (file) => (wsl(['cat', file]).stdout || '').trim();
  const mine = (pid) => {
    const line = wsl(['cat', '/proc/' + pid + '/cmdline']).stdout || '';
    return line.includes(basename(dbDir)) || line.includes(basename(tmp));
  };
  const parent = dbDir ? pidOf(dbDir + '/php' + WEB_PORT + '.pid') : '';
  const workers = /^[0-9]+$/.test(parent) ? (wsl(['ps', '--ppid', parent, '-o', 'pid=']).stdout || '').split(/\s+/).filter((p) => /^[0-9]+$/.test(p)) : [];
  const pids = [...pidFiles.map(pidOf).filter((p) => /^[0-9]+$/.test(p)), ...workers];
  for (const pid of [...pids].reverse()) if (mine(pid)) wsl(['kill', pid]);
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
  await setup();
  for (const [name, run] of [['parity', caseParity], ['together', caseTogether], ['deadline', caseDeadline], ['hidden', caseHidden],
    ['game', caseGame], ['expiry', caseExpiry], ['limits and old database', caseLimitsAndOldDatabase], ['log', caseLog]]) {
    try {
      await run();
    } catch (e) {
      check(name + ': the case ran to its end', false, e.message.split('\n').slice(0, 3).join(' '));
    }
  }
} catch (e) {
  fatal = e;
  console.log('FATAL ' + e.message);
} finally {
  await stop();
}
console.log('PASS ' + counts.PASS + ' | FAIL ' + counts.FAIL + (fatal ? ' | FATAL' : ''));
process.exit(fatal || counts.FAIL ? 1 : 0);
