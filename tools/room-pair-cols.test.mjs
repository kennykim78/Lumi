/**
 * ★두 사람 방 서버 델타 — 칸 셋(`members.hour` · `members.cal` · `rooms.day`) **정적 잠금**(0364 §3 DB · 0362 §10-4).
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *   · **본다** — ① `sql/migrate.sql` 이 세 칸을 `ADD COLUMN IF NOT EXISTS` 로만 더한다 · 파괴 키워드 0
 *     ② `sql/schema.sql` CREATE 에 같은 세 칸 ③ `api/room.php` get 응답 키 집합(소스에서 뽑음) =
 *     목 백엔드(`tools/mock-api.mjs`) get 응답 키 집합 — 새 DB 꼴 · 옛 DB 꼴(`LUMI_MOCK_NO_PAIR_COLS=1`) 둘 다
 *     ④ 목의 검증(hour 0..23 아니면 null · cal 꼴 아니면 400 · day 실재 ∧ ±1 일 아니면 400) 왕복
 *     ⑤ room.php 와 목의 cal · day 정규식 원문이 같다(「같은 검증」을 글자로)
 *     ⑥ room.php 의 앵커 정규식(작은따옴표 `'/^…$/…'` 리터럴) 전부가 `D` 플래그 또는 `\z` 로 끝난다
 *        (0364 §9-4 덧 ⑤ — `$` 만이면 끝 줄바꿈 `"1995-01-01\n"` 이 통과한다)
 *     ⑦ 목에서 파티 방 + `day` → 400(0364 §9-4 덧 ⑥ — `day` 는 v2 두 사람 방의 표지).
 *   · ⛔**안 본다** — room.php 의 큰따옴표 정규식 · 변수로 조립한 정규식(지금 0 · 생기면 ⑥ 이 못 본다).
 *   · ⛔**안 본다** — **PHP 실행 · DB**. 칸 없는 DB · 칸 있는 DB · 400 · 409 · 410 · 재합류 COUNT · UPDATE 의
 *     실측은 이 초록이 아니라 수동 하네스 `tools/room-pair-cols-harness.mjs` 의 원자료
 *     `_workspace/0364/DB/*.txt` 다. **초록을 그 근거로 오독하지 마라.**
 *   · ⛔**안 본다** — 클라이언트(`web/roomClient.js` · `web/join.js`)가 이 키를 어떻게 읽는지(DR 몫).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import * as mock from './mock-api.mjs';

const { handleMockApi } = mock;

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** 세 칸 — 0362 §10-4 DB 위임 글의 정의 그대로(구현을 베끼지 않는다). */
const NEW_COLS = Object.freeze([
  { table: 'members', col: 'hour', type: 'TINYINT NULL' },
  { table: 'members', col: 'cal', type: 'VARCHAR(24) NULL' },
  { table: 'rooms', col: 'day', type: 'CHAR(10) NULL' },
  /* 2026-12-25: api/play.php (Kenny decision 7) — same add-only rule for its two columns. */
  { table: 'rooms', col: 'play', type: 'MEDIUMTEXT NULL' },
  { table: 'members', col: 'play_key', type: 'CHAR(64) NULL' },
]);

/** SQL `--` 줄 주석을 걷는다(주석 안 낱말이 파괴 키워드로 잡히지 않게). */
function stripSqlComments(sql) {
  return sql.replace(/--[^\n]*/g, '');
}
/** 문장 단위로 쪼개 공백을 하나로. */
function statements(sql) {
  return stripSqlComments(sql).split(';').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}
const DESTRUCTIVE = /\b(DROP|MODIFY|CHANGE|RENAME|TRUNCATE|DELETE|UPDATE|REPLACE)\b/i;

test('PC1 migrate.sql — 세 칸이 ADD COLUMN IF NOT EXISTS 로 있다', () => {
  const st = statements(read('sql/migrate.sql'));
  for (const c of NEW_COLS) {
    const want = 'ALTER TABLE ' + c.table + ' ADD COLUMN IF NOT EXISTS ' + c.col + ' ' + c.type;
    const hit = st.filter((s) => s.toUpperCase() === want.toUpperCase());
    assert.equal(hit.length, 1, 'migrate.sql 에 「' + want + '」 문장이 ' + hit.length + '개');
  }
});

/* 2026-12-25: a plain (non-unique) index may be added too, in its own statement and only by the names listed here
 * (Kenny 12/25 decision 5, saved people kept one year). UNIQUE stays out: it can fail on existing rows. */
const NEW_INDEXES = Object.freeze(['ALTER TABLE saved_people ADD INDEX IF NOT EXISTS idx_saved_age (updated_at, created_at)']);

test('PC2 migrate.sql — 모든 ALTER 는 ADD COLUMN IF NOT EXISTS 또는 등재된 색인 추가뿐 · 파괴 키워드 0 (양성 대조 포함)', () => {
  const st = statements(read('sql/migrate.sql'));
  const alters = st.filter((s) => /^ALTER TABLE/i.test(s));
  assert.ok(alters.length >= NEW_COLS.length, 'ALTER 문장을 못 찾았다 — 자가 비었다');
  for (const want of NEW_INDEXES) assert.equal(alters.filter((s) => s === want).length, 1, '등재된 색인 문장이 하나가 아니다: ' + want);
  for (const s of alters) {
    if (NEW_INDEXES.includes(s)) continue;
    assert.match(s, /^ALTER TABLE \w+ ADD COLUMN IF NOT EXISTS \w+ /i, '추가만이 아닌 ALTER: ' + s.slice(0, 80));
    assert.equal((s.match(/\bADD\b/gi) || []).length, 1, '한 문장에 ADD 가 둘 이상(쉼표로 다른 절을 숨길 수 있다): ' + s.slice(0, 80));
  }
  for (const s of st) assert.ok(!DESTRUCTIVE.test(s), '파괴 키워드: ' + s.slice(0, 80));
  // 양성 대조 — 탐지기가 실제로 문다.
  assert.ok(DESTRUCTIVE.test('ALTER TABLE members DROP COLUMN hour'), '탐지기가 DROP 을 못 문다');
  assert.ok(DESTRUCTIVE.test('ALTER TABLE members MODIFY cal VARCHAR(8)'), '탐지기가 MODIFY 를 못 문다');
  assert.ok(!DESTRUCTIVE.test(statements('-- DROP 은 주석이다\nSELECT 1;')[0]), '주석 안 낱말을 문다(너무 넓다)');
});

/** CREATE TABLE <t> ( … ) 몸을 뽑는다. */
function createBody(sql, table) {
  const m = stripSqlComments(sql).match(new RegExp('CREATE TABLE IF NOT EXISTS ' + table + ' \\(([\\s\\S]*?)\\) ENGINE', 'i'));
  assert.ok(m, 'schema.sql 에서 CREATE TABLE ' + table + ' 를 못 찾았다');
  return m[1].replace(/\s+/g, ' ');
}

test('PC3 schema.sql — CREATE 에도 같은 세 칸(새 배포용)', () => {
  const sql = read('sql/schema.sql');
  for (const c of NEW_COLS) {
    const body = createBody(sql, c.table);
    const re = new RegExp('(^|, )' + c.col + ' ' + c.type.replace(/[()]/g, '\\$&') + '(,|$)', 'i');
    assert.match(body, re, 'schema.sql ' + c.table + ' 에 「' + c.col + ' ' + c.type + '」 없음');
  }
});

/* ── room.php get 응답 키(소스에서) ─────────────────────────────── */
function stripPhpComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|\n)([^\n]*?)(\/\/[^\n]*)/g, (m, a, b, c) => a + b + c.replace(/[^\n]/g, ' '));
}
function phpGetKeys() {
  const src = stripPhpComments(read('api/room.php'));
  const i = src.indexOf('function room_get(');
  const j = src.indexOf('function room_update(');
  assert.ok(i > 0 && j > i, 'room_get 을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const body = src.slice(i, j);
  const a = body.indexOf('array_map(');
  const b = body.indexOf('}, $rows)', a);
  assert.ok(a > 0 && b > a, 'members array_map 을 못 찾았다');
  const mapSeg = body.slice(a, b);
  /* 성공 응답만 — 오류 응답(`json_out(['error' => …])`)의 키를 세지 않게 `$out = [ … ];` 덩어리와
   *   그 뒤 `$out['k'] =` 덧붙임만 본다. */
  const o = body.indexOf('$out = [');
  assert.ok(o > b, '성공 응답 `$out = [` 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const rest = body.slice(o);
  const lit = (s) => [...s.matchAll(/'(\w+)'\s*=>/g)].map((m) => m[1]);
  const member = new Set([...lit(mapSeg), ...[...mapSeg.matchAll(/\$e\['(\w+)'\]\s*=(?!=)/g)].map((m) => m[1])]);
  const top = new Set([...lit(rest), ...[...rest.matchAll(/\$out\['(\w+)'\]\s*=(?!=)/g)].map((m) => m[1])]);
  return { top, member };
}

/* ── 목 호출 ─────────────────────────────── */
async function call(action, body) {
  let status = 0;
  let payload = null;
  const res = {
    writeHead(s) { status = s; return res; },
    setHeader() {},
    end(s) { payload = JSON.parse(s || '{}'); },
  };
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.method = 'POST';
  await handleMockApi(req, res, new URL('http://x/api/room.php?action=' + action));
  return { status, body: payload };
}
function localToday(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const sortedKeys = (s) => [...s].sort().join(',');

test('PC4 ★목 get 키 집합 = room.php get 키 집합(칸 있는 DB 꼴)', async () => {
  const php = phpGetKeys();
  assert.ok(php.top.has('day') && php.member.has('hour') && php.member.has('cal'),
    'room.php get 이 세 키를 안 낸다: top=' + sortedKeys(php.top) + ' member=' + sortedKeys(php.member));
  const made = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: null, day: localToday() });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const got = await call('get', { roomId: made.body.roomId });
  assert.equal(got.status, 200);
  assert.equal(sortedKeys(Object.keys(got.body)), sortedKeys(php.top), '목 ↔ room.php 최상위 키가 다르다');
  assert.equal(sortedKeys(Object.keys(got.body.members[0])), sortedKeys(php.member), '목 ↔ room.php 멤버 키가 다르다');
});

test('PC5 ★옛 DB 꼴(LUMI_MOCK_NO_PAIR_COLS=1) — 세 키가 아예 없다 · 나머지는 room.php 와 같다', async () => {
  const php = phpGetKeys();
  process.env.LUMI_MOCK_NO_PAIR_COLS = '1';
  try {
    const made = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, day: localToday() });
    assert.equal(made.status, 200, '옛 DB 에서 새 클라 몸이 200 이 아니다: ' + JSON.stringify(made.body));
    const got = await call('get', { roomId: made.body.roomId });
    const top = new Set(php.top); top.delete('day');
    const mem = new Set(php.member); mem.delete('hour'); mem.delete('cal'); mem.delete('picked'); // 12-S 의도된 갱신: picked 도 칸 있는 꼴 전용
    assert.equal(sortedKeys(Object.keys(got.body)), sortedKeys(top));
    assert.equal(sortedKeys(Object.keys(got.body.members[0])), sortedKeys(mem));
  } finally {
    delete process.env.LUMI_MOCK_NO_PAIR_COLS;
  }
});

test('PC6 목 검증 왕복 — hour · cal · day · 재합류 UPDATE · party 는 null', async () => {
  const today = localToday();
  const cal = 'lunar:1990-09-15:unknown';
  const made = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal, day: today });
  assert.equal(made.status, 200);
  const rid = made.body.roomId;
  let g = (await call('get', { roomId: rid })).body;
  assert.equal(g.day, today);
  assert.deepEqual([g.members[0].hour, g.members[0].cal], [7, cal]);

  // hour — 0..23 정수 아니면 null(400 아님)
  for (const [h, want] of [[23, 23], [0, 0], ['5', 5], [24, null], [-1, null], ['abc', null], [true, null], [7.5, null]]) {
    const r = await call('create', { kind: 'pair', birth: '1991-01-01', nickname: 'h', hour: h, day: today });
    assert.equal(r.status, 200, 'hour ' + JSON.stringify(h) + ' 가 400 이 됐다');
    const gg = (await call('get', { roomId: r.body.roomId })).body;
    assert.equal(gg.members[0].hour, want, 'hour ' + JSON.stringify(h));
  }
  // cal — 꼴 아니면 400
  for (const bad of ['solar', 'lunar:1990-13-01:leap', 'lunar:1990-01-31:leap', 'lunar:1990-01-01:maybe', 'lunar:1990-01-01:leap\n', 5, ['lunar:1990-01-01:leap']]) {
    const r = await call('create', { kind: 'pair', birth: '1991-01-01', nickname: 'c', cal: bad, day: today });
    assert.equal(r.status, 400, 'cal ' + JSON.stringify(bad) + ' 가 400 이 아니다');
    assert.equal(r.body.error, 'invalid_cal');
    const j = await call('join', { roomId: rid, birth: '1992-02-02', nickname: 'x', cal: bad });
    assert.equal(j.status, 400, 'join cal ' + JSON.stringify(bad));
  }
  // day — 실재 날짜 ∧ ±1 일
  for (const bad of [localToday(2), localToday(-2), '2026-02-30', '20261020', today + '\n', 7]) {
    const r = await call('create', { kind: 'pair', birth: '1991-01-01', nickname: 'd', day: bad });
    assert.equal(r.status, 400, 'day ' + JSON.stringify(bad) + ' 가 400 이 아니다');
    assert.equal(r.body.error, 'invalid_day');
  }
  for (const ok of [localToday(1), localToday(-1)]) {
    const r = await call('create', { kind: 'pair', birth: '1991-01-01', nickname: 'd', day: ok });
    assert.equal(r.status, 200, 'day ' + ok + ' (±1) 가 막혔다');
  }

  // 합류 → 재합류는 쓰지 않는다(0364 §15 MED-2 · 첫 값이 남는다) · 인원 그대로
  const j1 = await call('join', { roomId: rid, birth: '1992-02-02', nickname: '지훈', hour: 3, cal: null });
  assert.equal(j1.status, 200);
  const j2 = await call('join', { roomId: rid, birth: '1992-02-02', nickname: '지훈', hour: 9, cal });
  assert.equal(j2.body.memberId, j1.body.memberId, '재합류가 새 멤버를 만들었다');
  g = (await call('get', { roomId: rid })).body;
  assert.equal(g.members.length, 2);
  assert.deepEqual([g.members[1].hour, g.members[1].cal], [3, null], '재합류가 남의 행을 고쳤다(MED-2)');
  // 호스트 행 공격(hour:"x" · null · 22 · cal) — 값 불변 · 응답 memberId 는 기존
  for (const atk of [{ hour: 'x' }, { hour: null }, { hour: 22 }, { cal: 'lunar:1991-01-01:normal' }]) {
    const r = await call('join', { roomId: rid, birth: '1990-11-03', nickname: '예나', ...atk });
    assert.equal(r.status, 200);
    assert.equal(r.body.memberId, g.hostId, '재합류 응답 memberId 가 기존이 아니다');
  }
  g = (await call('get', { roomId: rid })).body;
  assert.deepEqual([g.members[0].hour, g.members[0].cal], [7, cal], '재합류 공격이 호스트 행을 고쳤다(꽉 찬 방 포함)');
  // 셋째 → 409
  const j3 = await call('join', { roomId: rid, birth: '1993-03-03', nickname: '셋' });
  assert.equal(j3.status, 409);

  // hour 의 JS 수 — INF · 2^64 근처 · 1e20 → null(room.php input_hour 와 같다)
  for (const h of [Infinity, -Infinity, 18446744073709551621, 1e20, -1e20]) {
    const r = await call('create', { kind: 'pair', birth: '1991-01-01', nickname: 'h', hour: h, day: today });
    assert.equal((await call('get', { roomId: r.body.roomId })).body.members[0].hour, null, 'hour ' + h);
  }

  // party + day → 400(0364 §9-4 덧 ⑥)
  const pd = await call('create', { kind: 'party', birth: '1990-11-03', nickname: '예나', day: today });
  assert.equal(pd.status, 400, '파티 방에 day 가 섰다');
  assert.equal(pd.body.error, 'invalid_day');
  // 파티 방 — hour · cal 은 400 아니고 버린다(0364 §15 MED-1 a) · get 은 세 키 0(c)
  const ph = await call('create', { kind: 'party', birth: '1990-11-03', nickname: '예나', hour: 5, cal });
  assert.equal(ph.status, 200);
  const phj = await call('join', { roomId: ph.body.roomId, birth: '1992-02-02', nickname: '지훈', hour: 4, cal });
  assert.equal(phj.status, 200);
  const phg = (await call('get', { roomId: ph.body.roomId })).body;
  assert.ok(!('day' in phg), '파티 get 에 day 가 실렸다');
  assert.equal(phg.members.length, 2);
  for (const m of phg.members) assert.ok(!('hour' in m) && !('cal' in m), '파티 get 멤버에 hour/cal 이 실렸다');
});

test('PC9 ★파티 get 키 = room.php 에서 세 키만 뺀 것(두 사람 방 전용 · 0364 §15 MED-1 c)', async () => {
  const php = phpGetKeys();
  const p = await call('create', { kind: 'party', birth: '1990-11-03', nickname: '예나', hour: 7 });
  const pg = (await call('get', { roomId: p.body.roomId })).body;
  const top = new Set(php.top); top.delete('day');
  const mem = new Set(php.member); mem.delete('hour'); mem.delete('cal'); mem.delete('picked'); // 12-S 의도된 갱신: 파티 get = picked 도 0
  assert.equal(sortedKeys(Object.keys(pg)), sortedKeys(top));
  assert.equal(sortedKeys(Object.keys(pg.members[0])), sortedKeys(mem));
});

/* ── room.php 정적 잠금(0364 §15 DB2) — ⛔ 안 본다: 실행. 실측은 수동 하네스(INVALID 수 포함) 원자료 ── */
test('PC10 room.php — 재합류 UPDATE 0 · get 두 catch 는 is_missing_column 을 부른다 · input_hour 는 cast 앞 범위', () => {
  const src = stripPhpComments(read('api/room.php'));
  /* 12-S 의도된 갱신 — 재합류 쓰기(MED-2)는 여전히 0 이고, `UPDATE members` 는 pick 의 리터럴 한 문장뿐(RP4 가 그 문장을 글자로 잠근다). */
  const updMembers = (src.match(/UPDATE\s+members[^'"]*/gi) || []).map((s) => s.replace(/\s+/g, ' ').trim());
  assert.deepEqual(updMembers, ['UPDATE members SET picked = 1 WHERE id = ? AND room_id = ?'], "room.php 의 'UPDATE members' 가 pick 한 문장이 아니다(재합류 쓰기 · MED-2)");
  // get 본문의 catch (PDOException) 마다 is_missing_column 이 그 catch 안에 있다.
  const i = src.indexOf('function room_get(');
  const j = src.indexOf('function room_update(');
  const body = src.slice(i, j);
  const catches = [...body.matchAll(/catch \(PDOException \$e\) \{/g)];
  assert.ok(catches.length >= 2, 'room_get 의 catch 가 둘 미만 — 좌표가 깨졌다: ' + catches.length);
  for (const m of catches) {
    const seg = body.slice(m.index, m.index + 400);
    assert.match(seg, /is_missing_column\(\$e\)/, 'is_missing_column 으로 거르지 않는 catch: ' + seg.slice(0, 80));
  }
  assert.match(body, /db_error/, 'get 의 비-42S22 경로에 db_error 500 이 없다');
  // input_hour: is_float 갈래는 is_finite 와 범위를 (int) 앞에서 본다.
  const k = src.indexOf('function input_hour(');
  const hourFn = src.slice(k, src.indexOf('function input_cal('));
  const castAt = hourFn.indexOf('(int) $v', hourFn.indexOf('is_float'));
  const finiteAt = hourFn.indexOf('is_finite($v)');
  assert.ok(finiteAt > 0 && castAt > finiteAt, 'is_float 갈래에서 is_finite 가 (int) cast 앞에 없다');
  assert.match(hourFn, /\$v >= 0 && \$v <= 23/, 'is_float 갈래에 0..23 범위가 없다');
});

test('PC11 room.php — 파티 방 시 · 음력 버림(create · join 락 안) · 세 키는 pair 만 · 파티+day 거절이 input_day 앞', () => {
  const src = stripPhpComments(read('api/room.php'));
  /* 0364 §16 D1 — 파티 방은 hour · cal 을 **꼴 검사 전에** 버린다: 읽기(input_hour · 꼴 검사)가 pair 분기 **안**에만 있다. */
  assert.match(src, /\$hour = null;\s*\$cal\s*= null;\s*if \(\$locked\['kind'\] === 'pair'\) \{\s*\[, \$hour\] = input_hour\(\);\s*\[, \$cal, \$calOk\] = cal_parse\(\);\s*if \(!\$calOk\) \{\s*\$pdo->rollBack\(\);\s*json_out\(\['error' => 'invalid_cal'\], 400\);/,
    'join 락 안 kind 를 본 뒤에만 hour/cal 읽기 · 꼴 검사(꼴 밖 = 롤백 후 400)가 아니다');
  assert.match(src, /\$hour = null;\s*\$cal\s*= null;\s*if \(\$kind === 'pair'\) \{\s*\[, \$hour\] = input_hour\(\);\s*\[, \$cal\]\s*= input_cal\(\);/,
    'create 의 hour/cal 읽기 · 꼴 검사가 pair 분기 안이 아니다');
  const create0 = src.slice(src.indexOf('function room_create('), src.indexOf('function room_join('));
  assert.equal((create0.match(/input_cal\(\)/g) || []).length, 1, 'create 에 input_cal 호출이 pair 분기 밖에도 있다');
  const join0 = src.slice(src.indexOf('function room_join('), src.indexOf('function room_get('));
  const lockAt = join0.indexOf('FOR UPDATE');
  assert.ok(lockAt > 0 && join0.indexOf('cal_parse()') > lockAt && join0.indexOf('input_hour()') > lockAt, 'join 의 hour/cal 읽기가 FOR UPDATE 락(kind 확정) 앞에 있다');
  assert.ok(!/input_cal\(\)/.test(join0), 'join 에 input_cal(400 즉시) 호출이 남았다 — 락 안에서는 cal_parse + 롤백이다');
  assert.match(src, /\$hasPairCols = \$isPair && \$hasDay && \$hasMemberCols;/, '세 키가 pair 한정이 아니다');
  const create = src.slice(src.indexOf('function room_create('), src.indexOf('function room_join('));
  const rejectAt = create.indexOf("json_out(['error' => 'invalid_day'], 400)");
  const dayAt = create.indexOf('input_day()');
  assert.ok(rejectAt > 0 && dayAt > rejectAt, '파티+day 거절이 input_day(DATEDIFF) 앞이 아니다');
});

test('PC12 ★하네스 읽기 불능 = INVALID(PASS 0 · FAIL 0) · 요약에 INVALID 수 · ≥1 이면 exit≠0 · 재시도 0 (정적 — 실행은 음성 대조 스위치 LUMI_HARNESS_BLANK_MYSQL=1 으로)', () => {
  const h = read('tools/room-pair-cols-harness.mjs');
  assert.match(h, /function mq\(/, '읽기 헬퍼 mq 가 없다');
  /* 0366 DBM — 값 읽기는 측정기(PDO 한 연결 · 결과 파일)를 탄다: mq 몸에 mysql( 호출 0 · 결과 글은 parseReadResult 로만 · 분모를 센다. */
  const mqBody = h.slice(h.indexOf('function mq('), h.indexOf('\n}\n', h.indexOf('function mq(')));
  assert.ok(mqBody.length > 0 && !/\bmysql\(/.test(mqBody), 'mq 가 아직 mysql.exe(mysql()) 로 읽는다');
  assert.match(mqBody, /res = parseReadResult\(text, n\)/, 'mq 가 결과 파일을 parseReadResult 로 안 읽는다');
  assert.match(mqBody, /reads\.attempts \+= 1/, 'mq 가 읽기 시도를 안 센다(분모)');
  assert.match(mqBody, /if \(BLANK_MYSQL\) text = ''/, '음성 대조 스위치가 결과 파일 내용을 안 비운다');
  assert.match(h, /pendingInvalid\.push\(/, '빈 읽기가 INVALID 로 쌓이지 않는다');
  assert.match(h, /inv\.length \? 'INVALID'/, 'check 가 INVALID 를 안 낸다');
  assert.match(h, /· INVALID ' \+ invalids/, '요약에 INVALID 수가 없다');
  assert.match(h, /process\.exit\(fails === 0 && invalids === 0 && !fatal \? 0 : 1\)/, 'INVALID ≥ 1 인데 exit 0 이 될 수 있다');
  assert.match(h, /LUMI_HARNESS_BLANK_MYSQL/, '음성 대조 스위치가 없다');
  assert.ok(!/retry|재시도\(|for \(let attempt/i.test(h.replace(/재시도 0|재시도는|재시도 안|재시도로/g, '')), '재시도 루프가 들어왔다(관측을 고르는 일)');
  // 값을 읽는 자리(information_schema · COUNT · 직접 SELECT 값)가 mysql() 이 아니라 mq() 를 쓴다 — 남은 mysql( 은 쓰기/DDL.
  const readsViaPlain = h.split('\n').filter((l) => /=\s*mysql\("SELECT|=\s*mysql\('SELECT/.test(l));
  assert.deepEqual(readsViaPlain, [], '값을 읽는데 mq 를 안 쓰는 줄: ' + readsViaPlain.join(' | ').slice(0, 200));
});

test('PC7 ★같은 검증을 글자로 — room.php 와 목의 cal · day 정규식 원문이 같다', () => {
  const src = read('api/room.php');
  const cal = src.match(/const ROOM_CAL_RE\s*=\s*'\/(.+)\/D';/);
  const day = src.match(/const ROOM_DAY_RE\s*=\s*'\/(.+)\/D';/);
  assert.ok(cal && day, 'room.php 에서 ROOM_CAL_RE · ROOM_DAY_RE 를 못 찾았다');
  assert.ok(mock.MOCK_CAL_RE instanceof RegExp && mock.MOCK_DAY_RE instanceof RegExp, '목이 정규식을 안 내보낸다');
  assert.equal(cal[1], mock.MOCK_CAL_RE.source, 'cal 정규식이 갈렸다');
  assert.equal(day[1], mock.MOCK_DAY_RE.source, 'day 정규식이 갈렸다');
  // 같은 정규식이 실제로 무는가(양성 · 음성)
  assert.ok(mock.MOCK_CAL_RE.test('lunar:1990-09-15:leap') && !mock.MOCK_CAL_RE.test('lunar:1990-09-15:leap\n'));
  assert.ok(mock.MOCK_DAY_RE.test('2026-10-20') && !mock.MOCK_DAY_RE.test('2026-1-20'));
});

/** 작은따옴표 PHP 정규식 리터럴 중 `^` 로 시작해 `$` 또는 `\z` 로 닫히는 것 — [원문, 끝, 플래그]. */
function anchoredPhpRegexes(src) {
  const re = new RegExp(String.raw`'\/\^[^'\n]*?(\$|\\z)\/([A-Za-z]*)'`, 'g');
  return [...src.matchAll(re)].map((m) => ({ text: m[0], end: m[1], flags: m[2] }));
}
const endsSafe = (r) => r.end === '\\z' || r.flags.includes('D');

test('PC8 ★room.php 의 앵커 정규식 전부 D 플래그 또는 \\z(끝 줄바꿈 통과 금지 · 0364 §9-4 덧 ⑤)', (t) => {
  const src = stripPhpComments(read('api/room.php'));
  const found = anchoredPhpRegexes(src);
  const bad = found.filter((r) => !endsSafe(r)).map((r) => r.text);
  t.diagnostic('room.php 앵커 정규식 ' + found.length + ' · D/\\z 아님 ' + bad.length);
  assert.ok(found.length >= 1, '앵커 정규식을 하나도 못 찾았다 — 이 잠금의 좌표가 깨졌다(valid_birth 가 있다)');
  assert.deepEqual(bad, [], 'D 도 \\z 도 없는 앵커 정규식');
  // 양성 · 음성 대조 — 탐지기가 실제로 문다(빈 결과로 초록이 되지 않게).
  const probe = anchoredPhpRegexes("x('/^(\\d{4})$/', 1); y('/^a$/D'); z('/^b\\z/');");
  assert.deepEqual(probe.map(endsSafe), [false, true, true], '탐지기가 $ / D / \\z 를 못 가른다');
});

/* ── 0364 §16 DB3 ─────────────────────────────────────────────────────────────── */
test('PC13 ★D5·D1 목 — 파티 방 create · join 은 꼴 밖 hour · cal 도 200 · 응답 키 0 · 저장 null / 두 사람 방 꼴 밖 cal 은 400 그대로', async () => {
  const stores = mock._stores;
  assert.ok(stores && stores.rooms instanceof Map, '목이 _stores.rooms 를 안 내보낸다');
  const stored = (rid, mid) => stores.rooms.get(rid).members.find((m) => m.id === mid);
  const odd = [{ hour: 7, cal: 'lunar' }, { cal: 'lunar:1990-09-15:leap' }, { cal: 'solar' }, { cal: 'x' }, { cal: 7 }, { hour: 'x' }];
  for (const o of odd) {
    const tag = JSON.stringify(o);
    const made = await call('create', { kind: 'party', birth: '1990-11-03', nickname: '호스트', ...o });
    assert.equal(made.status, 200, 'create 파티 ' + tag + ' 가 200 이 아니다: ' + JSON.stringify(made.body));
    assert.deepEqual(Object.keys(made.body).sort(), ['code', 'roomId'], 'create 응답 키 ' + tag);
    const host = stores.rooms.get(made.body.roomId).members[0];
    assert.deepEqual([host.hour ?? null, host.cal ?? null], [null, null], 'create 파티 저장이 null 이 아니다 ' + tag);
    const j = await call('join', { roomId: made.body.roomId, birth: '1992-02-02', nickname: '게스트', ...o });
    assert.equal(j.status, 200, 'join 파티 ' + tag + ' 가 200 이 아니다: ' + JSON.stringify(j.body));
    assert.deepEqual(Object.keys(j.body).sort(), ['memberId', 'roomId'], 'join 응답에 hour/cal 키가 샌다 ' + tag);
    const g = stored(made.body.roomId, j.body.memberId);
    assert.deepEqual([g.hour ?? null, g.cal ?? null], [null, null], 'join 파티 저장이 null 이 아니다 ' + tag);
  }
  // 대조: 두 사람 방은 꼴 밖 cal 을 여전히 400 (create · join) · 꼴 안 값은 저장
  const pair = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: '호스트', hour: 7, day: localToday() });
  assert.equal(pair.status, 200);
  for (const bad of ['solar', 'x', 7]) {
    const c = await call('create', { kind: 'pair', birth: '1990-11-03', cal: bad, day: localToday() });
    assert.equal(c.status, 400, 'pair create cal ' + JSON.stringify(bad));
    const j = await call('join', { roomId: pair.body.roomId, birth: '1992-02-02', nickname: '게스트', cal: bad });
    assert.equal(j.status, 400, 'pair join cal ' + JSON.stringify(bad));
    assert.equal(j.body.error, 'invalid_cal');
  }
  assert.equal(stores.rooms.get(pair.body.roomId).members.length, 1, '400 난 pair join 이 멤버를 남겼다');
  const ok = await call('join', { roomId: pair.body.roomId, birth: '1992-02-02', nickname: '게스트', hour: 3, cal: 'lunar:1990-09-15:unknown' });
  assert.equal(ok.status, 200);
  const okRow = stored(pair.body.roomId, ok.body.memberId);
  assert.deepEqual([okRow.hour, okRow.cal], [3, 'lunar:1990-09-15:unknown']);
});

test('PC14 ★측정기 규칙 §16-3 — judgeBundle: N=5 사전 선언 · 합성 판 묶음 넷 + 뮤턴트 대조', async () => {
  const h = await import('./room-pair-cols-harness.mjs'); // import 만 — 아무것도 띄우지 않는다(IS_MAIN)
  assert.equal(h.BUNDLE_N, 5, 'N 은 5 로 사전 선언돼 있어야 한다');
  assert.match(h.BUNDLE_RULE, /N=5/);
  assert.match(h.BUNDLE_RULE, /단일 판 exit 는 게이트 아님/);
  const N = h.BUNDLE_N;
  const names = ['A1', 'B2', 'C3'];
  const pan = (over = {}) => ({ results: names.map((n) => ({ name: n, status: over[n] || 'PASS', invalidReads: 1 })), fatal: null });
  const bundle = (fn) => Array.from({ length: N }, (_, i) => fn(i));
  // ① 전 PASS → 합격
  const all = h.judgeBundle(bundle(() => pan()));
  assert.equal(all.verdict, '합격'); assert.equal(all.failSum, 0); assert.equal(all.invalidPans, 0);
  // ② FAIL 1 → 불합격 (한 판이라도)
  const f1 = h.judgeBundle(bundle((i) => (i === 3 ? pan({ B2: 'FAIL' }) : pan())));
  assert.equal(f1.verdict, '불합격'); assert.equal(f1.failSum, 1);
  // ③ 한 검사 5 판 모두 INVALID → 판정 불가(합격 아님)
  const iv = h.judgeBundle(bundle(() => pan({ C3: 'INVALID' })));
  assert.equal(iv.verdict, '판정 불가'); assert.deepEqual(iv.allInvalid, ['C3']);
  // ④ INVALID 섞인 합격: 검사마다 PASS ≥ 1 판 · FAIL 0 → 합격 · INVALID 판 수 · 건 수 · 이름이 줄에 찍힌다
  const mix = h.judgeBundle(bundle((i) => (i === 0 ? pan({ A1: 'INVALID' }) : i === 2 ? pan({ A1: 'INVALID', B2: 'INVALID' }) : pan())));
  assert.equal(mix.verdict, '합격'); assert.equal(mix.invalidPans, 2); assert.equal(mix.invalidItems, 3);
  assert.deepEqual(mix.invalidNames, ['A1', 'B2']);
  assert.match(mix.line, /INVALID 판 2\/5/); assert.match(mix.line, /INVALID 검사 건 3/); assert.match(mix.line, /A1 \| B2/);
  // ④′ 0366 DBM(0364 §23-6-b ⓒ) — 얇음 표시는 늘 찍힌다: 전 PASS = [] · PASS 판 1 인 검사 = 이름 (합격이어도)
  assert.match(all.line, / · 얇음: \[\]$/, '전 PASS 묶음 줄에 「얇음: []」 이 없다');
  assert.deepEqual(all.thin, []);
  const thin1 = h.judgeBundle(bundle((i) => (i === 2 ? pan() : pan({ B2: 'INVALID' }))));
  assert.equal(thin1.verdict, '합격', 'PASS 1 판 + INVALID 4 판은 합격(ⓑ 충족)');
  assert.deepEqual(thin1.thin, ['B2']);
  assert.match(thin1.line, / · 얇음: \[B2\]$/, '얇은 검사 이름이 판정 줄에 없다: ' + thin1.line);
  // ⑤ 판 수 ≠ N → 불합격(판 추가 · 덜 돌리기 0) · FATAL 판 → 불합격
  assert.equal(h.judgeBundle(bundle(() => pan()).slice(0, 4)).verdict, '불합격');
  assert.equal(h.judgeBundle([...bundle(() => pan()), pan()]).verdict, '불합격', '6 판째는 관측을 고르는 것 — 합격이 될 수 없다');
  assert.equal(h.judgeBundle(bundle((i) => (i === 1 ? { ...pan(), fatal: 'x' } : pan()))).verdict, '불합격');
  // ⑥ 뮤턴트 대조 — 「판정 불가」·ⓑ 갈래를 지운 사본이면 ③ 이 합격으로 샌다 → 이 시험이 그것을 문다
  const src = read('tools/room-pair-cols-harness.mjs');
  assert.match(src, /else if \(allInvalid\.length\) \{ verdict = '판정 불가'/, '판정 불가 갈래가 사라졌다');
  assert.match(src, /else if \(noPass\.length\) \{ verdict = '불합격'/, 'ⓑ(PASS 0 판) 갈래가 사라졌다');
  const mutant = src.replace(/ *else if \(allInvalid\.length\) \{[^\n]*\n/, '').replace(/ *else if \(noPass\.length\) \{[^\n]*\n/, '');
  assert.notEqual(mutant, src, '뮤턴트가 안 만들어졌다(NOOP)');
  const mjs = join(ROOT, '_workspace', '0364', 'DB3', 'mutant-judge.mjs');
  const { mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  mkdirSync(dirname(mjs), { recursive: true });
  writeFileSync(mjs, mutant.replace("from './mock-api.mjs'", "from '../../../tools/mock-api.mjs'"));
  try {
    const m = await import('file:///' + mjs.replace(/\\/g, '/'));
    assert.equal(m.judgeBundle(bundle(() => pan({ C3: 'INVALID' }))).verdict, '합격', '뮤턴트가 ③ 을 합격으로 안 샌다 — 이 시험이 ⓑ 를 못 문다');
  } finally {
    rmSync(mjs, { force: true });
  }
  // 하네스가 규칙을 실제로 쓴다(묶음 모드 · 판별 원자료 파일 · 첫 줄에 규칙)
  assert.match(src, /process\.argv\.includes\('--bundle'\)/);
  assert.match(src, /out\('# ' \+ BUNDLE_RULE\)/, '묶음 출력 첫 줄에 규칙을 안 찍는다');
  assert.match(src, /judgeBundle\(pans\)/);
});

test('PC15 ★D2·D3·D1·D6 하네스 — M3 는 앞 check 읽기를 재사용 안 함 · get 첫째 catch(rooms.day 권한) 실행 · 파티 꼴 밖 검사 · 라벨', () => {
  const h = read('tools/room-pair-cols-harness.mjs');
  assert.ok(!/colsFresh === colsNew/.test(h), 'M3 가 M1 의 colsNew 를 다시 쓴다(D2)');
  assert.match(h, /colsFresh === EXPECT_COLS/, 'M3 가 상수 기대값과 자기 읽기를 비교하지 않는다');
  assert.match(h, /SELECT \(id, code, host_id, kind, country, locale, close_friends, created_at, expires_at, opened_at\) ON/, 'D3 LIM2 의 day 뺀 권한 부여가 없다');
  assert.match(h, /check\('G2 get 첫째 catch/, 'D3 G2 검사가 없다');
  assert.match(h, /check\('B10e 파티 방 꼴 밖 hour/, 'D1 B10e 검사가 없다');
  assert.ok(!/HEAD schema\+migrate/.test(h), 'D6 라벨이 아직 HEAD 다');
});

/* ── 0364 §18 DB4 ─────────────────────────────────────────────────────────────── */
/** room_resolve 본문(주석 걷음). */
function resolveBody() {
  const src = stripPhpComments(read('api/room.php'));
  const i = src.indexOf('function room_resolve(');
  assert.ok(i > 0, 'room_resolve 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  return src.slice(i);
}

test('PC16 ★resolve 정적 — 성공 키 [roomId] 하나 · 새 통 room_resolve 30/3600 · 쓰기 질의 0 · 검증 → 레이트 → 조회 순서 · action 모름 문구 무변경', () => {
  const src = stripPhpComments(read('api/room.php'));
  assert.match(src, /case 'resolve':\s*room_resolve\(\);/, 'switch 에 resolve 가 없다');
  assert.ok(read('api/room.php').includes("'action 은 create|join|get|update'"), 'action 모름 응답 문구가 바뀌었다(무변경이어야 한다)');
  const b = resolveBody();
  // 성공 응답 키 집합 = json_out(['…' => …]) 중 error 가 없는 것의 키
  // ⚠️문장 단위(`json_out(` … 첫 `;`)로 뽑는다 — `[^\]]*` 는 `$room['id']` 의 첫 `]` 에서 끊겨 뒤에 붙은 키를 못 본다(M2 뮤턴트 실측: kind 를 더해도 초록이었다).
  const outs = [...b.matchAll(/json_out\(([^;]*);/g)].map((m) => m[1]);
  const ok = outs.filter((s) => !/'error'/.test(s));
  assert.equal(ok.length, 1, '성공 json_out 이 하나가 아니다: ' + ok.length);
  assert.deepEqual([...ok[0].matchAll(/'(\w+)'\s*=>/g)].map((m) => m[1]), ['roomId'], '성공 키 집합이 [roomId] 가 아니다');
  const errs = outs.filter((s) => /'error'/.test(s)).map((s) => s.match(/'error'\s*=>\s*'(\w+)'/)[1]);
  /* 0364 §21 DB5 — 새 오류 문자열 0 은 그대로: room_full 은 join 이 이미 내던 문자열(+ 같은 message 몸). 409 는 410 뒤. */
  assert.deepEqual(errs, ['missing_fields', 'room_not_found', 'room_expired', 'room_full'], '오류 문자열이 기존 넷(missing_fields · room_not_found · room_expired · room_full)이 아니다(새 문자열 0)');
  const full = outs.find((s) => /'room_full'/.test(s));
  assert.match(full, /'message'\s*=>\s*'방 인원 상한\('\s*\.\s*\$cap\s*\.\s*'\) 초과'/, 'room_full 몸 message 가 join 409 와 같은 글자가 아니다');
  assert.match(full, /,\s*409\)\s*$/, 'room_full 상태가 409 가 아니다');
  const joinSrc = stripPhpComments(read('api/room.php'));
  const jb = joinSrc.slice(joinSrc.indexOf('function room_join('), joinSrc.indexOf('function room_get('));
  const jfull = [...jb.matchAll(/json_out\(([^;]*);/g)].map((m) => m[1]).find((s) => /'room_full'/.test(s));
  assert.equal(full.replace(/\s+/g, ' ').trim(), jfull.replace(/\s+/g, ' ').trim(), 'resolve 409 몸이 join 409 몸과 글자가 다르다');
  assert.match(b, /\$cap\s*=\s*\(?\s*\$room\['kind'\]\s*===\s*'pair'\s*\)?\s*\?\s*PAIR_MAX_MEMBERS\s*:\s*PARTY_MAX_MEMBERS;/, 'cap 이 kind==pair ? PAIR_MAX_MEMBERS : PARTY_MAX_MEMBERS 가 아니다');
  assert.match(b, /SELECT COUNT\(\*\) AS c FROM members WHERE room_id = \?/, 'resolve 가 방 1개 COUNT 를 안 센다');
  assert.ok(!/FOR UPDATE/.test(b) && !/beginTransaction/.test(b), 'resolve 에 락 · 트랜잭션이 있다(읽기 전용이어야)');
  assert.match(b, /SELECT id, kind, \(expires_at < NOW\(\)\) AS is_expired FROM rooms WHERE code = \?/, 'resolve SELECT 에 kind 가 없다');
  assert.match(b, /rate_limit\('room_resolve', 30, 3600\);/, '새 통 room_resolve 30/3600 이 아니다');
  assert.ok(!/rate_limit\('room_join'/.test(b), 'resolve 가 room_join 통을 쓴다');
  assert.ok(!/\b(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(b), 'resolve 본문에 쓰기 질의가 있다(cleanup_expired_rooms 호출만 허용)');
  assert.equal((b.match(/cleanup_expired_rooms\(\)/g) || []).length, 1, 'cleanup 이 만료 경로 한 곳이 아니다');
  const at = (re) => b.search(re);
  assert.ok(at(/missing_fields/) < at(/rate_limit\(/) && at(/rate_limit\(/) < at(/SELECT id, kind, \(expires_at < NOW\(\)\)/), '검증 → 레이트 → 조회 순서가 아니다');
  assert.ok(at(/room_not_found/) < at(/room_expired/), '404 가 410 앞이 아니다(join 과 같은 순서)');
  assert.ok(at(/room_expired/) < at(/\$cap\s*=/) && at(/\$cap\s*=/) < at(/SELECT COUNT/) && at(/SELECT COUNT/) < at(/room_full/), '410 → cap → COUNT → 409 순서가 아니다');
  assert.ok(at(/room_full/) < at(/json_out\(\['roomId'/), '200 이 409 앞이다');
  /* 0366 DBM (158) · qa-DB5 F1 — 이 두 꼴은 위 단언이 못 봤다(뮤턴트 Q1 `>` · Q2 `[$code]` 가 초록이었다). room_resolve 몸만 괄호 짝으로 잘라 본다. */
  const rc = resolveCapBind(read('api/room.php'));
  assert.deepEqual(rc.capCmps, ['$count >= $cap'], 'room_resolve 의 cap 비교가 정확히 「$count >= $cap」 하나가 아니다: ' + JSON.stringify(rc.capCmps));
  assert.deepEqual(rc.binds, ["$room['id']"], 'room_resolve COUNT 질의 바인드가 정확히 [$room[\'id\']](그 방 id) 하나가 아니다: ' + JSON.stringify(rc.binds));
  assert.deepEqual([rc.roomFromCode, rc.countFromQuery], [1, 1], '$room 이 code 로 찾은 rooms 행 · $count 가 그 COUNT 질의에서 온 게 아니다');
});

/* ── 0366 DBM (158) — 문자열을 구조로 읽는 자: 함수 몸 자르기 · 괄호 짝 · cap 비교 · COUNT 바인드 ── */
/** s[open] 이 여는 괄호일 때 짝 닫는 괄호 위치. 따옴표 문자열 안 괄호는 건너뛴다(역슬래시 이스케이프 포함). 못 찾으면 던진다. */
function matchClose(s, open) {
  const pair = { '{': '}', '[': ']', '(': ')' }[s[open]];
  if (!pair) throw new Error('matchClose: ' + open + ' 자리가 여는 괄호가 아니다(' + JSON.stringify(s[open]) + ')');
  const opener = s[open];
  let depth = 0;
  let q = null;
  for (let i = open; i < s.length; i += 1) {
    const c = s[i];
    if (q) {
      if (c === '\\') { i += 1; continue; }
      if (c === q) q = null;
      continue;
    }
    if (c === "'" || c === '"') { q = c; continue; }
    if (c === opener) depth += 1;
    else if (c === pair) { depth -= 1; if (depth === 0) return i; }
  }
  throw new Error('matchClose: ' + open + ' 의 짝 ' + pair + ' 이 없다(구간을 못 자른다)');
}
/** 주석 걷은 PHP 에서 `function <name>(` 몸 `{ … }` 을 자른다 — 없음 · 두 번 · 짝 없음 = 던진다(폴백 0). */
function phpFnBody(src, name) {
  const sig = 'function ' + name + '(';
  const at = src.indexOf(sig);
  if (at < 0) throw new Error('phpFnBody: ' + name + ' 이 없다');
  if (src.indexOf(sig, at + 1) >= 0) throw new Error('phpFnBody: ' + name + ' 이 두 번 있다');
  const open = src.indexOf('{', src.indexOf(')', at));
  if (open < 0) throw new Error('phpFnBody: ' + name + ' 몸 { 이 없다');
  return src.slice(open, matchClose(src, open) + 1);
}
/** room_resolve 몸 안 — cap 이 낀 비교식 전부 · COUNT 질의 바인드 배열 원문 전부 · $room/$count 출처 수. */
function resolveCapBind(phpSrc, { whole = false } = {}) {
  const src = stripPhpComments(phpSrc);
  const body = whole ? src : phpFnBody(src, 'room_resolve');
  /* ★0366 OF(④ · qa-DBM F1) + OF2(D-OF1) — 비교식은 **꾸밈 없는** 두 변수만 잡는다. 안 잡히면 「정확히 하나」 단언이 빨강이 된다.
     · 우변 뒤(lookahead): 이어진 글자 · 산술 `- + * / %` · 이음 `.` · 인덱스 `[` · 호출 `(` · `< > | & ^` · 삼항 `?` 가 오면 거부
       (뮤턴트 Q3off `$cap - 1` · R_shift `$cap << 1` · R_bitor `$cap | 1`). 한 글자 `&` `|` 도 막으므로 `&& ||` 이음도 거부 = 빨강 쪽으로 틀린다(조용한 초록이 아니다).
     · 좌변 앞(lookbehind · 공백 건너뜀): 단항 `- ! ~` · 이항 `+ - * / % . ^` · 한 글자 `&` `|` · `<<` `>>` 뒤의 변수는 거부(뮤턴트 L_prefix `1 + $count` · L_neg `-$count`). `&& ||` 뒤는 정상 꼴이라 둔다.
     · 못 무는 꼴 = 프로브한 표본 18 · 전수 아님(= 이 식이 안 막는다고 **본** 꼴들 · 프로브로 초록 확인 · 목록 = NOT_BITTEN · 개수 상수 = NOT_BITTEN_COUNT · PC16f 가 잠근다).
       ★전수 목록은 존재하지 않는다 — 논리 감싸기 부류는 원리적으로 열려 있다(이 자는 분기를 안 본다 · 서버 쪽 실증은 smoke 의 pair 셋째 join 409):
       앞 넷 — 변수 바로 앞 형변환 `(int)$count` · 비교 사슬 `$x > $count >= $cap` · 삼항 `: $count` · 앞 `=` 대입 꼴 `$a = $count >= $cap`.
       뒤 넷 — 논리 감싸기: 부정 `!($count >= $cap)` · 뒤에 OR true `($count >= $cap) || true` · 앞에 true OR `true || ($count >= $cap)` · 앞에 false AND `false && ($count >= $cap)`
       (뒤 둘은 괄호 없이도 초록 · 부정 `!$count >= $cap` 괄호 없는 꼴과 `$count >= $cap || true` 는 빨강 = 막힌다). 뒤 넷은 비교의 뜻을 뒤집거나 늘 참·늘 거짓으로 만드는 꼴이라 앞 넷보다 위험하다 —
       0366 TQ(D-T2-1 · qa-T 독립 탐침 10) 덧 열 — 등호 `=== false` · 뒤 `&& false` · 단어 연산 `or true` · `false and` · 억제 `@$count` · `xor true` · `!= true` · 이중 부정 `!!(…)` · 앞 `0 && (…)` · 겹괄호 부정 `!((…))`.
       그중 분기 뜻을 뒤집거나 늘 참·늘 거짓으로 만드는 꼴이 대부분이다(`@$count` 는 오류 억제라 뜻은 같다) —
       ★이 자는 「cap 비교가 하나 있다」 까지만 말하고 「그 비교가 분기를 정한다」 는 말하지 않는다. */
  const cmp = /(?<![-!~+*\/%.^]\s*)(?<!(?<!&)&\s*)(?<!(?<!\|)\|\s*)(?<!<<\s*)(?<!>>\s*)(\$\w+)\s*(>=|<=|===|!==|==|!=|<>|>|<)\s*(\$\w+)(?!\w|\s*[-+*\/%.\[(<>|&^?])/g;
  const capCmps = [...body.matchAll(cmp)].filter((m) => m[1] === '$cap' || m[3] === '$cap').map((m) => m[1] + ' ' + m[2] + ' ' + m[3]);
  const countCall = /q\(\s*'SELECT COUNT\(\*\) AS c FROM members WHERE room_id = \?'\s*,\s*\[/g;
  const binds = [...body.matchAll(countCall)].map((m) => {
    const open = m.index + m[0].length - 1;
    return body.slice(open + 1, matchClose(body, open)).trim();
  });
  const roomFromCode = [...body.matchAll(/\$room\s*=\s*q\(\s*'SELECT id, kind, \(expires_at < NOW\(\)\) AS is_expired FROM rooms WHERE code = \?'\s*,\s*\[\s*\$code\s*\]\s*\)/g)].length;
  const countFromQuery = [...body.matchAll(/\$count\s*=\s*\(int\)\s*q\(\s*'SELECT COUNT\(\*\) AS c FROM members WHERE room_id = \?'/g)].length;
  return { lines: body.split('\n').length, capCmps, binds, roomFromCode, countFromQuery };
}

/** ★0366 TQ(D-T2-1) — 못 무는 꼴 **프로브한 표본**의 개수(주석 · 진단 문장 · 개수 단언이 이 한 상수를 읽는다 · 목록 길이와 어긋나면 PC16f 가 빨강). 표본이지 전수가 아니다. */
const NOT_BITTEN_COUNT = 18;
/** ★0366 TV(qa-VN2 D3) + TQ(D-T2-1) — 비교식 자가 **못 무는 꼴** 중 프로브한 표본(이름 · room_resolve 안 `if ($count >= $cap) {` 를 갈음할 글). 전수 아님 — 논리 감싸기 부류는 열려 있다. PC16e 진단 문장 · PC16f 가 이 목록에서 나온다. */
const NOT_BITTEN = [
  ['cast', 'if ((int)$count >= $cap) {'],
  ['chain', 'if ($x > $count >= $cap) {'],
  ['ternary', 'if ($y ? $z : $count >= $cap) {'],
  ['assign', 'if ($a = $count >= $cap) {'],
  ['not', 'if (!($count >= $cap)) {'],
  ['or_true', 'if (($count >= $cap) || true) {'],
  ['true_or', 'if (true || ($count >= $cap)) {'],
  ['false_and', 'if (false && ($count >= $cap)) {'],
  /* ★0366 TQ(D-T2-1) — qa-T 독립 탐침 열(raw-tool-mut.mjs PROBE · 이름은 그 탐침의 것). */
  ['eq_false', 'if ($count >= $cap === false) {'],
  ['and_false_after', 'if (($count >= $cap) && false) {'],
  ['or_kw', 'if ($count >= $cap or true) {'],
  ['and_kw', 'if (false and $count >= $cap) {'],
  ['at', 'if (@$count >= $cap) {'],
  ['xor_kw', 'if ($count >= $cap xor true) {'],
  ['neq_true', 'if (($count >= $cap) != true) {'],
  ['double_not', 'if (!!($count >= $cap)) {'],
  ['and_zero_before', 'if (0 && ($count >= $cap)) {'],
  ['nested_paren_not', 'if (!(($count >= $cap))) {'],
];

test('PC16e ★(158) 뮤턴트 대조 — Q1 cap `>` · Q2 바인드 [$code] · Q3off 우변 `$cap - 1` 은 빨강 · 고친 판 초록 · 구간을 못 자르면 던진다 · 몸 자르기가 짐을 진다', (t) => {
  const src = read('api/room.php');
  const at = src.indexOf('function room_resolve(');
  assert.ok(at > 0, 'room_resolve 를 못 찾았다');
  const inResolve = (from, to) => {
    const head = src.slice(0, at);
    const tail = src.slice(at);
    assert.equal(tail.split(from).length - 1, 1, '뮤턴트 표지 「' + from + '」 가 room_resolve 뒤에 정확히 1 회가 아니다(INVALID)');
    return head + tail.replace(from, to);
  };
  const good = resolveCapBind(src);
  const isGreen = (r) => JSON.stringify(r.capCmps) === JSON.stringify(['$count >= $cap']) && JSON.stringify(r.binds) === JSON.stringify(["$room['id']"])
    && r.roomFromCode === 1 && r.countFromQuery === 1;
  const mutants = {
    Q1: inResolve('if ($count >= $cap) {', 'if ($count > $cap) {'),
    Q2: inResolve("[$room['id']])->fetch()['c']", '[$code])->fetch()[\'c\']'),
    Q3off: inResolve('if ($count >= $cap) {', 'if ($count >= $cap - 1) {'),   // ★0366 OF — 우변 꾸밈(off-by-one) · 우변 뒤를 안 보던 자가 초록으로 놓쳤다
    /* ★0366 OF2(D-OF1 · qa-OF) — 앞 판은 우변 뒤 `<` `|` 와 좌변 앞 꾸밈을 못 봤다. 아래 일곱이 그 넓이를 이름으로 잠근다. */
    R_paren: inResolve('if ($count >= $cap) {', 'if ($count >= ($cap - 1)) {'),
    R_nospace: inResolve('if ($count >= $cap) {', 'if ($count >= $cap-1) {'),
    R_shift: inResolve('if ($count >= $cap) {', 'if ($count >= $cap << 1) {'),
    R_bitor: inResolve('if ($count >= $cap) {', 'if ($count >= $cap | 1) {'),
    L_suffix: inResolve('if ($count >= $cap) {', 'if ($cap - 1 <= $count) {'),
    L_prefix: inResolve('if ($count >= $cap) {', 'if (1 + $count >= $cap) {'),
    L_neg: inResolve('if ($count >= $cap) {', 'if (-$count >= $cap) {'),
  };
  const EXPECT_RED = ['Q1', 'Q2', 'Q3off', 'R_paren', 'R_nospace', 'R_shift', 'R_bitor', 'L_suffix', 'L_prefix', 'L_neg'];
  const red = [];
  const verdicts = {};
  for (const [name, m] of Object.entries(mutants)) {
    assert.notEqual(m, src, name + ' 뮤턴트가 안 만들어졌다(NOOP)');
    verdicts[name] = isGreen(resolveCapBind(m)) ? '초록' : '빨강';
    if (verdicts[name] === '빨강') red.push(name);
  }
  // 집계와 이름을 따로 뽑아 어긋나면 INVALID
  const redCount = Object.values(verdicts).filter((v) => v === '빨강').length;
  assert.equal(redCount, red.length, 'INVALID — 집계 ' + redCount + ' ≠ 이름 ' + red.join(','));
  t.diagnostic('room_resolve 몸 ' + good.lines + ' 줄 · cap 비교 ' + good.capCmps.length + '/1 · 비교식 = 꾸밈 없는 두 변수(우변 뒤 산술·이음·인덱스·호출·`< > | & ^ ?` 거부 · 좌변 앞 단항·이항·한 글자 `& |`·`<< >>` 거부 · 못 무는 꼴(프로브한 표본) ' + NOT_BITTEN.length + ' = ' + NOT_BITTEN.map((x) => x[0]).join('·') + ' — 프로브한 표본 ' + NOT_BITTEN_COUNT + ' · 전수 아님 · 논리 감싸기 부류는 열려 있다 · PC16f 가 잠금) · COUNT 바인드 ' + good.binds.length + '/1 · 뮤턴트 ' + Object.keys(mutants).length + ' · 빨강 ' + redCount + ' [' + red.join(',') + ']');
  assert.ok(isGreen(good), '고친 판(HEAD room.php)이 초록이 아니다: ' + JSON.stringify(good));
  assert.equal(Object.keys(mutants).length, EXPECT_RED.length, 'INVALID — 뮤턴트 ' + Object.keys(mutants).length + ' ≠ 기대 이름 ' + EXPECT_RED.length);
  assert.deepEqual(red, EXPECT_RED, '뮤턴트가 빨강이 아니다: ' + JSON.stringify(verdicts));
  // 몸 자르기가 짐을 진다 — 파일 전체를 보면 join 의 같은 꼴이 섞여 Q1 이 숨는다(cap 비교 2 개)
  const wholeQ1 = resolveCapBind(mutants.Q1, { whole: true });
  assert.ok(wholeQ1.capCmps.includes('$count >= $cap') && wholeQ1.capCmps.length === 2, '대조 — 파일 전체 스캔은 join 의 >= 를 같이 본다: ' + JSON.stringify(wholeQ1.capCmps));
  // 구간을 못 자르면 던진다
  assert.throws(() => resolveCapBind(src.replace('function room_resolve(', 'function room_resolvX(')), /room_resolve 이 없다/);
  assert.throws(() => resolveCapBind(src.slice(0, src.lastIndexOf('}'))), /짝 \} 이 없다/);
  assert.throws(() => resolveCapBind(src + '\nfunction room_resolve(): void {}\n'), /두 번/);
  // 괄호 짝은 따옴표 안 괄호를 건너뛴다(양성 대조)
  assert.equal(matchClose("[$a['x]'], ']']", 0), "[$a['x]'], ']']".length - 1);
});

test('PC16f ★0366 TV(qa-VN2 D3)+TQ(D-T2-1) — 비교식 자가 못 무는 꼴 = 프로브한 표본 ' + NOT_BITTEN_COUNT + ' 초록(못 묾) · 전수 아님(논리 감싸기 부류는 열려 있다 · 이 자는 분기를 안 본다) · 막히는 대조 둘은 빨강 · 목록 = 진단 문장', (t) => {
  const src = read('api/room.php');
  const at = src.indexOf('function room_resolve(');
  const FROM = 'if ($count >= $cap) {';
  const tail = src.slice(at);
  assert.equal(tail.split(FROM).length - 1, 1, '표지 「' + FROM + '」 가 room_resolve 뒤에 정확히 1 회가 아니다(INVALID)');
  const swap = (to) => src.slice(0, at) + tail.replace(FROM, () => to);
  const bites = (to) => JSON.stringify(resolveCapBind(swap(to)).capCmps) !== JSON.stringify(['$count >= $cap']);   // true = 자가 안다(빨강)
  assert.equal(NOT_BITTEN.length, NOT_BITTEN_COUNT, '목록 개수 ' + NOT_BITTEN.length + ' ≠ ' + NOT_BITTEN_COUNT + ' (주석 · 진단 문장의 「프로브한 표본」 개수와 어긋남 — NOT_BITTEN_COUNT 와 목록을 같이 고쳐라)');
  assert.equal(new Set(NOT_BITTEN.map((x) => x[0])).size, NOT_BITTEN.length, '이름 중복');
  const notBitten = NOT_BITTEN.filter(([, to]) => !bites(to)).map((x) => x[0]);
  const bitten = NOT_BITTEN.filter(([, to]) => bites(to)).map((x) => x[0]);
  // 막히는 대조(양성) — 같은 논리 감싸기라도 괄호 없는 이 둘은 자가 문다. 이 대조가 초록이면 자가 느슨해졌거나 프로브가 죽은 것이다.
  const CONTROL_BITTEN = ['if (!$count >= $cap) {', 'if ($count >= $cap || true) {'];
  const controlBitten = CONTROL_BITTEN.filter((to) => bites(to)).length;
  t.diagnostic('못 무는 꼴 ' + notBitten.length + '/' + NOT_BITTEN.length + ' [' + notBitten.join(',') + '] · 이 중 이름 목록 밖 물림 ' + bitten.length + ' · 막히는 대조 ' + controlBitten + '/' + CONTROL_BITTEN.length + ' · 프로브한 표본 ' + NOT_BITTEN_COUNT + ' · 전수 아님(논리 감싸기 부류는 열려 있다) · 자 = cap 비교의 존재만 보고 분기를 정하는지는 안 본다');
  assert.deepEqual(bitten, [], '목록의 꼴이 이제 막힌다(자가 좁아졌다 — 목록·주석·진단을 같이 고쳐라): ' + bitten.join(','));
  assert.equal(notBitten.length, NOT_BITTEN_COUNT);
  assert.equal(controlBitten, CONTROL_BITTEN.length, '막히는 대조가 안 막힌다(프로브 INVALID)');
});

test('PC16b ★L3 주석만 — join 의 「레이트리밋 앞」 거짓 문장 제거 · 꼴 검사 자리 설명 · 자리 옮김 0', () => {
  const raw = read('api/room.php');
  assert.ok(!raw.includes('(레이트리밋 앞). 합류는 day'), "join 의 거짓 주석 「레이트리밋 앞」 이 남았다");
  assert.ok(raw.includes('꼴 검사는 락 안 kind 뒤 = rate_limit · 404/410 뒤다'), 'L3 글이 없다');
  const j = stripPhpComments(raw);
  const join0 = j.slice(j.indexOf('function room_join('), j.indexOf('function room_get('));
  assert.ok(join0.indexOf("rate_limit('room_join'") < join0.indexOf('FOR UPDATE') && join0.indexOf('FOR UPDATE') < join0.indexOf('cal_parse()'),
    'join 순서(rate_limit → 락 → cal_parse)가 바뀌었다 — L3 는 주석만이다');
});

test('PC16c ★목 resolve — 200 {roomId} 하나 · 404 · 400 · 410 · 방 불변(멤버 행 0) · action 모름 문구 무변경', async () => {
  const made = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', day: localToday() });
  const code = (await call('get', { roomId: made.body.roomId })).body.code;
  const room = mock._stores.rooms.get(made.body.roomId);
  const before = JSON.stringify(room);
  const ok = await call('resolve', { code });
  assert.equal(ok.status, 200);
  assert.deepEqual(Object.keys(ok.body), ['roomId']);
  assert.equal(ok.body.roomId, made.body.roomId);
  assert.equal(JSON.stringify(mock._stores.rooms.get(made.body.roomId)), before, 'resolve 가 방을 바꿨다');
  assert.equal(room.members.length, 1, 'resolve 가 멤버 행을 만들었다');
  assert.deepEqual([(await call('resolve', { code: 'ZZZZZZ' })).status, (await call('resolve', { code: 'ZZZZZZ' })).body], [404, { error: 'room_not_found' }]);
  for (const empty of [{}, { code: '' }]) {
    const r = await call('resolve', empty);
    assert.deepEqual([r.status, r.body], [400, { error: 'missing_fields' }]);
  }
  /* 0364 §21 DB5 F2 — 비스칼라 code(객체 · 배열 · null) → 400 missing_fields (room.php input() 이 비스칼라를 null 로 읽는 것과 같다). join 의 옛 차이는 손 0. */
  for (const weird of [{ code: { a: 1 } }, { code: ['123456'] }, { code: null }]) {
    const r = await call('resolve', weird);
    assert.deepEqual([r.status, r.body], [400, { error: 'missing_fields' }], '비스칼라 code ' + JSON.stringify(weird));
  }
  room.expiresAt = Date.now() - 1000;
  const ex = await call('resolve', { code });
  assert.deepEqual([ex.status, ex.body], [410, { error: 'room_expired' }]);
  const unk = await call('zzz', {});
  assert.deepEqual([unk.status, unk.body.message], [400, 'action 은 create|join|get|update']);
});

test('PC16d ★목 resolve 409 — 가득 찬 방(pair 2/2 · party 12/12) 몸 = 같은 방 join 409 몸 바이트 · 덜 찬 방 200 · 쓰기 0 · 이미 든 사람은 resolve 409 → join 200 같은 memberId (0364 §21 DB5)', async () => {
  const codeOf = async (roomId) => (await call('get', { roomId })).body.code;
  const snap = (roomId) => JSON.stringify(mock._stores.rooms.get(roomId));
  // pair 1/2 → 200 {roomId}
  const p = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: '호스트', day: localToday() });
  const pCode = await codeOf(p.body.roomId);
  const half = await call('resolve', { code: pCode });
  assert.deepEqual([half.status, half.body], [200, { roomId: p.body.roomId }], '1/2 방은 200 이어야');
  // pair 2/2
  const g = await call('join', { roomId: p.body.roomId, birth: '1992-02-02', nickname: '손님' });
  assert.equal(g.status, 200);
  const before = snap(p.body.roomId);
  const r409 = await call('resolve', { code: pCode });
  const j409 = await call('join', { roomId: p.body.roomId, birth: '1999-09-09', nickname: '셋째' });
  assert.equal(r409.status, 409);
  assert.equal(JSON.stringify(r409.body), JSON.stringify(j409.body), '★resolve 409 몸이 join 409 몸과 바이트가 다르다');
  assert.equal(JSON.stringify(r409.body), JSON.stringify({ error: 'room_full', message: '방 인원 상한(2) 초과' }));
  assert.equal(snap(p.body.roomId), before, 'resolve 409 가 방을 바꿨다(쓰기 0)');
  // 이미 든 사람: resolve 409 → join 200 같은 memberId
  const again = await call('join', { code: pCode, birth: '1992-02-02', nickname: '손님' });
  assert.deepEqual([again.status, again.body.memberId], [200, g.body.memberId], '★이미 든 사람의 join 이 같은 memberId 200 이 아니다');
  // party 12/12
  const t = await call('create', { kind: 'party', birth: '1990-11-03', nickname: '파티호스트' });
  const tCode = await codeOf(t.body.roomId);
  for (let i = 0; i < 11; i += 1) assert.equal((await call('join', { roomId: t.body.roomId, birth: '19' + String(80 + i) + '-01-01', nickname: 'g' + i })).status, 200);
  const tr = await call('resolve', { code: tCode });
  const tj = await call('join', { roomId: t.body.roomId, birth: '1999-09-09', nickname: 'x' });
  assert.equal(tr.status, 409);
  assert.equal(JSON.stringify(tr.body), JSON.stringify(tj.body), '★party resolve 409 몸이 join 409 몸과 다르다');
  assert.equal(tr.body.message, '방 인원 상한(12) 초과');
  // 410 이 409 앞(만료 + 가득)
  mock._stores.rooms.get(p.body.roomId).expiresAt = Date.now() - 1000;
  const ex = await call('resolve', { code: pCode });
  assert.deepEqual([ex.status, ex.body], [410, { error: 'room_expired' }], '410 이 409 앞이어야');
});

/** 하네스 사본을 임시 폴더에 쓰고 import 한다(뮤턴트용). mock-api 경로만 절대 URL 로 바꾼다. */
async function loadHarnessCopy(src) {
  const dir = mkdtempSync(join(tmpdir(), 'lumi-db4-mutant-'));
  const f = join(dir, 'harness-copy.mjs');
  writeFileSync(f, src.replace("from './mock-api.mjs'", "from '" + pathToFileURL(join(ROOT, 'tools', 'mock-api.mjs')).href + "'"));
  try {
    return { mod: await import(pathToFileURL(f).href), dir };
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    throw e;
  }
}

test('PC17 ★L1 E5 합성 묶음(한 검사 4 판 INVALID + 1 판 빠짐) → 불합격(ⓑ 행동) · ⓑ 만 지운 뮤턴트는 합격으로 샌다', async () => {
  const h = await import('./room-pair-cols-harness.mjs');
  const N = h.BUNDLE_N;
  const full = (over = {}) => ({ results: ['A1', 'B2', 'X9'].map((n) => ({ name: n, status: over[n] || 'PASS', invalidReads: 1 })), fatal: null });
  const e5 = Array.from({ length: N }, (_, i) => {
    if (i === N - 1) return { results: ['A1', 'B2'].map((n) => ({ name: n, status: 'PASS', invalidReads: 1 })), fatal: null }; // 마지막 판에서 X9 빠짐
    return full({ X9: 'INVALID' });
  });
  const j = h.judgeBundle(e5);
  assert.equal(j.verdict, '불합격', 'E5 가 불합격이 아니다: ' + j.line);
  assert.deepEqual(j.noPass, ['X9']);
  assert.deepEqual(j.allInvalid, [], 'E5 는 「전 판 INVALID」 가 아니다(4 판) — 판정 불가 갈래가 덮으면 ⓑ 가 안 산다');
  assert.match(j.line, /PASS 0 판인 검사: X9/);
  // 뮤턴트: ⓑ(noPass) 갈래만 지운 사본 → E5 가 합격으로 샌다(= 이 시험이 ⓑ 를 행동으로 문다)
  const src = read('tools/room-pair-cols-harness.mjs');
  const mutant = src.replace(/ *else if \(noPass\.length\) \{[^\n]*\n/, '');
  assert.notEqual(mutant, src, '뮤턴트가 안 만들어졌다(NOOP)');
  const { mod, dir } = await loadHarnessCopy(mutant);
  try {
    assert.equal(mod.judgeBundle(e5).verdict, '합격', 'ⓑ 없는 사본이 E5 를 안 놓친다 — 이 시험이 ⓑ 를 못 문다');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PC18 ★L2 판 폴더 옛 results.json — prepPanDir 가 지운다 · 자식이 안 쓰면 loadPan = null · 지우기 뺀 뮤턴트는 지난 결과를 빌린다', async () => {
  const h = await import('./room-pair-cols-harness.mjs');
  const old = { head: 'old0000', fatal: null, results: [{ name: 'A1', status: 'PASS', invalidReads: 0 }] };
  const plant = () => {
    const d = mkdtempSync(join(tmpdir(), 'lumi-db4-pan-'));
    writeFileSync(join(d, 'results.json'), JSON.stringify(old));
    return d;
  };
  const d1 = plant();
  try {
    assert.equal(h.loadPan(d1).head, 'old0000', '양성 대조 — 심은 옛 파일이 읽히지 않는다');
    h.prepPanDir(d1);
    assert.ok(!existsSync(join(d1, 'results.json')), 'prepPanDir 가 옛 results.json 을 안 지웠다');
    assert.equal(h.loadPan(d1), null, '자식이 안 썼는데 옛 결과가 읽힌다');
    h.prepPanDir(d1); // 파일이 없어도 던지지 않는다
  } finally {
    rmSync(d1, { recursive: true, force: true });
  }
  // runBundle 이 판 시작 전(자식 spawn 앞)에 prepPanDir 를 부르고 loadPan 으로 읽는다
  const src = read('tools/room-pair-cols-harness.mjs');
  const rb = src.slice(src.indexOf('async function runBundle('));
  assert.ok(rb.indexOf('prepPanDir(dir)') > 0 && rb.indexOf('prepPanDir(dir)') < rb.indexOf('spawnSync(process.execPath'), 'runBundle 이 자식 spawn 앞에서 prepPanDir 를 안 부른다');
  assert.ok(rb.indexOf('loadPan(dir)') > rb.indexOf('spawnSync(process.execPath'), 'runBundle 이 loadPan 으로 읽지 않는다');
  assert.match(rb, /data \? \{ results: data\.results, fatal: data\.fatal \} : \{ results: \[\], fatal: 'results\.json 없음/, '결과 없음 판이 결과 0 FATAL 이 아니다');
  // 뮤턴트: prepPanDir 의 지우기를 뺀 사본 + 옛 파일 심기 → 지난 결과가 읽힌다
  const mutant = src.replace(/(export function prepPanDir\(dir\) \{\n)[^\n]*\n/, '$1');
  assert.notEqual(mutant, src, '뮤턴트가 안 만들어졌다(NOOP)');
  const { mod, dir } = await loadHarnessCopy(mutant);
  const d2 = plant();
  try {
    mod.prepPanDir(d2);
    assert.equal((mod.loadPan(d2) || {}).head, 'old0000', '지우기 없는 사본이 지난 결과를 안 빌린다 — 이 시험이 L2 를 못 문다');
  } finally {
    rmSync(d2, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PC19 ★하네스 resolve 검사 13 줄 등재(R7 반대 방향 R7r · 가득 찬 방 R10 포함) + 레이트 통 분리 서버(RL) 설정 — 정적(실행 근거는 수동 하네스 원자료)', () => {
  const h = read('tools/room-pair-cols-harness.mjs');
  for (const id of ['R1 ', 'R1p ', 'R2 ', 'R3 ', 'R4 ', 'R5 ', 'R5c ', 'R6 ', 'R7 ', 'R7r ', 'R8 ', 'R9 ', 'R10 ']) {
    assert.ok(h.includes("check('" + id), '하네스에 ' + id.trim() + ' 검사가 없다');
  }
  assert.match(h, /check\('R9 기존 오류 응답 8 = PARENT\('/, 'F4 R9 이름이 「기존 오류 응답 8 = PARENT」 가 아니다(성공 응답을 본다고 말하는 이름)');
  assert.match(h, /process\.env\.LUMI_HARNESS_PARENT \|\| '7522425'/, 'F4 PARENT 기본값이 7522425 가 아니다(바꾸면 측정기 교체)');
  assert.match(h, /'room_join' => \['limit' => 5/, 'RL 서버의 room_join 한도 5 가 없다(통 분리를 못 본다)');
  assert.match(h, /trusted_proxies/, 'RL 서버가 XFF 버킷을 못 가른다');
});

/* ── 0366 DBM (141) — 읽기 측정기(한 연결 · 결과 파일 · 분모) ─────────────────────────────── */
test('PC20 ★측정기 결과 파일 → 값 · 불능 이름(빈 내용 · JSON 아님 · 번호 · 연결 · 질의 오류 · 꼴) · 분모 검사 · 빈 결과를 ok 로 읽는 뮤턴트는 빨강', async () => {
  const h = await import('./room-pair-cols-harness.mjs');
  const ok = (rows, n = 3) => JSON.stringify({ n, conn: '12', ok: true, rows, rowCount: rows.length });
  // 값 — mysql --batch 꼴(칸 \t · 행 \n · NULL → 'NULL') · 진짜 0 행은 ok · out ''
  assert.deepEqual(h.parseReadResult(ok([['2']]), 3), { ok: true, conn: '12', rowCount: 1, out: '2' });
  assert.equal(h.parseReadResult(ok([['a', null], ['b', 'c']]), 3).out, 'a\tNULL\nb\tc');
  assert.deepEqual(h.parseReadResult(ok([]), 3), { ok: true, conn: '12', rowCount: 0, out: '' });
  // 불능 — 전부 이름으로
  const bad = [
    ['', /빈 내용/], ['{', /JSON 아님/], [ok([['1']], 4), /번호 어긋남/],
    [JSON.stringify({ n: 3, conn: '', ok: true, rows: [], rowCount: 0 }), /연결 id 없음/],
    [JSON.stringify({ n: 3, conn: '12', ok: false, error: 'PDOException: x' }), /질의 오류 PDOException/],
    [JSON.stringify({ n: 3, conn: '12', ok: true, rows: [['1']], rowCount: 2 }), /행 꼴 밖/],
    [JSON.stringify({ n: 3, conn: '12', ok: true, rows: [[1]], rowCount: 1 }), /행 값 꼴 밖/],
  ];
  for (const [text, why] of bad) {
    const r = h.parseReadResult(text, 3);
    assert.equal(r.ok, false, '불능이 ok 로 샜다: ' + text);
    assert.match(r.why, why);
  }
  // 분모 — 시도 0 · 셈 어긋남 · 없음 · 연결 없음 = 판 FATAL 사유 / 맞으면 null
  assert.equal(h.readsProblem({ attempts: 82, ok: 82, invalid: 0, conn: '12' }), null);
  assert.equal(h.readsProblem({ attempts: 63, ok: 0, invalid: 63, conn: '12' }), null, '불능만 있는 판도 분모는 맞다(INVALID 는 판정이 센다)');
  assert.match(h.readsProblem(undefined), /분모 없음/);
  assert.match(h.readsProblem({ attempts: 0, ok: 0, invalid: 0, conn: '12' }), /시도 0/);
  assert.match(h.readsProblem({ attempts: 5, ok: 3, invalid: 1, conn: '12' }), /셈 어긋남/);
  assert.match(h.readsProblem({ attempts: 5, ok: 5, invalid: 0, conn: null }), /연결 id 없음/);
  // 하네스 배선 — 측정기 기동 · 묶음이 분모로 판을 거른다 · 읽기 원자료 파일
  const src = read('tools/room-pair-cols-harness.mjs');
  assert.match(src, /startReader\(\); \/\/ 0366 DBM/, 'main 이 측정기를 안 띄운다');
  assert.match(src, /const readsBad = data && readsProblem\(rd\);/, '묶음이 판 분모를 안 본다');
  assert.match(src, /harness-reads\.jsonl/, '읽기 원자료 파일이 없다');
  // 측정기 php — SELECT 만 · prepared(prepare → execute) · 한 연결(new PDO 1 회)
  const php = read('tools/room-pair-cols-reader.php');
  assert.equal((php.match(/new PDO\(/g) || []).length, 1, '측정기가 연결을 하나만 만들지 않는다');
  assert.match(php, /preg_match\('\/\^\\s\*SELECT\\b\/i'/, '측정기가 SELECT 만 받지 않는다');
  assert.match(php, /\$st = \$pdo->prepare\(\$req\['sql'\]\);\s*\$st->execute\(array_values\(\$params\)\);/, '측정기가 prepared 로 안 돈다');
  assert.ok(!/->exec\(|->query\(\$req/.test(php), '측정기가 요청 글을 exec/query 로 바로 돈다');
  // 뮤턴트 — 빈 내용을 「0 행 ok」 로 읽는 사본은 '' 를 ok 로 샌다(= 위 단언이 그 길을 문다)
  const from = "if (typeof text !== 'string' || text === '') return { ok: false, why: '결과 파일 빈 내용' };";
  assert.equal(src.split(from).length - 1, 1, '뮤턴트 표지가 정확히 1 회가 아니다(INVALID)');
  const mutant = src.replace(from, "if (text === '') return { ok: true, conn: '12', rowCount: 0, out: '' };");
  const { mod, dir } = await loadHarnessCopy(mutant);
  try {
    assert.equal(mod.parseReadResult('', 3).ok, true, '뮤턴트가 빈 내용을 ok 로 안 샌다 — 이 시험이 그 길을 못 문다');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

/* ══ 12-S — 「골랐다」 한 비트(members.picked · room.php pick · get 의 picked) 서버 정적 잠금 RP1~RP6 ══
 * 설계 정본 `_workspace/0413/R3v2-design.md` §6-2 · 판정 `0417` §6 행 12-S.
 *
 * ⚠️이 묶음이 보는 것 / 안 보는 것(상위 조항): 본다 = migrate.sql · schema.sql · room.php **소스 글자**(+ 목 get 키와의 대조).
 *   ⛔안 본다 = PHP 실행 · DB · 실서버 · Cafe24 접근 로그 — 초록을 「서버가 맞게 돈다」로 읽지 마라(실행 실측 = 수동 하네스
 *   `tools/room-pair-cols-harness.mjs` — 이 회차는 DB 접속 금지라 `pick` 검사를 하네스에 못 넣고 못 돌렸다 · 「칸 있고 액션 없는 서버」
 *   꼴도 못 만든다). 정규식이라 같은 글자를 주석 아닌 곳에 심어 속일 수 있다(주석은 걷고 본다).
 */
const PICK_COL_LINE = 'ALTER TABLE members ADD COLUMN IF NOT EXISTS picked TINYINT(1) NOT NULL DEFAULT 0';
const PICK_WRITE_SQL = 'UPDATE members SET picked = 1 WHERE id = ? AND room_id = ?';
/** `function <name>(` 부터 다음 최상위 function 앞까지(주석 걷은 소스에서). 못 찾으면 던진다. */
const fnSlice = (src, name) => {
  const i = src.indexOf('function ' + name + '(');
  assert.ok(i > 0, name + ' 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const j = src.indexOf('\nfunction ', i + 10);
  return src.slice(i, j < 0 ? undefined : j);
};

test('RP1 migrate.sql — picked 칸 한 문장(정확히) · members 에 시각 칸 · ON UPDATE · picked_at 추가 0', () => {
  const st = statements(read('sql/migrate.sql'));
  const hit = st.filter((s) => s.toUpperCase() === PICK_COL_LINE.toUpperCase());
  assert.equal(hit.length, 1, 'migrate.sql 에 picked 문장이 ' + hit.length + '개');
  assert.equal((stripSqlComments(read('sql/migrate.sql')).match(/\bpicked\b/gi) || []).length, 1, 'picked 가 그 한 문장 밖에도 나온다');
  for (const s of st.filter((x) => /^ALTER TABLE members\b/i.test(x))) {
    assert.ok(!/\b(DATETIME|TIMESTAMP|DATE|TIME)\b|ON UPDATE|picked_at/i.test(s), 'members 에 시각성 칸/ON UPDATE: ' + s);
  }
  assert.ok(!/picked_at/i.test(read('sql/migrate.sql') + read('sql/schema.sql')), 'picked_at 이 어딘가에 있다');
});

test('RP2 schema.sql — CREATE members 에 같은 칸 · 같은 타입 · 시각 칸 추가 0(created_at 하나뿐)', () => {
  const body = createBody(read('sql/schema.sql'), 'members');
  assert.match(body, /(^|, )picked TINYINT\(1\) NOT NULL DEFAULT 0(,|$)/i, 'schema.sql members 에 picked TINYINT(1) NOT NULL DEFAULT 0 없음');
  assert.equal((body.match(/\b(DATETIME|TIMESTAMP)\b/gi) || []).length, 1, 'members 의 시각 칸이 created_at 하나가 아니다');
  assert.ok(!/ON UPDATE/i.test(body), 'members 에 ON UPDATE');
});

test('RP3 get 키 — room.php 소스 get 이 picked 를 낸다 · 목(기본 켜짐)과 같다 · 옛 서버 흉내(NO_PICK)는 picked 만 뺀 것', async () => {
  const php = phpGetKeys();
  assert.ok(php.member.has('picked') && !php.top.has('picked'), 'room.php get 멤버 키에 picked 가 없다: ' + sortedKeys(php.member));
  const mk = () => call('create', { kind: 'pair', birth: '1990-11-03', nickname: '예나', hour: 7, cal: null, day: localToday() });
  const made = await mk();
  const got = await call('get', { roomId: made.body.roomId });
  assert.equal(sortedKeys(Object.keys(got.body.members[0])), sortedKeys(php.member), '기본 켜짐 목 ↔ room.php 멤버 키');
  process.env.LUMI_MOCK_NO_PICK = '1';
  try {
    const m2 = await mk();
    const g2 = await call('get', { roomId: m2.body.roomId });
    const mem = new Set(php.member); mem.delete('picked');
    assert.equal(sortedKeys(Object.keys(g2.body.members[0])), sortedKeys(mem), 'NO_PICK 목 ↔ room.php(picked 뺀) 멤버 키');
    assert.equal(sortedKeys(Object.keys(g2.body)), sortedKeys(php.top), 'NO_PICK 최상위 키는 그대로');
    const p = await call('pick', { roomId: m2.body.roomId, memberId: m2.body.memberId });
    assert.deepEqual([p.status, p.body.error], [400, 'unknown_action']);
  } finally { delete process.env.LUMI_MOCK_NO_PICK; }
});

test('RP4 room_pick — rate_limit 0 · error_log 에 id 0 · SET picked = 1 리터럴 하나 · 파일 전체 picked 쓰기 SQL 하나 · 쿼리/폼 읽기 0', () => {
  const src = stripPhpComments(read('api/room.php'));
  const fn = fnSlice(src, 'room_pick');
  assert.ok(!/rate_limit\(/.test(fn), 'room_pick 이 rate_limit 을 부른다(통이 IP · 시간 창을 DB 에 남긴다)');
  for (const m of fn.matchAll(/error_log\([^;]*;/g)) assert.ok(!/\$(memberId|roomId|body|room|me)\b|\bmemberId\b|\broomId\b/.test(m[0]), 'error_log 에 id: ' + m[0]);
  assert.equal((fn.match(/UPDATE members SET picked = 1 WHERE id = \? AND room_id = \?/g) || []).length, 1, 'SET picked = 1 리터럴 문장이 정확히 하나가 아니다');
  const sqlWrites = [...src.matchAll(/'((?:UPDATE|INSERT|REPLACE)[^']*)'/g)].map((m) => m[1]).filter((s) => /\bpicked\b/.test(s));
  assert.deepEqual(sqlWrites, [PICK_WRITE_SQL], 'picked 를 쓰는 SQL: ' + JSON.stringify(sqlWrites));
  assert.ok(!/picked\s*=\s*\?/.test(src), 'picked 를 바인딩으로 쓴다(값을 요청이 정한다)');
  assert.ok(!/\$_(GET|POST|REQUEST)\b|\binput\(|raw_input\(|input_bool\(/.test(fn), 'room_pick 이 쿼리/폼/폴백 읽기를 쓴다(몸 전용이어야)');
  // ⚠️stripPhpComments 가 `php://input` 의 `//` 부터를 줄 주석으로 걷는다(기존 한계) — 그래서 `php:` 앞까지만 본다.
  assert.match(fn, /file_get_contents\('php:/, 'room_pick 이 몸(php://input)을 안 읽는다');
  assert.match(read('api/room.php'), /function room_pick\(\): void\s*\{\s*\$raw = file_get_contents\('php:\/\/input'\);/, 'room_pick 첫 줄이 몸 읽기가 아니다');
});

test('RP5 room_pick — 파티 방 not_pair · 만료 비교는 SQL 안 · strtotime 0 · 오류 문자열 순서 · 칸 없음 = unknown_action · 라우터', () => {
  const src = stripPhpComments(read('api/room.php'));
  const fn = fnSlice(src, 'room_pick');
  assert.match(fn, /'error' => 'not_pair'\], 400/, 'not_pair 400 이 없다');
  assert.match(fn, /expires_at < NOW\(\)/, '만료 비교가 SQL 안이 아니다');
  assert.ok(!/strtotime/.test(fn), 'strtotime 으로 만료를 비교한다(시간대 사고 0126)');
  const order = ['missing_fields', 'room_not_found', 'room_expired', 'not_pair'].map((k) => fn.indexOf("'" + k + "'"));
  assert.ok(order.every((x) => x > 0) && order.slice(1).every((x, i) => x > order[i]), '오류 순서(missing_fields → 404 → 410 → not_pair): ' + order);
  assert.match(fn, /unknown_action/, '칸 없는 DB 가 unknown_action 으로 안 떨어진다');
  assert.match(fn, /is_missing_column\(\$e\)/, '칸 없음 판정이 is_missing_column 이 아니다');
  assert.match(src, /case 'pick':\s*room_pick\(\);/, '라우터에 pick 이 없다');
});

test('RP6 room_get — picked 싣기는 두 사람 방 ∧ 칸 셋 있음 조건 안 · 칸 없음 폴백이 is_missing_column 을 부른다', () => {
  const fn = fnSlice(stripPhpComments(read('api/room.php')), 'room_get');
  assert.match(fn, /\$hasPairCols = \$isPair && \$hasDay && \$hasMemberCols;/, 'hasPairCols 정의가 바뀌었다');
  assert.match(fn, /\$withPicked = \$hasPairCols && \$hasPicked;/, 'picked 싣기 조건이 hasPairCols 에 안 걸린다');
  assert.match(fn, /if \(\$withPicked\) \{\s*\$e\['picked'\] = \(bool\) \$m\['picked'\];\s*\}/, 'picked 가 조건 안에서 (bool) 로 실리지 않는다');
  assert.equal((fn.match(/\$e\['picked'\]/g) || []).length, 1, 'picked 싣는 자리가 하나가 아니다');
  const catches = [...fn.matchAll(/catch \(PDOException \$e\) \{/g)];
  assert.ok(catches.length >= 3, 'picked 칸 없음 폴백 catch 가 없다(' + catches.length + ')');
  for (const m of catches) assert.match(fn.slice(m.index, m.index + 400), /is_missing_column\(\$e\)/, '거르지 않는 catch');
  assert.match(fn, /SELECT id, nickname, birth, hour, cal, picked FROM members/, 'picked 를 읽는 질의가 없다');
});

test('PC-NICK nickname is cut to 40 code points on create and join, in room.php and the mock', async () => {
  const cut = /if \(\$nickname !== null\) \$nickname = mb_substr\(\$nickname, 0, 40, 'UTF-8'\);/g;
  assert.equal((read('api/room.php').match(cut) || []).length, 2);
  const long = '🌙'.repeat(45), want = '🌙'.repeat(40);
  const made = await call('create', { birth: '1995-01-01', nickname: long });
  await call('join', { roomId: made.body.roomId, birth: '1996-02-02', nickname: long });
  await call('join', { roomId: made.body.roomId, birth: '1996-02-02', nickname: long });
  const got = await call('get', { roomId: made.body.roomId });
  assert.deepEqual(got.body.members.map((m) => m.nickname), [want, want]);
});
