/**
 * The play contract of the mock (tools/mock-api.mjs, "play.php"): a sealed round log, no game rules.
 * Sees the mock only. There is no api/play.php yet; nothing here runs PHP or a database.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { handleMockApi, _stores, _play } from './mock-api.mjs';

async function call(file, body, { action = '', method = 'POST' } = {}) {
  let status = 0;
  let payload = null;
  const res = {
    writeHead(s) { status = s; return res; },
    setHeader() {},
    end(s) { payload = JSON.parse(s || '{}'); },
  };
  const req = Readable.from(method === 'POST' ? [Buffer.from(JSON.stringify(body))] : []);
  req.method = method;
  await handleMockApi(req, res, new URL(`http://x/api/${file}?action=${action}`));
  return { status, body: payload };
}
const KEY = c => c.repeat(32);
const RULES = 1;

async function room(count = 3) {
  const made = (await call('room.php', { birth: '1990-11-03', nickname: 'p0', kind: 'party' }, { action: 'create' })).body;
  const ids = [(await call('room.php', { roomId: made.roomId }, { action: 'get' })).body.hostId];
  for (let i = 1; i < count; i++) {
    ids.push((await call('room.php', { roomId: made.roomId, birth: `199${i}-01-01`, nickname: `p${i}` }, { action: 'join' })).body.memberId);
  }
  const roomId = made.roomId;
  /** Phone of member i: one request with its own id and key. */
  const phone = (i, extra = {}) => call('play.php', { roomId, memberId: ids[i], key: KEY(String(i)), game: 1, since: 0, ...extra });
  const start = () => phone(0, { start: { seats: ids, rules: RULES } });
  const stored = () => _stores.rooms.get(roomId);
  return { roomId, ids, phone, start, stored };
}
const first = count => ({ n: 0, wait: [...Array(count).keys()], need: count, secs: 60 });

test('before a start there is no game; a start makes one and a second start returns it', async () => {
  const r = await room();
  const none = await r.phone(1);
  assert.deepEqual([none.status, none.body.game, none.body.seats, none.body.open], [200, 0, [], null]);
  const made = await r.start();
  assert.deepEqual([made.body.game, made.body.rules, made.body.seats, made.body.draws.length], [1, RULES, r.ids, 4]);
  assert.equal(typeof made.body.nextPollMs, 'number');
  const again = await r.phone(1, { start: { seats: [...r.ids].reverse(), rules: RULES } });
  assert.deepEqual([again.body.game, again.body.seats, again.body.draws], [1, r.ids, made.body.draws]);
});

test('an open round shows nobody anything but its number and my own move', async () => {
  const r = await room();
  await r.start();
  await r.phone(0, { open: first(3), move: { n: 0, value: 'go' } });
  const b = await r.phone(1);
  assert.deepEqual(Object.keys(b.body).sort(), ['draws', 'game', 'mine', 'nextPollMs', 'open', 'rounds', 'rules', 'seats']);
  assert.deepEqual([b.body.open, b.body.mine, b.body.rounds], [0, null, []]);
  assert.equal((await r.phone(0)).body.mine, 'go');
  await r.phone(1, { move: { n: 0, value: 'off' } });
  const done = await r.phone(2, { move: { n: 0, value: 'go' } });
  assert.deepEqual([done.body.open, done.body.mine], [null, null]);
  const [row] = done.body.rounds;
  assert.deepEqual([row.n, row.wait, row.need, row.moves, row.draws.length, row.closed],
    [0, [0, 1, 2], 3, [[0, 'go'], [1, 'off'], [2, 'go']], 4, true]);
  assert.equal('until' in row, false);
  assert.deepEqual((await r.phone(1, { since: 1 })).body.rounds, []);
  assert.equal((await r.phone(1, { game: 0, since: 1 })).body.rounds.length, 1); // a phone behind gets all of it
});

test('wrong key, a second claim on a member and an outsider are refused', async () => {
  const r = await room();
  await r.start();
  assert.equal((await r.phone(0, { key: KEY('9') })).status, 403);
  assert.equal((await r.phone(1)).status, 200);
  assert.equal((await r.phone(1, { key: KEY('9') })).status, 403);
  assert.equal((await r.phone(1, { memberId: 'nobody' })).status, 403);
  assert.equal((await r.phone(2, { key: 'short' })).status, 400);
  const late = (await call('room.php', { roomId: r.roomId, birth: '1980-01-01', nickname: 'late' }, { action: 'join' })).body.memberId;
  const seatless = await call('play.php', { roomId: r.roomId, memberId: late, key: KEY('a'), game: 1, since: 0, move: { n: 0, value: 'go' } });
  assert.equal(seatless.status, 403);
});

test('a resend counts once, a different open conflicts, the first value stays', async () => {
  const r = await room();
  await r.start();
  for (let i = 0; i < 2; i++) assert.equal((await r.phone(0, { open: first(3), move: { n: 0, value: 'go' } })).status, 200);
  await r.phone(0, { move: { n: 0, value: 'off' } });
  assert.equal(r.stored().play.rounds.length, 1);
  assert.deepEqual(r.stored().play.rounds[0].moves, [[0, 'go']]);
  assert.equal((await r.phone(1, { open: { ...first(3), need: 1 } })).status, 409);
  assert.equal((await r.phone(1, { open: { ...first(3), n: 5 } })).status, 409);
  assert.equal((await r.phone(1, { move: { n: 0, value: 'x'.repeat(40) } })).status, 400);
});

test('one phone polling closes a round at the deadline; a late move is refused', async () => {
  const r = await room();
  await r.start();
  await r.phone(0, { open: first(3), move: { n: 0, value: 'go' } });
  const now = _play.now;
  try {
    _play.now = () => now() + 61_000;
    const poll = await r.phone(0);
    assert.deepEqual([poll.body.open, poll.body.rounds[0].moves], [null, [[0, 'go']]]);
    const late = await r.phone(1, { move: { n: 0, value: 'go' } });
    assert.deepEqual([late.status, late.body.error], [409, 'round_closed']);
  } finally { _play.now = now; }
});

test('the next game is the next number only; bad input, a gone room and an old server', async () => {
  const r = await room();
  await r.start();
  const skip = await r.phone(0, { game: 3, start: { seats: r.ids, rules: RULES } });
  assert.equal(skip.body.game, 1);
  const next = await r.phone(0, { game: 2, start: { seats: r.ids.slice(0, 2), rules: RULES } });
  assert.deepEqual([next.body.game, next.body.seats, next.body.rounds], [2, r.ids.slice(0, 2), []]);
  const stale = await r.phone(1, { open: first(3), move: { n: 0, value: 'go' } }); // game 1
  assert.deepEqual([stale.status, stale.body.game, stale.body.open], [200, 2, null]);
  for (const seats of [[r.ids[0]], [r.ids[0], r.ids[0]], [r.ids[0], 'nobody']]) {
    assert.equal((await r.phone(0, { game: 3, start: { seats, rules: RULES } })).status, 400);
  }
  assert.equal((await r.phone(0, { pad: 'x'.repeat(3000) })).status, 413);
  assert.equal((await call('play.php', {}, { method: 'GET' })).status, 405);
  assert.equal((await r.phone(0, { roomId: 'gone' })).status, 404);
  r.stored().expiresAt = 0;
  assert.equal((await r.phone(0)).status, 410);

  const old = await room();
  process.env.LUMI_MOCK_NO_PLAY = '1';
  try {
    assert.equal((await old.start()).status, 404);
    assert.equal((await call('room.php', { roomId: old.roomId }, { action: 'get' })).status, 200);
  } finally { delete process.env.LUMI_MOCK_NO_PLAY; }
});

test('the room read carries nothing of the game or the keys', async () => {
  const r = await room();
  await r.start();
  await r.phone(0, { open: first(3), move: { n: 0, value: 'go' } });
  const text = JSON.stringify((await call('room.php', { roomId: r.roomId }, { action: 'get' })).body);
  assert.doesNotMatch(text, /play|draws|rounds|00000000/);
});

test('while a round is open only a seat of the game may start the next one', async () => {
  const r = await room(3);
  const two = r.ids.slice(0, 2);
  await r.phone(0, { start: { seats: two, rules: RULES } });
  await r.phone(0, { open: first(2) });
  const next = (i, game, seats = r.ids) => r.phone(i, { game, start: { seats, rules: RULES } });
  const out = await next(2, 2);
  assert.deepEqual([out.status, out.body.error, r.stored().play.game], [409, 'game_running', 1]);
  assert.equal((await next(1, 2, two)).body.game, 2);
  await r.phone(0, { game: 2, open: first(2) });
  const now = _play.now;
  try {
    _play.now = () => now() + 61_000;
    assert.equal((await next(2, 3, two)).body.game, 3, 'the deadline has passed');
  } finally { _play.now = now; }
  assert.equal((await next(2, 4)).body.game, 4, 'no round is open');
});

test('a round lasts at least 10 seconds', async () => {
  const r = await room(2);
  await r.start();
  const short = await r.phone(0, { open: { ...first(2), secs: 9 } });
  assert.deepEqual([short.status, short.body.error], [400, 'invalid_open']);
  assert.equal((await r.phone(0, { open: { ...first(2), secs: 10 } })).status, 200);
});
