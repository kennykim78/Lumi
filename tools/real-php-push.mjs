/**
 * api/push.php and its hooks in room.php and save.php, on real PHP and MariaDB inside WSL, with a fake Google.
 * Manual check: node tools/real-php-push.mjs   (about a minute; exit code 0 = everything passed)
 * Own throwaway database only (server-data-removal-guard.mjs). Nothing goes to Google or to the live server.
 * Not seen here: real Google answers, a real phone, PHP-FPM (the built-in PHP server ends the reply after the push).
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THROWAWAY, assertThrowawayTarget } from './server-data-removal-guard.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const DISTRO = process.env.LUMI_WSL_DISTRO || 'Ubuntu';
const DB_PORT = THROWAWAY.port;
const [DB] = THROWAWAY.dbs;
const TMP_PREFIX = THROWAWAY.tmpPrefix;
const WEB_PORT = 8803;
const GOOGLE_PORT = 8804;
const inWsl = (args) => ['-d', DISTRO, '--exec', ...args];
const wsl = (args, opts = {}) => spawnSync('wsl.exe', inWsl(args), { encoding: 'utf8', ...opts });
const wslPath = (p) => p.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (m, d) => '/mnt/' + d.toLowerCase());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const children = [];
const pidFiles = [];
const counts = { PASS: 0, FAIL: 0 };
let tmp = null;
let dbDir = null;

function check(name, ok, detail = '') {
  counts[ok ? 'PASS' : 'FAIL'] += 1;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : ' | ' + detail));
}

function mysql(sql, db = DB) {
  const args = ['/usr/bin/mariadb', '--no-defaults', '--protocol=tcp', '-h', THROWAWAY.host, '-P', String(DB_PORT), '-u', 'root', '--batch', '--raw', '--skip-column-names'];
  const r = wsl(db ? [...args, db] : args, { input: sql });
  if (r.status !== 0) throw new Error('SQL failed: ' + sql.slice(0, 80) + ' ' + (r.stderr || '').trim());
  return (r.stdout || '').replace(/\r/g, '').replace(/\n+$/, '');
}

function start(name, args) {
  const pidFile = dbDir + '/' + name + '.pid';
  pidFiles.push(pidFile);
  children.push(spawn('wsl.exe', inWsl(['sh', '-c', 'echo $$ > "$0"; exec "$@"', pidFile, ...args]), { stdio: 'ignore', windowsHide: true }));
}

async function waitFor(fn, what) {
  for (let i = 0; i < 100; i += 1) {
    try { if (await fn()) return; } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error(what + ' did not start');
}

const inTmp = (name) => join(tmp, name);

/** The fake Google: checks the signature, writes each request down, answers what the file `mode` says. */
const GOOGLE = `<?php
$dir = __DIR__;
$mode = trim((string) @file_get_contents("$dir/mode"));
$body = (string) file_get_contents('php://input');
$row = ['path' => $_SERVER['REQUEST_URI'], 'auth' => $_SERVER['HTTP_AUTHORIZATION'] ?? ''];
if ($row['path'] === '/token') {
    parse_str($body, $form);
    [$h, $c, $s] = explode('.', $form['assertion']);
    $row['signed'] = openssl_verify("$h.$c", base64_decode(strtr($s, '-_', '+/')), file_get_contents("$dir/public.pem"), OPENSSL_ALGO_SHA256) === 1;
    $row['claims'] = json_decode(base64_decode(strtr($c, '-_', '+/')), true);
} else {
    $row['raw'] = $body;
}
file_put_contents("$dir/google.log", json_encode($row) . "\\n", FILE_APPEND | LOCK_EX);
if ($mode === 'slow') { sleep(4); }
header('Content-Type: application/json');
if ($row['path'] === '/token') { echo json_encode(['access_token' => 'fake-access-' . bin2hex(random_bytes(4)), 'expires_in' => 3600]); return; }
if ($mode === '401') { http_response_code(401); echo '{}'; return; }
if ($mode === '404') { http_response_code(404); echo '{"error":{"details":[{"errorCode":"UNREGISTERED"}]}}'; return; }
echo '{"name":"ok"}';
`;

function config(push) {
  writeFileSync(inTmp('cfg.php'), `<?php
return ['host' => '127.0.0.1', 'port' => ${DB_PORT}, 'dbname' => '${DB}', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4',
  'ratelimit' => ['room_create' => ['limit' => 1000, 'window' => 3600], 'room_join' => ['limit' => 1000, 'window' => 3600]]${push
    ? `, 'push' => ['key_file' => '${wslPath(inTmp('account.json'))}', 'send_url' => 'http://127.0.0.1:${GOOGLE_PORT}/send']` : ''}];
`);
}
const mode = (value) => writeFileSync(inTmp('mode'), value);

async function setup() {
  assertThrowawayTarget({ host: THROWAWAY.host, port: DB_PORT, db: DB });
  for (const port of [DB_PORT, WEB_PORT, GOOGLE_PORT]) {
    if (wsl(['ss', '-ltnH', 'sport = :' + port]).stdout.trim() !== '') throw new Error('port ' + port + ' is already in use');
  }
  tmp = mkdtempSync(join(tmpdir(), TMP_PREFIX));
  const made = wsl(['mktemp', '-d', '/tmp/' + TMP_PREFIX + 'XXXXXX']);
  if (made.status !== 0) throw new Error('mktemp failed: ' + made.stderr);
  dbDir = made.stdout.trim();

  const pair = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  writeFileSync(inTmp('public.pem'), pair.publicKey);
  writeFileSync(inTmp('account.json'), JSON.stringify({
    client_email: 'fake@example.invalid', project_id: 'fake', private_key: pair.privateKey, token_uri: `http://127.0.0.1:${GOOGLE_PORT}/token`,
  }));
  writeFileSync(inTmp('google.php'), GOOGLE);
  writeFileSync(inTmp('google.log'), '');
  mode('ok');
  config(false);
  writeFileSync(inTmp('prepend.php'), `<?php\nfunction lumi_config_path(): string { return '${wslPath(inTmp('cfg.php'))}'; }\n`);

  const datadir = dbDir + '/mdb';
  const inst = wsl(['/usr/bin/mariadb-install-db', '--no-defaults', '--datadir=' + datadir, '--auth-root-authentication-method=normal', '--skip-test-db']);
  if (inst.status !== 0) throw new Error('mariadb-install-db failed: ' + inst.stderr);
  start('mariadbd', ['/usr/sbin/mariadbd', '--no-defaults', '--datadir=' + datadir, '--port=' + DB_PORT, '--bind-address=127.0.0.1',
    '--default-time-zone=+09:00', '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  await waitFor(() => mysql('SELECT 1;', null) === '1', 'mariadbd');
  const [seenPort, seenDir] = mysql('SELECT @@port, @@datadir', null).split('\t');
  assertThrowawayTarget({ host: THROWAWAY.host, port: Number(seenPort), db: DB, tmpRoot: dbDir, datadir: seenDir || '' });
  mysql('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  mysql(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'));
  mysql(readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8'));

  start('google', ['/usr/bin/php', '-S', '127.0.0.1:' + GOOGLE_PORT, wslPath(inTmp('google.php'))]);
  start('php', ['env', 'PHP_CLI_SERVER_WORKERS=4', '/usr/bin/php', '-d', 'auto_prepend_file=' + wslPath(inTmp('prepend.php')),
    '-d', 'opcache.enable=0', '-d', 'display_errors=0', '-d', 'log_errors=1', '-d', 'error_log=' + dbDir + '/php-error.log',
    '-S', '127.0.0.1:' + WEB_PORT, '-t', wslPath(ROOT)]);
  await waitFor(async () => (await fetch(`http://127.0.0.1:${WEB_PORT}/api/push.php`)).status === 405, 'php');
  await waitFor(() => wsl(['ss', '-ltnH', 'sport = :' + GOOGLE_PORT]).stdout.trim() !== '', 'fake google');
}

async function http(file, body, action = '', method = 'POST') {
  const began = Date.now();
  const res = await fetch(`http://127.0.0.1:${WEB_PORT}/api/${file}${action ? '?action=' + action : ''}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, body: json, text, ms: Date.now() - began };
}

const google = () => readFileSync(inTmp('google.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
/** What reached Google while `run` ran. The built-in server ends the reply after the push, so nothing comes later. */
async function during(run) {
  const from = google().length;
  const reply = await run();
  await sleep(200);
  const rows = google().slice(from);
  return { reply, rows, sent: rows.filter((r) => r.path === '/send').map((r) => JSON.parse(r.raw).message) };
}
const loc = (m) => m?.android?.notification?.body_loc_key;

const key = (i) => String(i).repeat(32);
const TOKENS = [];
const token = (name) => { const t = name + ':' + 'Tok_-'.repeat(8); TOKENS.push(t); return t; };
const keep = (r, i, t, extra = {}) => http('push.php', { roomId: r.roomId, memberId: r.ids[i], key: key(i + 1), token: t, ...extra });
const join2 = (r, name) => http('room.php', { roomId: r.roomId, birth: '1991-02-03', nickname: name }, 'join');
async function room(kind) {
  const roomId = (await http('room.php', { birth: '1990-11-03', nickname: 'hostname', kind }, 'create')).body.roomId;
  const hostId = (await http('room.php', { roomId }, 'get')).body.hostId;
  return { roomId, ids: [hostId] };
}
const OWNER = 'owner_0123456789';
const person = (n) => 'p_00000000-0000-4000-8000-00000000000' + n;
const invite = async (n) => (await http('save.php', { ownerId: OWNER, personId: person(n) }, 'invite')).body.token;
const personToken = (n) => mysql(`SELECT COALESCE(push_token, 'NULL') FROM saved_people WHERE id = '${person(n)}'`);

async function caseOff() {
  const r = await room('party');
  const kept = await keep(r, 0, token('off'));
  check('push off: the token is refused with 404', kept.status === 404 && kept.body.error === 'not_found', kept.text);
  const { reply, rows } = await during(() => join2(r, 'guest'));
  check('push off: joining works and Google hears nothing', reply.status === 200 && rows.length === 0, reply.text);
  config(true);
}

async function caseInput() {
  const r = await room('party');
  const [get, big, bad, none, noSeat, wrongRoom] = await Promise.all([
    http('push.php', null, '', 'GET'), http('push.php', 'x'.repeat(2049)), keep(r, 0, 'short'), http('push.php', {}),
    keep(r, 0, token('noseat'), { memberId: 'nobody' }), keep(r, 0, token('noroom'), { roomId: 'nowhere' }),
  ]);
  check('input: 405, 413, 400, 400, 403, 403', [get, big, bad, none, noSeat, wrongRoom].map((x) => x.status).join() === '405,413,400,400,403,403',
    [get, big, bad, none, noSeat, wrongRoom].map((x) => x.status).join());
  const first = await keep(r, 0, token('first'));
  const thief = await keep(r, 0, token('thief'), { key: key(9) });
  const kept = mysql(`SELECT push_token FROM members WHERE id = '${r.ids[0]}'`);
  check('a seat is kept by its first secret; another secret gets 403', first.status === 200 && first.text === '{"ok":true}' && thief.status === 403 && kept.startsWith('first:'), first.text + thief.text);
  mysql(`UPDATE rooms SET expires_at = DATE_SUB(NOW(), INTERVAL 1 MINUTE) WHERE id = '${r.roomId}'`);
  check('an ended room takes no token', (await keep(r, 0, token('ended'))).status === 403);
}

async function caseJoin() {
  const r = await room('party');
  await keep(r, 0, token('host'));
  const { reply, rows, sent } = await during(() => join2(r, 'guestname'));
  check('a friend joins: the host gets one message', reply.status === 200 && sent.length === 1 && sent[0].token.startsWith('host:') && loc(sent[0]) === 'push_joined', JSON.stringify(rows).slice(0, 300));
  const tag = createHash('sha256').update('push:' + r.roomId).digest('hex').slice(0, 16);
  check('the app gets the hashed tag of the room for a tap, and nothing else', JSON.stringify(sent[0]?.data) === JSON.stringify({ about: tag }), JSON.stringify(sent[0]?.data));
  const login = rows.find((x) => x.path === '/token');
  check('the login to Google is signed with the key and asks for messages only', login?.signed === true && login.claims.scope.endsWith('/firebase.messaging') && login.claims.iss === 'fake@example.invalid');
  const raw = rows.find((x) => x.path === '/send')?.raw ?? '';
  check('the message holds no name, birthday or id', raw !== '' && !['guestname', 'hostname', '1991-02-03', '1990-11-03', r.roomId, r.ids[0], reply.body.memberId].some((v) => raw.includes(v)), raw);
  const again = await during(() => join2(r, 'guestname'));
  check('the same friend coming back sends nothing', again.reply.status === 200 && again.rows.length === 0);
  const other = await during(() => join2(r, 'third'));
  check('the next message uses the kept login', other.sent.length === 1 && other.rows.length === 1, JSON.stringify(other.rows).slice(0, 200));
  const seen = await http('room.php', { roomId: r.roomId }, 'get');
  check('the room reply shows no token', seen.status === 200 && !/token/i.test(seen.text), seen.text.slice(0, 300));
}

async function casePick() {
  const r = await room('pair');
  r.ids.push((await join2(r, 'two')).body.memberId);
  await keep(r, 0, token('one'));
  await keep(r, 1, token('two'));
  const pick = (i) => during(() => http('room.php', { roomId: r.roomId, memberId: r.ids[i] }, 'pick'));
  const a = await pick(0);
  check('first pick: the other person hears it', a.reply.status === 200 && a.sent.length === 1 && a.sent[0].token.startsWith('two:') && loc(a.sent[0]) === 'push_picked', JSON.stringify(a.sent) + a.reply.text);
  const again = await pick(0);
  check('picking again sends nothing', again.reply.status === 200 && again.sent.length === 0);
  const b = await pick(1);
  check('second pick: the first person hears that both picked', b.sent.length === 1 && b.sent[0].token.startsWith('one:') && loc(b.sent[0]) === 'push_pickedBoth', JSON.stringify(b.sent));
}

async function caseBirthday() {
  const open = await invite(1);
  const kept = await http('push.php', { ownerId: OWNER, personId: person(1), token: token('owner') });
  const thief = await http('push.php', { ownerId: 'owner_somebody_else', personId: person(1), token: token('stranger') });
  check('invite: the owner is kept, a stranger gets 403', kept.status === 200 && thief.status === 403 && personToken(1).startsWith('owner:'), kept.text + thief.text);
  const wrong = await during(() => http('save.php', { personId: person(1), token: '0'.repeat(32), birth: '1992-03-04' }, 'upgrade'));
  check('a wrong invite sends nothing', wrong.reply.status === 403 && wrong.sent.length === 0);
  const done = await during(() => http('save.php', { personId: person(1), token: open, birth: '1992-03-04' }, 'upgrade'));
  check('the birthday comes in: the owner gets one message and the token is gone', done.reply.status === 200 && done.sent.length === 1 && done.sent[0].token.startsWith('owner:') && loc(done.sent[0]) === 'push_birthday' && personToken(1) === 'NULL', JSON.stringify(done.sent) + done.reply.text);
  check('after the invite is used no token is taken', (await http('push.php', { ownerId: OWNER, personId: person(1), token: token('late') })).status === 403);

  await invite(2);
  await http('push.php', { ownerId: OWNER, personId: person(2), token: token('cleared') });
  const had = personToken(2);
  const clear = await http('save.php', { ownerId: OWNER, id: person(2) }, 'clear');
  check('clearing the birthday forgets the token', clear.status === 200 && had.startsWith('cleared:') && ['NULL', ''].includes(personToken(2)), clear.text + had);
}

async function caseGoogleTrouble() {
  const r = await room('party');
  await keep(r, 0, token('trouble'));
  mode('401');
  const refused = await during(() => join2(r, 'a'));
  check('Google says 401: the reply is fine and the kept login is dropped', refused.reply.status === 200 && refused.sent.length === 1 && mysql('SELECT COUNT(*) FROM lumi_push_access') === '0');
  mode('slow');
  const slow = await during(() => join2(r, 'b'));
  check('Google is slow: the reply is fine and it takes 2 seconds at most', slow.reply.status === 200 && slow.reply.ms < 3000, slow.reply.ms + ' ms');
  await sleep(4000); // the fake Google answers one request at a time and is still asleep
  mode('404');
  const dead = await during(() => join2(r, 'c'));
  check('Google calls the phone dead: its token is removed', dead.reply.status === 200 && dead.sent.length === 1 && mysql(`SELECT COALESCE(push_token, 'NULL') FROM members WHERE id = '${r.ids[0]}'`) === 'NULL', JSON.stringify(dead.rows).slice(0, 200));
  mode('ok');
}

async function caseOldDatabase() {
  const r = await room('pair');
  const open = await invite(3);
  mysql('ALTER TABLE members DROP COLUMN push_token; ALTER TABLE saved_people DROP COLUMN push_token; DROP TABLE lumi_push_access;');
  const kept = await keep(r, 0, token('old'));
  const joined = await join2(r, 'two');
  const picked = await http('room.php', { roomId: r.roomId, memberId: joined.body?.memberId }, 'pick');
  const upgraded = await http('save.php', { personId: person(3), token: open, birth: '1992-03-04' }, 'upgrade');
  const cleared = await http('save.php', { ownerId: OWNER, id: person(3) }, 'clear');
  check('database without the new columns: 404 for the token, all other calls work', [kept, joined, picked, upgraded, cleared].map((x) => x.status).join() === '404,200,200,200,200',
    [kept, joined, picked, upgraded, cleared].map((x) => x.status + x.text).join(' '));
  const migrate = readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8');
  mysql(migrate);
  mysql(migrate);
  check('migrate.sql twice brings push back', (await keep(r, 0, token('new'))).status === 200);
}

function caseLog() {
  const log = wsl(['sh', '-c', 'cat "$0" 2>/dev/null || true', dbDir + '/php-error.log']).stdout || '';
  const lines = log.split('\n').filter(Boolean);
  check('the log holds no token, login or key', !TOKENS.some((t) => log.includes(t)) && !/fake-access|PRIVATE KEY|(\d)\1{31}/.test(log), log.slice(0, 200));
  const odd = lines.filter((l) => !/\[lumi\] push_failed: send (401|404|0)$/.test(l) && !/\[lumi\] push_failed: access 0$/.test(l));
  check('the log has only the three expected push lines', odd.length === 0 && lines.length === 3, lines.length + ' lines: ' + odd.slice(0, 3).join(' | '));
}

async function stop() {
  const pidOf = (file) => (wsl(['cat', file]).stdout || '').trim();
  const mine = (pid) => { const line = wsl(['cat', '/proc/' + pid + '/cmdline']).stdout || ''; return line.includes(basename(dbDir)) || line.includes(basename(tmp)); };
  const parents = dbDir ? pidFiles.map(pidOf).filter((p) => /^\d+$/.test(p)) : [];
  const workers = parents.flatMap((p) => (wsl(['ps', '--ppid', p, '-o', 'pid=']).stdout || '').split(/\s+/).filter((x) => /^\d+$/.test(x)));
  const pids = [...workers, ...parents.reverse()];
  for (const pid of pids) if (mine(pid)) wsl(['kill', pid]);
  for (let i = 0; i < 40 && pids.some(mine); i += 1) await sleep(250);
  const left = pids.filter(mine);
  for (const c of children) if (c.exitCode === null && c.signalCode === null) c.kill();
  console.log('STOPPED ' + pids.length + (left.length ? ' still running=' + left.join(',') : ''));
  if (dbDir && !left.length && dbDir.startsWith('/tmp/' + TMP_PREFIX)) wsl(['rm', '-r', '--', dbDir]);
  if (tmp && basename(tmp).startsWith(TMP_PREFIX)) {
    try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.log('temp folder left: ' + tmp + ' ' + e.message); }
  }
}

let fatal = null;
try {
  await setup();
  for (const [name, run] of [['off', caseOff], ['input', caseInput], ['join', caseJoin], ['pick', casePick], ['birthday', caseBirthday],
    ['google trouble', caseGoogleTrouble], ['old database', caseOldDatabase], ['log', caseLog]]) {
    try { await run(); } catch (e) { check(name + ': the case ran to its end', false, e.message.split('\n').slice(0, 3).join(' ')); }
  }
} catch (e) {
  fatal = e;
  console.log('FATAL ' + e.message);
} finally {
  await stop();
}
console.log('PASS ' + counts.PASS + ' | FAIL ' + counts.FAIL + (fatal ? ' | FATAL' : ''));
process.exit(fatal || counts.FAIL ? 1 : 0);
