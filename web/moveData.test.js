// Moving the records with a code (web/moveData.js, flag v2Move), two pretended phones against the mock server.
// Observes: what travels, what the server is given, one use, 10 minutes, a wrong code, a full storage, the old people.
// Does not observe: the real server, a real phone, how long the derivation takes there.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { flag, _resetFlags } from './flags.js';
import { makeMoveCode, takeMoveCode, codeDigits, hasRecords, movedAway } from './moveData.js';
import { handleMockApi, _stores } from '../tools/mock-api.mjs';

function storage(entries = {}) {
  const s = {};
  const hide = (name, value) => Object.defineProperty(s, name, { value, writable: true, enumerable: false });
  hide('getItem', (k) => (Object.hasOwn(s, k) ? s[k] : null));
  hide('setItem', (k, v) => { s[k] = String(v); });
  hide('removeItem', (k) => { delete s[k]; });
  hide('key', (i) => Object.keys(s)[i] ?? null);
  Object.defineProperty(s, 'length', { get: () => Object.keys(s).length, enumerable: false });
  return Object.assign(s, entries);
}
const use = (phone) => { globalThis.localStorage = phone; globalThis.sessionStorage = storage(); };

const sent = [];
let offline = false;
globalThis.fetch = async (url, init = {}) => {
  if (offline) throw new TypeError('offline');
  const address = new URL(url);
  address.pathname = address.pathname.slice(address.pathname.lastIndexOf('/api/'));
  sent.push({ path: address.pathname + address.search, body: String(init.body) });
  const req = Readable.from([Buffer.from(init.body)]);
  Object.assign(req, { method: init.method, headers: { 'content-type': 'application/json' }, url: address.pathname + address.search });
  const out = { status: 200, text: '' };
  const res = {
    setHeader() {}, writeHead(status) { out.status = status; },
    end(text) { out.text = String(text ?? ''); }, set statusCode(v) { out.status = v; },
  };
  await handleMockApi(req, res, address);
  return new Response(out.text, { status: out.status });
};

const PERSON = { id: 'p_old', nickname: '민수', birth: '1991-02-03' };
const oldPhone = () => storage({
  'lumi:anonId': 'owner-old', 'lumi:selfBirth': '1990-05-17', 'lumi:selfName': '지우', 'lumi:people': JSON.stringify([PERSON]),
  'lumi:keep:cards': '{"a":1}', 'lumi:pack:ko': 'big', 'lumi:flagOverrides': '{"x":true}', 'lumi:visits': '9', other: 'not ours',
});

beforeEach(() => { sent.length = 0; offline = false; _stores.moves.clear(); });

test('off by default', () => {
  _resetFlags();
  assert.equal(flag('v2Move'), false);
});

test('typed codes: spaces, hyphens and full-width digits pass, anything else does not', () => {
  assert.equal(codeDigits(' 4827 1935 '), '48271935');
  assert.equal(codeDigits('4827-1935'), '48271935');
  assert.equal(codeDigits('48271935'), '48271935');
  for (const bad of ['', '4827193', '482719350', '4827193a', null]) assert.equal(codeDigits(bad), '');
});

test('everything of the person arrives unchanged, things of the browser stay', async () => {
  const from = oldPhone();
  use(from);
  const made = await makeMoveCode();
  assert.match(made.code, /^\d{8}$/);
  assert.ok(made.until - Date.now() > 590_000 && made.until - Date.now() <= 600_000);
  const to = storage({ 'lumi:pack:ko': 'its own', 'lumi:anonId': 'owner-new' });
  use(to);
  assert.equal(hasRecords(), false);
  assert.deepEqual(await takeMoveCode(made.code), { ok: true });
  for (const key of ['lumi:anonId', 'lumi:selfBirth', 'lumi:selfName', 'lumi:people', 'lumi:keep:cards']) assert.equal(to[key], from[key], key);
  assert.equal(to['lumi:pack:ko'], 'its own');
  for (const key of ['lumi:flagOverrides', 'lumi:visits', 'other']) assert.equal(key in to, false, key);
  assert.equal(from['lumi:selfBirth'], '1990-05-17', 'the old phone keeps its records');
});

test('the server gets neither the code nor a readable record', async () => {
  use(oldPhone());
  const { code } = await makeMoveCode();
  await takeMoveCode(code);
  const all = JSON.stringify(sent);
  const opened = sent.map((r) => Buffer.from(JSON.parse(r.body).data ?? '', 'base64').toString('utf8')).join();
  for (const secret of [code, '1990-05-17', '지우', 'owner-old']) {
    assert.equal(all.includes(secret), false, secret);
    assert.equal(opened.includes(secret), false, secret);
  }
  assert.deepEqual(sent.map((r) => r.path), ['/api/move.php?action=put', '/api/move.php?action=take']);
});

test('a code works once, and a wrong code changes nothing', async () => {
  use(oldPhone());
  const { code } = await makeMoveCode();
  const to = storage({ 'lumi:anonId': 'owner-new', 'lumi:selfBirth': '2000-01-01' });
  use(to);
  const wrong = String((Number(code) + 1) % 1e8).padStart(8, '0');
  assert.deepEqual(await takeMoveCode(wrong), { error: 'code' });
  assert.equal(to['lumi:selfBirth'], '2000-01-01');
  assert.deepEqual(await takeMoveCode(code), { ok: true });
  assert.deepEqual(await takeMoveCode(code), { error: 'code' });
});

test('after 10 minutes the code is gone, and a new code removes the one before', async (t) => {
  use(oldPhone());
  const first = await makeMoveCode();
  const second = await makeMoveCode();
  assert.equal(_stores.moves.size, 1);
  assert.deepEqual(await takeMoveCode(first.code), { error: 'code' });
  t.mock.timers.enable({ apis: ['Date'], now: second.until + 1000 });
  assert.deepEqual(await takeMoveCode(second.code), { error: 'code' });
  assert.equal(_stores.moves.size, 0);
});

test('the old phone learns that its code was used, for 30 days: only the mark stays', async (t) => {
  use(oldPhone());
  const { code } = await makeMoveCode();
  const { id } = JSON.parse(sent[0].body);
  use(storage());
  const before = Date.now();
  assert.deepEqual(await takeMoveCode(code), { ok: true });
  const after = Date.now();
  const rows = [..._stores.moves.values()];
  assert.deepEqual(rows.map((r) => r.data), [null], 'the records are gone, the mark stays');
  const days = 30 * 86400000;
  assert.ok(rows[0].until >= before + days && rows[0].until <= after + days);
  const used = async () => (await (await fetch('http://mock/api/move.php?action=state', { method: 'POST', body: JSON.stringify({ id }) })).json()).taken;
  t.mock.timers.enable({ apis: ['Date'], now: rows[0].until - 1000 });
  assert.equal(await used(), true);
  t.mock.timers.setTime(rows[0].until + 1000);
  assert.equal(await used(), false);
  assert.equal(_stores.moves.size, 0);
});

test('the old phone keeps confirmed move proof beyond offline and 30 days', async (t) => {
  const old = oldPhone();
  use(old);
  assert.equal(await movedAway(), false);
  assert.deepEqual(sent, [], 'a phone that made no code asks nothing');
  const first = await makeMoveCode();
  assert.equal(await movedAway(), false);
  const to = storage();
  use(to);
  assert.deepEqual(await takeMoveCode(first.code), { ok: true });
  assert.equal(await movedAway(), false, 'the new phone gave nothing away');
  use(old);
  assert.equal(await movedAway(), true);
  await makeMoveCode();
  assert.equal(await movedAway(), true, 'a later code does not hide the used one');
  offline = true;
  assert.equal(await movedAway(), true);
  offline = false;
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 31 * 86400000 });
  sent.length = 0;
  assert.equal(await movedAway(), true);
  assert.deepEqual(sent, []);
});

test('no connection is told apart from a wrong code', async () => {
  use(oldPhone());
  offline = true;
  assert.deepEqual(await makeMoveCode(), { error: 'network' });
  assert.deepEqual(await takeMoveCode('12345678'), { error: 'network' });
});

test('a storage that is closed is noticed before the code is used up', async () => {
  use(oldPhone());
  const { code } = await makeMoveCode();
  const shut = storage();
  shut.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
  use(shut);
  assert.deepEqual(await takeMoveCode(code), { error: 'save' });
  assert.equal(_stores.moves.size, 1);
});

test('a storage that fills up half way gets its old records back', async () => {
  use(oldPhone());
  const { code } = await makeMoveCode();
  const small = storage({ 'lumi:anonId': 'owner-new', 'lumi:selfBirth': '2000-01-01', 'lumi:history': '[1]' });
  const before = { ...small };
  const write = small.setItem;
  small.setItem = (k, v) => { if (k === 'lumi:people') throw new DOMException('full', 'QuotaExceededError'); write(k, v); };
  use(small);
  assert.deepEqual(await takeMoveCode(code), { error: 'save' });
  assert.deepEqual({ ...small }, before);
});

test('replaced people leave the server under their own owner; the same owner deletes nothing', async () => {
  use(oldPhone());
  const one = await makeMoveCode();
  const mine = { id: 'p_new', nickname: '하나', birth: '1995-05-05', serverIds: ['p_twin'] };
  const to = storage({ 'lumi:anonId': 'owner-new', 'lumi:people': JSON.stringify([mine]) });
  use(to);
  assert.equal(hasRecords(), true);
  sent.length = 0;
  await takeMoveCode(one.code);
  const deletes = () => sent.filter((r) => r.path.includes('save.php')).map((r) => JSON.parse(r.body));
  assert.deepEqual(deletes(), [{ ownerId: 'owner-new', id: 'p_new' }, { ownerId: 'owner-new', id: 'p_twin' }]);
  const two = await makeMoveCode();
  sent.length = 0;
  await takeMoveCode(two.code);
  assert.deepEqual(deletes(), []);
});
