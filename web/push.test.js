// The page's part of the app's push messages (web/push.js, flag v2Push), run against the mock server.
// Observes: when the phone is asked for a token, what is sent, what the mock keeps, and the calls in app.js.
// Does not observe: the Android side, the real server, or a message arriving on a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { flag, _setFlagsForTest, _resetFlags } from './flags.js';
import { pushForRoom, pushForPerson, pushForget } from './push.js';
import { hashSeed } from '../engine/seed.js';
import { handleMockApi, _stores } from '../tools/mock-api.mjs';

const TOKEN = 'token:' + 'a'.repeat(40);
const OWNER = 'owner-0000-0001';
const PERSON = 'p_00000000-0000-4000-8000-000000000001';
const sent = [];
const kept = new Map();
globalThis.localStorage = {
  getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); },
};
globalThis.fetch = async (url, init = {}) => {
  const address = new URL(url);
  address.pathname = address.pathname.slice(address.pathname.lastIndexOf('/api/'));
  sent.push({ path: address.pathname, search: address.search, body: init.body });
  const req = Readable.from(init.body ? [Buffer.from(init.body)] : []);
  Object.assign(req, { method: init.method ?? 'GET', headers: { 'content-type': 'application/json' }, url: address.pathname + address.search });
  const out = { status: 200, text: '' };
  const res = {
    setHeader() {}, writeHead(status) { out.status = status; },
    end(text) { out.text = String(text ?? ''); }, set statusCode(v) { out.status = v; },
  };
  await handleMockApi(req, res, address);
  return new Response(out.text, { status: out.status });
};
const ask = async (path, body) => (await fetch('http://x' + path, { method: 'POST', body: JSON.stringify(body) })).json();
const pushes = () => sent.filter((r) => r.path === '/api/push.php').map((r) => JSON.parse(r.body));

function begin(t, { on = true, token = async () => TOKEN } = {}) {
  _setFlagsForTest({ v2Push: on });
  sent.length = 0; kept.clear();
  let asked = 0;
  if (token) globalThis.YeonaPush = { token: () => { asked += 1; return token(); } };
  t.after(() => { _resetFlags(); delete globalThis.YeonaPush; });
  return () => asked;
}
const makeRoom = () => ask('/api/room.php?action=create', { kind: 'pair', birth: '1990-01-01', nickname: 'a' });

test('off by default, and nothing is asked or sent then', async (t) => {
  const asked = begin(t, { on: false });
  _resetFlags();
  assert.equal(flag('v2Push'), false);
  _setFlagsForTest({ v2Push: false });
  assert.equal(await pushForRoom('r'), false);
  assert.equal(asked(), 0);
  assert.equal(sent.length, 0);
});

test('a browser has no app: nothing is sent', async (t) => {
  begin(t, { token: null });
  assert.equal(await pushForRoom('r'), false);
  assert.equal(sent.length, 0);
});

test('a refusal is silent and nothing is sent', async (t) => {
  begin(t, { token: async () => { throw new DOMException('NotAllowedError', 'NotAllowedError'); } });
  assert.equal(await pushForRoom('r'), false);
  assert.equal(sent.length, 0);
});

test('a room: the token goes to the seat of the host, in the body only', async (t) => {
  begin(t);
  const { roomId } = await makeRoom();
  assert.equal(await pushForRoom(roomId), true);
  const room = _stores.rooms.get(roomId);
  assert.equal(room.pushTokens.get(room.hostId), TOKEN);
  assert.deepEqual(Object.keys(pushes()[0]).sort(), ['key', 'memberId', 'roomId', 'token']);
  assert.ok(sent.every((r) => !r.search.includes(TOKEN) && !r.path.includes(TOKEN)));
  assert.ok(![...kept.values()].includes(TOKEN), 'the page does not keep the token');
  const seen = await ask(`/api/room.php?action=get&roomId=${roomId}`, {});
  assert.ok(!JSON.stringify(seen).includes(TOKEN), 'the room does not show the token');
});

test('a second phone cannot put its token on the same seat', async (t) => {
  begin(t);
  const { roomId } = await makeRoom();
  await pushForRoom(roomId);
  kept.clear();
  globalThis.YeonaPush = { token: async () => 'token:' + 'b'.repeat(40) };
  assert.equal(await pushForRoom(roomId), false);
  const room = _stores.rooms.get(roomId);
  assert.equal(room.pushTokens.get(room.hostId), TOKEN);
});

test('an invite: only the owner, and only while the invite is open', async (t) => {
  begin(t);
  assert.equal(await pushForPerson(OWNER, PERSON), false);
  await ask('/api/save.php?action=invite', { ownerId: OWNER, personId: PERSON });
  assert.equal(await pushForPerson('other-0000-0001', PERSON), false);
  assert.equal(await pushForPerson(OWNER, PERSON), true);
  assert.deepEqual(pushes().at(-1), { ownerId: OWNER, personId: PERSON, token: TOKEN });
});

test('deleting my data gives the token back, also with the flag off; nothing happens without the app', async (t) => {
  begin(t, { on: false });
  assert.doesNotThrow(pushForget); // an app version without forget
  let given = 0;
  globalThis.YeonaPush.forget = async () => { given += 1; throw new Error('offline'); };
  pushForget();
  await new Promise(setImmediate); // an unhandled rejection fails this test
  assert.equal(given, 1);
  assert.equal(sent.length, 0);
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const wipe = app.slice(app.indexOf('async function confirmSettingsDeletion()'), app.indexOf('function settingsHourLabel('));
  assert.ok(wipe.indexOf('if (!ok) return;') > 0 && wipe.indexOf('pushForget()') > wipe.indexOf('if (!ok) return;'), 'only after yes');
});

test('the phone learns which page a tap opens; the server does not', async (t) => {
  begin(t);
  const places = [];
  globalThis.YeonaPush = { token: async (place) => { places.push(place); return TOKEN; } };
  const { roomId } = await makeRoom();
  await pushForRoom(roomId, '#/party?open=7');
  await pushForRoom(roomId);
  await ask('/api/save.php?action=invite', { ownerId: OWNER, personId: PERSON });
  await pushForPerson(OWNER, PERSON);
  assert.deepEqual(places, [
    { about: roomId, route: '#/party?open=7', hours: 6 }, undefined,
    { about: PERSON, route: '#/people/' + PERSON, hours: 720 },
  ]);
  assert.equal(pushes().length, 3);
  assert.ok(pushes().every((body) => !('route' in body) && !('about' in body) && !('hours' in body)));
});

test('app.js names the page of each room that has one, and a tap skips the resume question', () => {
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const count = (text) => app.split(text).length - 1;
  assert.equal(count("pushForRoom(res.roomId, partyTapRoute(res.roomId))"), 2);
  assert.equal(count('pushForRoom(res.roomId, roomHashOf(res.roomId))'), 1);
  const resume = app.slice(app.indexOf('function renderPartyResume()'), app.indexOf('function renderPartyCreateComp()'));
  assert.ok(resume.includes('=== partyTapRoute(active.roomId)') && resume.includes('resumeBtn.click()'));
});

test('the tap address differs per room and does not hold the room id', () => {
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const lines = app.split('\n').filter((line) => line.startsWith('const partyTapRoute = '));
  assert.equal(lines.length, 1);
  const route = new Function('hashSeed', `${lines[0]}\nreturn partyTapRoute;`)(hashSeed);
  const ids = ['room-a', 'room-b', '0b7c1f52-8d1e-4a55-9a53-1f0f3f6c2a10', '0b7c1f52-8d1e-4a55-9a53-1f0f3f6c2a11'];
  assert.equal(new Set(ids.map(route)).size, ids.length);
  for (const id of ids) assert.match(route(id), /^#\/party\?open=[0-9]+$/);
});

test('app.js asks after each room it makes and after an invite link, nowhere else', () => {
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const count = (text) => app.split(text).length - 1;
  assert.equal(count('await createRoom({') + count('    createRoom({'), 4);
  assert.equal(count('pushForRoom('), 4);
  assert.equal(count('pushForPerson('), 1);
});

test('the four approved sentences are in ko.json', () => {
  const ko = JSON.parse(readFileSync(new URL('../i18n/ko.json', import.meta.url), 'utf8'));
  assert.deepEqual(ko.push, {
    joined: '친구가 방에 들어왔어요. 눌러서 확인해 보세요.',
    picked: '상대가 카드를 골랐어요. 내 카드도 골라 주세요.',
    pickedBoth: '상대가 카드를 골랐어요. 이제 결과를 함께 볼 수 있어요.',
    birthday: '초대한 친구가 생일을 입력했어요. 두 사람의 결과를 확인해 보세요.',
  });
});
