/**
 * ★★**게스트가 스스로 따라온다 — 앞뒤 호환 잠금 둘**(2026-08-27 · 지시 `0104` 조건 1ⓒ).
 *
 * 발주가 못 박았다: ★**필드가 없어도 옛 동작 그대로, 있으면 추종.**
 *   ① 응답에 `openedAt` 이 **없을 때** — 지금과 같이 동작한다(게스트가 직접 연다)
 *   ② **있을 때** — 게스트가 따라온다
 * 실서버에 마이그레이션이 안 갔을 때도 **안 깨져야** 하므로 **둘 다** 든다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — 판정 자체(`shouldFollowOpen`)를 **정의대로 다시 계산해** 비교한다 ·
 *     `web/join.js` 가 그 판정을 실제로 쓰는가(소스 모양) · 호스트가 신호를 **얹는가** ·
 *     목 백엔드가 `update` 로 받아 `get` 으로 돌려주는가(**실제 호출**).
 *   · ⛔**안 본다** — **실브라우저 렌더**와 **실서버(`api/room.php`)**.
 *     ⇒ 「게스트가 1.4초 만에 따라왔다」의 근거는 이 파일이 아니라 `tools/round-walk.mjs` 실행이고,
 *        그 수는 **목 백엔드**에서 났다. ★**초록을 「실서버에서도 된다」로 오독하지 마라.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { Readable } from 'node:stream';
import { handleMockApi, _stores } from '../tools/mock-api.mjs';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const JOIN = readFileSync(pjoin(ROOT, 'web/join.js'), 'utf8');
const APP = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');

/**
 * ★**구현을 베끼지 않는다** — 정의를 다시 적는다.
 * 「아직 안 열었고 · 방이 열렸다고 말했고 · 사람이 충분하면」 따라온다.
 */
const shouldFollowOpen = (boardOpen, room, min) =>
  !boardOpen && !!(room && room.openedAt) && (room && room.members ? room.members.length : 0) >= min;

const room = (n, openedAt) => ({ members: Array.from({ length: n }, (_, i) => ({ id: `m${i}` })), openedAt });

test('GF1 ① 필드가 **없으면** 옛 동작 그대로 — 스스로 안 연다', () => {
  for (const r of [room(5, undefined), room(5, null), room(5, 0), room(12, undefined)]) {
    assert.equal(shouldFollowOpen(false, r, 3), false,
      '★`openedAt` 없이 열면 **마이그레이션 안 간 실서버에서 제멋대로 열린다**');
  }
});

test('GF2 ② 필드가 **있으면** 따라온다 — 단 사람이 충분할 때만', () => {
  assert.equal(shouldFollowOpen(false, room(5, 1756000000000), 3), true);
  assert.equal(shouldFollowOpen(false, room(2, 1756000000000), 3), false,
    '★인원 하한을 무시하면 호스트와 **다른 판**을 연다');
  assert.equal(shouldFollowOpen(true, room(5, 1756000000000), 3), false,
    '이미 연 판을 다시 열면 안 된다(중복 개시)');
});

test('GF3 게스트 폴링이 그 판정을 **실제로 쓴다**(소스 모양)', () => {
  const i = JOIN.indexOf('_guestPoll = startPolling');
  assert.ok(i > 0, '게스트 폴링을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const seg = JOIN.slice(i, JOIN.indexOf('async function openBoard', i));
  assert.ok(seg.length > 200, '구간이 비었다 — 빈 구간은 무엇이든 통과시킨다');
  assert.match(seg, /room\.openedAt/, '★폴링이 개시 신호를 안 본다 — 게스트는 영영 직접 눌러야 한다');
  assert.match(seg, /openBoard\(\)/, '신호를 보고도 안 연다');
  assert.match(seg, /MIN_BOARD_MEMBERS/, '인원 하한 없이 연다');
});

test('GF4 호스트가 개시를 **얹는다** — 그리고 새 요청을 만들지 않는다', () => {
  const i = APP.indexOf('const openBoard = async () => {');
  assert.ok(i > 0, '호스트 openBoard 를 못 찾았다');
  const seg = APP.slice(i, i + 3000); // 12/23: openBoard 에 내려받기 로딩·시간 제한이 더해져 창을 넓혔다
  assert.match(seg, /setRoomFlags\(\{[^}]*opened: true/, '★호스트가 개시를 안 남긴다');
  /* ★**요청 수**가 늘지 않았나 — 이미 부르던 호출에 얹었는지 본다.
   *   (늘었다면 폴링 판에서 요청이 배로 는다 — 그건 계약 변경이다.) */
  const calls = (seg.match(/setRoomFlags\(/g) || []).length;
  assert.equal(calls, 1, `개시 경로의 \`setRoomFlags\` 호출이 ${calls} — 새 요청을 만들었다`);
});

test('GF5 목 백엔드가 받고 돌려준다 — 그리고 **다시 눌러도 시각이 안 바뀐다**', async (t) => {
  process.env.LUMI_MOCK_DETERMINISTIC = '1';
  const call = async (action, body) => {
    let payload = null;
    const res = { writeHead() { return res; }, setHeader() {}, end(s) { payload = JSON.parse(s || '{}'); } };
    /* ★목은 본문을 **async 이터레이션**으로 읽는다 — 가짜 `on()` 객체는 안 통한다
     *   (`req is not async iterable`). 진짜 스트림을 준다. */
    const req = Readable.from([Buffer.from(JSON.stringify(body))]);
    req.method = 'POST';
    await handleMockApi(req, res, new URL(`http://x/api/room.php?action=${action}`));
    return payload;
  };
  const made = await call('create', { kind: 'party', birth: '1990-11-03', nickname: '예나' });
  assert.ok(made && made.roomId, `방을 못 만들었다: ${JSON.stringify(made)}`);
  const before = await call('get', { roomId: made.roomId });
  assert.equal(before.openedAt, null, '★안 열었는데 열린 것으로 나온다');

  const up = await call('update', { roomId: made.roomId, closeFriends: false, opened: true });
  assert.ok(typeof up.openedAt === 'number', `개시가 안 남았다: ${JSON.stringify(up)}`);
  const after = await call('get', { roomId: made.roomId });
  assert.equal(after.openedAt, up.openedAt, '`get` 이 개시 시각을 안 돌려준다');

  const again = await call('update', { roomId: made.roomId, closeFriends: true, opened: true });
  assert.equal(again.openedAt, up.openedAt,
    '★다시 열면 시각이 바뀐다 — 첫 개시가 정본이어야 게스트가 같은 판을 연다');

  // `opened` 를 **안 보내면** 아무 일도 없어야 한다(옛 클라이언트 호환).
  const other = await call('create', { kind: 'party', birth: '1988-02-17', nickname: '지훈' });
  await call('update', { roomId: other.roomId, closeFriends: true });
  const untouched = await call('get', { roomId: other.roomId });
  assert.equal(untouched.openedAt, null, '★`opened` 를 안 보냈는데 열렸다 — 옛 클라이언트가 판을 연다');
  t.diagnostic(`목 방 2개 · 개시 시각 ${up.openedAt}`);
  _stores.rooms.delete(made.roomId); _stores.rooms.delete(other.roomId);
});

/* ★★**빚을 갚았다 — 단언을 뒤집는다**(2026-08-27 · 지시 `0106` 조건 1).
 *   `0105` 는 「아직 서버에 없다」를 잠가 뒀다. 감독이 `ROUND_ALLOW` 로 문을 열었고 들어갔다.
 *   ⇒ 이제 잠글 것은 **들어갔다는 사실**과 ★**들어간 방식**이다 — 앞뒤 호환이 그 방식의 전부다. */
test('GF6 서버 코드에 들어갔다 — 그리고 **컬럼 없는 DB 를 견디는 모양**으로 들어갔다', () => {
  const php = readFileSync(pjoin(ROOT, 'api/room.php'), 'utf8');
  assert.match(php, /opened_at/, '★`api/room.php` 에서 개시 필드가 사라졌다');
  assert.match(php, /'openedAt'\s*=>/, '`get`·`update` 응답에 `openedAt` 이 없다');
  assert.match(php, /COALESCE\(opened_at, NOW\(\)\)/,
    '★첫 개시가 정본이어야 한다 — 덮어쓰면 게스트가 다른 판을 연다');
  /* ★★**앞뒤 호환이 이 파일의 목숨이다.** `q()` 는 PDO 예외를 **500 으로 바꿔 끝낸다** —
   *   마이그레이션 안 간 서버에서 그대로 던지면 **폴링이 통째로 죽는다**(이 리포에 전례가 있다:
   *   `rooms.kind` 미반영 → 방 만들기 전면 실패). 그래서 개시 필드는 `q()` 를 안 쓰고
   *   PDO 로 직접 쳐서 **예외를 여기서 받는다**. 그 구조가 사라지면 여기가 운다. */
  const seg = php.slice(php.indexOf('function room_get'), php.indexOf('function room_update'));
  assert.match(seg, /catch \(PDOException/, '★`get` 이 컬럼 결측을 안 받는다 — 옛 서버에서 500 이 난다');
  assert.ok(!/q\(\s*["'][^"']*opened_at/.test(php),
    '★`opened_at` 을 `q()` 로 던지면 컬럼 없는 서버에서 500 이다(예외가 아니라 종료다)');
});

/* ★**남은 빚은 「코드」가 아니라 「실서버 DB」다** — 그 구별을 테스트가 들고 있는다.
 *   ⚠️`sql/migrate-opened_at.sql` 은 **배포 경로에 안 엮여 있다**(`migrate.sql`·`apply-migrations.sh`
 *   는 이번 회차에 열린 표 밖이라 안 건드렸다). 사람이 직접 돌려야 한다 — 그게 Kenny 자리다. */
test('GF7 빚: 마이그레이션이 배포 경로에 안 엮였다(사람이 돌린다)', () => {
  const mig = readFileSync(pjoin(ROOT, 'sql/migrate-opened_at.sql'), 'utf8');
  assert.match(mig, /ADD COLUMN IF NOT EXISTS opened_at/, '멱등 컬럼 추가가 아니다');
  assert.match(mig, /DEFAULT NULL/, '★nullable·기본값 없음이라야 옛 행이 안 다친다');
  const runner = readFileSync(pjoin(ROOT, 'sql/apply-migrations.sh'), 'utf8');
  assert.ok(!/opened_at/.test(runner),
    '★배포 러너에 엮였다 — 그러면 이 빚은 갚힌 것이니 이 단언을 「엮였다」로 뒤집어라(0107 §F)');
});
