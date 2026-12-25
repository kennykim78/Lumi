#!/usr/bin/env node
/**
 * Real PHP flows: manual check, not part of npm test. Sibling of server-data-removal-browser.mjs and the
 * same setup: the real web client (Playwright, two browsers at most) against `php -S` and a throwaway
 * MariaDB inside WSL, with a temp config injected by auto_prepend_file. It ends only what it started.
 *
 * The database runs at +09:00 and PHP at America/New_York on purpose (room time left must not depend on it).
 * PHP runs with several workers, so requests sent together really run together.
 *
 * Does not see: the live server, real phones, the .htaccess/vercel routing, more than six requests at once.
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { tmpdir } from 'node:os';
import { join, dirname, normalize, basename, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { THROWAWAY, assertThrowawayTarget } from './server-data-removal-guard.mjs';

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
const WEB_PORT = 8802;
const ORIGIN = 'http://127.0.0.1:' + WEB_PORT;
const DB_TZ = '+09:00';
const PHP_TZ = 'America/New_York';
const WORKERS = 6;
const [DB] = THROWAWAY.dbs;
const TMP_PREFIX = THROWAWAY.tmpPrefix;
const END = '__END__';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const children = [];
let tmp = null;
let dbDir = null;
let browser = null;
const pidFiles = [];
const counts = { PASS: 0, FAIL: 0, INVALID: 0 };
let badReads = [];
const pageErrors = [];
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const msg = (key) => ko[key] ?? key.split('.').reduce((o, k) => o?.[k], ko);
const show = (v) => JSON.stringify(v);

function check(name, ok, detail = '') {
  const status = badReads.length ? 'INVALID' : (ok ? 'PASS' : 'FAIL');
  counts[status] += 1;
  console.log(status + ' ' + name + (badReads.length ? ' [' + badReads.join(' | ') + ']' : '') + (status === 'PASS' || !detail ? '' : ' | ' + detail));
  badReads = [];
}
const note = (text) => console.log('NOTE ' + text);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function portTaken(port) {
  return new Promise((done) => {
    const s = createConnection({ host: '127.0.0.1', port });
    s.once('connect', () => { s.destroy(); done(true); });
    s.once('error', () => done(false));
  });
}

function mysql(sql, db = DB) {
  const args = [MYSQL, '--no-defaults', '--protocol=tcp', '-h', THROWAWAY.host, '-P', String(DB_PORT), '-u', 'root', '--batch', '--skip-column-names', '--default-character-set=utf8mb4'];
  if (db) args.push(db);
  const r = wsl(args, { input: sql });
  return { code: r.status, out: (r.stdout || '').replace(/\r/g, ''), err: (r.stderr || '').trim() };
}
function read(sql, db = DB) {
  const r = mysql(sql.replace(/;?\s*$/, ';') + "\nSELECT '" + END + "';", db);
  const lines = r.out.replace(/\n+$/, '').split('\n');
  if (r.code !== 0 || lines.pop() !== END) {
    badReads.push('read failed: ' + sql.slice(0, 60) + ' ' + r.err.slice(0, 120));
    return '';
  }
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
  const c = spawn('wsl.exe', inWsl(['sh', '-c', 'echo $$ > "$0"; exec "$@"', pidFile, ...args]), { stdio: 'ignore', windowsHide: true });
  children.push(c);
}
const wslPortTaken = (port) => wsl(['ss', '-ltnH', 'sport = :' + port]).stdout.trim() !== '';
async function waitFor(fn, what) {
  for (let i = 0; i < 60; i += 1) {
    if (await fn()) return;
    await sleep(500);
  }
  throw new Error(what + ' did not start');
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
    '--default-time-zone=' + DB_TZ, '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  await waitFor(() => mysql('SELECT 1;', null).code === 0, 'mariadbd');
  const [seenPort, seenDir] = read('SELECT @@port, @@datadir', null).split('\t');
  assertThrowawayTarget({ host: THROWAWAY.host, port: Number(seenPort), db: DB, tmpRoot: dbDir, datadir: seenDir || '' });
  console.log('SERVER port=' + seenPort + ' datadir=' + seenDir);
  write('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  write(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'));
  write(readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8'));

  const cfg = join(tmp, 'cfg.php');
  const limits = ['save_create', 'save_list', 'save_clear', 'save_delete', 'room_create', 'room_join']
    .map((k) => "'" + k + "' => ['limit' => 100000, 'window' => 3600]").join(', ');
  writeFileSync(cfg, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DB
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev', 'ratelimit' => [" + limits + "]];\n");
  const prepend = join(tmp, 'prepend.php');
  writeFileSync(prepend, "<?php\nfunction lumi_config_path(): string { return '" + wslPath(cfg) + "'; }\n");
  start('php' + WEB_PORT, ['env', 'PHP_CLI_SERVER_WORKERS=' + WORKERS, PHP, '-d', 'auto_prepend_file=' + wslPath(prepend),
    '-d', 'date.timezone=' + PHP_TZ, '-d', 'display_errors=0', '-S', '127.0.0.1:' + WEB_PORT, '-t', wslPath(ROOT)]);
  await waitFor(async () => wslPortTaken(WEB_PORT) && await portTaken(WEB_PORT), 'php ' + WEB_PORT);
  const phpTz = wsl([PHP, '-d', 'date.timezone=' + PHP_TZ, '-r', 'echo date_default_timezone_get();']).stdout.trim();
  console.log('ZONES db=' + read('SELECT @@global.time_zone') + ' php=' + phpTz + ' workers=' + phpWorkers().length);
  browser = await chromium.launch({ headless: true });
}

const pidOf = (file) => (wsl(['cat', file]).stdout || '').trim();
/** Children that our own PHP server forked. */
function phpWorkers() {
  const parent = pidOf(dbDir + '/php' + WEB_PORT + '.pid');
  if (!/^[0-9]+$/.test(parent)) return [];
  return (wsl(['ps', '--ppid', parent, '-o', 'pid=']).stdout || '').split(/\s+/).filter((p) => /^[0-9]+$/.test(p));
}

/* ── browser side ─────────────────────────────────────────────── */

/** One phone: its own storage. `net.offline` cuts /api/ only, `api` records what reached the server. */
async function phone({ owner = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
  const net = { offline: false };
  const api = [];
  if (owner) {
    await context.addInitScript((id) => {
      if (localStorage.getItem('x-seeded')) return;
      const values = { 'lumi:anonId': id, 'lumi:ageConfirmed': '1', 'lumi:lang': 'ko', 'lumi:selfBirth': '1990-05-17', 'x-seeded': '1' };
      for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v);
    }, owner);
  }
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      if (net.offline) return route.abort('internetdisconnected');
      return route.fallback();
    }
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(resolve(ROOT) + sep)) return route.abort();
    try {
      return route.fulfill({ body: readFileSync(file), contentType: MIME[extname(file)] || 'application/octet-stream' });
    } catch { return route.fulfill({ status: 404, body: '' }); }
  });
  context.on('response', async (res) => {
    const url = new URL(res.url());
    if (!url.pathname.startsWith('/api/')) return;
    let body = null;
    try { body = await res.json(); } catch { body = null; }
    api.push({ file: basename(url.pathname), action: url.searchParams.get('action'), status: res.status(), body });
  });
  const open = async (path) => {
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => pageErrors.push(e.message));
    await page.goto(ORIGIN + path);
    return page;
  };
  return { context, net, api, open };
}

async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await fn()) return true;
    if (Date.now() > end) return false;
    await sleep(250);
  }
}
const sent = (p, action) => p.api.filter((r) => r.action === action).length;
const answered = (p, action, n = 1) => until(() => sent(p, action) >= n);

const local = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('lumi:people') || '[]'));
const localOf = async (page, id) => (await local(page)).find((x) => x.id === id) || null;
const rows = (owner) => read("SELECT CONCAT(id, '|', nickname, '|', birth) FROM saved_people WHERE owner_id = " + q(owner) + ' ORDER BY nickname, birth')
  .split('\n').filter(Boolean).map((l) => { const [id, nickname, birth] = l.split('|'); return { id, nickname, birth }; });
const row = (owner, id) => rows(owner).find((r) => r.id === id) || null;
const members = (roomId) => read("SELECT CONCAT(id, '|', birth, '|', IFNULL(nickname, '')) FROM members WHERE room_id = " + q(roomId) + ' ORDER BY id')
  .split('\n').filter(Boolean);

const sheetClosed = (page) => page.locator('.people-add-sheet').waitFor({ state: 'detached' });

async function addPerson(p, page, name, birth) {
  const before = (await local(page)).map((x) => x.id);
  const n = sent(p, 'create');
  await page.evaluate(() => { location.hash = '#/people'; });
  await page.locator('#app [data-act="add"]').first().click();
  const sheet = page.locator('.people-add-sheet');
  await sheet.locator('.person-group input:not([inputmode])').fill(name);
  if (birth) await sheet.locator('input[inputmode="numeric"]').fill(birth.replace(/-/g, ''));
  await sheet.locator('.people-add__dock .btn--primary').click();
  await sheetClosed(page);
  await page.waitForFunction(() => location.hash.startsWith('#/people/'));
  if (birth) await answered(p, 'create', n + 1);
  return (await local(page)).find((x) => !before.includes(x.id));
}

async function editPerson(page, id, { name = null, birth = null }) {
  await page.evaluate((h) => { location.hash = h; }, '#/people/' + encodeURIComponent(id));
  await page.locator('[data-act="edit-person"]').click();
  const sheet = page.locator('.people-add-sheet');
  if (name !== null) await sheet.locator('.person-group input:not([inputmode])').fill(name);
  if (birth !== null) await sheet.locator('input[inputmode="numeric"]').fill(birth.replace(/-/g, ''));
  await sheet.locator('.people-add__dock .btn--primary').click();
  await sheetClosed(page);
}

/* ── item 2 cases ─────────────────────────────────────────────── */

async function casePerson() {
  const owner = 'anon_flows-person';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Jun', '1991-02-03');
  check('person: saved on the server', show(rows(owner)) === show([{ id: a.id, nickname: 'Jun', birth: '1991-02-03' }]), show(rows(owner)));

  let n = sent(p, 'create');
  await editPerson(page, a.id, { name: 'June' });
  await answered(p, 'create', n + 1);
  check('person: the new name reaches the server, one row', show(rows(owner)) === show([{ id: a.id, nickname: 'June', birth: '1991-02-03' }]), show(rows(owner)));

  await editPerson(page, a.id, { birth: '' });
  await answered(p, 'clear');
  check('person: cleared date is blank on the server', show(rows(owner)) === show([{ id: a.id, nickname: 'June', birth: '' }]), show(rows(owner)));

  n = sent(p, 'list');
  await page.reload();
  await answered(p, 'list', n + 1);
  await sleep(800);
  const kept = await localOf(page, a.id);
  check('person: after reload the date stays away on both sides', kept?.birth === '' && kept?.nickname === 'June' && row(owner, a.id)?.birth === '', show(kept) + show(rows(owner)));

  await page.evaluate((h) => { location.hash = h; }, '#/people/' + encodeURIComponent(a.id));
  await page.locator('#app .person-delete-btn').click();
  await page.getByRole('button', { name: msg('personDetail.deleteConfirmYes'), exact: true }).last().click();
  await answered(p, 'delete');
  check('person: delete removes the server row', rows(owner).length === 0, show(rows(owner)));
  check('person: delete removes the phone copy', (await local(page)).length === 0, show(await local(page)));
  await p.context.close();
}

async function caseOfflineReload() {
  const owner = 'anon_flows-offline';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Dana', '1992-03-04');
  p.net.offline = true;
  await editPerson(page, a.id, { birth: '' });
  await sleep(1000);
  check('offline: server still has the date while offline', row(owner, a.id)?.birth === '1992-03-04', show(rows(owner)));
  p.net.offline = false;
  await page.reload();
  const gone = await until(() => row(owner, a.id)?.birth === '');
  check('offline: reload online removes the date from the server', gone, 'url=' + page.url() + ' ' + show(rows(owner)) + show(p.api.map((r) => r.action)));
  check('offline: phone copy still has no date', (await localOf(page, a.id))?.birth === '', show(await local(page)));
  await p.context.close();
}

async function caseDeleteAll() {
  const owner = 'anon_flows-delete-all';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  await addPerson(p, page, 'Ann', '1991-02-03');
  const b = await addPerson(p, page, 'Ben', '1992-03-04');
  await addPerson(p, page, 'Cat', '');
  await editPerson(page, b.id, { birth: '' });
  await answered(p, 'clear');
  check('delete all: two server rows before', rows(owner).length === 2, show(rows(owner)));
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.locator('#app [data-act="row"][data-row="delete"]').click();
  await page.getByRole('button', { name: msg('settings.deleteConfirmYes'), exact: true }).click();
  const gone = await until(() => rows(owner).length === 0);
  check('delete all: no server row of this owner is left', gone, show(rows(owner)));
  const left = await until(async () => (await local(page)).length === 0);
  check('delete all: the phone keeps no person', left, show(await local(page)));
  await p.context.close();
}

function checkTime(label, roomId, res) {
  const [created, life, dbAhead] = read('SELECT UNIX_TIMESTAMP(created_at), TIMESTAMPDIFF(SECOND, created_at, expires_at), TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), created_at) FROM rooms WHERE id = ' + q(roomId)).split('\t').map(Number);
  const now = Date.now() / 1000;
  const want = life - (now - created);
  check(label + ': the database really stores +09:00 wall time', Math.abs(dbAhead - 32400) < 300, 'ahead=' + dbAhead);
  check(label + ': time left and creation time are right across zones', !!res && life === 21600
    && Math.abs(res.body?.ttl - want) <= 15 && Math.abs(res.body?.createdAt / 1000 - created) <= 1 && Math.abs(now - created) < 300,
  'ttl=' + res?.body?.ttl + ' want=' + Math.round(want) + ' createdAt=' + res?.body?.createdAt + ' db=' + created + ' life=' + life);
}
const lastGet = (p) => [...p.api].reverse().find((r) => r.file === 'room.php' && r.action === 'get' && r.status === 200);

async function fillParty(page) {
  await page.locator('[data-role="birth"]').fill('1994-03-02'.replace(/-/g, ''));
  await page.locator('[data-role="nick"]').fill('Guest');
  await page.locator('[data-act="join"]').click();
  await page.locator('[data-role="member"]').nth(1).waitFor();
}

async function caseParty() {
  const host = await phone({ owner: 'anon_flows-party-host' });
  const hostPage = await host.open('/public/index.html#/party');
  await hostPage.locator('#app [data-act="create"]').click();
  await answered(host, 'create');
  const roomId = read("SELECT id FROM rooms WHERE kind = 'party' ORDER BY created_at DESC LIMIT 1");
  check('party: room made with the host as one member', !!roomId && members(roomId).length === 1, roomId + ' ' + show(members(roomId)));

  const guest = await phone();
  let page = await guest.open('/public/join.html?room=' + encodeURIComponent(roomId));
  await fillParty(page);
  const after = members(roomId);
  check('party: the second browser joins', after.length === 2, show(after));
  await until(() => !!lastGet(guest));
  checkTime('party', roomId, lastGet(guest));

  await page.reload();
  await page.locator('[data-role="member"]').nth(1).waitFor();
  check('party: guest reload shows the roster and adds nobody', show(members(roomId)) === show(after), show(members(roomId)));

  await page.close();
  page = await guest.open('/public/join.html?room=' + encodeURIComponent(roomId));
  await page.locator('[data-role="birth"], [data-role="member"]').first().waitFor();
  if (await page.locator('[data-role="birth"]').count()) await fillParty(page);
  check('party: rejoin in a new tab keeps the same member', show(members(roomId)) === show(after), show(members(roomId)));
  await until(() => !!lastGet(guest));
  checkTime('party after rejoin', roomId, lastGet(guest));
  await guest.context.close();
  await host.context.close();
}

const PAIR_STEPS = '[data-room-state="steps"] .v2-steps__face-start';
async function fillPair(page) {
  await page.locator('#v2r-guest').fill('19940302');
  await page.locator('#v2r-guest-name').fill('Guest');
  await page.locator('[data-role="enter"]').click();
  await page.waitForSelector(PAIR_STEPS);
}

async function casePair() {
  const host = await phone({ owner: 'anon_flows-pair-host' });
  const hostPage = await host.open('/public/index.html#/v2/room');
  await hostPage.waitForSelector('[data-room-state="half"]');
  const roomId = decodeURIComponent(hostPage.url().split('id=')[1] || '');
  check('pair: room made with the host as one member', !!roomId && members(roomId).length === 1, roomId + ' ' + show(members(roomId)));

  const guest = await phone();
  let page = await guest.open('/public/join.html?room=' + encodeURIComponent(roomId));
  await page.waitForSelector('[data-room-state="join"]');
  await fillPair(page);
  const after = members(roomId);
  check('pair: the second browser joins', after.length === 2, show(after));
  await hostPage.waitForSelector(PAIR_STEPS);
  await until(() => !!lastGet(guest));
  checkTime('pair', roomId, lastGet(guest));

  await page.reload();
  await page.waitForSelector(PAIR_STEPS);
  check('pair: guest reload comes back and adds nobody', show(members(roomId)) === show(after), show(members(roomId)));

  await page.close();
  page = await guest.open('/public/join.html?room=' + encodeURIComponent(roomId));
  await page.locator('[data-room-state="join"], ' + PAIR_STEPS).first().waitFor();
  if (await page.locator('[data-room-state="join"]').count()) await fillPair(page);
  check('pair: rejoin in a new tab keeps the same member', show(members(roomId)) === show(after), show(members(roomId)));
  await guest.context.close();
  await host.context.close();
}

/* ── item 3: requests sent together ───────────────────────────── */

const post = async (action, body) => {
  const res = await fetch(ORIGIN + '/api/save.php?action=' + action, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) });
  return res.status;
};
const tally = (list) => list.reduce((m, k) => ({ ...m, [k]: (m[k] || 0) + 1 }), {});

/** Sends create and clear for one id at once, `n` ids in turn; returns what the server holds afterwards. */
async function race(owner, n, existing) {
  const statuses = [];
  const seen = [];
  for (let i = 0; i < n; i += 1) {
    const id = 'p_' + randomUUID(); // api/save.php refuses any other shape
    const base = { ownerId: owner, id, nickname: 'R' + i, relation: 'friend' };
    const create = { ...base, birth: '1991-02-03' };
    if (existing) statuses.push('seed ' + await post('create', create));
    const [a, b] = i % 2 ? await Promise.all([post('clear', base), post('create', create)]).then(([x, y]) => [y, x])
      : await Promise.all([post('create', create), post('clear', base)]);
    statuses.push('create ' + a, 'clear ' + b);
  }
  for (const r of rows(owner)) seen.push(r.birth === '' ? 'blank' : 'dated');
  return { statuses: tally(statuses), left: tally(seen), count: seen.length };
}

async function caseRaces() {
  const fresh = await race('anon_flows-race-new', 40, false);
  note('create+clear, id not yet on the server, 40 pairs: ' + show(fresh));
  const old = await race('anon_flows-race-old', 40, true);
  note('create+clear, id already on the server, 40 pairs: ' + show(old));
  check('race create+clear: every request answered 200', [fresh, old].every((x) => Object.keys(x.statuses).every((k) => k.endsWith(' 200'))), show([fresh.statuses, old.statuses]));

  const owner = 'anon_flows-race-clear';
  const statuses = [];
  for (let i = 0; i < 40; i += 1) {
    const base = { ownerId: owner, id: 'p_' + randomUUID(), nickname: 'T' + i, relation: 'friend' };
    await post('create', { ...base, birth: '1991-02-03' });
    statuses.push(...await Promise.all([post('clear', base), post('clear', base)]));
  }
  const twins = rows(owner);
  check('race two clears, one id: all 200, one blank row each', statuses.every((s) => s === 200) && twins.length === 40 && twins.every((r) => r.birth === ''),
    show(tally(statuses)) + ' rows=' + twins.length + ' dated=' + twins.filter((r) => r.birth).length);

  // Two ids with one name: after clearing, both want the same unique key.
  const same = 'anon_flows-race-same';
  const codes = [];
  for (let i = 0; i < 40; i += 1) {
    const pair = [0, 1].map(() => ({ ownerId: same, id: 'p_' + randomUUID(), nickname: 'S' + i, relation: 'friend' }));
    await post('create', { ...pair[0], birth: '1991-02-03' });
    await post('create', { ...pair[1], birth: '1992-03-04' });
    codes.push(...await Promise.all(pair.map((b) => post('clear', b))));
  }
  const rest = rows(same);
  note('two clears of same-named ids, 40 pairs: ' + show(tally(codes)) + ' rows=' + rest.length + ' dated=' + rest.filter((r) => r.birth).length);
  check('race two clears, same name: no date is left', rest.every((r) => r.birth === ''), show(rest.filter((r) => r.birth).slice(0, 4)));
}

/** A create that arrives after the clear (the worst order above): does the next reload repair it? */
async function caseLateCreate() {
  const owner = 'anon_flows-late';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Mo', '1991-02-03');
  const n = sent(p, 'create');
  await editPerson(page, a.id, { birth: '1992-03-04' });
  await answered(p, 'create', n + 1);
  await editPerson(page, a.id, { birth: '' });
  await answered(p, 'clear');
  for (const [which, birth] of [['latest', '1992-03-04'], ['earlier', '1991-02-03']]) {
    await post('create', { ownerId: owner, id: a.id, nickname: 'Mo', birth, relation: 'friend' });
    check('late create (' + which + ' date): the server holds the date again', row(owner, a.id)?.birth === birth, show(rows(owner)));
    await page.reload();
    const gone = await until(() => row(owner, a.id)?.birth === '');
    check('late create (' + which + ' date): the next reload removes it', gone && (await localOf(page, a.id))?.birth === '', show(rows(owner)) + show(await local(page)));
  }
  await p.context.close();
}

/** 40 people through the app's own code: save, then clear the date at once. Half the creates are slowed. */
async function caseOwnCodeRace() {
  const owner = 'anon_flows-own-race';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  let creates = 0;
  await page.route('**/api/save.php?action=create', async (route) => {
    creates += 1;
    if (creates % 2) await sleep(300);
    await route.fallback();
  });
  await page.evaluate(async () => {
    const people = await import('/web/savedPeople.js');
    for (let i = 0; i < 40; i += 1) {
      const a = people.savePerson({ nickname: 'U' + i, birth: '1991-02-03', relation: 'friend' });
      people.updatePerson(a.id, { birth: '' });
    }
  });
  const all = await until(() => sent(p, 'create') >= 40 && sent(p, 'clear') >= 40, 60000);
  await sleep(1000);
  const held = rows(owner);
  const dated = held.filter((r) => r.birth).length;
  note('save then clear through web/savedPeople.js, 40 pairs: rows=' + held.length + ' dated=' + dated);
  check('own code 40 pairs: all sent and no date is left', all && held.length === 40 && dated === 0, 'create=' + sent(p, 'create') + ' clear=' + sent(p, 'clear') + ' rows=' + held.length + ' dated=' + dated);
  await p.context.close();
}

/** The page closes while the create is unanswered and the clear is still waiting behind it. */
async function casePageClosed() {
  const owner = 'anon_flows-closed';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  await page.route('**/api/save.php?action=create', (route) => route.fetch()); // stored, never answered
  const id = await page.evaluate(async () => {
    const people = await import('/web/savedPeople.js');
    const a = people.savePerson({ nickname: 'Lee', birth: '1991-02-03', relation: 'friend' });
    people.updatePerson(a.id, { birth: '' });
    return a.id;
  });
  await until(() => !!row(owner, id));
  await page.close();
  await sleep(1000);
  note('page closed between create and clear: ' + show(rows(owner)) + ' clear requests answered=' + sent(p, 'clear'));
  check('page closed: the date is still on the server', row(owner, id)?.birth === '1991-02-03', show(rows(owner)));
  await p.open('/public/index.html#/people');
  check('page closed: opening the people screen again removes it', await until(() => row(owner, id)?.birth === ''), show(rows(owner)));
  await p.context.close();
}

async function stop() {
  if (browser) await browser.close().catch(() => {});
  const mine = (pid) => {
    const line = wsl(['cat', '/proc/' + pid + '/cmdline']).stdout || '';
    return line.includes(basename(dbDir)) || line.includes(basename(tmp));
  };
  const workers = dbDir ? phpWorkers() : [];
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
  for (const [name, run] of [['person', casePerson], ['offline', caseOfflineReload], ['delete all', caseDeleteAll], ['party', caseParty], ['pair', casePair], ['races', caseRaces], ['late create', caseLateCreate], ['own code race', caseOwnCodeRace], ['page closed', casePageClosed]]) {
    try {
      await run();
    } catch (e) {
      check(name + ': the case ran to its end', false, e.message.split('\n').slice(0, 3).join(' '));
      for (const c of browser.contexts()) await c.close().catch(() => {});
    }
  }
  check('no script error in any page', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
} catch (e) {
  fatal = e;
  console.log('FATAL ' + e.message);
} finally {
  await stop();
}
console.log('PASS ' + counts.PASS + ' | FAIL ' + counts.FAIL + ' | INVALID ' + counts.INVALID + (fatal ? ' | FATAL' : ''));
process.exit(fatal || counts.FAIL || counts.INVALID ? 1 : 0);
