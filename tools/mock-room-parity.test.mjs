/**
 * Mock room API answers what api/room.php answers, for the cases where it differed (found by reading, not run).
 * Sees the mock only. Does not run PHP or a database.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { handleMockApi, _stores } from './mock-api.mjs';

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
const make = async (extra = {}) => (await call('create', { birth: '1990-11-03', nickname: 'host', ...extra })).body;

test('create and join refuse a birth date that is not a real date from 1900 to this year', async () => {
  const room = await make();
  for (const birth of ['2026-02-31', '1899-12-31', `${new Date().getFullYear() + 1}-01-01`, '1990-13-01']) {
    for (const [action, body] of [['create', { birth }], ['join', { roomId: room.roomId, birth }]]) {
      const r = await call(action, body);
      assert.deepEqual([r.status, r.body.error], [400, 'invalid_birth'], `${action} ${birth}`);
    }
  }
  assert.equal((await call('join', { roomId: room.roomId, birth: '2000-02-29' })).status, 200);
});

test('update without a readable closeFriends is refused and changes nothing', async () => {
  const room = await make();
  for (const body of [{ opened: true }, { closeFriends: null, opened: true }, { closeFriends: 'maybe' }]) {
    const r = await call('update', { roomId: room.roomId, ...body });
    assert.deepEqual([r.status, r.body.error], [400, 'invalid_closeFriends'], JSON.stringify(body));
  }
  assert.equal((await call('get', { roomId: room.roomId })).body.openedAt, null);
  for (const [sent, read] of [[true, true], ['yes', true], ['on', true], ['', false], ['off', false], [0, false]]) {
    const r = await call('update', { roomId: room.roomId, closeFriends: sent });
    assert.deepEqual([r.status, r.body.closeFriends], [200, read], JSON.stringify(sent));
  }
});

test('nickname: absent is null, an empty or numeric one is kept as text', async () => {
  const room = await make({ nickname: '' });
  await call('join', { roomId: room.roomId, birth: '1991-01-01', nickname: 0 });
  await call('join', { roomId: room.roomId, birth: '1992-01-01' });
  const { members } = (await call('get', { roomId: room.roomId })).body;
  assert.deepEqual(members.map((m) => m.nickname), ['', '0', null]);
  // the same person joining again gets the same id and no second row, also with an empty nickname
  const again = await call('join', { roomId: room.roomId, birth: '1990-11-03', nickname: '' });
  assert.equal(again.body.memberId, members[0].id);
  assert.equal((await call('get', { roomId: room.roomId })).body.members.length, 3);
});

test('near-equal names are different people, the same name twice is one', async () => {
  const room = await make();
  const join1 = async (nickname) => (await call('join', { roomId: room.roomId, birth: '1993-03-03', nickname })).body.memberId;
  const ids = [];
  for (const n of ['Ha', 'ha', 'Hà', 'Ha ']) ids.push(await join1(n));
  assert.equal(new Set(ids).size, 4);
  assert.equal(await join1('Ha'), ids[0]);
});

test('an expired room is swept by any create or get, so a later join says not found', async () => {
  for (const sweep of [() => make(), () => call('get', { roomId: 'nothing' })]) {
    const room = await make();
    _stores.rooms.get(room.roomId).expiresAt = Date.now() - 1;
    await sweep();
    const r = await call('join', { code: room.code, birth: '1993-02-14' });
    assert.deepEqual([r.status, r.body.error], [404, 'room_not_found']);
  }
  const untouched = await make();
  _stores.rooms.get(untouched.roomId).expiresAt = Date.now() - 1;
  const r = await call('join', { code: untouched.code, birth: '1993-02-14' });
  assert.deepEqual([r.status, r.body.error], [410, 'room_expired']);
});
