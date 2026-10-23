#!/usr/bin/env node
/**
 * 0364 DB — 두 사람 방 서버 델타(members.hour · members.cal · rooms.day) **수동 하네스**(npm test 밖 · 0364 §3-c DB 덧 ②).
 *
 * ★원자료 = `_workspace/0364/DB/*.txt` — `harness-raw.txt`(요청 · 응답 · 상태 · SQL 관측 전부) ·
 *   `harness-summary.txt`(검사마다 PASS/FAIL 한 줄). 이 파일의 종료 코드는 FAIL 수가 0 일 때만 0 이다.
 *   ★요약 줄만 보고 「초록」이라 적지 마라 — 원자료가 근거다(CLAUDE.md 상위 조항 실행 규칙 2).
 *
 * 무엇을 하나(한 명령 · 자식 프로세스는 전부 이 하네스가 띄우고 **자기 PID 로만** 끝낸다 · RULES 18):
 *   ① XAMPP MariaDB(`mysqld.exe`)를 **임시 datadir · 포트 3307** 로 띄운다(3306 = 다른 프로젝트 · 안 건드린다).
 *   ② `php -S` 둘 — NEW = 작업 트리(저장소 루트) · HEAD = `git show HEAD:<api/·cron/>` 를 임시 폴더에 푼 판.
 *      둘 다 `-d auto_prepend_file` 로 `lumi_config_path()` 를 먼저 정의해 **임시 설정**(포트 3307 · 레이트리밋 큼)을 본다
 *      ⇒ `api/config.local.php` 는 **읽지도 고치지도 않는다**(원복 대상 0 · diff 0 은 git 으로 보인다).
 *   ③ 칸 없는 DB(HEAD schema.sql + HEAD migrate.sql) → 왕복 → 작업 트리 migrate.sql **두 번**(멱등) → 칸 있는 DB → 왕복.
 *
 * ⚠️ 못 보는 것(출력에도 찍는다):
 *   · Cafe24 실서버(MariaDB 판 · 시간대 · 프록시) — 로컬 XAMPP MariaDB 10.4 · php 8.2 만.
 *   · 동시 합류 경합(FOR UPDATE 직렬화) — 요청은 하나씩 보낸다.
 *   · 클라(web/roomClient.js · join.js)가 이 키를 읽는 길 — DR 몫.
 *   · ±1 일 경계(자정 직전 · 시간대가 다른 DB) — 로컬 DB 시계 = 이 기기 시계.
 *
 * 쓰는 법: `node tools/room-pair-cols-harness.mjs` (환경: `LUMI_XAMPP`=C:/xampp · `LUMI_HARNESS_TMP`=임시 뿌리)
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { handleMockApi } from './mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OUT_DIR = join(ROOT, '_workspace', '0364', 'DB');
const RAW = join(OUT_DIR, 'harness-raw.txt');
const SUMMARY = join(OUT_DIR, 'harness-summary.txt');
const XAMPP = process.env.LUMI_XAMPP || 'C:/xampp';
const MYSQLD = join(XAMPP, 'mysql', 'bin', 'mysqld.exe');
const MYSQL = join(XAMPP, 'mysql', 'bin', 'mysql.exe');
const MYSQLADMIN = join(XAMPP, 'mysql', 'bin', 'mysqladmin.exe');
const INSTALL_DB = join(XAMPP, 'mysql', 'bin', 'mysql_install_db.exe');
const PHP = join(XAMPP, 'php', 'php.exe');
const DB_PORT = 3307;
const NEW_PORT = 8793;
const HEAD_PORT = 8794;
const DBNAME = 'lumi_h0364';

const LIMITS = [
  'Cafe24 실서버 아님(로컬 XAMPP MariaDB 10.4 · php 8.2)',
  '동시 합류 경합 안 봄(요청 직렬)',
  '클라 소비 안 봄(DR 몫)',
  '±1 일 경계 · 시간대가 다른 DB 안 봄(로컬 DB 시계 = 이 기기 시계)',
];

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(RAW, '');
writeFileSync(SUMMARY, '');
const raw = (s) => appendFileSync(RAW, s + '\n');
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok });
  const line = (ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' — ' + detail : '');
  appendFileSync(SUMMARY, line + '\n');
  raw('## ' + line);
  console.log(line);
}

const TMP = join(process.env.LUMI_HARNESS_TMP || tmpdir(), 'lumi-0364-db-' + process.pid);
const DATADIR = join(TMP, 'mdb');
const HEAD_TREE = join(TMP, 'head');
const children = [];

function fwd(p) { return p.replace(/\\/g, '/'); }

function mysql(sql, db = DBNAME) {
  const args = ['-h', '127.0.0.1', '-P', String(DB_PORT), '-u', 'root', '--batch', '--skip-column-names'];
  if (db) args.push(db);
  const r = spawnSync(MYSQL, args, { input: sql, encoding: 'utf8' });
  const res = { code: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() + (r.error ? ' spawn:' + r.error.message : '') };
  // ★실패한 mysql 호출은 **전부** 원자료에 남긴다(run10 M2 가 빈 출력으로 FAIL 했는데 까닭이 안 남았다).
  if (res.code !== 0) raw('[mysql FAIL] code=' + res.code + ' err=' + res.err + ' sql=' + sql.slice(0, 120).replace(/\s+/g, ' '));
  return res;
}

function gitShow(rel) {
  const r = spawnSync('git', ['show', 'HEAD:' + rel], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('git show HEAD:' + rel + ' 실패: ' + r.stderr);
  return r.stdout;
}

async function sleep(ms) { await new Promise((res) => setTimeout(res, ms)); }

async function waitFor(fn, what, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    if (await fn()) return;
    await sleep(500);
  }
  throw new Error(what + ' 이(가) 안 떴다');
}

function startChild(cmd, args, opts, label) {
  const c = spawn(cmd, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  // php 의 error_log 는 stderr 로 나온다 — 원자료로 남긴다(uncaught 의 까닭이 여기 있다).
  const log = join(OUT_DIR, 'harness-' + label.replace(/[^A-Za-z0-9]+/g, '-') + '.log.txt');
  writeFileSync(log, '');
  c.stdout.on('data', (d) => appendFileSync(log, d));
  c.stderr.on('data', (d) => appendFileSync(log, d));
  children.push({ c, label });
  raw('[spawn] ' + label + ' pid=' + c.pid);
  return c;
}

async function stopAll() {
  // mysqld 는 정중히(mysqladmin shutdown) 먼저 — 그다음 남은 자식은 **자기 PID 로만** 끝낸다.
  spawnSync(MYSQLADMIN, ['-h', '127.0.0.1', '-P', String(DB_PORT), '-u', 'root', 'shutdown'], { encoding: 'utf8' });
  await sleep(1500);
  for (const { c, label } of children) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill();
      raw('[stop] ' + label + ' pid=' + c.pid + ' kill');
    } else {
      raw('[stop] ' + label + ' pid=' + c.pid + ' 이미 끝남 code=' + c.exitCode);
    }
  }
  await sleep(1000);
}

async function api(port, action, body) {
  const url = 'http://127.0.0.1:' + port + '/api/room.php?action=' + action;
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { json = null; }
  raw('[' + (port === NEW_PORT ? 'NEW' : 'HEAD') + '] ' + action + ' ' + JSON.stringify(body) + ' → ' + res.status + ' ' + text);
  return { status: res.status, body: json, text };
}

async function mockCall(action, body) {
  let status = 0;
  let payload = null;
  const res = { writeHead(s) { status = s; return res; }, setHeader() {}, end(s) { payload = JSON.parse(s || '{}'); } };
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.method = 'POST';
  await handleMockApi(req, res, new URL('http://x/api/room.php?action=' + action));
  return { status, body: payload };
}

function localDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const keys = (o) => Object.keys(o || {}).join(',');
const memberCount = (rid) => mysql("SELECT COUNT(*) FROM members WHERE room_id = '" + rid.replace(/[^0-9a-f]/g, '') + "';").out;

async function main() {
  raw('# 0364 DB 하네스 · ' + new Date().toISOString() + ' · HEAD=' + spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim());
  raw('# 못 보는 것: ' + LIMITS.join(' · '));
  for (const p of [MYSQLD, MYSQL, INSTALL_DB, PHP]) if (!existsSync(p)) throw new Error('없다: ' + p);

  // ① DB
  mkdirSync(TMP, { recursive: true });
  const inst = spawnSync(INSTALL_DB, ['--datadir=' + DATADIR, '--port=' + DB_PORT, '--silent'], { encoding: 'utf8' });
  raw('[install_db] code=' + inst.status + ' ' + (inst.stderr || '').trim().slice(0, 300));
  if (inst.status !== 0) throw new Error('mysql_install_db 실패');
  startChild(MYSQLD, ['--defaults-file=' + join(DATADIR, 'my.ini'), '--port=' + DB_PORT, '--bind-address=127.0.0.1', '--console'], {}, 'mysqld:' + DB_PORT);
  await waitFor(() => mysql('SELECT 1;', null).code === 0, 'mysqld 3307');
  raw('[db] version ' + mysql('SELECT VERSION();', null).out + ' · tz ' + mysql('SELECT @@system_time_zone, NOW();', null).out);
  mysql('CREATE DATABASE ' + DBNAME + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);

  // 칸 없는 DB = HEAD 스키마 + HEAD 마이그레이션(프로덕 꼴)
  const s1 = mysql(gitShow('sql/schema.sql'));
  const m1 = mysql(gitShow('sql/migrate.sql'));
  raw('[db] HEAD schema code=' + s1.code + ' ' + s1.err + ' · HEAD migrate code=' + m1.code + ' ' + m1.err);
  const colsOld = mysql("SELECT CONCAT(table_name,'.',column_name) FROM information_schema.columns WHERE table_schema='" + DBNAME + "' AND column_name IN ('hour','cal','day') ORDER BY 1;").out;
  check('DB0 칸 없는 DB 준비(HEAD schema+migrate · 세 칸 0)', s1.code === 0 && m1.code === 0 && colsOld === '', 'cols=[' + colsOld + ']');

  // ② php 서버 둘
  const cfg = join(TMP, 'cfg.php');
  writeFileSync(cfg, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DBNAME
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev',\n"
    + "  'ratelimit' => ['room_create' => ['limit' => 100000, 'window' => 3600], 'room_join' => ['limit' => 100000, 'window' => 3600]]];\n");
  const prepend = join(TMP, 'prepend.php');
  writeFileSync(prepend, "<?php\nfunction lumi_config_path(): string { return '" + fwd(cfg) + "'; }\n");
  const ls = spawnSync('git', ['ls-tree', '-r', '--name-only', 'HEAD', 'api', 'cron'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n');
  for (const rel of ls) {
    const dst = join(HEAD_TREE, rel);
    mkdirSync(dirname(dst), { recursive: true });
    writeFileSync(dst, gitShow(rel));
  }
  raw('[head-tree] ' + ls.length + ' files');
  const phpArgs = (port, docroot) => ['-d', 'auto_prepend_file=' + fwd(prepend), '-d', 'display_errors=0',
    '-d', 'log_errors=1', '-d', 'error_log=', '-S', '127.0.0.1:' + port, '-t', docroot];
  startChild(PHP, phpArgs(NEW_PORT, ROOT), { cwd: ROOT }, 'php NEW:' + NEW_PORT);
  startChild(PHP, phpArgs(HEAD_PORT, HEAD_TREE), { cwd: HEAD_TREE }, 'php HEAD:' + HEAD_PORT);
  const up = async (port) => { try { await fetch('http://127.0.0.1:' + port + '/api/room.php?action=x'); return true; } catch { return false; } };
  await waitFor(() => up(NEW_PORT), 'php NEW');
  await waitFor(() => up(HEAD_PORT), 'php HEAD');

  const today = localDay();
  const CAL = 'lunar:1990-09-15:unknown';

  /* ── A. 칸 없는 DB ── */
  raw('\n### A. 칸 없는 DB');
  // D 플래그 — HEAD 통과(빨강 원자료) · NEW 400
  const hNl = await api(HEAD_PORT, 'create', { kind: 'pair', birth: '1995-01-01\n', nickname: 'nl' });
  /* 빨강 원자료 = **검증을 지났다**(400 invalid_birth 아님). 그 뒤는 DB 가 정한다 — birth 칸이 VARCHAR(10) 이라
   *   11자 「…\n」 은 엄격 모드에서 INSERT 가 터져 500 이 날 수 있다(그래도 검증 구멍은 구멍이다 · 상태를 그대로 적는다). */
  const hNlPassed = hNl.status !== 400 && !(hNl.body && hNl.body.error === 'invalid_birth');
  check('A1 HEAD room.php 는 birth "1995-01-01\\n" 을 검증에서 안 막는다(빨강 원자료 · D 없음)', hNlPassed,
    'status ' + hNl.status + ' ' + hNl.text);
  const nNl = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1995-01-01\n', nickname: 'nl' });
  const nNlJ = await api(NEW_PORT, 'join', { code: '000000', birth: '1995-01-01\n', nickname: 'nl2' });
  check('A2 NEW room.php 는 끝 줄바꿈 birth 를 400(create · join)', nNl.status === 400 && nNlJ.status === 400, nNl.status + ' / ' + nNlJ.status);

  const a = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  check('A3 칸 없는 DB · 새 클라 몸 create → 200(500 아님)', a.status === 200, a.text);
  const ag = await api(NEW_PORT, 'get', { roomId: a.body.roomId });
  const hg = await api(HEAD_PORT, 'get', { roomId: a.body.roomId });
  check('A4 칸 없는 DB · get = 옛 꼴(세 키 0) · 키 집합 = HEAD 코드와 같다',
    ag.status === 200 && !('day' in ag.body) && !('hour' in ag.body.members[0]) && !('cal' in ag.body.members[0])
      && keys(ag.body) === keys(hg.body) && keys(ag.body.members[0]) === keys(hg.body.members[0]),
    'NEW top=' + keys(ag.body) + ' member=' + keys(ag.body.members[0]) + ' | HEAD top=' + keys(hg.body));
  const aj = await api(NEW_PORT, 'join', { roomId: a.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 3, cal: null });
  const aj2 = await api(NEW_PORT, 'join', { roomId: a.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 9 });
  check('A5 칸 없는 DB · 합류 200 · 재합류(hour 고침) 200 · 같은 memberId(UPDATE 건너뜀)',
    aj.status === 200 && aj2.status === 200 && aj.body.memberId === aj2.body.memberId, aj.status + '/' + aj2.status);
  check('A6 칸 없는 DB · 재합류 COUNT 2 불변', memberCount(a.body.roomId) === '2', 'COUNT=' + memberCount(a.body.roomId));
  const a3 = await api(NEW_PORT, 'join', { roomId: a.body.roomId, birth: '1993-03-03', nickname: '셋' });
  check('A7 칸 없는 DB · pair 셋째 → 409 room_full', a3.status === 409 && a3.body.error === 'room_full', String(a3.status));
  const ac = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', cal: 'solar' });
  const apd = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', day: today });
  check('A8 칸 없는 DB · 잘못된 cal 400 · 파티+day 400(검증은 DB 칸과 무관)',
    ac.status === 400 && ac.body.error === 'invalid_cal' && apd.status === 400 && apd.body.error === 'invalid_day', ac.status + '/' + apd.status);

  /* ── 마이그레이션(작업 트리 migrate.sql 두 번 = 멱등) ── */
  // ★작업 트리 파일은 이 프로세스가 읽는다(셸 인자로 넘기지 않는다).
  const { readFileSync } = await import('node:fs');
  const mig = readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8');
  const g1 = mysql(mig);
  const g2 = mysql(mig);
  const colsNew = mysql("SELECT CONCAT(table_name,'.',column_name,':',column_type,':',is_nullable) FROM information_schema.columns WHERE table_schema='" + DBNAME + "' AND column_name IN ('hour','cal','day') ORDER BY 1;").out.split(/\r?\n/).join(' '); // ★윈도우 mysql.exe 는 \r\n — \n 만 갈면 \r 이 남아 같은 값이 다르다(run3 실측)
  check('M1 migrate.sql 두 번(멱등 · 오류 0) → 세 칸', g1.code === 0 && g2.code === 0
    && colsNew === 'members.cal:varchar(24):YES members.hour:tinyint(4):YES rooms.day:char(10):YES', 'code ' + g1.code + '/' + g2.code + ' ' + g1.err + g2.err + ' cols=[' + colsNew + ']');
  const oldQ = mysql("SELECT COUNT(*) FROM members WHERE hour IS NOT NULL OR cal IS NOT NULL;");
  const oldRows = oldQ.out;
  check('M2 기존 행은 NULL(회귀 0)', oldRows === '0', 'non-null=' + oldRows + ' (mysql code=' + oldQ.code + (oldQ.err ? ' err=' + oldQ.err : '') + ')');
  // M3 새 배포 길 — 빈 DB 에 작업 트리 schema.sql(CREATE 에 세 칸) → migrate.sql(멱등 no-op 이어야)
  const FRESH = DBNAME + '_fresh';
  mysql('CREATE DATABASE ' + FRESH + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  const fs1 = mysql(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'), FRESH);
  const fm1 = mysql(mig, FRESH);
  const colsFresh = mysql("SELECT CONCAT(table_name,'.',column_name,':',column_type,':',is_nullable) FROM information_schema.columns WHERE table_schema='" + FRESH + "' AND column_name IN ('hour','cal','day') ORDER BY 1;", null).out.split(/\r?\n/).join(' ');
  check('M3 새 배포(작업 트리 schema.sql → migrate.sql) → 같은 세 칸 · 오류 0', fs1.code === 0 && fm1.code === 0 && colsFresh === colsNew,
    'code ' + fs1.code + '/' + fm1.code + ' ' + fs1.err + fm1.err + ' cols=[' + colsFresh + ']');
  mysql('DROP DATABASE ' + FRESH + ';', null);

  /* ── B. 칸 있는 DB ── */
  raw('\n### B. 칸 있는 DB');
  const b = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  const bg = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B1 칸 있는 DB · 세 키 왕복(day · hour · cal)',
    b.status === 200 && bg.body.day === today && bg.body.members[0].hour === 7 && bg.body.members[0].cal === CAL,
    JSON.stringify({ day: bg.body.day, m0: bg.body.members[0] }));
  const bj = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 3, cal: null });
  const bj2 = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 9 });
  /* ★게스트는 **memberId 로** 찾는다 — `ORDER BY created_at` 은 초 단위라 같은 초에 들어온 둘은 순서가 갈린다
   *   (run6 · run7 실측: members[1] 이 호스트였다 · HEAD 부터 있던 성질 · 이 델타 밖). */
  const guestOf = (g) => g.body.members.find((m) => m.id === bj.body.memberId) || {};
  let bg2 = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B2 재합류 hour 고침 → UPDATE(같은 memberId · hour 9) · COUNT 2',
    bj2.body.memberId === bj.body.memberId && guestOf(bg2).hour === 9 && memberCount(b.body.roomId) === '2',
    'hour=' + guestOf(bg2).hour + ' COUNT=' + memberCount(b.body.roomId));
  await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈' });
  bg2 = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B3 키 없는 재합류(옛 클라) → 값 유지', guestOf(bg2).hour === 9, 'hour=' + guestOf(bg2).hour);
  const bjc = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', cal: CAL });
  bg2 = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B4 재합류 cal 만 → cal UPDATE · hour 유지', bjc.status === 200 && guestOf(bg2).cal === CAL && guestOf(bg2).hour === 9,
    JSON.stringify(guestOf(bg2)));
  const b3 = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1993-03-03', nickname: '셋' });
  check('B5 pair 셋째 → 409', b3.status === 409, String(b3.status));

  // hour 모양
  const hourCases = [[23, 23], [0, 0], ['5', 5], [24, null], [-1, null], ['abc', null], [true, null], [7.5, null], [7.0, 7]];
  const hourBad = [];
  for (const [h, want] of hourCases) {
    const r = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1991-01-01', nickname: 'h', hour: h, day: today });
    const g = r.status === 200 ? await api(NEW_PORT, 'get', { roomId: r.body.roomId }) : null;
    if (!g || g.body.members[0].hour !== want) hourBad.push(JSON.stringify(h) + '→' + (g ? g.body.members[0].hour : r.status));
  }
  check('B6 hour 0..23 정수 아니면 null(400 아님) · ' + hourCases.length + ' 칸', hourBad.length === 0, hourBad.join(' '));
  // cal 모양
  const calBad = ['solar', 'lunar:1990-13-01:leap', 'lunar:1990-01-31:leap', 'lunar:1990-01-01:maybe', 'lunar:1990-01-01:leap\n', 5, ['lunar:1990-01-01:leap']];
  const calMiss = [];
  for (const c of calBad) {
    const r = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1991-01-01', cal: c });
    const j = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', cal: c });
    if (r.status !== 400 || j.status !== 400) calMiss.push(JSON.stringify(c) + '→' + r.status + '/' + j.status);
  }
  check('B7 cal 꼴 밖 → 400 invalid_cal(create · join) · ' + calBad.length + ' 칸', calMiss.length === 0, calMiss.join(' '));
  // day 모양
  const dayBad = [localDay(2), localDay(-2), '2026-02-30', '20261020', today + '\n', 7];
  const dayMiss = [];
  for (const d of dayBad) {
    const r = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1991-01-01', day: d });
    if (r.status !== 400 || (r.body && r.body.error) !== 'invalid_day') dayMiss.push(JSON.stringify(d) + '→' + r.status);
  }
  for (const d of [localDay(1), localDay(-1)]) {
    const r = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1991-01-01', day: d });
    if (r.status !== 200) dayMiss.push(JSON.stringify(d) + '(±1)→' + r.status);
  }
  check('B8 day 실재 ∧ DB 기준 ±1 일 아니면 400 · ±1 은 200 · ' + (dayBad.length + 2) + ' 칸', dayMiss.length === 0, dayMiss.join(' '));
  const bpd = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', day: today });
  check('B9 파티 방 + day → 400 invalid_day', bpd.status === 400 && bpd.body.error === 'invalid_day', String(bpd.status));

  // party 응답 바이트 = HEAD + null 세 키
  const p = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '예나' });
  await api(NEW_PORT, 'join', { roomId: p.body.roomId, birth: '1992-02-02', nickname: '지훈' });
  const pn = await api(NEW_PORT, 'get', { roomId: p.body.roomId });
  const ph = await api(HEAD_PORT, 'get', { roomId: p.body.roomId });
  const strip = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.ttl; delete c.day; for (const m of c.members) { delete m.hour; delete m.cal; } return c; };
  const headNoTtl = JSON.parse(JSON.stringify(ph.body)); delete headNoTtl.ttl;
  const added = Object.keys(pn.body).filter((k) => !(k in ph.body)).concat(
    Object.keys(pn.body.members[0]).filter((k) => !(k in ph.body.members[0])).map((k) => 'members[].' + k));
  check('B10 party get = HEAD 코드 응답 + 붙은 키(null)만 · ttl 제외 바이트 비교',
    JSON.stringify(strip(pn.body)) === JSON.stringify(headNoTtl) && pn.body.day === null
      && pn.body.members.every((m) => m.hour === null && m.cal === null),
    '붙은 키 = ' + added.join(',') + ' (값 day=' + pn.body.day + ')');
  raw('[B10 붙은 키 목록] ' + added.join(','));

  // 410 — 만료 방 합류
  mysql("UPDATE rooms SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE id = '" + b.body.roomId.replace(/[^0-9a-f]/g, '') + "';");
  const bx = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 1 });
  check('B11 만료 방 합류 → 410', bx.status === 410, String(bx.status));
  // PII 파기 — 만료 방 cleanup 뒤 members 행(hour · cal 포함) 0
  check('B12 만료 cleanup 뒤 그 방 members 0(hour · cal 같이 삭제 · CASCADE)', memberCount(b.body.roomId) === '0', 'COUNT=' + memberCount(b.body.roomId));

  // 목 ↔ php 응답 키 집합(칸 있는 DB)
  const mk = await mockCall('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  const mg = await mockCall('get', { roomId: mk.body.roomId });
  const pk = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  const pg = await api(NEW_PORT, 'get', { roomId: pk.body.roomId });
  const sk = (o) => Object.keys(o).sort().join(',');
  check('B13 목 get 키 = room.php get 키(실 DB 칸 있음 · 최상위 · 멤버)',
    sk(mg.body) === sk(pg.body) && sk(mg.body.members[0]) === sk(pg.body.members[0]),
    'mock=' + sk(mg.body) + ' | php=' + sk(pg.body));
  // HEAD 코드도 마이그레이션 뒤 DB 에서 산다(옛 서버 코드 + 새 DB)
  const hb = await api(HEAD_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: 'old' });
  const hbg = await api(HEAD_PORT, 'get', { roomId: hb.body.roomId });
  check('B14 HEAD 코드 × 칸 있는 DB → create · get 200', hb.status === 200 && hbg.status === 200, hb.status + '/' + hbg.status);
}

let fatal = null;
try {
  await main();
} catch (e) {
  fatal = e;
  raw('[fatal] ' + (e && e.stack || e));
  console.error('fatal:', e && e.message);
} finally {
  await stopAll();
  try { rmSync(TMP, { recursive: true, force: true }); raw('[cleanup] 임시 폴더 지움'); } catch (e) { raw('[cleanup] 못 지움 ' + e.message); }
}
const fails = results.filter((r) => !r.ok).length;
const tail = '\n합계 ' + results.length + ' · PASS ' + (results.length - fails) + ' · FAIL ' + fails + (fatal ? ' · FATAL ' + fatal.message : '')
  + '\n못 보는 것: ' + LIMITS.join(' · ');
appendFileSync(SUMMARY, tail + '\n');
console.log(tail);
process.exit(fails === 0 && !fatal ? 0 : 1);
