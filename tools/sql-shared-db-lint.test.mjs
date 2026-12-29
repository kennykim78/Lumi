/**
 * (181) 공유 DB 린트 잠금 — `tools/sql-shared-db-lint.mjs` + `tools/deploy-precheck.sh` 의 ①′ 블록.
 *
 * 잠그는 것:
 *   Y  연아 집합(schema CREATE ∪ lumi_)이 총괄 §19 의 {rooms, members, saved_people, reports} ∪ lumi_* 와 같다(두 원천 대조).
 *   C  현행 sql/*.sql 은 그대로 통과(FAIL 0) · 문장 수가 예상 폭 17..27(2026-12-26 실측 27) 안(판정 0377 §5-2 · ≤ 11 주석 분리 틀림 · ≥ 17 주석 안 CREATE 셈).
 *   R1 · R2 · R3  빨강 표본 각각이 **그 규칙 · 그 이름**으로 FAIL(규칙만 맞고 이름이 틀리면 빨강 — 뮤턴트 「RENAME 대상 안 봄」).
 *   G  초록 표본(주석 안 · 문자열 안 DROP · 백틱 · db 접두 · 소문자 · 한 줄 여러 문장)은 FAIL 0.
 *   P  임시 git 저장소에서 `sh tools/deploy-precheck.sh` 를 **실제로** 돌린다 — migrate.sql 끝 DROP TABLE users → exit 6 ·
 *      현행 → exit 0 · PATH 에 node 없음 → exit 6(건너뛰기 0).
 *   O  출력 첫 줄 = 커버리지 절대수 · 마지막 줄 = 안 보는 것(판정 0378 N1′ⓑ 가정 두 줄 포함).
 *   N1a 문자열 안 백슬래시 R3 · N1′ ANSI 탐침 세 표본 R3 · N1c UTF-8 fatal · N1d 연아 표 UPDATE · REPLACE · ON DUPLICATE = R2,
 *      맨 INSERT 통과(판정 0378 N1 · 「G」 의 UPDATE · ON DUPLICATE 초록 표본 둘은 N1d 로 옮김).
 * ⚠️못 보는 것: 실제 MariaDB 가 그 문장을 어떻게 읽는지(이 자는 꼴만 본다) · 서버에서 손으로 돌리는 SQL ·
 *   precheck 시험은 Windows Git Bash sh 한 판만 본다(리눅스 sh 미실측).
 * 환경: sh · git 이 PATH 에 있어야 한다 — 없으면 건너뛰지 않고 실패한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync, existsSync, copyFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, delimiter } from 'node:path';
import { lintText, lintRoot, yeonaFromSchema, format, readUtf8 } from './sql-shared-db-lint.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NL = String.fromCharCode(10);
const SCHEMA = readFileSync(join(ROOT, 'sql', 'schema.sql'), 'utf8');
const YS = yeonaFromSchema(SCHEMA);
const lint = (sql) => lintText(sql, YS);
const has = (r, rule, name) => r.fails.some((f) => f.rule === rule && (name === undefined || f.name === name));
const show = (r) => JSON.stringify(r.fails);

test('Y ★연아 집합 = {rooms, members, saved_people, reports} ∪ lumi_* (schema 원천 ↔ 총괄 §19 원천)', () => {
  const plain = [...YS].filter((n) => !/^lumi_/.test(n)).sort();
  assert.deepEqual(plain, ['members', 'reports', 'rooms', 'saved_people'], '접두 없는 연아 표가 §19 넷과 다르다');
  for (const n of YS) assert.ok(plain.includes(n) || /^lumi_[A-Za-z0-9_$]+$/.test(n), '§19 밖 이름: ' + n);
  assert.ok(YS.size > plain.length, 'schema 에 lumi_ 표가 하나도 안 잡혔다(lex 가 CREATE 를 놓쳤다)');
});

/* 2026-12-29: invite cap adds one ADD COLUMN ALTER (saved_people.invited_at) -> 17..28. */
test('C ★현행 sql/*.sql 은 그대로 통과 — FAIL 0 · 파일 3 · 문장 17..28(실측 28)', () => {
  const rep = lintRoot(ROOT);
  const want = readdirSync(join(ROOT, 'sql')).filter((f) => f.endsWith('.sql')).length;
  assert.equal(rep.files.length, want, '훑은 파일 수 ≠ sql/*.sql 수');
  assert.deepEqual(rep.fails, [], '현행에서 FAIL: ' + JSON.stringify(rep.fails));
  /* 12-S 의도된 갱신: 폭 12..16 → 13..17 — migrate.sql 에 ALTER ... ADD COLUMN IF NOT EXISTS picked 한 문장이 늘었다(+1 · 이동 폭 그대로). */
  /* 저장한 사람 1년 보관: ALTER TABLE saved_people 두 문장(updated_at · idx_saved_age) → 15..19. */
  /* 2026-12-25: api/play.php (Kenny decision 7) adds two one-column ALTERs (rooms.play, members.play_key) → 17..21. */
  /* 2026-12-26: push messages add two one-column ALTERs (members, saved_people push_token) and lumi_push_access in both files → 17..25. */
  /* 2026-12-26: lumi_moves (api/move.php) in both files → 17..27. */
  assert.ok(rep.nStmts >= 17 && rep.nStmts <= 28, '문장 ' + rep.nStmts + ' 이 예상 폭 17..28 밖');
  const per = Object.fromEntries(rep.files.map((f) => [f.file, f.statements.length]));
  assert.ok(per['sql/schema.sql'] >= 6 && per['sql/schema.sql'] <= 10, 'schema 문장 ' + per['sql/schema.sql']);
  const creates = rep.files.find((f) => f.file === 'sql/schema.sql').statements.filter((s) => s.verb === 'CREATE').length;
  assert.equal(creates, YS.size, 'schema CREATE 문장 수 ≠ 연아 집합 크기(주석 안 CREATE 를 셌거나 놓쳤다)');
});

const R1_CASES = [
  ['DROP TABLE users;', 'users'],
  ['DROP TABLE IF EXISTS lumi_old, level_results;', 'level_results'],
  ['TRUNCATE TABLE hv_logs;', 'hv_logs'],
  ['TRUNCATE doran_x;', 'doran_x'],
  ['ALTER TABLE users ADD COLUMN x INT;', 'users'],
  ['RENAME TABLE lumi_a TO users;', 'users'],
  ['RENAME TABLE users TO lumi_a;', 'users'],
  ['RENAME TABLE lumi_a TO lumi_b, lumi_c TO ip_rate_limits;', 'ip_rate_limits'],
  ['ALTER TABLE lumi_a RENAME TO hv_users;', 'hv_users'],
  ['DELETE FROM doran_x WHERE id = 1;', 'doran_x'],
  ['DELETE lumi_a, users FROM lumi_a JOIN users ON lumi_a.id = users.id;', 'users'],
  ['CREATE TABLE IF NOT EXISTS rate_limits (id INT);', 'rate_limits'],
  ['INSERT INTO ip_rate_limits VALUES (1);', 'ip_rate_limits'],
  ['UPDATE level_results SET a = 1;', 'level_results'],
  ['REPLACE INTO users (id) VALUES (1);', 'users'],
  ['CREATE TABLE lumi_x (id INT, FOREIGN KEY (id) REFERENCES users (id));', 'users'],
  ['ALTER TABLE lumi_x ADD CONSTRAINT f FOREIGN KEY (a) REFERENCES hv_y (id);', 'hv_y'],
  ['DROP TABLE USERS;', 'USERS'],
  ['DROP TABLE Rooms;', 'Rooms'],
  ['drop table `users`;', 'users'],
  ['DROP TABLE wemeetshop.users;', 'users'],
];
test('R1 ★연아 집합 밖 이름은 어느 자리든 FAIL — 그 이름으로', () => {
  for (const [sql, name] of R1_CASES) {
    const r = lint(sql);
    assert.ok(has(r, 'R1', name), 'R1 ' + name + ' 을 못 냈다: ' + sql + ' → ' + show(r));
  }
});

test('R1′ ★RENAME 은 양쪽을 본다 — 새 이름 쪽만 남의 표', () => {
  const r = lint('RENAME TABLE lumi_a TO users;');
  assert.ok(has(r, 'R1', 'users'), '새 이름 쪽(users)을 안 봤다: ' + show(r));
  assert.ok(has(r, 'R2', 'lumi_a'), '원래 이름 쪽 파괴(R2 lumi_a)를 안 봤다: ' + show(r));
});

const R2_CASES = [
  ['DROP TABLE rooms;', 'rooms'],
  ['DROP TABLE lumi_shares;', 'lumi_shares'],
  ['TRUNCATE TABLE members;', 'members'],
  ['DELETE FROM rooms;', 'rooms'],
  ['DELETE FROM lumi_rate_limits WHERE window_start < 10;', 'lumi_rate_limits'],
  ['RENAME TABLE rooms TO lumi_rooms_old;', 'rooms'],
  ['ALTER TABLE rooms DROP COLUMN kind;', 'rooms'],
  ['ALTER TABLE rooms CHANGE kind kind2 INT;', 'rooms'],
  ['ALTER TABLE rooms MODIFY kind INT;', 'rooms'],
  ['ALTER TABLE rooms RENAME TO lumi_r;', 'rooms'],
  ['ALTER TABLE rooms RENAME COLUMN kind TO k;', 'rooms'],
  ['ALTER TABLE rooms ADD COLUMN a INT, DROP COLUMN b;', 'rooms'],
  ['drop table rooms;', 'rooms'],
];
test('R2 ★연아 표 파괴는 FAIL — 그 이름으로', () => {
  for (const [sql, name] of R2_CASES) {
    const r = lint(sql);
    assert.ok(has(r, 'R2', name), 'R2 ' + name + ' 을 못 냈다: ' + sql + ' → ' + show(r));
  }
});

const R3_CASES = [
  'DELIMITER $$' + NL + 'CREATE PROCEDURE p() BEGIN DROP TABLE users; END $$',
  '/*! DROP TABLE users */;',
  '/*!50001 CREATE TABLE lumi_x (id INT) */;',
  '/*M! ALTER TABLE rooms ADD COLUMN z INT */;',
  'DROP DATABASE wemeetshop;',
  'DROP SCHEMA wemeetshop;',
  'GRANT ALL ON *.* TO x;',
  'ALTER TABLE other.rooms ADD COLUMN z INT;',
  'ALTER TABLE `edurun`.`rooms` ADD COLUMN z INT;',
  'SELECT 1;',
  'USE wemeetshop;',
  'CALL cleanup();',
  'CREATE TABLE lumi_x LIKE rooms;',
  'CREATE TABLE lumi_x AS SELECT * FROM users;',
  'CREATE INDEX i ON users (id);',
  'CREATE VIEW v AS SELECT 1;',
  'INSERT INTO lumi_x SELECT * FROM users;',
  'UPDATE lumi_x JOIN users ON 1 = 1 SET lumi_x.a = 1;',
  'UPDATE lumi_x SET a = (SELECT b FROM users);',
  'DROP TABLE "users";',
  'ALTER TABLE rooms ENGINE = MyISAM;',
  'ALTER TABLE rooms ALTER COLUMN kind SET DEFAULT 1;',
  'SET FOREIGN_KEY_CHECKS = 0;',
  'SET GLOBAL x = 1;',
  'ALTER TABLE rooms ADD COLUMN a INT' + NL + 'DELIMITER //',
  "ALTER TABLE rooms ADD COLUMN a INT DEFAULT 'x;",
  '--DROP TABLE users;',
  'ALTER TABLE rooms ADD COLUMN `a b` INT;',
  'DROP TABLE;',
  'INSERT INTO VALUES (1);',
];
test('R3 ★모르면 터진다 — 못 읽는 꼴 · DELIMITER · 실행 주석 · DB 통째 · 권한 · 남의 DB 접두', () => {
  for (const sql of R3_CASES) {
    const r = lint(sql);
    assert.ok(has(r, 'R3'), 'R3 를 못 냈다(통과시켰다): ' + JSON.stringify(sql) + ' → ' + show(r));
  }
});

// qa-0377 B1 — mysql 클라이언트 짧은 명령(백슬래시). apply-migrations.sh 가 --binary-mode 없이 `mysql < migrate.sql` 이라
//   \g \G(문장 보냄) · \!(셸) · \.(파일 실행) 을 줄 어디서든 먹는다. 문자열 밖 백슬래시는 어디든(코드 · 블록 주석 · 줄 주석) R3.
const BS = String.fromCharCode(92);
const B1_CASES = [
  'ALTER TABLE rooms ADD COLUMN z INT ' + BS + 'g UPDATE users SET a = 1;',
  'ALTER TABLE rooms ADD COLUMN z INT ' + BS + 'g INSERT INTO users VALUES (1);',
  'ALTER TABLE rooms ADD COLUMN z INT ' + BS + 'G ALTER TABLE users ADD COLUMN q INT;',
  'ALTER TABLE rooms ADD COLUMN z INT ' + BS + 'g CREATE TABLE IF NOT EXISTS users (id INT);',
  'ALTER TABLE rooms ADD COLUMN z INT ' + BS + '! rm -rf www;',
  'ALTER TABLE rooms ADD COLUMN z INT ' + BS + '. other.sql;',
  'INSERT INTO lumi_x (a) VALUES (1) ' + BS + 'g UPDATE users SET a = 1;',
  'UPDATE lumi_x SET a = 1 ' + BS + 'g UPDATE users SET a = 1;',
  'CREATE TABLE lumi_x (id INT ' + BS + 'g UPDATE users SET a = 1);',
  BS + 'g' + NL + 'ALTER TABLE rooms ADD COLUMN z INT;',
  '/* a ' + BS + 'g b */ ALTER TABLE rooms ADD COLUMN z INT;',
  '-- a ' + BS + 'g b' + NL + 'ALTER TABLE rooms ADD COLUMN z INT;',
];
test('B1 ★문자열 밖 백슬래시(mysql 클라이언트 명령)는 어디든 R3 — 코드 · 블록 주석 · 줄 주석', () => {
  for (const sql of B1_CASES) {
    const r = lint(sql);
    assert.ok(r.fails.some((f) => f.rule === 'R3' && /백슬래시/.test(f.msg)), '백슬래시 R3 를 못 냈다: ' + JSON.stringify(sql) + ' → ' + show(r));
  }
  // 판정 0378 N1: 예전엔 「문자열 안 백슬래시는 초록」 이었다 — 이제 문자열 안도 R3(아래 N1a).
  const was = lint("INSERT INTO lumi_x (a) VALUES ('it" + BS + "'s " + BS + "g fine');");
  assert.ok(was.fails.some((f) => f.rule === 'R3' && /문자열 안 백슬래시/.test(f.msg)), '문자열 안 백슬래시가 초록으로 남았다: ' + show(was));
});

// 판정 0378 N1 ⓐ — 서버 sql_mode 가 NO_BACKSLASH_ESCAPES 면 「백슬래시+따옴표」 에서 문자열이 닫힌다(qa2 실측: users 사라짐).
//   ANSI_QUOTES 면 큰따옴표는 이름이고 그 안 백슬래시는 이스케이프가 아니다. 린트는 모드를 모른다 → 문자열 안 백슬래시도 R3.
const SQ = String.fromCharCode(39);
const DQ = String.fromCharCode(34);
const N1A_CASES = [
  'INSERT INTO lumi_x (a) VALUES (' + SQ + 'a' + BS + SQ + '); DROP TABLE users; -- ' + SQ + ');',
  'INSERT INTO lumi_x (a) VALUES (' + DQ + 'a' + BS + DQ + '); DROP TABLE users; -- ' + DQ + ');',
  'INSERT INTO lumi_x (a) VALUES (' + SQ + 'a' + BS + BS + SQ + ');',
  'ALTER TABLE rooms ADD COLUMN z INT DEFAULT ' + SQ + BS + 'n' + SQ + ';',
  'ALTER TABLE rooms ADD COLUMN z VARCHAR(9) COMMENT ' + SQ + 'x' + BS + NL + 'y' + SQ + ';',
];
test('N1a ★문자열 안 백슬래시는 R3 — 작은 · 큰따옴표 · 이스케이프 둘 · 줄 이음 (서버 모드 무관)', () => {
  for (const sql of N1A_CASES) {
    const r = lint(sql);
    assert.ok(r.fails.some((f) => f.rule === 'R3' && /문자열 안 백슬래시/.test(f.msg)), '문자열 안 백슬래시 R3 를 못 냈다: ' + JSON.stringify(sql) + ' → ' + show(r));
  }
});

// 판정 0378 N1′ⓐ 탐침 — ANSI_QUOTES 면 큰따옴표가 이름이다. 린트는 이를 문자열('')로 걷으므로 이름 자리에선 「이름으로 못 읽음」 R3.
//   탐침 원출력(_workspace/0378/N1/red-head.txt · probe-ansi-head.txt): HEAD 린트에서 셋 다 이미 FAIL → 코드 밖 큰따옴표 R3 는 안 더함 · 잠금만.
const ANSI_PROBE = [
  'DROP TABLE ' + DQ + 'users' + DQ + ';',
  'INSERT INTO ' + DQ + 'users' + DQ + ' VALUES (1);',
  'ALTER TABLE rooms ADD COLUMN z INT REFERENCES ' + DQ + 'users' + DQ + '(id);',
];
test('N1′ ★ANSI_QUOTES 탐침 세 표본 — 큰따옴표 이름 자리는 R3(이름으로 못 읽음)', () => {
  for (const sql of ANSI_PROBE) {
    const r = lint(sql);
    assert.ok(r.fails.some((f) => f.rule === 'R3' && /이름으로 못 읽음/.test(f.msg)), 'ANSI 탐침 표본이 R3 가 아니다: ' + JSON.stringify(sql) + ' → ' + show(r));
  }
});

// 판정 0378 N1 ⓓ — 연아 표 행 덮어쓰기도 R2(되돌릴 수 없고 덤프가 없다 · apply-migrations.sh 「파괴적 변경 없음」 의 기계화).
const N1D_UPDATE = [
  ['UPDATE rooms SET a = 1;', 'rooms'],
  ['UPDATE lumi_shares SET name_a = NULL WHERE id = 1;', 'lumi_shares'],
  ['update low_priority members set a = 1;', 'members'],
  ['UPDATE IGNORE wemeetshop.saved_people SET a = 1;', 'saved_people'],
];
test('N1d-UPDATE ★연아 표 UPDATE 는 R2 — 그 이름으로', () => {
  for (const [sql, name] of N1D_UPDATE) {
    const r = lint(sql);
    assert.ok(has(r, 'R2', name), 'UPDATE R2 ' + name + ' 을 못 냈다: ' + sql + ' → ' + show(r));
  }
});
const N1D_REPLACE = [
  ['REPLACE INTO rooms (id) VALUES (1);', 'rooms'],
  ['replace lumi_x set a = 1;', 'lumi_x'],
  ['REPLACE LOW_PRIORITY INTO reports VALUES (1);', 'reports'],
];
test('N1d-REPLACE ★연아 표 REPLACE 는 R2 — 그 이름으로', () => {
  for (const [sql, name] of N1D_REPLACE) {
    const r = lint(sql);
    assert.ok(has(r, 'R2', name), 'REPLACE R2 ' + name + ' 을 못 냈다: ' + sql + ' → ' + show(r));
  }
});
const N1D_ONDUP = [
  ['INSERT INTO lumi_rate_limits (rl_key, window_start, count) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE count = count + 1;', 'lumi_rate_limits'],
  ['insert into rooms set a = 1 on duplicate key update a = 2;', 'rooms'],
  ['INSERT IGNORE INTO members (id) VALUES (1) ON DUPLICATE KEY UPDATE id = id;', 'members'],
];
test('N1d-ONDUP ★연아 표 INSERT … ON DUPLICATE KEY UPDATE 는 R2 — 그 이름으로', () => {
  for (const [sql, name] of N1D_ONDUP) {
    const r = lint(sql);
    assert.ok(has(r, 'R2', name), 'ON DUPLICATE R2 ' + name + ' 을 못 냈다: ' + sql + ' → ' + show(r));
  }
});
const N1D_PLAIN_INSERT = [
  'INSERT INTO rooms (a) VALUES (1);',
  'INSERT INTO lumi_x (a, b) VALUES (1, 2), (3, 4);',
  'insert ignore into members set a = 1;',
  'INSERT INTO wemeetshop.reports VALUE (1);',
];
test('N1d-INSERT ★맨 INSERT(덮어쓰기 없음)는 그대로 통과 — FAIL 0', () => {
  for (const sql of N1D_PLAIN_INSERT) {
    const r = lint(sql);
    assert.deepEqual(r.fails, [], '맨 INSERT 가 FAIL: ' + sql + ' → ' + show(r));
    assert.equal(r.statements.length, 1);
  }
});

// 판정 0378 N1 ⓒ — UTF-8 fatal. sjis 「あ」(0x82 0xA0)는 UTF-8 로 못 읽는다 — 조용히 U+FFFD 로 바꿔 읽으면 주석 안이라 초록이 된다.
function rootWithMigrateBytes(extra, intoSchema) {
  const dir = mkdtempSync(join(tmpdir(), 'n1c-'));
  mkdirSync(join(dir, 'sql'));
  for (const f of readdirSync(join(ROOT, 'sql'))) if (f.endsWith('.sql')) copyFileSync(join(ROOT, 'sql', f), join(dir, 'sql', f));
  appendFileSync(join(dir, 'sql', intoSchema ? 'schema.sql' : 'migrate.sql'), extra);
  return dir;
}
const SJIS_COMMENT = Buffer.concat([Buffer.from(NL + '-- '), Buffer.from([0x82, 0xA0]), Buffer.from(NL)]);
test('N1c ★UTF-8 로 못 읽는 파일은 R3(그 파일) · schema 면 던진다 · readUtf8 는 err', () => {
  const dir = rootWithMigrateBytes(SJIS_COMMENT, false);
  try {
    assert.ok(readUtf8(join(dir, 'sql', 'migrate.sql')).err, 'readUtf8 가 sjis 바이트를 읽어 냈다(fatal 아님)');
    const rep = lintRoot(dir);
    assert.ok(rep.fails.some((f) => f.file === 'sql/migrate.sql' && f.rule === 'R3' && /UTF-8/.test(f.msg)), 'UTF-8 R3 를 못 냈다: ' + JSON.stringify(rep.fails));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const d2 = rootWithMigrateBytes(SJIS_COMMENT, true);
  try {
    assert.throws(() => lintRoot(d2), /UTF-8/);
  } finally { rmSync(d2, { recursive: true, force: true }); }
  const d3 = rootWithMigrateBytes(Buffer.from(NL + '-- 한글 주석' + NL), false);
  try {
    assert.deepEqual(lintRoot(d3).fails, [], '올바른 UTF-8 한글 주석이 FAIL');
  } finally { rmSync(d3, { recursive: true, force: true }); }
});

// qa-0377 B2 — 괄호 LIKE 꼴. 괄호 없는 LIKE 는 이미 R3 였고 짝이 샜다.
const B2_CASES = [
  ['CREATE TABLE lumi_x (LIKE users);', 'users'],
  ['CREATE TABLE IF NOT EXISTS lumi_x (LIKE rooms);', null],
  ['CREATE TABLE lumi_x ( like  wemeetshop.hv_a );', 'hv_a'],
];
test('B2 ★CREATE TABLE … LIKE 는 괄호 안이든 밖이든 R3 · 대상이 남의 표면 R1 도', () => {
  for (const [sql, other] of B2_CASES) {
    const r = lint(sql);
    assert.ok(r.fails.some((f) => f.rule === 'R3' && /LIKE/.test(f.msg)), 'LIKE R3 를 못 냈다: ' + sql + ' → ' + show(r));
    if (other) assert.ok(has(r, 'R1', other), 'LIKE 대상 R1 ' + other + ' 을 못 냈다: ' + show(r));
  }
});

const GREEN_CASES = [
  ['-- DROP TABLE users;' + NL + 'ALTER TABLE rooms ADD COLUMN IF NOT EXISTS z INT;', 1],
  ['# DROP TABLE users;' + NL + 'ALTER TABLE rooms ADD COLUMN z INT;', 1],
  ['/* DROP TABLE users; TRUNCATE hv_x; */ ALTER TABLE rooms ADD COLUMN z INT;', 1],
  ["INSERT INTO lumi_x (a) VALUES ('x; DROP TABLE users');", 1],
  ['INSERT INTO lumi_x (a) VALUES ("y; DROP TABLE users");', 1],
  ["INSERT INTO lumi_x (a) VALUES ('it''s; DROP TABLE users');", 1],
  ['ALTER TABLE `wemeetshop`.`rooms` ADD COLUMN `z` INT;', 1],
  ['alter table rooms add column if not exists z int;', 1],
  ['ALTER TABLE rooms ADD COLUMN a INT; ALTER TABLE members ADD COLUMN b INT;', 2],
  ['CREATE TABLE IF NOT EXISTS lumi_y (id INT, room_id INT, FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;', 1],
  ['SET NAMES utf8mb4;' + NL + "SET time_zone = '+00:00';", 2],
];
test('G ★초록 표본 — 주석 · 문자열 안의 DROP · 백틱 · db 접두 · 소문자 · 한 줄 여러 문장은 FAIL 0 · 문장 수 그대로', () => {
  for (const [sql, n] of GREEN_CASES) {
    const r = lint(sql);
    assert.deepEqual(r.fails, [], '초록이어야 하는데 FAIL: ' + JSON.stringify(sql) + ' → ' + show(r));
    assert.equal(r.statements.length, n, '문장 수: ' + JSON.stringify(sql));
  }
});

test('L 줄 번호 — 여러 줄 주석 · 문자열 뒤에도 실제 줄을 가리킨다', () => {
  const sql = '/* a' + NL + 'b' + NL + 'c */' + NL + "INSERT INTO lumi_x VALUES ('p" + NL + "q');" + NL + 'DROP TABLE users;';
  const r = lint(sql);
  const f = r.fails.find((x) => x.rule === 'R1');
  assert.ok(f, show(r));
  assert.equal(f.line, 6);
});

test('O 출력 — 첫 줄 = 커버리지 절대수 · 마지막 줄 = 안 보는 것', () => {
  const lines = format(lintRoot(ROOT));
  assert.match(lines[0], /^sql-shared-db-lint · 파일 [0-9]+ · 문장 [0-9]+ · FAIL [0-9]+/);
  assert.match(lines[lines.length - 1], /^안 보는 것: .*phpMyAdmin.*저장 프로시저 본문/);
  // 판정 0378 N1′ⓑ — 두 가정을 출력 끝에 적는다(문구 그대로).
  assert.ok(lines[lines.length - 1].includes('클라이언트 문자셋 = utf8 계열 가정'), '문자셋 가정이 출력 끝에 없다');
  assert.ok(lines[lines.length - 1].includes('서버 sql_mode 는 안 본다(백슬래시 = 어디서나 R3 · 큰따옴표 = 이름 자리는 이름으로 못 읽어 FAIL · 값 자리는 통과 — ANSI_QUOTES 에서 열 이름이 되며 쓰기 대상 아님 · qa 0378 실측 피해 0)'), 'sql_mode 가정이 출력 끝에 없다');
});

// ── P: precheck 실제 실행(임시 git 저장소) ─────────────────────────────
function findOnPath(names, pathStr) {
  for (const d of pathStr.split(delimiter)) {
    for (const nm of names) if (d && existsSync(join(d, nm))) return join(d, nm);
  }
  return null;
}
const SH = findOnPath(['sh.exe', 'sh'], process.env.PATH || '');

function makeRepo(mutateMigrate) {
  const dir = mkdtempSync(join(tmpdir(), 'sq181-'));
  for (const d of ['api', 'content', 'cron', 'tools', 'sql']) mkdirSync(join(dir, d), { recursive: true });
  writeFileSync(join(dir, 'api', 'stub.php'), '<?php' + NL);
  writeFileSync(join(dir, 'content', 'stub.json'), '{}' + NL);
  writeFileSync(join(dir, 'cron', 'stub.php'), '<?php' + NL);
  writeFileSync(join(dir, 'index.php'), '<?php' + NL);
  writeFileSync(join(dir, '.htaccess'), '#' + NL);
  for (const f of ['deploy.sh', 'deploy-precheck.sh', 'sql-shared-db-lint.mjs', '_is-main.mjs']) {
    copyFileSync(join(ROOT, 'tools', f), join(dir, 'tools', f));
  }
  for (const f of readdirSync(join(ROOT, 'sql'))) copyFileSync(join(ROOT, 'sql', f), join(dir, 'sql', f));
  if (mutateMigrate) appendFileSync(join(dir, 'sql', 'migrate.sql'), NL + 'DROP TABLE users;' + NL);
  const g = (args) => {
    const r = spawnSync('git', args, { cwd: dir, encoding: 'utf8' });
    if (r.status !== 0) throw new Error('git ' + args.join(' ') + ' 실패: ' + r.stderr);
  };
  g(['init', '-q']);
  g(['add', '.']);
  g(['-c', 'user.name=sq181', '-c', 'user.email=sq181@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'stub']);
  return dir;
}
function runPrecheck(dir, env) {
  if (!SH) throw new Error('sh 를 PATH 에서 못 찾았다(건너뛰지 않는다)');
  const r = spawnSync(SH, ['tools/deploy-precheck.sh'], { cwd: dir, encoding: 'utf8', env: env || process.env, timeout: 60000 });
  if (r.error) throw new Error('sh 를 못 돌렸다: ' + r.error.message);
  return r;
}
const dump = (r) => 'exit ' + r.status + NL + r.stdout + NL + r.stderr;

test('P1 ★precheck — migrate.sql 끝 DROP TABLE users → exit 6 · 출력에 users', () => {
  const dir = makeRepo(true);
  try {
    const r = runPrecheck(dir);
    assert.equal(r.status, 6, dump(r));
    assert.match(r.stdout + r.stderr, /FAIL R1 sql\/migrate\.sql:[0-9]+ \[users\]/, dump(r));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('P2 ★precheck — 현행 sql 그대로 → exit 0 · 린트 첫 줄이 찍힌다', () => {
  const dir = makeRepo(false);
  try {
    const r = runPrecheck(dir);
    assert.equal(r.status, 0, dump(r));
    assert.match(r.stdout, /sql-shared-db-lint · 파일 [0-9]+ · 문장 [0-9]+ · FAIL 0/, dump(r));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('P3 ★precheck — PATH 에 node 없음 → exit 6(건너뛰기 0)', () => {
  const dir = makeRepo(false);
  try {
    const keep = (process.env.PATH || '').split(delimiter)
      .filter((d) => d && !existsSync(join(d, 'node.exe')) && !existsSync(join(d, 'node')));
    const env = { ...process.env, PATH: keep.join(delimiter) };
    if (env.Path !== undefined) env.Path = env.PATH;
    const r = runPrecheck(dir, env);
    assert.equal(r.status, 6, dump(r));
    assert.match(r.stderr, /node 가 없다/, dump(r));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('P4 ★precheck 에 우회 장치가 없다 — 린트 블록 안에 환경 변수 · 플래그 분기 0', () => {
  const src = readFileSync(join(ROOT, 'tools', 'deploy-precheck.sh'), 'utf8');
  const a = src.indexOf('# ── ①′');
  const b = src.indexOf('# ── ②');
  assert.ok(a > 0 && b > a, '①′ 블록이 ① 뒤 · ② 앞에 없다');
  const block = src.slice(a, b).split(NL).filter((l) => !/^\s*#/.test(l)).join(NL);
  assert.match(block, /sql-shared-db-lint\.mjs/);
  assert.doesNotMatch(block, /\$\{?[A-Z_]*(SKIP|ALLOW|FORCE|WARN|BYPASS|LINT)[A-Z_]*/, '우회 변수처럼 보이는 것: ' + block);
  assert.equal((block.match(/exit 6/g) || []).length, 2, 'node 없음 · 린트 실패 두 갈래 모두 exit 6');
});
