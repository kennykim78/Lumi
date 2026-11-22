/**
 * ★두 사람 방 「카드를 골랐다」 여부 1비트 — 목 API 계약 잠금(12-M · 설계 R3v2-design §4 · §6-1 MK1~MK9).
 *
 * 관측 대상(먼저 적는다):
 *   · 본다 — 목(`tools/mock-api.mjs`)의 `pick` 액션 · `get` 의 `members[].picked` · 옛 서버 흉내(스위치 꺼짐) · 저장소에 시각 0.
 *     각 단언은 설계 정의(§2-1 ~ §2-3)대로 **다시 계산**한다(구현을 베끼지 않는다).
 *   · ⛔안 본다 — 진짜 `api/room.php`(12-S · 사람 손 뒤에 온다 · 서버 정적 RP1~RP6 은 그때 같은 파일에 든다) ·
 *     PHP 실행 · DB · Cafe24 접근 로그 · 클라 쪽 phase(→ `web/v2RoomPick.test.js`).
 *
 * 스위치(12-S 갱신): 목은 **기본 켜짐**이고 `LUMI_MOCK_NO_PICK=1` 이 옛 서버 흉내다(12-M 의 옵트인 `LUMI_MOCK_PICK` 은 지웠다).
 *   MK 대부분은 켠 채로 돌고 MK5 앞 판 · MK6 은 꺼진 채(옛 서버)로 돈다. 환경 변수는 단언마다 읽는다(목이 호출 때 읽으므로).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import * as mock from './mock-api.mjs';

const { handleMockApi, _stores } = mock;

/** 목 호출 — body 는 JSON 몸, query 는 주소 뒤 쿼리(몸 없이 쿼리만 보내는 경우를 재현한다). */
async function call(action, body, query = '') {
  let status = 0;
  let payload = null;
  const res = {
    writeHead(s) { status = s; return res; },
    setHeader() {},
    end(s) { payload = JSON.parse(s || '{}'); },
  };
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  req.method = 'POST';
  await handleMockApi(req, res, new URL('http://x/api/room.php?action=' + action + query));
  return { status, body: payload };
}
function localToday() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const keys = (o) => Object.keys(o).sort().join(',');

/** 켠 채로 도는 한 단언. */
async function withPick(fn) {
  delete process.env.LUMI_MOCK_NO_PICK; // 12-S: 기본 켜짐 — 스위치는 「끄는」 쪽만 남았다
  return fn();
}
/** 옛 서버 흉내(12-S: LUMI_MOCK_NO_PICK=1) — get 의 picked 키 부재 + pick 400 unknown_action. */
async function withOff(fn) {
  process.env.LUMI_MOCK_NO_PICK = '1';
  try { return await fn(); } finally { delete process.env.LUMI_MOCK_NO_PICK; }
}

/** 두 사람 방 하나 + 게스트 합류. 호스트 id = hostId · 게스트 id = join 응답. */
async function pairRoom(kind = 'pair') {
  const made = await call('create', { kind, birth: '1990-11-03', nickname: '호스트', ...(kind === 'pair' ? { hour: 7, cal: null, day: localToday() } : {}) });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const roomId = made.body.roomId;
  const joined = await call('join', { roomId, birth: '1993-02-14', nickname: '게스트', ...(kind === 'pair' ? { hour: null, cal: null } : {}) });
  assert.equal(joined.status, 200, JSON.stringify(joined.body));
  const got = await call('get', { roomId }, '&roomId=' + roomId);
  return { roomId, hostId: got.body.hostId, guestId: joined.body.memberId, get: async () => (await call('get', {}, '&roomId=' + roomId)).body };
}
const pickedOf = (room, id) => room.members.find((m) => m.id === id).picked;

test('MK1 한 사람이 pick → get 에서 그 사람만 true (호스트가 members 첫 칸이 아니어도 id 로 가린다)', async () => withPick(async () => {
  const r = await pairRoom();
  const before = await r.get();
  assert.equal(pickedOf(before, r.hostId), false);
  assert.equal(pickedOf(before, r.guestId), false);
  // 게스트가 먼저 고른다 — members[0] 에 기대는 구현이면 호스트가 true 가 된다.
  const a = await call('pick', { roomId: r.roomId, memberId: r.guestId });
  assert.equal(a.status, 200, JSON.stringify(a.body));
  const after = await r.get();
  assert.equal(pickedOf(after, r.guestId), true);
  assert.equal(pickedOf(after, r.hostId), false);
  const b = await call('pick', { roomId: r.roomId, memberId: r.hostId });
  assert.equal(b.status, 200);
  const last = await r.get();
  assert.equal(pickedOf(last, r.hostId), true);
  assert.equal(pickedOf(last, r.guestId), true);
}));

test('MK2 한 방향 — 몸에 picked 거짓 12 변형을 얹어도 되돌지 않는다 · 두 번째 pick 도 200', async () => withPick(async () => {
  const r = await pairRoom();
  assert.equal((await call('pick', { roomId: r.roomId, memberId: r.hostId })).status, 200);
  const falsy = [false, 0, '0', 'false', null, '', undefined, [], {}, -1, 'no', 'off'];
  assert.equal(falsy.length, 12);
  for (const v of falsy) {
    for (const act of ['create', 'join', 'get', 'update', 'pick']) {
      const body = act === 'create' ? { kind: 'pair', birth: '1990-01-01', day: localToday(), picked: v }
        : act === 'join' ? { roomId: r.roomId, birth: '1999-09-09', nickname: 'x' + String(v), picked: v }
        : act === 'get' ? { roomId: r.roomId, picked: v }
        : act === 'update' ? { roomId: r.roomId, closeFriends: false, picked: v }
        : { roomId: r.roomId, memberId: r.hostId, picked: v };
      await call(act, body);
    }
    const now = await r.get();
    assert.equal(pickedOf(now, r.hostId), true, 'picked 거짓(' + JSON.stringify(v) + ')이 비트를 되돌렸다');
  }
  assert.equal((await call('pick', { roomId: r.roomId, memberId: r.hostId })).status, 200, '두 번째 pick 은 멱등 200');
}));

test('MK3 오류 표 — 여섯 행 각각 상태 · error 문자열 · 실패 뒤 상태 불변 · 쿼리 memberId 만이면 400', async () => withPick(async () => {
  const r = await pairRoom();
  const snap = async () => JSON.stringify((await r.get()).members.map((m) => [m.id, m.picked]));
  const base = await snap();
  const cases = [
    [{ roomId: r.roomId }, 400, 'missing_fields'],
    [{ memberId: r.hostId }, 400, 'missing_fields'],
    [{ roomId: '', memberId: r.hostId }, 400, 'missing_fields'],
    [{ roomId: { a: 1 }, memberId: r.hostId }, 400, 'missing_fields'],
    [{ roomId: 'nope-room', memberId: r.hostId }, 404, 'room_not_found'],
    [{ roomId: r.roomId, memberId: 'nope-member' }, 404, 'room_not_found'],
  ];
  for (const [body, status, error] of cases) {
    const out = await call('pick', body);
    assert.equal(out.status, status, JSON.stringify(body));
    assert.equal(out.body.error, error, JSON.stringify(body));
    assert.equal(await snap(), base, '실패한 요청이 상태를 바꿨다: ' + JSON.stringify(body));
  }
  // 파티 방 → 400 not_pair
  const party = await pairRoom('party');
  const np = await call('pick', { roomId: party.roomId, memberId: party.guestId });
  assert.equal(np.status, 400);
  assert.equal(np.body.error, 'not_pair');
  // 만료 → 410 + 방 삭제
  const exp = await pairRoom();
  _stores.rooms.get(exp.roomId).expiresAt = Date.now() - 1000;
  const gone = await call('pick', { roomId: exp.roomId, memberId: exp.hostId });
  assert.equal(gone.status, 410);
  assert.equal(gone.body.error, 'room_expired');
  // ★쿼리에만 memberId · roomId 가 있고 몸이 없으면 400(접근 로그 요청 줄에 id 를 남기지 않는다)
  const q = await call('pick', undefined, '&roomId=' + r.roomId + '&memberId=' + r.hostId);
  assert.equal(q.status, 400, '쿼리 폴백이 열려 있다');
  assert.equal(await snap(), base);
}));

test('MK4 pick 응답 키 집합 = {roomId, members} · 구성원 키 = {id, picked} 정확히', async () => withPick(async () => {
  const r = await pairRoom();
  const out = await call('pick', { roomId: r.roomId, memberId: r.guestId });
  assert.equal(out.status, 200);
  assert.equal(keys(out.body), 'members,roomId');
  assert.equal(out.body.roomId, r.roomId);
  assert.equal(out.body.members.length, 2);
  for (const m of out.body.members) assert.equal(keys(m), 'id,picked');
}));

test('MK5 get 키 — 두 사람 방 구성원 키 = 앞 판 ∪ {picked} · 파티 방 get 은 꺼짐 판과 같다 · v1 꼴(day 없음)에도 picked 없음', async () => {
  // 앞 판(옛 서버 흉내 LUMI_MOCK_NO_PICK=1)
  let offGet; let offPartyGet;
  await withOff(async () => {
    offGet = await (await pairRoom()).get();
    offPartyGet = await (await pairRoom('party')).get();
  });
  await withPick(async () => {
    const r = await pairRoom();
    const g = await r.get();
    assert.equal(keys(g), keys(offGet), '최상위 키가 앞 판과 다르다');
    assert.equal(keys(g.members[0]), [...Object.keys(offGet.members[0]), 'picked'].sort().join(','), '구성원 키 = 앞 판 ∪ {picked}');
    const p = await pairRoom('party');
    const pg = await p.get();
    assert.equal(keys(pg), keys(offPartyGet));
    assert.equal(keys(pg.members[0]), keys(offPartyGet.members[0]), '★파티 방 구성원에 picked 가 실렸다');
    // v1 꼴 — 칸 없는 DB 흉내(day · hour · cal 없음)면 picked 도 없다
    process.env.LUMI_MOCK_NO_PAIR_COLS = '1';
    try {
      const v1 = await pairRoom();
      const v1g = await v1.get();
      assert.ok(!('picked' in v1g.members[0]), '★v1 꼴 get 에 picked 가 실렸다');
    } finally { delete process.env.LUMI_MOCK_NO_PAIR_COLS; }
  });
});

test('MK6 옛 서버 흉내(LUMI_MOCK_NO_PICK=1) — picked 키 0 · pick = 400 unknown_action', async () => {
  let r;
  await withOff(async () => {
    r = await pairRoom();
    const g = await r.get();
    for (const m of g.members) assert.ok(!('picked' in m), '꺼진 판 get 에 picked 가 있다');
    const out = await call('pick', { roomId: r.roomId, memberId: r.hostId });
    assert.equal(out.status, 400);
    assert.equal(out.body.error, 'unknown_action');
  });
  // 꺼진 채 pick 이 상태를 만들지 않았다 — 켜 보면 둘 다 false
  await withPick(async () => {
    const on = await r.get();
    for (const m of on.members) assert.equal(m.picked === true, false);
  });
});

test('MK7 시각 0 — pick 전후 구성원 객체 키 집합 차 = picked 뿐 · 저장소에 Date.now 근방 새 값 0', async () => withPick(async () => {
  const r = await pairRoom();
  const room = _stores.rooms.get(r.roomId);
  const dump = () => JSON.stringify({ rooms: [..._stores.rooms.values()], codeIndex: [..._stores.codeIndex.entries()] });
  const flat = (o, acc = []) => { for (const v of Object.values(o)) { if (v && typeof v === 'object') flat(v, acc); else acc.push(v); } return acc; };
  const before = new Set(room.members.map((m) => Object.keys(m).join(',')));
  const beforeNums = new Set(flat(JSON.parse(dump())).filter((v) => typeof v === 'number'));
  await call('pick', { roomId: r.roomId, memberId: r.hostId });
  await call('pick', { roomId: r.roomId, memberId: r.guestId });
  const after = new Set(room.members.map((m) => Object.keys(m).join(',')));
  // 구성원 객체 키 집합 pick 전후 같음 — picked:false 가 만들 때부터 있고 pick 은 값만 바꾼다(새 키 0 · pickedAt 류 0)
  assert.deepEqual([...after].sort(), [...before].sort(), '★pick 이 구성원 객체에 새 키를 얹었다');
  assert.ok([...after].every((k) => k.split(',').includes('picked')), 'picked 키가 구성원에 없다');
  // 저장소 전체에서 pick 뒤 새로 생긴 수 중 Date.now() ±1 일 안의 값 0
  const now = Date.now();
  const fresh = flat(JSON.parse(dump())).filter((v) => typeof v === 'number' && !beforeNums.has(v));
  const near = fresh.filter((v) => Math.abs(v - now) <= 86400000);
  assert.deepEqual(near, [], '시각처럼 보이는 새 값이 저장됐다: ' + near);
}));

test('MK8 순서 둘 — 나중에 고른 쪽 pick 응답이 둘 다 true · 먼저 고른 쪽은 다음 get 한 번에 둘 다 true (양방향)', async () => withPick(async () => {
  for (const [first, second] of [['hostId', 'guestId'], ['guestId', 'hostId']]) {
    const r = await pairRoom();
    const a = await call('pick', { roomId: r.roomId, memberId: r[first] });
    assert.equal(a.body.members.find((m) => m.id === r[first]).picked, true);
    assert.equal(a.body.members.find((m) => m.id === r[second]).picked, false);
    const b = await call('pick', { roomId: r.roomId, memberId: r[second] });
    assert.deepEqual(b.body.members.map((m) => m.picked), [true, true], '나중 쪽 응답이 즉시 둘 다 true 가 아니다');
    const g = await r.get();
    assert.deepEqual(g.members.map((m) => m.picked), [true, true]);
  }
}));

test('MK9 create · join 몸에 picked:true → 새 구성원은 false', async () => withPick(async () => {
  const made = await call('create', { kind: 'pair', birth: '1990-11-03', nickname: 'h', hour: null, cal: null, day: localToday(), picked: true });
  const roomId = made.body.roomId;
  const joined = await call('join', { roomId, birth: '1993-02-14', nickname: 'g', hour: null, cal: null, picked: true });
  assert.equal(joined.status, 200);
  const g = (await call('get', {}, '&roomId=' + roomId)).body;
  assert.deepEqual(g.members.map((m) => m.picked), [false, false]);
}));
