#!/usr/bin/env node
/**
 * Server data removal: manual check that drives the real web client (Playwright) against real PHP and a
 * throwaway MariaDB. Checks the database rows AND the phone's local copy. Not part of npm test.
 *
 * Same setup as server-data-removal-harness.mjs: Node and Chromium on Windows; mariadbd and PHP inside WSL
 * as the normal user; own data folder under WSL /tmp, port 3307; a temp config injected with
 * auto_prepend_file, so api/config.local.php is never read. It ends only the processes it started.
 *
 * Static files are read from this working tree by the browser's request router; /api/ goes to `php -S`.
 * /c/<code> is mapped to public/c.html here (vercel.json rewrite; .htaccess has no such rule).
 * The share card case turns flag v2CoupleDoor off on that one browser: with the KR config the couple
 * screen is v2, which makes no server card.
 *
 * Exit code 0 only when there is no FAIL and no INVALID (INVALID = a database read without its end mark).
 *
 * Does not see: the live server, real phones, the .htaccess/vercel routing, concurrent users.
 */
import { spawn, spawnSync } from 'node:child_process';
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
const DB_HOST = THROWAWAY.host;
const DB_PORT = THROWAWAY.port;
const WEB_PORT = 8801;
const ORIGIN = 'http://127.0.0.1:' + WEB_PORT;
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

function check(name, ok, detail = '') {
  const status = badReads.length ? 'INVALID' : (ok ? 'PASS' : 'FAIL');
  counts[status] += 1;
  console.log(status + ' ' + name + (badReads.length ? ' [' + badReads.join(' | ') + ']' : '') + (status === 'PASS' || !detail ? '' : ' | ' + detail));
  badReads = [];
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
  const args = [MYSQL, '--no-defaults', '--protocol=tcp', '-h', DB_HOST, '-P', String(DB_PORT), '-u', 'root', '--batch', '--skip-column-names', '--default-character-set=utf8mb4'];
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
  assertThrowawayTarget({ host: DB_HOST, port: DB_PORT, db: DB });
  console.log('TARGET host=' + DB_HOST + ' port=' + DB_PORT + ' db=' + DB);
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
    '--socket=' + dbDir + '/mariadb.sock', '--log-error=' + dbDir + '/mariadb.log']);
  await waitFor(() => mysql('SELECT 1;', null).code === 0, 'mariadbd');
  const [seenPort, seenDir] = read('SELECT @@port, @@datadir', null).split('\t');
  assertThrowawayTarget({ host: DB_HOST, port: Number(seenPort), db: DB, tmpRoot: dbDir, datadir: seenDir || '' });
  console.log('SERVER port=' + seenPort + ' datadir=' + seenDir);
  write('CREATE DATABASE ' + DB + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  write(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'));
  write(readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8'));

  const cfg = join(tmp, 'cfg.php');
  const limits = ['share_create', 'share_get', 'save_create', 'save_list', 'save_clear', 'save_invite', 'save_upgrade', 'save_delete']
    .map((k) => "'" + k + "' => ['limit' => 100000, 'window' => 3600]").join(', ');
  writeFileSync(cfg, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DB
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev', 'ratelimit' => [" + limits + "]];\n");
  const prepend = join(tmp, 'prepend.php');
  writeFileSync(prepend, "<?php\nfunction lumi_config_path(): string { return '" + wslPath(cfg) + "'; }\n");
  start('php' + WEB_PORT, [PHP, '-d', 'auto_prepend_file=' + wslPath(prepend), '-d', 'display_errors=0', '-S', '127.0.0.1:' + WEB_PORT, '-t', wslPath(ROOT)]);
  await waitFor(async () => wslPortTaken(WEB_PORT) && await portTaken(WEB_PORT), 'php ' + WEB_PORT);
  browser = await chromium.launch({ headless: true });
}

/* ── browser side ─────────────────────────────────────────────── */

/** One phone: its own storage. `net.offline` cuts /api/ only, `api` records what reached the server. */
async function phone({ owner = null, flags = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block' });
  const net = { offline: false };
  const api = [];
  if (owner) {
    await context.addInitScript(({ owner: id, flags: f }) => {
      if (localStorage.getItem('x-seeded')) return;
      const values = { 'lumi:anonId': id, 'lumi:ageConfirmed': '1', 'lumi:lang': 'ko', 'lumi:selfBirth': '1990-05-17', 'x-seeded': '1' };
      if (f) values['lumi:flagOverrides'] = JSON.stringify(f);
      for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v);
    }, { owner, flags });
  }
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname.startsWith('/api/')) {
      if (net.offline) return route.abort('internetdisconnected');
      return route.fallback();
    }
    const path = /^\/c\/[^/]+$/.test(url.pathname) ? '/public/c.html' : decodeURIComponent(url.pathname);
    const file = resolve(ROOT, '.' + path);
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

/** Waits for a condition that the client or server reaches on its own. */
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await fn()) return true;
    if (Date.now() > end) return false;
    await sleep(250);
  }
}
/** The server has answered `n` requests of this action. */
const answered = (p, action, n = 1) => until(() => p.api.filter((r) => r.action === action).length >= n);

const local = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('lumi:people') || '[]'));
const localOf = async (page, id) => (await local(page)).find((x) => x.id === id) || null;
/** Server rows of one owner, `id|nickname|birth` each. */
const rows = (owner) => read("SELECT CONCAT(id, '|', nickname, '|', birth) FROM saved_people WHERE owner_id = " + q(owner) + ' ORDER BY nickname, birth')
  .split('\n').filter(Boolean).map((l) => { const [id, nickname, birth] = l.split('|'); return { id, nickname, birth }; });
const row = (owner, id) => rows(owner).find((r) => r.id === id) || null;
const show = (v) => JSON.stringify(v);

const sheetClosed = (page) => page.locator('.people-add-sheet').waitFor({ state: 'detached' });

/** Adds a person through the people screen; returns the phone's entry. */
async function addPerson(p, page, name, birth) {
  const before = (await local(page)).map((x) => x.id);
  const sent = p.api.filter((r) => r.action === 'create').length;
  await page.evaluate(() => { location.hash = '#/people'; });
  await page.locator('#app [data-act="add"]').first().click();
  const sheet = page.locator('.people-add-sheet');
  await sheet.locator('.person-group input:not([inputmode])').fill(name);
  if (birth) await sheet.locator('input[inputmode="numeric"]').fill(birth.replace(/-/g, ''));
  await sheet.locator('.people-add__dock .btn--primary').click();
  await sheetClosed(page);
  await page.waitForFunction(() => location.hash.startsWith('#/people/'));
  await answered(p, 'create', sent + 1);
  return (await local(page)).find((x) => !before.includes(x.id));
}

/** Opens the edit sheet of one person, types into the birth field and presses save. */
async function editBirth(page, id, text) {
  await page.evaluate((h) => { location.hash = h; }, '#/people/' + encodeURIComponent(id));
  await page.locator('[data-act="edit-person"]').click();
  await page.locator('.people-add-sheet input[inputmode="numeric"]').fill(text);
  await page.locator('.people-add-sheet .people-add__dock .btn--primary').click();
}

/** The invite button on the person screen; returns the link text, or '' when the screen says it failed. */
async function makeInvite(page, id) {
  await page.evaluate((h) => { location.hash = h; }, '#/people/' + encodeURIComponent(id));
  await page.locator('#app').getByRole('button', { name: inviteLabel, exact: true }).click();
  const link = page.locator('#app .room-code__link');
  const failed = page.locator('#app .form-note:visible', { hasText: inviteFailed });
  await link.or(failed).first().waitFor();
  return (await link.count()) ? (await link.first().textContent()).trim() : '';
}
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const msg = (key) => ko[key] ?? key.split('.').reduce((o, k) => o?.[k], ko);
const inviteLabel = msg('signal.invite.button');
const inviteFailed = msg('signal.invite.failed');

/* ── cases ────────────────────────────────────────────────────── */

async function caseAddAndClear() {
  const owner = 'anon_browser-clear-1';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Jun', '1991-02-03');
  check('add: server row has the date', row(owner, a.id)?.birth === '1991-02-03', show(rows(owner)));
  check('add: phone copy has the date', a.birth === '1991-02-03' && a.nickname === 'Jun', show(a));

  await editBirth(page, a.id, '');
  await sheetClosed(page);
  await answered(p, 'clear');
  check('clear: server date is blank', row(owner, a.id)?.birth === '', show(rows(owner)));
  check('clear: phone copy has no date', (await localOf(page, a.id))?.birth === '', show(await local(page)));

  const again = await p.open('/public/index.html#/people');
  await answered(p, 'list', 1);
  await sleep(500);
  check('clear: the date does not come back after reopen', (await localOf(again, a.id))?.birth === '' && row(owner, a.id)?.birth === '', show(await local(again)) + show(rows(owner)));
  await p.context.close();
}

async function caseOffline() {
  const owner = 'anon_browser-offline';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Dana', '1992-03-04');
  p.net.offline = true;
  await editBirth(page, a.id, '');
  await sheetClosed(page);
  await sleep(1000);
  check('offline clear: server still has the date while offline', row(owner, a.id)?.birth === '1992-03-04', show(rows(owner)));
  check('offline clear: phone copy has no date', (await localOf(page, a.id))?.birth === '', show(await local(page)));
  await page.close();
  p.net.offline = false;
  const again = await p.open('/public/index.html#/people');
  const sent = await answered(p, 'clear');
  check('offline clear: resent on reopen, server date blank', sent && row(owner, a.id)?.birth === '', 'sent=' + sent + ' ' + show(rows(owner)));
  check('offline clear: phone copy still has no date', (await localOf(again, a.id))?.birth === '', show(await local(again)));
  await p.context.close();
}

async function caseYearOnly() {
  const owner = 'anon_browser-yearonly';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Ria', '1993-04-05');
  await editBirth(page, a.id, '1993');
  await sleep(1000);
  const open = await page.locator('.people-add-sheet').count();
  check('year only: the edit screen refuses it and keeps the date on both sides',
    open === 1 && row(owner, a.id)?.birth === '1993-04-05' && (await localOf(page, a.id))?.birth === '1993-04-05',
    'sheet=' + open + ' ' + show(rows(owner)) + show(await local(page)));
  // No screen can store a year alone, so the client's own save function is called in the page.
  await page.evaluate(async (id) => { (await import('/web/savedPeople.js')).updatePerson(id, { birth: '1993' }); }, a.id);
  await answered(p, 'clear');
  check('year only (client function): server date is blank', row(owner, a.id)?.birth === '', show(rows(owner)));
  check('year only (client function): phone keeps the year', (await localOf(page, a.id))?.birth === '1993', show(await local(page)));
  await p.context.close();
}

async function caseSameName() {
  // Names that differ only in case: two people on the phone, equal names to the server.
  const owner = 'anon_browser-samecase';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Mina', '1991-02-03');
  const b = await addPerson(p, page, 'mina', '1992-03-04');
  check('same name (Mina/mina): two server rows', rows(owner).length === 2, show(rows(owner)));
  await editBirth(page, a.id, '');
  await sheetClosed(page);
  await answered(p, 'clear', 1);
  await editBirth(page, b.id, '');
  await sheetClosed(page);
  await answered(p, 'clear', 2);
  check('same name (Mina/mina): server keeps no date', rows(owner).every((r) => r.birth === ''), show(rows(owner)));
  const phoneRows = await local(page);
  check('same name (Mina/mina): phone keeps both people without a date', phoneRows.length === 2 && phoneRows.every((x) => x.birth === ''), show(phoneRows));
  await p.context.close();

  const owner2 = 'anon_browser-samename';
  const p2 = await phone({ owner: owner2 });
  const page2 = await p2.open('/public/index.html#/people');
  const c = await addPerson(p2, page2, 'Sam', '1991-02-03');
  const d = await addPerson(p2, page2, 'Sam', '1992-03-04');
  await editBirth(page2, c.id, '');
  await sheetClosed(page2);
  await answered(p2, 'clear', 1);
  check('same name (Sam/Sam): clearing one blanks only that server row', row(owner2, c.id)?.birth === '' && row(owner2, d.id)?.birth === '1992-03-04', show(rows(owner2)));
  check('same name (Sam/Sam): phone clears only that person', (await localOf(page2, c.id))?.birth === '' && (await localOf(page2, d.id))?.birth === '1992-03-04', show(await local(page2)));
  await editBirth(page2, d.id, '');
  await sleep(1500);
  const note = await page2.locator('.people-add-sheet .form-note:visible').allTextContents();
  check('same name (Sam/Sam): the second date can be cleared too', (await localOf(page2, d.id))?.birth === '' && !rows(owner2).some((r) => r.birth === '1992-03-04'),
    'screen says ' + show(note) + ' server=' + show(rows(owner2)));
  await p2.context.close();
}

/** The second browser: opens the link with empty storage and fills in the date. */
async function fillInvite(link, birth) {
  const g = await phone();
  const page = await g.open(new URL(link).pathname + new URL(link).search);
  await page.locator('#app input[inputmode="numeric"]').fill(birth.replace(/-/g, ''));
  await page.locator('#app button.btn--primary').click();
  await answered(g, 'upgrade');
  const res = g.api.find((r) => r.action === 'upgrade');
  await g.context.close();
  return res;
}

async function caseInvite() {
  const owner = 'anon_browser-invite-1';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Bo', '1991-02-03');
  await editBirth(page, a.id, '');
  await sheetClosed(page);
  await answered(p, 'clear');
  const link = await makeInvite(page, a.id);
  check('invite (after clear): a link is made', link.includes('complete=' + a.id + '.'), 'link=' + link);
  if (link) {
    const res = await fillInvite(link, '1994-05-06');
    check('invite: second browser date reaches the server', res?.status === 200 && row(owner, a.id)?.birth === '1994-05-06', show(res) + show(rows(owner)));
    const again = await p.open('/public/index.html#/people');
    const merged = await until(async () => (await localOf(again, a.id))?.birth === '1994-05-06');
    check('invite: the phone takes the new date on reopen', merged && row(owner, a.id)?.birth === '1994-05-06', show(await local(again)) + show(rows(owner)));
  }
  await p.context.close();

  const owner2 = 'anon_browser-invite-2';
  const p2 = await phone({ owner: owner2 });
  const page2 = await p2.open('/public/index.html#/people');
  const b = await addPerson(p2, page2, 'Noa', '');
  const link2 = await makeInvite(page2, b.id);
  check('invite (saved with a name only): a link is made', link2.includes('complete='),
    'invite=' + show(p2.api.filter((r) => r.action === 'invite').map((r) => [r.status, r.body])) + ' server rows=' + rows(owner2).length);
  await p2.context.close();
}

async function caseShare() {
  write("INSERT INTO lumi_shares (id, code, name_a, name_b, score, tier, expires_at) VALUES ('hgonegone', 'gonegone', 'a', 'b', 50, 't', NOW() - INTERVAL 1 HOUR);");
  const owner = 'anon_browser-share-1';
  const p = await phone({ owner, flags: { v2CoupleDoor: false } });
  const page = await p.open('/public/index.html#/people');
  const a = await addPerson(p, page, 'Lee', '1991-02-03');
  const phoneBefore = show(await local(page));
  await page.evaluate((h) => { location.hash = h; }, '#/couple?s=bond&p=' + encodeURIComponent(a.id));
  await page.locator('#app [data-act="submit"]').click();
  await page.locator('#app [data-act="share"]').click();
  await answered(p, 'create', 2);
  const made = p.api.find((r) => r.file === 'share.php');
  const code = made?.body?.code || '';
  const stored = read("SELECT CONCAT(name_b, '|', score, '|', expires_at > NOW()) FROM lumi_shares WHERE code = " + q(code));
  const [nameB, score, live] = stored.split('|');
  check('share: the card is stored with the name and a future expiry', !!code && nameB === 'Lee' && live === '1', show(made) + ' row=' + stored);
  check('share: the expired card is gone after this share', read("SELECT COUNT(*) FROM lumi_shares WHERE code = 'gonegone'") === '0');
  check('share: the phone copy is unchanged', show(await local(page)) === phoneBefore, show(await local(page)));
  await p.context.close();

  const g = await phone();
  const view = await g.open('/c/' + encodeURIComponent(code));
  await answered(g, 'get');
  const seen = await until(async () => {
    const text = await view.locator('#app').innerText();
    return text.includes('Lee') && text.includes(score);
  });
  check('share: a second browser opens the card', !!code && seen, (await view.locator('#app').innerText()).replace(/\s+/g, ' ').slice(0, 160));
  await g.context.close();
}

async function caseAge() {
  const owner = 'anon_browser-age-0001';
  const p = await phone({ owner });
  const page = await p.open('/public/index.html#/people');
  const old = await addPerson(p, page, 'Old', '1991-02-03');
  const fresh = await addPerson(p, page, 'Fresh', '1992-03-04');
  write('UPDATE saved_people SET updated_at = NOW() - INTERVAL 366 DAY, created_at = NOW() - INTERVAL 366 DAY WHERE id = ' + q(old.id) + ';');
  write('UPDATE saved_people SET updated_at = NOW() - INTERVAL 364 DAY, created_at = NOW() - INTERVAL 364 DAY WHERE id = ' + q(fresh.id) + ';');
  await page.close();
  const n = p.api.filter((r) => r.action === 'list').length;
  const again = await p.open('/public/index.html#/people');
  await answered(p, 'list', n + 1);
  await sleep(500);
  check('age: 366 days is removed from the server', row(owner, old.id) === null, show(rows(owner)));
  check('age: 364 days stays on the server', row(owner, fresh.id)?.birth === '1992-03-04', show(rows(owner)));
  const kept = await localOf(again, old.id);
  const onScreen = await again.locator('#app [data-act="row"]', { hasText: 'Old' }).count();
  check('age: the removed person stays on the phone and on the list', kept?.birth === '1991-02-03' && kept?.nickname === 'Old' && onScreen === 1, show(kept) + ' rows=' + onScreen);
  await p.context.close();
}

async function stop() {
  if (browser) await browser.close().catch(() => {});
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
  await setup();
  for (const [name, run] of [['add/clear', caseAddAndClear], ['offline', caseOffline], ['year only', caseYearOnly], ['same name', caseSameName], ['invite', caseInvite], ['share', caseShare], ['age', caseAge]]) {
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
