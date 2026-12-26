/**
 * api/move.php on real PHP and MariaDB inside WSL, with the app's own web/moveData.js as client.
 * Manual check: node tools/real-php-move.mjs   (well under a minute; exit code 0 = everything passed)
 * Serves the repo with its own throwaway config and database; the repo is only read.
 * Not seen here: PHP-FPM and the body and packet limits on Cafe24, a real phone.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const load = (file) => import(pathToFileURL(join(ROOT, file)).href);
const { THROWAWAY, assertThrowawayTarget } = await load('tools/server-data-removal-guard.mjs');
const { makeMoveCode, takeMoveCode, movedAway } = await load('web/moveData.js');

const DISTRO = process.env.LUMI_WSL_DISTRO || 'Ubuntu';
const DB_PORT = THROWAWAY.port;
const [DB] = THROWAWAY.dbs;
const TMP_PREFIX = THROWAWAY.tmpPrefix;
const WEB_PORT = 8805;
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
function config(limits) {
  writeFileSync(join(tmp, 'cfg.php'), `<?php
return ['host' => '127.0.0.1', 'port' => ${DB_PORT}, 'dbname' => '${DB}', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4',
  'ratelimit' => [${['move_put', 'move_take', 'move_state'].map((name) => `'${name}' => ['limit' => ${limits}, 'window' => 3600]`).join(', ')}]];
`);
}

async function setup() {
  assertThrowawayTarget({ host: THROWAWAY.host, port: DB_PORT, db: DB });
  for (const port of [DB_PORT, WEB_PORT]) {
    if (wsl(['ss', '-ltnH', 'sport = :' + port]).stdout.trim() !== '') throw new Error('port ' + port + ' is already in use');
  }
  tmp = mkdtempSync(join(tmpdir(), TMP_PREFIX));
  const made = wsl(['mktemp', '-d', '/tmp/' + TMP_PREFIX + 'XXXXXX']);
  if (made.status !== 0) throw new Error('mktemp failed: ' + made.stderr);
  dbDir = made.stdout.trim();
  config(1000);
  writeFileSync(join(tmp, 'prepend.php'), `<?php\nfunction lumi_config_path(): string { return '${wslPath(join(tmp, 'cfg.php'))}'; }\n`);

  const datadir = dbDir + '/mdb';
  const inst = wsl(['/usr/bin/mariadb-install-db', '--no-defaults', '--datadir=' + datadir, '--auth-root-authentication-method=normal', '--skip-test-db']);
  if (inst.status !== 0) throw new Error('mariadb-install-db failed: ' + inst.stderr);
  start('mariadbd', ['/usr/sbin/mariadbd', '--no-defaults', '--datadir=' + datadir, '--port=' + DB_PORT, '--bind-address=127.0.0.1',
    '--default-time-zone=+09:00', '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  start('php', ['env', 'PHP_CLI_SERVER_WORKERS=4', '/usr/bin/php', '-d', 'auto_prepend_file=' + wslPath(join(tmp, 'prepend.php')),
    '-d', 'opcache.enable=0', '-d', 'display_errors=0', '-d', 'log_errors=1', '-d', 'error_log=' + dbDir + '/php-error.log',
    '-S', '127.0.0.1:' + WEB_PORT, '-t', wslPath(ROOT)]);
  await waitFor(() => mysql('SELECT 1;', null) === '1', 'mariadbd');
  const [seenPort, seenDir] = mysql('SELECT @@port, @@datadir', null).split('\t');
  assertThrowawayTarget({ host: THROWAWAY.host, port: Number(seenPort), db: DB, tmpRoot: dbDir, datadir: seenDir || '' });
  mysql('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  mysql(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'));
  const migrate = readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8');
  mysql(migrate + migrate); // may run twice
  await waitFor(async () => (await realFetch(`http://127.0.0.1:${WEB_PORT}/api/move.php`)).status === 405, 'php');
}

const realFetch = globalThis.fetch;
const sent = [];
/** The app's requests go to the real PHP; other files (people on the server) are not part of this check. */
globalThis.fetch = (url, init) => {
  const u = new URL(url);
  if (!u.pathname.endsWith('/api/move.php')) return Promise.resolve(new Response('{}'));
  sent.push(String(init.body));
  return realFetch(`http://127.0.0.1:${WEB_PORT}/api/move.php${u.search}`, init);
};
async function call(action, body, method = 'POST') {
  const res = await realFetch(`http://127.0.0.1:${WEB_PORT}/api/move.php?action=${action}`,
    { method, ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* reported by the caller */ }
  return { status: res.status, body: json, text };
}

function storage(entries = {}) {
  const s = {};
  const hide = (name, value) => Object.defineProperty(s, name, { value, writable: true, enumerable: false });
  hide('getItem', (k) => (Object.hasOwn(s, k) ? s[k] : null));
  hide('setItem', (k, v) => { s[k] = String(v); });
  hide('removeItem', (k) => { delete s[k]; });
  hide('key', (i) => Object.keys(s)[i] ?? null);
  Object.defineProperty(s, 'length', { get: () => Object.keys(s).length, enumerable: false });
  return Object.assign(s, entries);
}
const use = (phone) => { globalThis.localStorage = phone; globalThis.sessionStorage = storage(); };
const id = (n) => n.toString(16).padStart(32, '0');
const DATA = Buffer.alloc(100, 7).toString('base64');

async function run() {
  // The app itself, both phones.
  const old = storage({ 'lumi:anonId': 'owner-old', 'lumi:selfName': '지우 <b>&', 'lumi:keep:cards': '{"a":1}' });
  use(old);
  const made = await makeMoveCode();
  check('app: a code is made', /^\d{8}$/.test(made.code || ''), JSON.stringify(made));
  check('app: not taken yet', await movedAway() === false);
  const [row, size] = mysql('SELECT id, LENGTH(data) FROM lumi_moves').split('\t');
  const first = JSON.parse(sent[0]);
  check('table: neither the id nor the text the phone sent', row.length === 64 && !row.includes(first.id)
    && mysql(`SELECT COUNT(*) FROM lumi_moves WHERE LOCATE(FROM_BASE64('${first.data}'), data) > 0`) === '0' && Number(size) > 28);
  check('table: about 10 minutes', Math.abs(Number(mysql('SELECT TIMESTAMPDIFF(SECOND, NOW(), expires_at) FROM lumi_moves')) - 600) <= 5);
  const fresh = storage();
  use(fresh);
  check('app: a wrong code is refused', (await takeMoveCode(made.code === '00000000' ? '00000001' : '00000000')).error === 'code');
  check('app: the records arrive', (await takeMoveCode(made.code)).ok === true && fresh['lumi:selfName'] === '지우 <b>&' && fresh['lumi:anonId'] === 'owner-old');
  check('app: the code works once', (await takeMoveCode(made.code)).error === 'code');
  use(old);
  check('app: the old phone learns it', await movedAway() === true);
  check('table: the taken row is empty, about 30 days', mysql('SELECT data IS NULL, TIMESTAMPDIFF(HOUR, NOW(), expires_at) BETWEEN 718 AND 720 FROM lumi_moves') === '1\t1');
  await makeMoveCode();
  check('app: a later code does not hide it', await movedAway() === true && mysql('SELECT COUNT(*) FROM lumi_moves') === '2');

  // Requests by hand; those that do not depend on each other run together.
  const bad = await Promise.all([
    call('put', {}, 'GET'), call('put', 'no json'), call('put', { id: 'x', data: DATA }), call('put', { id: [id(1)], data: DATA }),
    call('put', { id: id(1), data: 'no*base64' }), call('put', { id: id(1), data: 'AAAA' }), call('nothing', { id: id(1) }),
    call('put', { id: id(1), data: 'A'.repeat(2000001) }), call('take', { id: id(1) }), call('take', { id: id(1) + '\n' }),
  ]);
  check('refused requests', bad.map((r) => r.status).join() === '405,400,400,400,400,400,400,413,404,400', bad.map((r) => r.status).join());
  const big = Buffer.alloc(1499900, 9).toString('base64');
  const put = await call('put', { id: id(2), data: big });
  const back = await call('take', { id: id(2) });
  check('close to 2 MB comes back unchanged', put.status === 200 && put.body.seconds === 600 && back.body?.data === big, put.status + ' ' + back.status);
  check('a taken id cannot be used again', (await call('put', { id: id(2), data: DATA })).status === 409);

  await call('put', { id: id(3), data: DATA });
  check('the same id twice', (await call('put', { id: id(3), data: DATA })).status === 409);
  await call('put', { id: id(4), data: DATA, old: id(3) });
  check('a new code ends the one before', (await call('take', { id: id(3) })).status === 404);
  const race = await Promise.all(Array.from({ length: 12 }, () => call('take', { id: id(4) })));
  check('12 at the same moment: one gets it', race.filter((r) => r.status === 200).length === 1 && race.filter((r) => r.status === 404).length === 11,
    race.map((r) => r.status).join());

  await call('put', { id: id(5), data: DATA });
  mysql('UPDATE lumi_moves SET expires_at = NOW() - INTERVAL 1 SECOND WHERE data IS NOT NULL');
  check('after the time it is not given out', (await call('take', { id: id(5) })).status === 404);
  await call('put', { id: id(6), data: DATA });
  check('the next code removes the expired rows', mysql('SELECT COUNT(*) FROM lumi_moves WHERE expires_at <= NOW()') === '0');

  mysql("INSERT INTO lumi_moves SELECT SHA2(seq, 256), 'x', NOW() + INTERVAL 5 MINUTE FROM seq_1_to_300");
  check('a full table refuses new codes', (await call('put', { id: id(7), data: DATA })).status === 429);
  mysql('DELETE FROM lumi_moves; DELETE FROM lumi_rate_limits;');
  config(2);
  const limited = [];
  for (let i = 0; i < 3; i += 1) limited.push((await call('take', { id: id(8) })).status);
  check('request limit', limited.join() === '404,404,429', limited.join());

  config(1000);
  mysql('DROP TABLE lumi_moves');
  const none = await call('take', { id: id(9) });
  check('without the table: an error, no details', none.status === 500 && none.text === '{"error":"db_error"}', none.text);
  const log = wsl(['cat', dbDir + '/php-error.log']).stdout || '';
  const odd = log.split('\n').filter((line) => line && !line.includes("lumi_moves' doesn't exist"));
  check('PHP log: nothing else', odd.length === 0, odd.slice(0, 3).join(' / '));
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
  await run();
} catch (e) {
  fatal = e;
  console.log('FATAL ' + e.message);
} finally {
  await stop();
}
console.log('PASS ' + counts.PASS + ' | FAIL ' + counts.FAIL + (fatal ? ' | FATAL' : ''));
process.exit(fatal || counts.FAIL ? 1 : 0);
