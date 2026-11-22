#!/usr/bin/env node
/**
 * 0364 DB — 두 사람 방 서버 델타(members.hour · members.cal · rooms.day) **수동 하네스**(npm test 밖 · 0364 §3-c DB 덧 ②).
 *
 * ★원자료 = `_workspace/0364/DB2/*.txt`(`LUMI_HARNESS_OUT` 으로 덮음) — `harness-raw.txt`(요청 · 응답 · 상태 · SQL 관측 전부) ·
 *   `harness-summary.txt`(검사마다 PASS/FAIL/INVALID 한 줄). 종료 코드는 FAIL 0 ∧ INVALID 0 일 때만 0 이다.
 *   ★INVALID = 값 읽기가 불능이라 판정할 수 없는 검사(0364 §15 DB2 ⑧ · qa-DB D3) — PASS 도 FAIL 도 아니다.
 *     0366 DBM 부터 불능 = 읽기 측정기 결과 파일 없음 · 빈 내용 · JSON 아님 · 번호 어긋남 · 질의 오류 · 연결 바뀜(이름으로 · 아래 ★0366).
 *   음성 대조군: `LUMI_HARNESS_BLANK_MYSQL=1` 이면 읽기 결과 파일 내용을 비운다 → 읽기를 쓴 검사 전부 INVALID · exit ≠ 0.
 *   0364 §15 DB2 판 — BASE(`LUMI_HARNESS_BASE` 기본 03a6ad7) = 공격이 먹히던 판(양성 대조) · PARENT(7522425) = 파티 get 바이트 기준 ·
 *   LIM = 칸 읽기 권한이 좁은 DB 사용자(get 의 비-42S22 예외).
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
 *   · ⚠️(C1 · 12-S `9113fdc`) 끝의 「P. pick」 6 검사(P1~P6)는 NEW(작업 트리 api/room.php)를 실제 php 서버 + 실제 MariaDB 로 부른다 —
 *     0→1 · 재 pick 200 멱등 · 파티 not_pair 400 · 다른 방 id 404 · 만료 410 · picked 칸 없는 DB(42S22 → 400 unknown_action · get 키 부재).
 *     **알려진 약점 S1 · 범위 밖:** 같은 방의 남의 memberId(get 에 공개된 id)로 pick 하는 갈래는 서버가 가르지 않는다 — 이 하네스는 그것을
 *     보지도 단언하지도 않는다(그 갈래가 어떻게 되는지는 이 초록이 말해 주지 않는다). P6 은 이 판 DB 의 picked 칸을 잠깐 지웠다 되돌린다(값 리셋).
 *   · ±1 일 경계(자정 직전 · 시간대가 다른 DB) — 로컬 DB 시계 = 이 기기 시계.
 *   · ⚠️(0366 OF · qa-DBM F2) 「연결 바뀜」 사유는 지금 안 난다 — `conn` 은 reader 가 시작에 한 번만 읽는다 → 이 사유는 도달 불가. 이름은 지우지 않았다.
 *     실제 끊김은 「질의 오류 … gone away」 로 잡힌다(qa-DBM 4c 실증). 동작 손 0.
 *
 * ★0364 §16-3 측정기 규칙 — **미리 선언한 N 판**(아래 `BUNDLE_N`) 묶음이 게이트다. **단일 판 exit 는 게이트가 아니다**(mysql.exe 빈 stdout 이 판 단위 43 % 라 단일 판 exit 0 은 운이다).
 *   `node tools/room-pair-cols-harness.mjs --bundle` = 자식 프로세스로 한 판씩 N 번(같은 프로세스 밖 · 판마다 시작 HEAD · DB 원복 확인 · 판마다 원자료 폴더) →
 *   `judgeBundle()` 한 줄 판정. 판 추가 · 다시 돌려 고르기 0(N+1 판째 = 관측을 고르는 것). 판정은 `bundle-verdict.txt` 에 남는다.
 *
 * ★0366 DBM 측정기 교체 — **값을 읽는 길(`mq`) = 판마다 PHP CLI PDO 한 프로세스 · 한 연결**(`tools/room-pair-cols-reader.php`).
 *   옛 길(읽기마다 mysql.exe 새 프로세스 · 새 연결 · stdout 으로 값)은 빈 stdout 이 「0 행」 과 「측정 실패」 를 구별 못 했다.
 *   새 길: 요청 = `q-<n>.json` · 결과 = `r-<n>.json`(파일 · 번호 · 연결 id) → 결과 파일 없음 · 빈 내용 · JSON 아님 · 번호 어긋남 ·
 *   질의 오류 · 연결 바뀜 = **이름 붙은 INVALID**. 진짜 0 행은 INVALID 가 아니라 값('')이다(빈 결과를 PASS 로 읽는 길은 기대값 비교가 막는다).
 *   판마다 **읽기 시도 수 · 성공 수(분모)** 를 요약 · results.json · 묶음 줄에 찍고, 읽기 원자료는 `harness-reads.jsonl`.
 *   쓰기(DDL · UPDATE)와 제한 사용자 대조(G0 · G2a 의 「못 읽는다」) 는 옛 길(mysql.exe) 그대로 — 판정 읽기가 아니다.
 *   묶음 판정 줄은 늘 「얇음: [PASS 판 1 인 검사]」 를 찍는다(0364 §23-6-b ⓒ).
 *
 * 쓰는 법: `node tools/room-pair-cols-harness.mjs --bundle` (게이트) · `node tools/room-pair-cols-harness.mjs` (단일 판 — 원자료 보기용)
 *   환경: `LUMI_XAMPP`=C:/xampp · `LUMI_HARNESS_TMP`=임시 뿌리 · `LUMI_HARNESS_OUT`=원자료 폴더 · `LUMI_HARNESS_NEW_ROOT`=NEW php 문서 루트(빨강 원자료용: 옛 커밋 사본)
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync, appendFileSync, readFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Readable } from 'node:stream';
import { handleMockApi } from './mock-api.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SELF = fileURLToPath(import.meta.url);
/* import 만 하면(시험 PC13) 아무것도 띄우지 않는다 — 실행은 이 파일을 직접 돌릴 때만. */
const IS_MAIN = !!process.argv[1] && pathToFileURL(normalize(process.argv[1])).href === import.meta.url;

/* ── 0364 §16-3 측정기 규칙 — N 은 **돌리기 전에** 선언된 상수다(환경 변수 · 인자로 못 바꾼다) ── */
export const BUNDLE_N = 5;
export const BUNDLE_RULE = '규칙(0364 §16-3): N=' + BUNDLE_N + ' 판 사전 선언 · 합격 = ⓐ 전 판 FAIL 합 0 ∧ ⓑ 검사마다 PASS ≥ 1 판 · ⓒ INVALID 판 수 · 건 수 · 검사 이름 출력'
  + ' · 한 검사가 ' + BUNDLE_N + ' 판 모두 INVALID 면 판정 불가(합격 아님 → director) · 판 추가 0 · 단일 판 exit 는 게이트 아님';

/**
 * 판 묶음 판정(순수). pans = [{ results:[{name,status,invalidReads?}], fatal?:string|null }, …] (status = PASS|FAIL|INVALID).
 * 우선순위: 판 수 ≠ N 또는 FATAL 판 있음 → 불합격 · FAIL 합 > 0 → 불합격 · 어떤 검사가 N 판 모두 INVALID → 판정 불가 ·
 * 어떤 검사가 PASS 0 판(나머지 사유: 판에서 빠짐) → 불합격 · 그 밖 → 합격. 판정 한 줄(line)에 ⓒ 가 항상 들어간다.
 */
export function judgeBundle(pans) {
  const names = [];
  for (const p of pans) for (const r of p.results || []) if (!names.includes(r.name)) names.push(r.name);
  const per = {};
  for (const n of names) per[n] = { pass: 0, fail: 0, invalid: 0 };
  let failSum = 0;
  let invalidPans = 0;
  let invalidItems = 0;
  let invalidReads = 0;
  const fatalPans = [];
  pans.forEach((p, i) => {
    if (p.fatal) fatalPans.push(i + 1);
    let inv = 0;
    for (const r of p.results || []) {
      const c = per[r.name];
      if (r.status === 'PASS') c.pass += 1;
      else if (r.status === 'FAIL') { c.fail += 1; failSum += 1; } else if (r.status === 'INVALID') { c.invalid += 1; inv += 1; invalidReads += r.invalidReads || 1; }
    }
    if (inv > 0) invalidPans += 1;
    invalidItems += inv;
  });
  const allInvalid = names.filter((n) => per[n].invalid === pans.length && pans.length > 0);
  const noPass = names.filter((n) => per[n].pass === 0);
  /* 0364 §23-6-b ⓒ — PASS 판이 하나뿐인 검사 = 합격이어도 근거가 얇다. 판정과 무관하게 늘 찍는다(비어 있으면 []). */
  const thin = names.filter((n) => per[n].pass === 1);
  const invalidNames = names.filter((n) => per[n].invalid > 0);
  let verdict = '합격';
  let why = '';
  if (pans.length !== BUNDLE_N) { verdict = '불합격'; why = '판 수 ' + pans.length + ' ≠ N=' + BUNDLE_N; }
  else if (fatalPans.length) { verdict = '불합격'; why = 'FATAL 판 ' + fatalPans.join(','); }
  else if (failSum > 0) { verdict = '불합격'; why = 'FAIL 합 ' + failSum; }
  else if (allInvalid.length) { verdict = '판정 불가'; why = BUNDLE_N + ' 판 모두 INVALID 인 검사: ' + allInvalid.join(' | '); }
  else if (noPass.length) { verdict = '불합격'; why = 'PASS 0 판인 검사: ' + noPass.join(' | '); }
  const line = '판정: ' + verdict + (why ? ' (' + why + ')' : '') + ' · 판 ' + pans.length + '/N=' + BUNDLE_N + ' · FAIL 합 ' + failSum
    + ' · INVALID 판 ' + invalidPans + '/' + pans.length + ' · INVALID 검사 건 ' + invalidItems + ' (빈 읽기 ' + invalidReads + ')'
    + ' · INVALID 검사 이름 [' + invalidNames.join(' | ') + ']'
    + ' · 얇음: [' + thin.join(' | ') + ']';
  return { verdict, failSum, invalidPans, invalidItems, invalidReads, invalidNames, allInvalid, noPass, thin, per, line };
}
/* 0364 §15 DB2 — 원자료 폴더 기본 = `_workspace/0364/DB2`(`LUMI_HARNESS_OUT` 으로 덮는다 · 판마다 따로 둘 때). */
const OUT_DIR = process.env.LUMI_HARNESS_OUT ? normalize(process.env.LUMI_HARNESS_OUT) : join(ROOT, '_workspace', '0364', 'DB3');
/* BASE = 「공격이 먹히던 판」(양성 대조군 · 기본 03a6ad7) · PARENT = 파티 get 바이트 기준(7522425). */
const BASE_REF = process.env.LUMI_HARNESS_BASE || '03a6ad7';
const PARENT_REF = process.env.LUMI_HARNESS_PARENT || '7522425';
/* 0364 §15 DB2 ⑧ — 음성 대조군 스위치: mysql **읽기** 출력을 비운다(qa-DB D3 의 mysql.exe 빈 stdout 을 흉내). 이 판은 INVALID 로 잡혀야 한다. */
const BLANK_MYSQL = process.env.LUMI_HARNESS_BLANK_MYSQL === '1';
const RAW = join(OUT_DIR, 'harness-raw.txt');
const SUMMARY = join(OUT_DIR, 'harness-summary.txt');
const READS_LOG = join(OUT_DIR, 'harness-reads.jsonl'); // 0366 DBM — 읽기 하나 = 한 줄(번호 · 질의 머리 · ok · 사유 · 행 수 · 값 머리)
const XAMPP = process.env.LUMI_XAMPP || 'C:/xampp';
const MYSQLD = join(XAMPP, 'mysql', 'bin', 'mysqld.exe');
const MYSQL = join(XAMPP, 'mysql', 'bin', 'mysql.exe');
const MYSQLADMIN = join(XAMPP, 'mysql', 'bin', 'mysqladmin.exe');
const INSTALL_DB = join(XAMPP, 'mysql', 'bin', 'mysql_install_db.exe');
const PHP = join(XAMPP, 'php', 'php.exe');
const DB_PORT = 3307;
const NEW_PORT = 8793;
const HEAD_PORT = 8794;
const LIM_PORT = 8795;
const PAR_PORT = 8796;
const LIM2_PORT = 8797; // D3 — rooms.day 읽기 권한 없는 사용자(get 첫째 catch)
const RL_PORT = 8798;   // 0364 §18 DB4 — resolve 레이트 통 분리: room_join 한도 5 · trusted_proxies=127.0.0.1(XFF 로 버킷 IP 를 따로 잡는다)
const RL_XFF = '10.9.9.9';
const DBNAME = 'lumi_h0364';

const LIMITS = [
  'Cafe24 실서버 아님(로컬 XAMPP MariaDB 10.4 · php 8.2)',
  '동시 합류 경합 안 봄(요청 직렬)',
  '클라 소비 안 봄(DR 몫)',
  '±1 일 경계 · 시간대가 다른 DB 안 봄(로컬 DB 시계 = 이 기기 시계)',
  '12-S pick: 같은 방의 남의 memberId 로 pick 하는 갈래는 안 본다(알려진 약점 S1 · 범위 밖 · 단언 0)',
];

const NEW_ROOT = process.env.LUMI_HARNESS_NEW_ROOT ? normalize(process.env.LUMI_HARNESS_NEW_ROOT) : ROOT;
if (IS_MAIN && !process.argv.includes('--bundle')) { // 묶음 부모는 원자료 파일을 만지지 않는다(자식 판이 각자 폴더에)
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(RAW, '');
  writeFileSync(SUMMARY, '');
  writeFileSync(READS_LOG, '');
}
const raw = (s) => appendFileSync(RAW, s + '\n');
const results = [];
/* ★INVALID(0364 §15 DB2 ⑧ · qa-DB D3) — mysql **읽기**가 빈 stdout(또는 종료 코드 ≠ 0)이면 그 값으로 낸 판정은 PASS 도 FAIL 도 아니다.
 *   (실측: mysql.exe 가 0.89 % 빈 stdout → 「칸 0개」 를 기대한 DB0 이 거짓 PASS.) 재시도 0 — 재시도는 관측을 고르는 일이다.
 *   읽기가 빈 값을 낸 순간 `pendingInvalid` 에 쌓이고, 바로 다음 `check()` 가 그걸 먹고 INVALID 로 낸다. */
let pendingInvalid = [];
function check(name, ok, detail = '') {
  const inv = pendingInvalid;
  pendingInvalid = [];
  const status = inv.length ? 'INVALID' : (ok ? 'PASS' : 'FAIL');
  results.push({ name, ok, status, invalidReads: inv.length });
  const line = status + ' ' + name + (inv.length ? ' [빈 mysql 읽기: ' + inv.join(' | ') + ']' : '') + (detail ? ' — ' + detail : '');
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

/* ── 0366 DBM 읽기 측정기 — 한 판 = PHP CLI PDO 한 프로세스 · 한 연결 · 결과 = 파일 ── */
const READER_PHP = join(ROOT, 'tools', 'room-pair-cols-reader.php');
export const READ_TIMEOUT_MS = 15000;
/** 판의 분모 — 읽기 시도 · 성공 · 불능(시도 = 성공 + 불능 이 아니면 판은 FATAL). */
const reads = { attempts: 0, ok: 0, invalid: 0, conn: null };
let reader = null; // { dir, conn }
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * 결과 파일 글 → { ok:true, conn, rowCount, out } | { ok:false, why }. 순수 — 시험 PC20 이 행동으로 든다.
 * out = mysql --batch --skip-column-names 꼴(칸 \t · 행 \n · NULL → 'NULL') — 기존 검사의 비교 글자를 그대로 쓴다.
 * ★모르면 터진다: 빈 내용 · JSON 아님 · 번호 어긋남 · 질의 오류 · 꼴 밖 · 행 수 어긋남 = 이름 붙은 불능. 진짜 0 행 = ok · out ''.
 */
export function parseReadResult(text, n) {
  if (typeof text !== 'string' || text === '') return { ok: false, why: '결과 파일 빈 내용' };
  let j;
  try { j = JSON.parse(text); } catch { return { ok: false, why: '결과 파일 JSON 아님' }; }
  if (!j || typeof j !== 'object' || j.n !== n) return { ok: false, why: '결과 번호 어긋남(' + (j && j.n) + ' ≠ ' + n + ')' };
  if (typeof j.conn !== 'string' || j.conn === '') return { ok: false, why: '결과에 연결 id 없음' };
  if (j.ok !== true) return { ok: false, why: '질의 오류 ' + String(j.error).slice(0, 160) };
  if (!Array.isArray(j.rows) || j.rowCount !== j.rows.length) return { ok: false, why: '행 꼴 밖(rows · rowCount 어긋남)' };
  for (const r of j.rows) {
    if (!Array.isArray(r) || r.some((v) => v !== null && typeof v !== 'string')) return { ok: false, why: '행 값 꼴 밖(문자열 · null 아님)' };
  }
  return { ok: true, conn: j.conn, rowCount: j.rows.length, out: j.rows.map((r) => r.map((v) => (v === null ? 'NULL' : v)).join('\t')).join('\n') };
}

/** DBNAME 이 선 뒤 한 번 — 읽기 측정기를 띄우고 연결 id 를 받는다. 안 뜨면 던진다(판 FATAL · 폴백 0). */
function startReader() {
  const dir = join(TMP, 'reads');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'conf.json'), JSON.stringify({ host: '127.0.0.1', port: DB_PORT, db: DBNAME, user: 'root', pass: '' }));
  startChild(PHP, [READER_PHP, dir], {}, 'reader');
  const ready = join(dir, 'ready.json');
  const t0 = Date.now();
  while (!existsSync(ready) && Date.now() - t0 < 20000) sleepSync(20);
  if (!existsSync(ready)) throw new Error('읽기 측정기가 안 떴다(ready.json 없음 · 20 s) — harness-reader.log.txt');
  const conn = String(JSON.parse(readFileSync(ready, 'utf8')).conn || '');
  if (!conn) throw new Error('읽기 측정기 ready.json 에 연결 id 없음');
  reader = { dir, conn };
  reads.conn = conn;
  raw('[reader] 연결 id ' + conn + ' · ' + dir);
}

/** 값을 읽는 호출(prepared · params) — 불능이면 INVALID 로 표시하고(재시도 0) out '' 를 돌려준다. db = DBNAME | null(정규화된 표 이름만 쓰는 질의). */
function mq(sql, db = DBNAME, params = []) {
  if (db !== DBNAME && db !== null) throw new Error('mq: 측정기 연결은 ' + DBNAME + ' 하나 — db=' + db + ' 못 읽는다');
  reads.attempts += 1;
  const n = reads.attempts;
  let res;
  if (!reader) res = { ok: false, why: '읽기 측정기 없음' };
  else {
    const q = join(reader.dir, 'q-' + n + '.json');
    writeFileSync(q + '.tmp', JSON.stringify({ n, sql, params }));
    renameSync(q + '.tmp', q);
    const r = join(reader.dir, 'r-' + n + '.json');
    const t0 = Date.now();
    while (!existsSync(r) && Date.now() - t0 < READ_TIMEOUT_MS) sleepSync(2);
    if (!existsSync(r)) res = { ok: false, why: '시간 초과 ' + READ_TIMEOUT_MS + ' ms(결과 파일 없음)' };
    else {
      let text = readFileSync(r, 'utf8');
      if (BLANK_MYSQL) text = ''; // 음성 대조 — 결과 파일을 비운 것과 같다
      res = parseReadResult(text, n);
      if (res.ok && res.conn !== reader.conn) res = { ok: false, why: '연결 바뀜(' + res.conn + ' ≠ ' + reader.conn + ')' };
    }
  }
  appendFileSync(READS_LOG, JSON.stringify({ n, sql: sql.slice(0, 160).replace(/\s+/g, ' '), params, ok: res.ok, why: res.why || null,
    rows: res.ok ? res.rowCount : null, out: res.ok ? res.out.slice(0, 200) : null }) + '\n');
  if (!res.ok) {
    reads.invalid += 1;
    const why = '#' + n + ' ' + res.why + ' sql=' + sql.slice(0, 70).replace(/\s+/g, ' ');
    pendingInvalid.push(why);
    raw('[INVALID read] ' + why);
    return { code: 1, out: '', err: res.why };
  }
  reads.ok += 1;
  return { code: 0, out: res.out, err: '' };
}

function gitShow(rel, ref = 'HEAD') {
  const r = spawnSync('git', ['show', ref + ':' + rel], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('git show ' + ref + ':' + rel + ' 실패: ' + r.stderr);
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
  if (reader) { try { writeFileSync(join(reader.dir, 'stop'), ''); } catch { /* 폴더가 없으면 아래 kill 이 끝낸다 */ } await sleep(300); }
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

const PORT_LABEL = { [NEW_PORT]: 'NEW', [HEAD_PORT]: 'BASE', [LIM_PORT]: 'LIM', [PAR_PORT]: 'PARENT', [LIM2_PORT]: 'LIM2', [RL_PORT]: 'RL' };
/** RL 서버 전용 — X-Forwarded-For 로 레이트 버킷 IP 를 고정한다(RL 설정만 trusted_proxies=127.0.0.1 → 다른 검사의 127.0.0.1 버킷과 섞이지 않는다). */
async function rlApi(action, body, xff = RL_XFF) {
  const url = 'http://127.0.0.1:' + RL_PORT + '/api/room.php?action=' + action;
  const payload = JSON.stringify(body);
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': xff }, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { json = null; }
  raw('[RL ' + xff + '] ' + action + ' ' + payload + ' → ' + res.status + ' ' + text);
  return { status: res.status, body: json, text };
}
/** body = 객체(JSON.stringify) 또는 **원문 문자열**(1e400 처럼 JS 객체로는 못 만드는 JSON 수 — INF 는 stringify 가 null 로 바꾼다). */
async function api(port, action, body) {
  const url = 'http://127.0.0.1:' + port + '/api/room.php?action=' + action;
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { json = null; }
  raw('[' + PORT_LABEL[port] + '] ' + action + ' ' + payload + ' → ' + res.status + ' ' + text);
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
const EXPECT_COLS = 'members.cal:varchar(24):YES members.hour:tinyint(4):YES rooms.day:char(10):YES';
const keys = (o) => Object.keys(o || {}).join(',');
const hexId = (rid) => String(rid).replace(/[^0-9a-f]/g, '');
const memberCount = (rid) => mq('SELECT COUNT(*) FROM members WHERE room_id = ?', DBNAME, [hexId(rid)]).out;
/** 멤버 행의 hour 를 DB 에서 직접(NULL → 'NULL'). */
const dbHour = (mid) => mq("SELECT IFNULL(CAST(hour AS CHAR),'NULL') FROM members WHERE id = ?", DBNAME, [hexId(mid)]).out;
const dbCal = (mid) => mq("SELECT IFNULL(cal,'NULL') FROM members WHERE id = ?", DBNAME, [hexId(mid)]).out;
const datediffQueries = () => mq("SELECT COUNT(*) FROM mysql.general_log WHERE CONVERT(argument USING utf8mb4) LIKE 'SELECT DATEDIFF(%';", null).out;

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
  startReader(); // 0366 DBM — 이 판의 값 읽기는 전부 이 연결 하나

  // 칸 없는 DB = PARENT 스키마 + PARENT 마이그레이션(프로덕 꼴 · 0364 §16 D6 라벨 교정: 「HEAD」 아님)
  // 「칸 없는 DB」 = PARENT(세 칸이 들어오기 전 판)의 schema + migrate — BASE(03a6ad7) schema 는 CREATE 에 세 칸이 이미 있다.
  const s1 = mysql(gitShow('sql/schema.sql', PARENT_REF));
  const m1 = mysql(gitShow('sql/migrate.sql', PARENT_REF));
  raw('[db] PARENT(' + PARENT_REF + ') schema code=' + s1.code + ' ' + s1.err + ' · PARENT migrate code=' + m1.code + ' ' + m1.err);
  /* ★「칸 0개」 를 기대하는 질의는 빈 stdout 과 구별이 안 된다(qa-DB D3: 이 자리가 거짓 PASS 였다) ⇒ **COUNT(*)** 로 묻는다 — 기대값이 '0' 이라 빈 출력은 INVALID. */
  const colsOld = mq("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='" + DBNAME + "' AND column_name IN ('hour','cal','day');").out;
  check('DB0 칸 없는 DB 준비(PARENT(' + PARENT_REF + ') schema+migrate · 세 칸 0)', s1.code === 0 && m1.code === 0 && colsOld === '0', 'count=[' + colsOld + ']');
  mysql("SET GLOBAL log_output='TABLE'; SET GLOBAL general_log=1;", null); // DATEDIFF 질의 카운터(§15 LOW-2)

  // ② php 서버 둘
  const cfg = join(TMP, 'cfg.php');
  writeFileSync(cfg, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DBNAME
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev',\n"
    + "  'ratelimit' => ['room_create' => ['limit' => 100000, 'window' => 3600], 'room_join' => ['limit' => 100000, 'window' => 3600]]];\n");
  const prepend = join(TMP, 'prepend.php');
  writeFileSync(prepend, "<?php\nfunction lumi_config_path(): string { return '" + fwd(cfg) + "'; }\n");
  const unpack = (ref, dir) => {
    const ls = spawnSync('git', ['ls-tree', '-r', '--name-only', ref, 'api', 'cron'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim().split('\n');
    for (const rel of ls) {
      const dst = join(dir, rel);
      mkdirSync(dirname(dst), { recursive: true });
      writeFileSync(dst, gitShow(rel, ref));
    }
    raw('[tree ' + ref + '] ' + ls.length + ' files');
  };
  const PAR_TREE = join(TMP, 'parent');
  unpack(BASE_REF, HEAD_TREE);
  unpack(PARENT_REF, PAR_TREE);
  // LIM = 제한 권한 DB 사용자 — members.hour · members.cal 을 **읽을 수 없다**(비-42S22 예외: 1143 / 42000). cfg 만 다르다.
  const cfgLim = join(TMP, 'cfg-lim.php');
  writeFileSync(cfgLim, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DBNAME
    + "', 'user' => 'lumi_lim', 'pass' => 'limpw', 'charset' => 'utf8mb4', 'app_env' => 'dev',\n"
    + "  'ratelimit' => ['room_create' => ['limit' => 100000, 'window' => 3600], 'room_join' => ['limit' => 100000, 'window' => 3600]]];\n");
  const prependLim = join(TMP, 'prepend-lim.php');
  writeFileSync(prependLim, "<?php\nfunction lumi_config_path(): string { return '" + fwd(cfgLim) + "'; }\n");
  const cfgLim2 = join(TMP, 'cfg-lim2.php');
  writeFileSync(cfgLim2, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DBNAME
    + "', 'user' => 'lumi_lim2', 'pass' => 'limpw', 'charset' => 'utf8mb4', 'app_env' => 'dev',\n"
    + "  'ratelimit' => ['room_create' => ['limit' => 100000, 'window' => 3600], 'room_join' => ['limit' => 100000, 'window' => 3600]]];\n");
  const prependLim2 = join(TMP, 'prepend-lim2.php');
  writeFileSync(prependLim2, "<?php\nfunction lumi_config_path(): string { return '" + fwd(cfgLim2) + "'; }\n");
  const cfgRl = join(TMP, 'cfg-rl.php');
  writeFileSync(cfgRl, "<?php\nreturn ['host' => '127.0.0.1', 'port' => " + DB_PORT + ", 'dbname' => '" + DBNAME
    + "', 'user' => 'root', 'pass' => '', 'charset' => 'utf8mb4', 'app_env' => 'dev', 'trusted_proxies' => ['127.0.0.1'],\n"
    + "  'ratelimit' => ['room_create' => ['limit' => 100000, 'window' => 3600], 'room_join' => ['limit' => 5, 'window' => 3600]]];\n");
  const prependRl = join(TMP, 'prepend-rl.php');
  writeFileSync(prependRl, "<?php\nfunction lumi_config_path(): string { return '" + fwd(cfgRl) + "'; }\n");
  const phpArgs = (port, docroot, pre = prepend) => ['-d', 'auto_prepend_file=' + fwd(pre), '-d', 'display_errors=0',
    '-d', 'log_errors=1', '-d', 'error_log=', '-S', '127.0.0.1:' + port, '-t', docroot];
  startChild(PHP, phpArgs(NEW_PORT, NEW_ROOT), { cwd: NEW_ROOT }, 'php NEW:' + NEW_PORT);
  startChild(PHP, phpArgs(HEAD_PORT, HEAD_TREE), { cwd: HEAD_TREE }, 'php BASE:' + HEAD_PORT);
  startChild(PHP, phpArgs(PAR_PORT, PAR_TREE), { cwd: PAR_TREE }, 'php PARENT:' + PAR_PORT);
  startChild(PHP, phpArgs(LIM_PORT, NEW_ROOT, prependLim), { cwd: NEW_ROOT }, 'php LIM:' + LIM_PORT);
  startChild(PHP, phpArgs(LIM2_PORT, NEW_ROOT, prependLim2), { cwd: NEW_ROOT }, 'php LIM2:' + LIM2_PORT);
  startChild(PHP, phpArgs(RL_PORT, NEW_ROOT, prependRl), { cwd: NEW_ROOT }, 'php RL:' + RL_PORT);
  const up = async (port) => { try { await fetch('http://127.0.0.1:' + port + '/api/room.php?action=x'); return true; } catch { return false; } };
  await waitFor(() => up(NEW_PORT), 'php NEW');
  await waitFor(() => up(HEAD_PORT), 'php BASE');
  await waitFor(() => up(PAR_PORT), 'php PARENT');
  await waitFor(() => up(LIM_PORT), 'php LIM');
  await waitFor(() => up(LIM2_PORT), 'php LIM2');
  await waitFor(() => up(RL_PORT), 'php RL');

  const today = localDay();
  const CAL = 'lunar:1990-09-15:unknown';

  /* ── A. 칸 없는 DB ── */
  raw('\n### A. 칸 없는 DB');
  // D 플래그 — HEAD 통과(빨강 원자료) · NEW 400
  const hNl = await api(PAR_PORT, 'create', { kind: 'pair', birth: '1995-01-01\n', nickname: 'nl' });
  /* 빨강 원자료 = **검증을 지났다**(400 invalid_birth 아님). 그 뒤는 DB 가 정한다 — birth 칸이 VARCHAR(10) 이라
   *   11자 「…\n」 은 엄격 모드에서 INSERT 가 터져 500 이 날 수 있다(그래도 검증 구멍은 구멍이다 · 상태를 그대로 적는다). */
  const hNlPassed = hNl.status !== 400 && !(hNl.body && hNl.body.error === 'invalid_birth');
  check('A1 PARENT(' + PARENT_REF + ') room.php 는 birth "1995-01-01\\n" 을 검증에서 안 막는다(빨강 원자료 · D 없음)', hNlPassed,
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
  const mig = readFileSync(join(ROOT, 'sql', 'migrate.sql'), 'utf8');
  const g1 = mysql(mig);
  const g2 = mysql(mig);
  const colsNew = mq("SELECT CONCAT(table_name,'.',column_name,':',column_type,':',is_nullable) FROM information_schema.columns WHERE table_schema='" + DBNAME + "' AND column_name IN ('hour','cal','day') ORDER BY 1;").out.split(/\r?\n/).join(' '); // ★윈도우 mysql.exe 는 \r\n — \n 만 갈면 \r 이 남아 같은 값이 다르다(run3 실측)
  check('M1 migrate.sql 두 번(멱등 · 오류 0) → 세 칸', g1.code === 0 && g2.code === 0
    && colsNew === EXPECT_COLS, 'code ' + g1.code + '/' + g2.code + ' ' + g1.err + g2.err + ' cols=[' + colsNew + ']');
  const oldQ = mq("SELECT COUNT(*) FROM members WHERE hour IS NOT NULL OR cal IS NOT NULL;");
  const oldRows = oldQ.out;
  check('M2 기존 행은 NULL(회귀 0)', oldRows === '0', 'non-null=' + oldRows + ' (mysql code=' + oldQ.code + (oldQ.err ? ' err=' + oldQ.err : '') + ')');
  // M3 새 배포 길 — 빈 DB 에 작업 트리 schema.sql(CREATE 에 세 칸) → migrate.sql(멱등 no-op 이어야)
  const FRESH = DBNAME + '_fresh';
  mysql('CREATE DATABASE ' + FRESH + ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;', null);
  const fs1 = mysql(readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8'), FRESH);
  const fm1 = mysql(mig, FRESH);
  const colsFresh = mq("SELECT CONCAT(table_name,'.',column_name,':',column_type,':',is_nullable) FROM information_schema.columns WHERE table_schema='" + FRESH + "' AND column_name IN ('hour','cal','day') ORDER BY 1;", null).out.split(/\r?\n/).join(' ');
  check('M3 새 배포(작업 트리 schema.sql → migrate.sql) → 같은 세 칸 · 오류 0', fs1.code === 0 && fm1.code === 0 && colsFresh === EXPECT_COLS, // ★0364 §16 D2 — 앞 check(M1)가 먹은 colsNew 를 다시 쓰지 않는다(M1 읽기가 비면 M3 가 거짓 FAIL). 기대값 = 상수 · M3 는 자기 읽기(colsFresh)만.
    'code ' + fs1.code + '/' + fm1.code + ' ' + fs1.err + fm1.err + ' cols=[' + colsFresh + ']');
  mysql('DROP DATABASE ' + FRESH + ';', null);

  /* ── B. 칸 있는 DB ── */
  raw('\n### B. 칸 있는 DB');
  const b = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  const bg = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B1 칸 있는 DB · 두 사람 방 세 키 왕복(day · hour · cal)',
    b.status === 200 && bg.body.day === today && bg.body.members[0].hour === 7 && bg.body.members[0].cal === CAL,
    JSON.stringify({ day: bg.body.day, m0: bg.body.members[0] }));
  const bj = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 3, cal: null });
  const bj2 = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 9 });
  /* ★게스트는 **memberId 로** 찾는다 — `ORDER BY created_at` 은 초 단위라 같은 초에 들어온 둘은 순서가 갈린다 */
  const guestOf = (g) => g.body.members.find((m) => m.id === bj.body.memberId) || {};
  let bg2 = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B2 재합류에서 hour 를 보내도 쓰기 0 — 같은 memberId · hour 3 그대로(DB 직접) · COUNT 2',
    bj2.body.memberId === bj.body.memberId && guestOf(bg2).hour === 3 && dbHour(bj.body.memberId) === '3' && memberCount(b.body.roomId) === '2',
    'get.hour=' + guestOf(bg2).hour + ' db.hour=' + dbHour(bj.body.memberId) + ' COUNT=' + memberCount(b.body.roomId));
  await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈' });
  bg2 = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B3 키 없는 재합류(옛 클라) → 값 유지', guestOf(bg2).hour === 3, 'hour=' + guestOf(bg2).hour);
  const bjc = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', cal: CAL });
  bg2 = await api(NEW_PORT, 'get', { roomId: b.body.roomId });
  check('B4 재합류 cal 도 쓰기 0 — cal null 그대로(DB 직접) · hour 유지',
    bjc.status === 200 && guestOf(bg2).cal === null && dbCal(bj.body.memberId) === 'NULL' && guestOf(bg2).hour === 3,
    JSON.stringify(guestOf(bg2)) + ' db.cal=' + dbCal(bj.body.memberId));
  const b3 = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1993-03-03', nickname: '셋' });
  check('B5 pair 셋째 → 409', b3.status === 409, String(b3.status));

  // hour 모양 — 일반 값
  const hourCases = [[23, 23], [0, 0], ['5', 5], [24, null], [-1, null], ['abc', null], [true, null], [7.5, null], [7.0, 7]];
  const hourBad = [];
  for (const [h, want] of hourCases) {
    const r = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1991-01-01', nickname: 'h', hour: h, day: today });
    const g = r.status === 200 ? await api(NEW_PORT, 'get', { roomId: r.body.roomId }) : null;
    if (!g || g.body.members[0].hour !== want) hourBad.push(JSON.stringify(h) + '→' + (g ? g.body.members[0].hour : r.status));
  }
  check('B6 hour 0..23 정수 아니면 null(400 아님) · ' + hourCases.length + ' 칸', hourBad.length === 0, hourBad.join(' '));
  // hour 모양 — JSON 수 원문(INF · 2^64 근처 · 큰 수: (int) cast 가 정의되지 않는 자리 · qa-DB D1)
  const hourRaw = ['1e400', '-1e400', '18446744073709551621', '1e20', '-1e20', '18446744073709551616', '1e19'];
  const hourRawBad = [];
  for (const lit of hourRaw) {
    const r = await api(NEW_PORT, 'create', '{"kind":"pair","birth":"1991-01-01","nickname":"h","hour":' + lit + ',"day":"' + today + '"}');
    const g = r.status === 200 ? await api(NEW_PORT, 'get', { roomId: r.body.roomId }) : null;
    if (!g || g.body.members[0].hour !== null) hourRawBad.push(lit + '→' + (g ? g.body.members[0].hour : r.status));
  }
  check('B6b hour JSON 수 원문 1e400 · 2^64+5 · 1e20 … → null(cast 앞에서 걸러짐) · ' + hourRaw.length + ' 칸', hourRawBad.length === 0, hourRawBad.join(' '));
  // cal 모양
  const calBad = ['solar', 'lunar:1990-13-01:leap', 'lunar:1990-01-31:leap', 'lunar:1990-01-01:maybe', 'lunar:1990-01-01:leap\n', 5, ['lunar:1990-01-01:leap']];
  const calMiss = [];
  for (const c of calBad) {
    const r = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1991-01-01', cal: c });
    const j = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', cal: c });
    if (r.status !== 400 || j.status !== 400) calMiss.push(JSON.stringify(c) + '→' + r.status + '/' + j.status);
  }
  check('B7 cal 꼴 밖 → 400 invalid_cal(create · join) · ' + calBad.length + ' 칸', calMiss.length === 0, calMiss.join(' '));
  check('B7b 두 사람 방 join 이 꼴 밖 cal 로 400 이어도 멤버 행을 남기지 않는다(락 안 롤백) · COUNT 2', memberCount(b.body.roomId) === '2', 'COUNT=' + memberCount(b.body.roomId));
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
  // 파티 + day → 400 — 그리고 DATEDIFF 질의 0(LOW-2: 거절이 질의 앞) · 양성 대조 = 두 사람 방 + day 는 1 이상
  const dd0 = datediffQueries();
  const bpd = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', day: today });
  const dd1 = datediffQueries();
  const bpair = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', day: today });
  check('B9 파티 방 + day → 400 invalid_day · DATEDIFF 질의 0', bpd.status === 400 && bpd.body.error === 'invalid_day' && dd1 === dd0,
    'status=' + bpd.status + ' DATEDIFF ' + dd0 + '→' + dd1);
  const dd2 = datediffQueries(); // ★읽기는 그 값을 쓰는 check 바로 앞에서 — 앞 check 가 빈 읽기를 먹어 버리지 않게
  check('B9c 양성 대조 — 두 사람 방 + day 는 DATEDIFF 를 친다(카운터가 산다)', bpair.status === 200 && Number(dd2) - Number(dd1) >= 1,
    'DATEDIFF ' + dd1 + '→' + dd2);

  // 파티 방 — hour · cal 은 버린다(MED-1 a) · get 은 세 키를 안 싣는다(MED-1 c) · 응답 = PARENT 바이트(ttl 제외)
  const p = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL });
  const pj = await api(NEW_PORT, 'join', { roomId: p.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 5, cal: CAL });
  const pn = await api(NEW_PORT, 'get', { roomId: p.body.roomId });
  const pp = await api(PAR_PORT, 'get', { roomId: p.body.roomId });
  const noTtl = (o) => { const c = JSON.parse(JSON.stringify(o)); delete c.ttl; return JSON.stringify(c); };
  check('B10a 파티 create · join 에 hour · cal 이 와도 200(400 아님) · DB 행 hour · cal NULL(저장 0)',
    p.status === 200 && pj.status === 200 && dbHour(pn.body.hostId) === 'NULL' && dbHour(pj.body.memberId) === 'NULL'
      && dbCal(pn.body.hostId) === 'NULL' && dbCal(pj.body.memberId) === 'NULL',
    'host.hour=' + dbHour(pn.body.hostId) + ' guest.hour=' + dbHour(pj.body.memberId) + ' host.cal=' + dbCal(pn.body.hostId));
  check('B10b 파티 get 에 세 키(day · members[].hour · members[].cal) 0',
    !('day' in pn.body) && pn.body.members.every((m) => !('hour' in m) && !('cal' in m)),
    'top=' + keys(pn.body) + ' member=' + keys(pn.body.members[0]));
  check('B10c 파티 get = PARENT(' + PARENT_REF + ') 응답 바이트(ttl 제외)', noTtl(pn.body) === noTtl(pp.body),
    '\nNEW    ' + noTtl(pn.body) + '\nPARENT ' + noTtl(pp.body));
  /* ★0364 §16 D1 — 파티 방은 hour · cal 을 **꼴 검사 전에** 버린다: 꼴 밖 값도 200 · 저장 NULL · PARENT(7522425) 와 같은 상태 · 응답 키.
   *   pair 꼴 밖은 B7 이 400 으로 지킨다. */
  const oddBodies = [{ cal: 'solar' }, { cal: 'x' }, { cal: 7 }, { hour: 'x' }, { hour: 7, cal: 'lunar' }];
  const d1Bad = [];
  for (const odd of oddBodies) {
    const tag = JSON.stringify(odd);
    const cN = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '파티', ...odd });
    const cP = await api(PAR_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '파티', ...odd });
    const none = { status: 'n/a', body: {} };
    const jN = cN.status === 200 ? await api(NEW_PORT, 'join', { roomId: cN.body.roomId, birth: '1992-02-02', nickname: '지훈', ...odd }) : none;
    const jP = cP.status === 200 ? await api(PAR_PORT, 'join', { roomId: cP.body.roomId, birth: '1992-02-02', nickname: '지훈', ...odd }) : none;
    const sameShape = cN.status === cP.status && keys(cN.body) === keys(cP.body) && jN.status === jP.status && keys(jN.body) === keys(jP.body);
    const hostRow = cN.status === 200 ? await api(NEW_PORT, 'get', { roomId: cN.body.roomId }) : none;
    const hid = hostRow.body.hostId;
    const stored = cN.status === 200 && jN.status === 200
      && dbHour(hid) === 'NULL' && dbCal(hid) === 'NULL' && dbHour(jN.body.memberId) === 'NULL' && dbCal(jN.body.memberId) === 'NULL';
    if (!(cN.status === 200 && jN.status === 200 && sameShape && stored)) {
      d1Bad.push(tag + '→create ' + cN.status + '/' + cP.status + ' join ' + jN.status + '/' + jP.status + ' same=' + sameShape + ' stored=' + stored);
    }
  }
  check('B10e 파티 방 꼴 밖 hour · cal(' + oddBodies.length + ' 칸 · create · join) → 200 · 저장 NULL · PARENT 와 같은 상태 · 응답 키(D1)', d1Bad.length === 0, d1Bad.join(' | '));
  const pz = await api(NEW_PORT, 'get', { roomId: p.body.roomId });
  check('B10d 파티 get 재호출도 같은 바이트(결정론 · ttl 제외)', noTtl(pz.body) === noTtl(pn.body));

  // ── MED-2 공격 재현 — 피해자 행(hour 7 · cal)을 같은 (birth, nickname) 재합류로 덮어쓰려는 시도 ──
  const attack = async (port, label, full) => {
    const c = await api(port, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '피해자', hour: 7, cal: CAL, day: today });
    const hostId = (await api(port, 'get', { roomId: c.body.roomId })).body.hostId;
    if (full) await api(port, 'join', { roomId: c.body.roomId, birth: '1992-02-02', nickname: '둘째' });
    const resp = [];
    for (const body of [{ hour: 'x' }, { hour: null }, { hour: 22, cal: null }, { cal: 'lunar:1991-01-01:normal' }]) {
      const r = await api(port, 'join', { roomId: c.body.roomId, birth: '1990-11-03', nickname: '피해자', ...body });
      resp.push(r.status + ':' + (r.body && r.body.memberId === hostId ? 'host' : '?'));
    }
    const g = await api(port, 'get', { roomId: c.body.roomId });
    const victim = g.body.members.find((m) => m.id === hostId) || {};
    raw('[ATK ' + label + (full ? ' full' : '') + '] resp=' + resp.join(',') + ' victim.hour=' + victim.hour + ' victim.cal=' + victim.cal);
    return { resp, hour: victim.hour, cal: victim.cal, dbHour: dbHour(hostId), dbCal: dbCal(hostId), count: memberCount(c.body.roomId) };
  };
  const atkBase = await attack(HEAD_PORT, 'BASE', false);
  check('ATK0 양성 대조 — BASE(' + BASE_REF + ')에서는 공격이 먹힌다(피해자 값이 바뀐다)', atkBase.hour !== 7 || atkBase.cal !== CAL, JSON.stringify(atkBase));
  const atk = await attack(NEW_PORT, 'NEW', false);
  check('ATK1 재합류 공격 4종(hour:"x" · hour:null · hour:22 · cal만) → 피해자 hour 7 · cal 그대로(get · DB) · 응답 memberId = 기존(호스트)',
    atk.hour === 7 && atk.cal === CAL && atk.dbHour === '7' && atk.dbCal === CAL && atk.resp.every((x) => x === '200:host') && atk.count === '1', JSON.stringify(atk));
  const atkFull = await attack(NEW_PORT, 'NEW', true);
  check('ATK2 꽉 찬 두 사람 방에서도 같다(응답 200 · memberId 기존 · 값 불변 · COUNT 2)',
    atkFull.hour === 7 && atkFull.cal === CAL && atkFull.dbHour === '7' && atkFull.resp.every((x) => x === '200:host') && atkFull.count === '2', JSON.stringify(atkFull));

  // ── get 의 비-42S22 예외 → 500(세 키 빠진 200 아님 · LOW-1) — 칸 읽기 권한이 없는 DB 사용자로 ──
  mysql("CREATE USER IF NOT EXISTS 'lumi_lim'@'127.0.0.1' IDENTIFIED BY 'limpw'; CREATE USER IF NOT EXISTS 'lumi_lim'@'localhost' IDENTIFIED BY 'limpw';", null);
  for (const host of ['127.0.0.1', 'localhost']) {
    const u = "'lumi_lim'@'" + host + "'";
    mysql('GRANT ALL ON ' + DBNAME + '.rooms TO ' + u + '; GRANT ALL ON ' + DBNAME + '.lumi_rate_limits TO ' + u + '; '
      + 'GRANT INSERT, UPDATE, DELETE ON ' + DBNAME + '.members TO ' + u + '; '
      + 'GRANT SELECT (id, room_id, birth, nickname, created_at) ON ' + DBNAME + '.members TO ' + u + '; FLUSH PRIVILEGES;', null);
  }
  const limRead = spawnSync(MYSQL, ['-h', '127.0.0.1', '-P', String(DB_PORT), '-u', 'lumi_lim', '-plimpw', '--batch', '--skip-column-names', DBNAME],
    { input: 'SELECT hour FROM members LIMIT 1;', encoding: 'utf8' });
  raw('[LIM control] SELECT hour code=' + limRead.status + ' err=' + (limRead.stderr || '').trim().slice(0, 160));
  const limCreate = await api(LIM_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: 'lim', day: today });
  check('G0 대조 — 제한 사용자는 hour 를 못 읽는다 · 정상 create 는 된다', limRead.status !== 0 && limCreate.status === 200,
    'select-hour code=' + limRead.status + ' create=' + limCreate.status + ' ' + limCreate.text);
  const limGet = await api(LIM_PORT, 'get', { roomId: b.body.roomId });
  check('G1 get 의 비-42S22 예외(칸 읽기 권한 없음) → 500 db_error · members 없는 200 아님',
    limGet.status === 500 && limGet.body && limGet.body.error === 'db_error' && !('members' in limGet.body), 'status=' + limGet.status + ' ' + limGet.text);

  /* ★0364 §16 D3 — get **첫째 catch**(rooms.day 읽기 권한 없음 · 1143) 를 실행으로 친다(G1 은 둘째 catch 만). 비-42S22 → 500 db_error · day 빠진 200 아님. */
  mysql("CREATE USER IF NOT EXISTS 'lumi_lim2'@'127.0.0.1' IDENTIFIED BY 'limpw'; CREATE USER IF NOT EXISTS 'lumi_lim2'@'localhost' IDENTIFIED BY 'limpw';", null);
  for (const host of ['127.0.0.1', 'localhost']) {
    const u = "'lumi_lim2'@'" + host + "'";
    mysql('GRANT ALL ON ' + DBNAME + '.members TO ' + u + '; GRANT ALL ON ' + DBNAME + '.lumi_rate_limits TO ' + u + '; '
      + 'GRANT INSERT, UPDATE, DELETE ON ' + DBNAME + '.rooms TO ' + u + '; '
      + 'GRANT SELECT (id, code, host_id, kind, country, locale, close_friends, created_at, expires_at, opened_at) ON ' + DBNAME + '.rooms TO ' + u + '; FLUSH PRIVILEGES;', null);
  }
  const lim2Read = spawnSync(MYSQL, ['-h', '127.0.0.1', '-P', String(DB_PORT), '-u', 'lumi_lim2', '-plimpw', '--batch', '--skip-column-names', DBNAME],
    { input: 'SELECT day FROM rooms LIMIT 1;', encoding: 'utf8' });
  raw('[LIM2 control] SELECT day code=' + lim2Read.status + ' err=' + (lim2Read.stderr || '').trim().slice(0, 160));
  const lim2Ok = await api(LIM2_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: 'lim2' });
  check('G2a 대조 — rooms.day 읽기 권한 없는 사용자는 day 를 못 읽는다 · 정상 create(day 없이)는 된다', lim2Read.status !== 0 && lim2Ok.status === 200,
    'select-day code=' + lim2Read.status + ' create=' + lim2Ok.status + ' ' + lim2Ok.text);
  const lim2Get = await api(LIM2_PORT, 'get', { roomId: b.body.roomId });
  check('G2 get 첫째 catch(rooms.day 권한 없음 · 비-42S22) → 500 db_error · day 빠진 200 아님(D3)',
    lim2Get.status === 500 && lim2Get.body && lim2Get.body.error === 'db_error' && !('members' in lim2Get.body), 'status=' + lim2Get.status + ' ' + lim2Get.text);

  // 410 — 만료 방 합류
  mysql("UPDATE rooms SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE id = '" + hexId(b.body.roomId) + "';");
  const bx = await api(NEW_PORT, 'join', { roomId: b.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 1 });
  check('B11 만료 방 합류 → 410', bx.status === 410, String(bx.status));
  // PII 파기 — 만료 방 cleanup 뒤 members 행(hour · cal 포함) 0
  check('B12 만료 cleanup 뒤 그 방 members 0(hour · cal 같이 삭제 · CASCADE)', memberCount(b.body.roomId) === '0', 'COUNT=' + memberCount(b.body.roomId));

  // 목 ↔ php 응답 키 집합(칸 있는 DB) — 두 사람 방 · 파티 둘 다
  const mk = await mockCall('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  const mg = await mockCall('get', { roomId: mk.body.roomId });
  const pk = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL, day: today });
  const pg = await api(NEW_PORT, 'get', { roomId: pk.body.roomId });
  const sk = (o) => Object.keys(o).sort().join(',');
  check('B13 목 get 키 = room.php get 키(실 DB 칸 있음 · 두 사람 방 · 최상위 · 멤버)',
    sk(mg.body) === sk(pg.body) && sk(mg.body.members[0]) === sk(pg.body.members[0]),
    'mock=' + sk(mg.body) + ' | php=' + sk(pg.body));
  const mkp = await mockCall('create', { kind: 'party', birth: '1990-11-03', nickname: '예나', hour: 7, cal: CAL });
  const mgp = await mockCall('get', { roomId: mkp.body.roomId });
  check('B13p 목 파티 get 키 = room.php 파티 get 키(세 키 0) · 몸 hour · cal 은 버림',
    sk(mgp.body) === sk(pn.body) && sk(mgp.body.members[0]) === sk(pn.body.members[0]), 'mock=' + sk(mgp.body) + ' | php=' + sk(pn.body));
  // BASE 코드도 마이그레이션 뒤 DB 에서 산다(옛 서버 코드 + 새 DB)
  const hb = await api(HEAD_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: 'old' });
  const hbg = await api(HEAD_PORT, 'get', { roomId: hb.body.roomId });
  check('B14 BASE 코드 × 칸 있는 DB → create · get 200', hb.status === 200 && hbg.status === 200, hb.status + '/' + hbg.status);

  /* ── R. resolve(0364 §18 DB4) — code → { roomId } 읽기 길. 전부 RL 서버(XFF 10.9.9.9 버킷)로 부른다 ── */
  raw('\n### R. resolve');
  const digits = (c) => String(c).replace(/\D/g, '');
  let resolveHits = 0; // rate_limit 까지 간 resolve 호출 수(입력 400 은 안 센다 — 레이트리밋 앞에서 거절)
  const rsv = async (code) => { resolveHits += 1; return rlApi('resolve', { code }); };
  const rp = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '호스트', day: today });
  const rt = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '파티호스트' });
  const rx = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '만료호스트', day: today });
  const rpCode = (await api(NEW_PORT, 'get', { roomId: rp.body.roomId })).body.code;
  const rtCode = (await api(NEW_PORT, 'get', { roomId: rt.body.roomId })).body.code;
  const rxCode = (await api(NEW_PORT, 'get', { roomId: rx.body.roomId })).body.code;
  // R1 — 살아 있는 방: 200 · 키 집합 정확히 [roomId] · 값 = 그 방(두 사람 방 · 파티 둘 다)
  const r1 = await rsv(rpCode);
  check('R1 resolve(두 사람 방 code) → 200 · 응답 키 집합 정확히 [roomId] · 그 방의 id', r1.status === 200 && keys(r1.body) === 'roomId' && r1.body.roomId === rp.body.roomId, r1.status + ' ' + r1.text);
  const r1p = await rsv(rtCode);
  check('R1p resolve(파티 방 code) → 200 · 키 [roomId] 하나(kind · day · members · code 0)', r1p.status === 200 && keys(r1p.body) === 'roomId' && r1p.body.roomId === rt.body.roomId, r1p.status + ' ' + r1p.text);
  // R2 — 없는 코드 404
  const r2 = await rsv('ZZZZZZ');
  check('R2 없는 code → 404 room_not_found', r2.status === 404 && r2.body && r2.body.error === 'room_not_found', r2.status + ' ' + r2.text);
  // R3 — 빈 code 400 missing_fields(레이트 전에 거절 — 아래 R6 의 표 카운트가 이 호출을 안 센 것으로 증명)
  const r3a = await rlApi('resolve', {});
  const r3b = await rlApi('resolve', { code: '' });
  check('R3 code 없음 · 빈 문자열 → 400 missing_fields', r3a.status === 400 && r3b.status === 400 && r3a.body.error === 'missing_fields' && r3b.body.error === 'missing_fields', r3a.status + '/' + r3b.status);
  // R4 — 만료 410 → 다음엔 cleanup 이 지워서 404
  mysql("UPDATE rooms SET expires_at = NOW() - INTERVAL 1 MINUTE WHERE id = '" + hexId(rx.body.roomId) + "';");
  const r4 = await rsv(rxCode);
  const r4b = await rsv(rxCode);
  check('R4 만료 방 code → 410 room_expired(join 과 같은 문자열) · 다음 호출 404(cleanup 이 그 방을 지웠다)',
    r4.status === 410 && r4.body.error === 'room_expired' && r4b.status === 404, r4.status + '/' + r4b.status);
  // R5 — 쓰기 0: 방 행 불변 · members/rooms 총수 불변 · 방/멤버 쓰기 질의 0(general_log) · 양성 대조 = join 은 INSERT 를 만든다
  const rwSql = "SELECT COUNT(*) FROM mysql.general_log WHERE CONVERT(argument USING utf8mb4) REGEXP '^(INSERT INTO (rooms|members)|UPDATE (rooms|members)|DELETE FROM (rooms|members))';";
  const sigBefore = mq("SELECT CONCAT_WS('|',id,code,host_id,kind,country,locale,close_friends,created_at,expires_at,IFNULL(opened_at,'N'),IFNULL(day,'N')) FROM rooms WHERE id = '" + hexId(rp.body.roomId) + "';").out;
  const totBefore = mq('SELECT CONCAT((SELECT COUNT(*) FROM rooms),"/",(SELECT COUNT(*) FROM members));').out;
  const rwBefore = mq(rwSql, null).out;
  const r5st = [];
  for (let i = 0; i < 3; i += 1) r5st.push((await rsv(rpCode)).status);
  const sigAfter = mq("SELECT CONCAT_WS('|',id,code,host_id,kind,country,locale,close_friends,created_at,expires_at,IFNULL(opened_at,'N'),IFNULL(day,'N')) FROM rooms WHERE id = '" + hexId(rp.body.roomId) + "';").out;
  const totAfter = mq('SELECT CONCAT((SELECT COUNT(*) FROM rooms),"/",(SELECT COUNT(*) FROM members));').out;
  const rwAfter = mq(rwSql, null).out;
  check('R5 resolve ×3 → 방 행 불변 · rooms/members 총수 불변 · 방·멤버 쓰기 질의 0 (general_log)',
    r5st.every((s) => s === 200) /* ★resolve 가 안 돌았으면(400 등) 「쓰기 0」 은 공허하다 */ && sigBefore === sigAfter && totBefore === totAfter && rwBefore === rwAfter, 'resolve ' + r5st.join(',') + ' sig same=' + (sigBefore === sigAfter) + ' tot ' + totBefore + '→' + totAfter + ' rwQueries ' + rwBefore + '→' + rwAfter);
  const gj = await api(NEW_PORT, 'join', { roomId: rp.body.roomId, birth: '1992-02-02', nickname: '손님' });
  const rwJoin = mq(rwSql, null).out;
  const seats = memberCount(rp.body.roomId);
  check('R5c 양성 대조 · 자리 — 같은 방에 join 은 쓰기 질의를 만든다(카운터가 산다) · resolve 뒤에도 두 사람 방 둘째 자리가 비어 있었다(COUNT 2)',
    gj.status === 200 && Number(rwJoin) > Number(rwAfter) && seats === '2', 'join ' + gj.status + ' rwQueries ' + rwAfter + '→' + rwJoin + ' members=' + seats);
  // R6 — 31 번째 = 레이트리밋 응답(기존 꼴 429 rate_limited). 앞 호출 수를 30 까지 채운다.
  const filler = [];
  /* ★0364 §21 DB5 — rp(두 사람 방)는 R5c 의 join 으로 2/2 가 됐다 → resolve 는 이제 409 다. 레이트 채움은 덜 찬 방(rt · 파티 1/12)으로 부른다. */
  while (resolveHits < 30) filler.push((await rsv(rtCode)).status);
  const r31 = await rsv(rtCode);
  /* ★행이 없는 통은 빈 출력이 아니라 '0' 으로 읽는다(IFNULL(SUM)) — 통이 공유돼 행이 안 생긴 경우가 INVALID 로 숨지 않고 FAIL 이 되게. */
  const resolveRow = mq("SELECT IFNULL(SUM(count),0) FROM lumi_rate_limits WHERE rl_key = 'ip:" + RL_XFF + ":room_resolve';").out;
  check('R6 resolve 31 번째 → 429 rate_limited(기존 꼴) · 그 앞 30 번째까지 200 · 표 카운트 = 호출 수(R3 의 400 은 안 셈)',
    r31.status === 429 && r31.body && r31.body.error === 'rate_limited' && filler.every((s) => s === 200) && resolveRow === String(resolveHits),
    '31st=' + r31.status + ' ' + r31.text + ' filler200=' + filler.every((s) => s === 200) + ' table=' + resolveRow + ' calls=' + resolveHits);
  // R7 — 통 분리: resolve 가 막힌 뒤에도 join(한도 5)은 자기 몫이 그대로(5 번 200 · 6 번째 429) · 두 표 카운트가 서로를 안 올렸다
  const joinSt = [];
  for (let i = 0; i < 5; i += 1) joinSt.push((await rlApi('join', { roomId: rt.body.roomId, birth: '199' + (i + 1) + '-01-01', nickname: 'g' + i })).status);
  const j6 = await rlApi('join', { roomId: rt.body.roomId, birth: '1999-09-09', nickname: 'g9' });
  const joinRow = mq("SELECT IFNULL(SUM(count),0) FROM lumi_rate_limits WHERE rl_key = 'ip:" + RL_XFF + ":room_join';").out;
  const resolveRow2 = mq("SELECT IFNULL(SUM(count),0) FROM lumi_rate_limits WHERE rl_key = 'ip:" + RL_XFF + ":room_resolve';").out;
  check('R7 통 분리 — resolve 31 번째 막힌 뒤 join 5 번 200(한도 5 가 resolve 에 안 줄었다) · join 6 번째 429(한도가 산다) · 표 room_join=6 · room_resolve=' + resolveHits + ' 불변',
    joinSt.every((s) => s === 200) && j6.status === 429 && joinRow === '6' && resolveRow2 === String(resolveHits),
    'join ' + joinSt.join(',') + ' 6th=' + j6.status + ' table join=' + joinRow + ' resolve=' + resolveRow2);
  // R7r — 반대 방향(0364 §21 DB5 F3): join 이 막힌(6 번째 429) 같은 IP 에서 resolve 는 자기 몫 그대로(200) · 표 room_join=6 · room_resolve=1.
  //   ★R7 은 resolve 를 먼저 소진했다 — 이 검사는 다른 IP(XFF)로 join 을 먼저 소진한다. 통 분리가 한 방향만 참인 구현(공유 카운터)을 잡는다.
  const RL_XFF2 = '10.9.9.8';
  const rv = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '반대호스트' });
  const rvCode = (await api(NEW_PORT, 'get', { roomId: rv.body.roomId })).body.code;
  const rvSt = [];
  for (let i = 0; i < 5; i += 1) rvSt.push((await rlApi('join', { roomId: rv.body.roomId, birth: '198' + (i + 1) + '-01-01', nickname: 'r' + i }, RL_XFF2)).status);
  const rv6 = await rlApi('join', { roomId: rv.body.roomId, birth: '1989-09-09', nickname: 'r9' }, RL_XFF2);
  const rvRes = await rlApi('resolve', { code: rvCode }, RL_XFF2);
  const rvJoinRow = mq("SELECT IFNULL(SUM(count),0) FROM lumi_rate_limits WHERE rl_key = 'ip:" + RL_XFF2 + ":room_join';").out;
  const rvResRow = mq("SELECT IFNULL(SUM(count),0) FROM lumi_rate_limits WHERE rl_key = 'ip:" + RL_XFF2 + ":room_resolve';").out;
  check('R7r 통 분리 반대 방향 — join 5 번 200 · 6 번째 429(막힘) 뒤 같은 IP resolve 는 200 {roomId} · 표 room_join=6 · room_resolve=1',
    rvSt.every((s) => s === 200) && rv6.status === 429 && rvRes.status === 200 && rvRes.body && rvRes.body.roomId === rv.body.roomId && rvJoinRow === '6' && rvResRow === '1',
    'join ' + rvSt.join(',') + ' 6th=' + rv6.status + ' resolve=' + rvRes.status + ' ' + rvRes.text + ' table join=' + rvJoinRow + ' resolve=' + rvResRow);
  // R8 — 목 ↔ php: 성공 키 집합 · 404 · 400 응답 글자 같음
  const mkR = await mockCall('create', { kind: 'pair', birth: '1990-11-03', nickname: '호스트', day: today });
  const mkCode = (await mockCall('get', { roomId: mkR.body.roomId })).body.code;
  const mr = await mockCall('resolve', { code: mkCode });
  const mr404 = await mockCall('resolve', { code: 'ZZZZZZ' });
  const mr400 = await mockCall('resolve', {});
  check('R8 목 resolve = room.php resolve — 성공 키 집합 [roomId] · 404 · 400 응답 글자 같음',
    mr.status === 200 && keys(mr.body) === keys(r1.body) && mr404.status === r2.status && JSON.stringify(mr404.body) === r2.text
      && mr400.status === r3a.status && JSON.stringify(mr400.body) === r3a.text,
    'mock ' + JSON.stringify(mr.body) + ' ' + JSON.stringify(mr404.body) + ' ' + JSON.stringify(mr400.body) + ' | php ' + r2.text + ' ' + r3a.text);
  // R9 — 기존 응답 바이트 무변경: 같은 요청을 PARENT 와 NEW 에 보내 오류 응답 글자 비교(action 모름 포함). 성공 응답은 id 가 무작위라 못 비교 — 못 본 것에 적는다.
  const same = [];
  for (const [action, body] of [['zzz', {}], ['join', {}], ['join', { birth: 'x' }], ['join', { birth: '1990-01-01' }], ['get', {}], ['get', { roomId: 'nope' }], ['create', { birth: 'x' }], ['update', {}]]) {
    const n = await api(NEW_PORT, action, body);
    const p = await api(PAR_PORT, action, body);
    if (n.status !== p.status || n.text !== p.text) same.push(action + JSON.stringify(body) + ' NEW ' + n.status + ' ' + n.text + ' | PARENT ' + p.status + ' ' + p.text);
  }
  /* ★0364 §21 DB5 F4 — 이 검사가 보는 것은 **오류 응답 8 요청**뿐이다(성공 응답은 id 가 무작위라 못 비교 — qa-DB4 R9+ 가 봤다). 이름이 「기존 action 응답」 이면 성공 응답까지 본다고 읽힌다. */
  check('R9 기존 오류 응답 8 = PARENT(' + PARENT_REF + ') 바이트 · 상태·글자 같음 (성공 응답 안 봄 — qa-DB4 R9+ 가 봤다)', same.length === 0, same.join(' || '));

  // R10 — 가득 찬 방 resolve (0364 §21 DB5 F1): 몸 = 같은 방 join 409 바이트 · 1/2 방은 200 · 쓰기 0 · 이미 든 사람은 resolve 409 → join 200 같은 memberId.
  //   ★resolve 는 RL 서버(XFF 10.9.9.7 · 한도 30)로, join 은 NEW 로 부른다(join 한도 5 가 비교를 막지 않게).
  const RL_XFF3 = '10.9.9.7';
  const rsv3 = (code) => rlApi('resolve', { code }, RL_XFF3);
  const fPair = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '풀호스트', day: today });
  const fPairGuest = await api(NEW_PORT, 'join', { roomId: fPair.body.roomId, birth: '1992-02-02', nickname: '풀손님' });
  const fParty = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '풀파티' });
  const fPartySt = [];
  for (let i = 0; i < 11; i += 1) fPartySt.push((await api(NEW_PORT, 'join', { roomId: fParty.body.roomId, birth: '19' + (70 + i) + '-01-01', nickname: 'f' + i })).status);
  const fHalf = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '반호스트', day: today });
  const fcode = async (r) => (await api(NEW_PORT, 'get', { roomId: r.body.roomId })).body.code;
  const [fPairCode, fPartyCode, fHalfCode] = [await fcode(fPair), await fcode(fParty), await fcode(fHalf)];
  const roomSig = (rid) => mq("SELECT CONCAT_WS('|',id,code,host_id,kind,expires_at,IFNULL(opened_at,'N'),IFNULL(day,'N')) FROM rooms WHERE id = '" + hexId(rid) + "';").out;
  const memCrc = (rid) => mq("SELECT CONCAT(COUNT(*),'/',IFNULL(BIT_XOR(CRC32(CONCAT(id,birth,IFNULL(nickname,'')))),0)) FROM members WHERE room_id = '" + hexId(rid) + "';").out;
  const sig10 = () => [fPair, fParty, fHalf].map((r) => roomSig(r.body.roomId) + '#' + memCrc(r.body.roomId)).join(' ## ');
  const w10a = mq(rwSql, null).out;
  const s10a = sig10();
  const rPairFull = await rsv3(fPairCode);
  const rPartyFull = await rsv3(fPartyCode);
  const rHalf = await rsv3(fHalfCode);
  const w10b = mq(rwSql, null).out;
  const s10b = sig10();
  const jPairFull = await api(NEW_PORT, 'join', { roomId: fPair.body.roomId, birth: '1999-09-09', nickname: '셋째' });
  const jPartyFull = await api(NEW_PORT, 'join', { roomId: fParty.body.roomId, birth: '1999-09-09', nickname: '열셋째' });
  const rInside = await rsv3(fPairCode);
  const jInside = await api(NEW_PORT, 'join', { code: fPairCode, birth: '1992-02-02', nickname: '풀손님' });
  check('R10 가득 찬 방 resolve — pair 2/2 · party 12/12 → 409 몸 = 같은 방 join 409 바이트 · pair 1/2 → 200 {roomId} · 쓰기 질의 0 · 방 행·멤버 CRC 불변 · 이미 든 사람은 resolve 409 → join 200 같은 memberId',
    fPair.status === 200 && fPairGuest.status === 200 && fParty.status === 200 && fPartySt.every((s) => s === 200) && fHalf.status === 200 /* ★픽스처가 안 서면 409 비교는 공허하다 */
      && rPairFull.status === 409 && jPairFull.status === 409 && rPairFull.text === jPairFull.text
      && rPartyFull.status === 409 && jPartyFull.status === 409 && rPartyFull.text === jPartyFull.text
      && rPartyFull.text !== rPairFull.text /* cap 숫자가 방 kind 를 따른다(2 ≠ 12) */
      && rHalf.status === 200 && keys(rHalf.body) === 'roomId' && rHalf.body.roomId === fHalf.body.roomId
      && w10a === w10b && s10a === s10b
      && rInside.status === 409 && jInside.status === 200 && jInside.body && jInside.body.memberId === fPairGuest.body.memberId,
    'pair ' + rPairFull.status + ' ' + rPairFull.text + ' | join ' + jPairFull.status + ' ' + jPairFull.text
      + ' || party ' + rPartyFull.status + ' ' + rPartyFull.text + ' | join ' + jPartyFull.status + ' ' + jPartyFull.text
      + ' || half ' + rHalf.status + ' ' + rHalf.text + ' || rwQueries ' + w10a + '→' + w10b + ' sigSame=' + (s10a === s10b)
      + ' || inside resolve ' + rInside.status + ' join ' + jInside.status + ' ' + jInside.text + ' guest=' + (fPairGuest.body && fPairGuest.body.memberId));

  /* ── P. pick(12-S · 9113fdc) — 두 사람 방 「골랐다」 한 비트. 실제 php 내장 서버(NEW) + 실제 MariaDB 로 부른다 ──
   *   12-S qa 가 못 본 축 = PHP 런타임(rowCount 갈래 · 400/404/410 · 42S22 폴백). 시험 RP1~RP6 은 소스 글자 잠금이다.
   *   ★알려진 약점 S1 · 범위 밖(단언하지 않는다): 서버는 「그 memberId 가 그 roomId 의 구성원인가」만 본다 —
   *     같은 방의 남의 memberId(get 응답에 공개된 id)로 pick 하면 상대 비트가 1 이 된다(설계 `_workspace/0413/R3v2-design.md` §S1 · 기기 비밀 토큰은 범위 밖).
   *     「자기 id 로만 pick」은 클라(web/roomClient.js pickBody)에서만 지켜진다. 이 하네스는 그 갈래를 보지도 단언하지도 않는다.
   *   읽기는 mq(prepared · 측정기 연결) — 불능이면 다음 check 가 INVALID. */
  raw('\n### P. pick(12-S)');
  const pickedOf = (mid) => mq('SELECT picked FROM members WHERE id = ?', DBNAME, [hexId(mid)]).out;
  const pickSig = (mids) => mids.map(pickedOf).join(',');
  const pkRoom = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1990-11-03', nickname: '픽호스트', day: today });
  const pkGet0 = await api(NEW_PORT, 'get', { roomId: pkRoom.body.roomId });
  const pkHost = pkGet0.body.hostId;
  const pkJoin = await api(NEW_PORT, 'join', { roomId: pkRoom.body.roomId, birth: '1992-02-02', nickname: '픽손님' });
  const pkGuest = pkJoin.body.memberId;
  const pkGetA = await api(NEW_PORT, 'get', { roomId: pkRoom.body.roomId });
  const pickedMap = (g) => (g.body && g.body.members || []).map((m) => m.id + '=' + m.picked).sort().join(',');
  const pkBeforeSig = pickSig([pkHost, pkGuest]);
  // P1 — 0→1: 호스트만 pick → 응답 · get 모두 호스트 true · 손님 false · DB 직접 1,0
  const pk1 = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId, memberId: pkHost });
  const pkGetB = await api(NEW_PORT, 'get', { roomId: pkRoom.body.roomId });
  const pk1Map = (pk1.body && pk1.body.members || []).map((m) => m.id + '=' + m.picked).sort().join(',');
  const pk1Dep = pkRoom.status === 200 && pkJoin.status === 200 && !!pkHost && !!pkGuest && pkHost !== pkGuest; // 픽스처가 안 서면 아래는 공허
  check('P1 pair 방 pick 0→1 — 시작 get 둘 다 false(DB 0,0) · pick 200 응답 키 [roomId,members] · 멤버 키 [id,picked] · 호스트만 true · 이후 get 이 반영 · DB 1,0',
    pk1Dep && pickedMap(pkGetA) === [pkHost + '=false', pkGuest + '=false'].sort().join(',') && pkBeforeSig === '0,0'
      && pk1.status === 200 && keys(pk1.body) === 'roomId,members' && pk1.body.roomId === pkRoom.body.roomId
      && pk1.body.members.length === 2 && pk1.body.members.every((m) => keys(m) === 'id,picked' && typeof m.picked === 'boolean')
      && pk1Map === [pkHost + '=true', pkGuest + '=false'].sort().join(',')
      && pkGetB.status === 200 && pickedMap(pkGetB) === pk1Map && pkGetB.body.members.every((m) => typeof m.picked === 'boolean')
      && pickSig([pkHost, pkGuest]) === '1,0',
    'fixture=' + pk1Dep + ' before=' + pkBeforeSig + ' | pick ' + pk1.status + ' ' + pk1.text + ' | get ' + pickedMap(pkGetB) + ' | db=' + pickSig([pkHost, pkGuest]));
  // P2 — 이미 1 인 멤버 재 pick = UPDATE 영향행 0 → 존재 확인 → 200 · 값 그대로(되돌림 · 토글 없음) · 손님은 여전히 0
  const pk2 = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId, memberId: pkHost });
  const pk2b = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId, memberId: pkHost });
  const pk2Map = (pk2b.body && pk2b.body.members || []).map((m) => m.id + '=' + m.picked).sort().join(',');
  check('P2 이미 1 인 멤버 재 pick(2회) → 200 · 응답 값 그대로 true(되돌림 0 · 토글 0) · 손님 false 유지 · DB 1,0',
    pk1Dep && pk1.status === 200 && pk2.status === 200 && pk2b.status === 200 && pk2Map === pk1Map && pk2.text === pk2b.text && pickSig([pkHost, pkGuest]) === '1,0',
    'pick#2 ' + pk2.status + ' ' + pk2.text + ' | pick#3 ' + pk2b.status + ' | db=' + pickSig([pkHost, pkGuest]));
  // P3 — 파티 방(pair 아님) → 400 not_pair · 파티 get 에 picked 키 없음 · DB 0
  const pkParty = await api(NEW_PORT, 'create', { kind: 'party', birth: '1990-11-03', nickname: '픽파티' });
  const pkPartyGet = await api(NEW_PORT, 'get', { roomId: pkParty.body.roomId });
  const pkPartyHost = pkPartyGet.body.hostId;
  const pk3 = await api(NEW_PORT, 'pick', { roomId: pkParty.body.roomId, memberId: pkPartyHost });
  const pkPartyGet2 = await api(NEW_PORT, 'get', { roomId: pkParty.body.roomId });
  check('P3 파티 방 pick → 400 not_pair · 파티 get 멤버에 picked 키 없음(전 · 후) · DB picked 0',
    pkParty.status === 200 && !!pkPartyHost && pk3.status === 400 && pk3.body && pk3.body.error === 'not_pair'
      && pkPartyGet.body.members.every((m) => !('picked' in m)) && pkPartyGet2.body.members.every((m) => !('picked' in m)) && pickedOf(pkPartyHost) === '0',
    'pick ' + pk3.status + ' ' + pk3.text + ' | db=' + pickedOf(pkPartyHost));
  // P4 — 다른 방의 memberId · 없는 memberId → 404 room_not_found · 그 방의 비트 불변 · 입력 누락 400. (★같은 방의 남의 memberId 는 S1 — 단언 0)
  const pkOther = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1988-08-08', nickname: '다른방', day: today });
  const pkOtherHost = (await api(NEW_PORT, 'get', { roomId: pkOther.body.roomId })).body.hostId;
  const pk4a = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId, memberId: pkOtherHost }); // 다른 방 멤버를 이 방 id 로
  const pk4b = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId, memberId: 'ffffffffffffffffffffffff' }); // 아무 방에도 없는 id
  const pk4c = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId });
  const pk4d = await api(NEW_PORT, 'pick', { roomId: 'nope', memberId: pkHost });
  check('P4 다른 방 memberId · 없는 memberId → 404 room_not_found(그 멤버 비트 0 그대로) · memberId 누락 400 missing_fields · 없는 방 404 (같은 방의 남의 id = 알려진 약점 S1 · 범위 밖 · 단언 0)',
    pkOther.status === 200 && !!pkOtherHost && pk4a.status === 404 && pk4a.body && pk4a.body.error === 'room_not_found'
      && pk4b.status === 404 && pk4b.body && pk4b.body.error === 'room_not_found' && pickedOf(pkOtherHost) === '0' && pickSig([pkHost, pkGuest]) === '1,0'
      && pk4c.status === 400 && pk4c.body && pk4c.body.error === 'missing_fields' && pk4d.status === 404 && pk4d.body && pk4d.body.error === 'room_not_found',
    'otherRoomId ' + pk4a.status + ' ' + pk4a.text + ' | ghost ' + pk4b.status + ' | noMember ' + pk4c.status + ' ' + pk4c.text + ' | noRoom ' + pk4d.status + ' | otherDb=' + pickedOf(pkOtherHost));
  // P5 — 만료된 방 → 410 room_expired(SQL 시계) · 비트 불변. 만료는 DB 에서 expires_at 을 과거로 — pick 이 그 방을 지우기 전에 읽는다.
  const pkExp = await api(NEW_PORT, 'create', { kind: 'pair', birth: '1985-05-05', nickname: '만료픽', day: today });
  const pkExpHost = (await api(NEW_PORT, 'get', { roomId: pkExp.body.roomId })).body.hostId;
  const pkExpMk = mysql("UPDATE rooms SET expires_at = NOW() - INTERVAL 1 HOUR WHERE id = '" + hexId(pkExp.body.roomId) + "';");
  const pkExpBefore = pickedOf(pkExpHost);
  const pk5 = await api(NEW_PORT, 'pick', { roomId: pkExp.body.roomId, memberId: pkExpHost });
  check('P5 만료된 방 pick → 410 room_expired(픽스처: expires_at 을 1 시간 전으로 · 시작 비트 0)',
    pkExp.status === 200 && !!pkExpHost && pkExpMk.code === 0 && pkExpBefore === '0' && pk5.status === 410 && pk5.body && pk5.body.error === 'room_expired',
    'pick ' + pk5.status + ' ' + pk5.text + ' | mk code=' + pkExpMk.code + ' ' + pkExpMk.err + ' | before=' + pkExpBefore);
  // P6 — picked 칸 없는 DB(42S22): 칸을 지우고(이 판 DB 만 · 끝에 되돌림) pick → 400 unknown_action(옛 서버 꼴) · get 200 · picked 키 없음 · hour/cal/day 키는 그대로
  const pk6Drop = mysql('ALTER TABLE members DROP COLUMN picked;');
  const pk6Gone = mq("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='" + DBNAME + "' AND table_name='members' AND column_name='picked';").out;
  const pk6 = await api(NEW_PORT, 'pick', { roomId: pkRoom.body.roomId, memberId: pkHost });
  const pk6g = await api(NEW_PORT, 'get', { roomId: pkRoom.body.roomId });
  const pk6Add = mysql('ALTER TABLE members ADD COLUMN picked TINYINT(1) NOT NULL DEFAULT 0;'); // 되돌림(값은 0 으로 리셋 — 이 뒤에 picked 를 읽는 검사 0)
  const pk6Back = mq("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='" + DBNAME + "' AND table_name='members' AND column_name='picked';").out;
  check('P6 picked 칸 없는 DB(42S22) → pick 400 unknown_action · get 200 인데 members[].picked 키 없음 · day/hour/cal 키는 있음 · (칸 되돌림 확인)',
    pk6Drop.code === 0 && pk6Gone === '0' && pk6.status === 400 && pk6.body && pk6.body.error === 'unknown_action'
      && pk6g.status === 200 && pk6g.body.members.length === 2 && pk6g.body.members.every((m) => !('picked' in m) && 'hour' in m && 'cal' in m) && 'day' in pk6g.body
      && pk6Add.code === 0 && pk6Back === '1',
    'drop code=' + pk6Drop.code + ' gone=' + pk6Gone + ' | pick ' + pk6.status + ' ' + pk6.text + ' | get ' + pk6g.status + ' memberKeys=' + keys(pk6g.body.members && pk6g.body.members[0]) + ' | readd code=' + pk6Add.code + ' back=' + pk6Back);
}

/** 단일 판 — 원자료 보기용. exit 는 게이트가 아니다(0364 §16-3) — 게이트는 --bundle 의 판정 한 줄. */
async function runSingle() {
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
  const count = (st) => results.filter((r) => r.status === st).length;
  const fails = count('FAIL');
  const invalids = count('INVALID');
  /* 단일 판 exit: FAIL 0 ∧ INVALID 0 ∧ FATAL 0 일 때만 0 (INVALID 는 판정 불능 — 통과가 아니다). 그러나 이 exit 는 게이트가 아니다(판 단위 INVALID ≈ 43 %). */
  const tail = '\n(단일 판 — exit 는 게이트가 아니다: 게이트 = --bundle 의 판정 한 줄 · 0364 §16-3)\n합계 ' + results.length + ' · PASS ' + count('PASS') + ' · FAIL ' + fails + ' · INVALID ' + invalids + (fatal ? ' · FATAL ' + fatal.message : '')
    + '\n읽기(측정기 · 분모): 시도 ' + reads.attempts + ' · 성공 ' + reads.ok + ' · 불능 ' + reads.invalid + ' · 연결 id ' + (reads.conn || '없음') + ' (원자료 harness-reads.jsonl)'
    + '\n못 보는 것: ' + LIMITS.join(' · ');
  appendFileSync(SUMMARY, tail + '\n');
  const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
  writeFileSync(join(OUT_DIR, 'results.json'), JSON.stringify({ head, fatal: fatal ? fatal.message : null,
    reads: { attempts: reads.attempts, ok: reads.ok, invalid: reads.invalid, conn: reads.conn },
    results: results.map((r) => ({ name: r.name, status: r.status, invalidReads: r.invalidReads })) }, null, 1));
  console.log(tail);
  process.exit(fails === 0 && invalids === 0 && !fatal ? 0 : 1);
}

/** 판 폴더의 옛 results.json 을 지운다(순수 파일 동작 · 시험 PC17 이 행동으로 든다). */
export function prepPanDir(dir) {
  rmSync(join(dir, 'results.json'), { force: true });
}
/** 판 폴더의 results.json 을 읽는다. 없음 · 깨짐 = null (자식이 안 썼다 → 호출부가 그 판을 결과 0 FATAL 로 센다 — 지난 결과를 빌리지 않는다). */
export function loadPan(dir) {
  try { return JSON.parse(readFileSync(join(dir, 'results.json'), 'utf8')); } catch { return null; }
}

/**
 * 0366 DBM — 판 results.json 의 읽기 분모 검사(순수). 문제 없으면 null · 있으면 이름(판 FATAL 사유).
 * 분모 없음 · 시도 0(측정기가 안 돌았다) · 시도 ≠ 성공 + 불능 · 연결 id 없음 = 그 판은 판정에 못 든다.
 */
export function readsProblem(rd) {
  if (!rd || typeof rd !== 'object') return '읽기 분모 없음(results.json reads 없음)';
  const nums = [rd.attempts, rd.ok, rd.invalid];
  if (!nums.every((x) => Number.isInteger(x) && x >= 0)) return '읽기 분모 꼴 밖(' + JSON.stringify(rd) + ')';
  if (rd.attempts === 0) return '읽기 시도 0(측정기가 안 돌았다)';
  if (rd.ok + rd.invalid !== rd.attempts) return '읽기 셈 어긋남(시도 ' + rd.attempts + ' ≠ 성공 ' + rd.ok + ' + 불능 ' + rd.invalid + ')';
  if (!rd.conn) return '읽기 연결 id 없음';
  return null;
}

/** 묶음 — 자식 프로세스로 N 판(같은 프로세스 밖) → judgeBundle 한 줄. 판 추가 0. */
async function runBundle() {
  const base = process.env.LUMI_HARNESS_OUT ? normalize(process.env.LUMI_HARNESS_OUT) : join(ROOT, '_workspace', '0364', 'DB3', 'bundle');
  mkdirSync(base, { recursive: true });
  const verdictFile = join(base, 'bundle-verdict.txt');
  writeFileSync(verdictFile, '');
  const out = (l) => { appendFileSync(verdictFile, l + '\n'); console.log(l); };
  out('# ' + BUNDLE_RULE);
  const head = () => spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
  const pans = [];
  const readsSeen = [];
  for (let i = 1; i <= BUNDLE_N; i += 1) {
    const dir = join(base, 'pan' + i);
    mkdirSync(dir, { recursive: true });
    prepPanDir(dir); // ★0364 §18-5 L2 — 판 시작 전에 옛 results.json 을 지운다(자식이 쓰기 전에 죽으면 지난 묶음 결과를 이번 판으로 세던 길)
    const h0 = head();
    const r = spawnSync(process.execPath, [SELF], { env: { ...process.env, LUMI_HARNESS_OUT: dir }, encoding: 'utf8', maxBuffer: 1 << 26 });
    writeFileSync(join(dir, 'stdout.txt'), (r.stdout || '') + (r.stderr || ''));
    const h1 = head();
    const data = loadPan(dir);
    // DB 원복: 3307 이 닫혀 있고 임시 폴더(자식 PID)가 없어야 한다.
    const ping = spawnSync(MYSQLADMIN, ['-h', '127.0.0.1', '-P', String(DB_PORT), '-u', 'root', 'ping'], { encoding: 'utf8' });
    const tmpGone = !existsSync(join(process.env.LUMI_HARNESS_TMP || tmpdir(), 'lumi-0364-db-' + r.pid));
    const restored = ping.status !== 0 && tmpGone;
    const pan = data ? { results: data.results, fatal: data.fatal } : { results: [], fatal: 'results.json 없음(자식 종료 코드 ' + r.status + ')' };
    // 0366 DBM — 분모가 없거나 셈이 안 맞는 판은 판정에 못 든다(읽기 0 = 측정기가 안 돈 것 · 빈 결과를 PASS 로 읽는 길 0).
    const rd = data && data.reads;
    const readsBad = data && readsProblem(rd);
    if (readsBad) pan.fatal = (pan.fatal ? pan.fatal + ' · ' : '') + readsBad;
    if (!restored) pan.fatal = (pan.fatal ? pan.fatal + ' · ' : '') + 'DB 원복 실패(3307 ping=' + ping.status + ' tmpGone=' + tmpGone + ')';
    if (h0 !== h1) pan.fatal = (pan.fatal ? pan.fatal + ' · ' : '') + 'HEAD 가 판 도중 바뀜 ' + h0 + '→' + h1;
    pans.push(pan);
    readsSeen.push(rd || null);
    const cnt = (st) => pan.results.filter((x) => x.status === st).length;
    out('pan' + i + ': 시작 HEAD ' + h0 + ' · 자식 exit ' + r.status + '(게이트 아님) · PASS ' + cnt('PASS') + ' · FAIL ' + cnt('FAIL') + ' · INVALID ' + cnt('INVALID')
      + ' [' + pan.results.filter((x) => x.status === 'INVALID').map((x) => x.name.split(' ')[0]).join(',') + ']'
      + ' · 읽기 시도 ' + (rd ? rd.attempts : '?') + ' · 성공 ' + (rd ? rd.ok : '?') + ' · 불능 ' + (rd ? rd.invalid : '?')
      + ' · DB 원복 ' + (restored ? '확인' : '실패')
      + (pan.fatal ? ' · FATAL ' + pan.fatal : '') + ' · 원자료 ' + dir);
  }
  const j = judgeBundle(pans);
  out(j.line);
  const rsum = (k) => readsSeen.reduce((s, x) => s + (x && Number.isInteger(x[k]) ? x[k] : 0), 0);
  out('읽기 합(측정기 분모 · 0366 DBM): 시도 ' + rsum('attempts') + ' · 성공 ' + rsum('ok') + ' · 불능 ' + rsum('invalid') + ' · 분모 있는 판 ' + readsSeen.filter((x) => !readsProblem(x)).length + '/' + BUNDLE_N);
  out('못 보는 것: ' + LIMITS.join(' · '));
  process.exit(j.verdict === '합격' ? 0 : 1);
}

if (IS_MAIN) {
  if (process.argv.includes('--bundle')) await runBundle();
  else await runSingle();
}
