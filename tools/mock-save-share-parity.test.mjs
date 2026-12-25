/**
 * Mock save and share APIs answer what api/save.php and api/share.php answer (found by reading, not run).
 * Sees the mock only. Does not run PHP or a database. Rate limits and TTL cleanup are not copied.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { handleMockApi } from './mock-api.mjs';

async function call(file, action, body, { method = 'POST', type = 'application/json; charset=utf-8', query = '' } = {}) {
  let status = 0;
  let payload = null;
  const res = {
    writeHead(s) { status = s; return res; },
    setHeader() {},
    end(s) { payload = JSON.parse(s || '{}'); },
  };
  const raw = typeof body === 'string' ? body : JSON.stringify(body ?? {});
  const req = Readable.from(method === 'GET' ? [] : [Buffer.from(raw)]);
  req.method = method;
  req.headers = type ? { 'content-type': type } : {};
  await handleMockApi(req, res, new URL(`http://x/api/${file}?action=${action}${query}`));
  return { status, body: payload };
}
const save = (action, body) => call('save.php', action, body);
const owner = 'anon_owner-0001';
const pid = 'p_9f8a7b6c-1234-4a5b-8c9d-0123456789ab';
const answer = (r) => [r.status, r.body.error];

test('save refuses the same bad input as PHP', async () => {
  const ok = { ownerId: owner, id: pid, birth: '1991-02-03' };
  for (const [action, body, error] of [
    ['create', { ...ok, ownerId: 'short' }, 'invalid_owner'],
    ['create', { ...ok, id: 'nope' }, 'invalid_id'],
    ['create', { ...ok, birth: '1991-02-30' }, 'invalid_birth'],
    ['create', { ...ok, relation: 'family' }, 'invalid_relation'],
    ['list', {}, 'invalid_owner'],
    ['delete', { ownerId: owner, id: '' }, 'invalid_id'],
    ['invite', { ownerId: owner }, 'invalid_id'],
    ['upgrade', { personId: pid, token: 'abc', birth: '1991-02-03' }, 'invalid_token'],
    ['upgrade', { personId: pid, token: 'a'.repeat(32), birth: 'x' }, 'invalid_birth'],
    ['wipe', {}, 'unknown_action'],
  ]) assert.deepEqual(answer(await save(action, body)), [400, error], `${action} ${error}`);
});

test('save keeps a person under the owner, returns it in list, deletes it once', async () => {
  const me = 'anon_owner-0002';
  const created = await save('create', { ownerId: me, id: pid, birth: '1991-02-03', nickname: '  Mina ' });
  assert.deepEqual(created.body, { id: pid });
  assert.deepEqual((await save('list', { ownerId: me })).body.people,
    [{ id: pid, nickname: 'Mina', birth: '1991-02-03', relation: 'friend' }]);

  const same = await save('create', { ownerId: me, id: pid.replace('9f', '1a'), birth: '1991-02-03', nickname: 'Mina', relation: 'work' });
  assert.equal(same.body.id, pid, 'same owner, nickname and birth is one row');
  assert.deepEqual((await save('list', { ownerId: me })).body.people.map((p) => p.relation), ['work']);

  await save('create', { ownerId: 'anon_stranger1', id: pid, birth: '2000-01-01', nickname: 'x' });
  assert.equal((await save('list', { ownerId: me })).body.people[0].birth, '1991-02-03', 'another owner cannot overwrite');
  assert.deepEqual((await save('delete', { ownerId: 'anon_stranger1', id: pid })).body, { deleted: false });
  assert.deepEqual((await save('delete', { ownerId: me, id: pid })).body, { deleted: true });
  assert.deepEqual((await save('delete', { ownerId: me, id: pid })).body, { deleted: false });
});

/* Server data removal (plan 2 · T7). */
test('clear blanks the date under the owner only and never creates a row', async () => {
  const me = 'anon_owner-0004';
  const id = pid.replace('9f', '3c');
  const list = async () => (await save('list', { ownerId: me })).body.people;
  for (const [body, error] of [
    [{ ownerId: 'short', id }, 'invalid_owner'],
    [{ ownerId: me, id: 'nope' }, 'invalid_id'],
    [{ ownerId: me, id, relation: 'family' }, 'invalid_relation'],
  ]) assert.deepEqual(answer(await save('clear', body)), [400, error], error);

  await save('create', { ownerId: me, id, birth: '1991-02-03', nickname: 'Jun' });
  const token = (await save('invite', { ownerId: me, personId: id })).body.token;
  assert.deepEqual((await save('clear', { ownerId: 'anon_stranger1', id })).body, { cleared: false });
  assert.equal((await list())[0].birth, '1991-02-03', 'another owner cannot clear');

  assert.deepEqual((await save('clear', { ownerId: me, id, nickname: 'Jun', relation: 'work' })).body, { cleared: true });
  assert.deepEqual(await list(), [{ id, nickname: 'Jun', birth: '', relation: 'work' }]);
  assert.equal((await save('upgrade', { personId: id, token, birth: '1992-03-04' })).status, 403, 'the invite link is closed');

  /* Same name, different case: the server comparison ignores case, so no second blank row is kept. */
  const other = pid.replace('9f', '4d');
  await save('create', { ownerId: me, id: other, birth: '1980-01-01', nickname: 'jun' });
  assert.deepEqual((await save('clear', { ownerId: me, id: other, nickname: 'jun' })).body, { cleared: true });
  assert.deepEqual((await list()).map((p) => [p.id, p.birth]), [[id, '']]);

  assert.deepEqual((await save('clear', { ownerId: me, id: pid.replace('9f', '5e'), nickname: 'ghost' })).body, { cleared: false });
  assert.equal((await list()).length, 1);
});

test('invite token completes a birth date once; saving the person again cancels it', async () => {
  const me = 'anon_owner-0003';
  const id = pid.replace('9f', '2b');
  const person = { ownerId: me, id, birth: '1991-02-03', nickname: 'Jun' };
  await save('create', person);
  assert.equal((await save('invite', { ownerId: 'anon_stranger1', personId: id })).status, 404);

  const first = (await save('invite', { ownerId: me, personId: id })).body.token;
  assert.match(first, /^[a-f0-9]{32}$/);
  await save('create', person);
  assert.deepEqual(answer(await save('upgrade', { personId: id, token: first, birth: '1992-03-04' })), [403, 'forbidden']);

  const token = (await save('invite', { ownerId: me, personId: id })).body.token;
  assert.deepEqual((await save('upgrade', { personId: id, token, birth: '1992-03-04' })).body, { ok: true });
  assert.equal((await save('upgrade', { personId: id, token, birth: '1993-03-04' })).status, 403);
  assert.equal((await save('list', { ownerId: me })).body.people[0].birth, '1992-03-04');
});

test('a person who was never sent to the server can still be invited', async () => {
  const me = 'anon_owner-0007';
  const id = pid.replace('9f', 'e7');
  const token = (await save('invite', { ownerId: me, personId: id })).body.token;
  assert.match(token, /^[a-f0-9]{32}$/);
  const people = async () => (await save('list', { ownerId: me })).body.people;
  assert.deepEqual(await people(), [{ id, nickname: null, birth: '', relation: 'friend' }]);
  assert.equal((await save('invite', { ownerId: 'anon_stranger2', personId: id })).status, 404);
  assert.deepEqual((await save('upgrade', { personId: id, token, birth: '1992-03-04' })).body, { ok: true });
  assert.equal((await people())[0].birth, '1992-03-04');
  assert.deepEqual((await save('delete', { ownerId: me, id })).body, { deleted: true });
});

test('share stores only the four display fields and serves them back', async () => {
  const made = await call('share.php', 'create', { nameA: ' A‮ ', nameB: '', score: 80, tier: 't7-1', birth: '1991-02-03' });
  assert.match(made.body.code, /^[0-9a-hjkmnp-tv-z]{8}$/);
  const read = await call('share.php', 'get', null, { method: 'GET', query: `&code=${made.body.code}` });
  assert.deepEqual(read.body, { nameA: 'A', nameB: null, score: 80, tier: 't7-1' });
  for (const code of ['zzzzzzzz', 'no!', '']) {
    const r = await call('share.php', 'get', null, { method: 'GET', query: `&code=${code}` });
    assert.deepEqual(answer(r), [404, 'not_found'], code);
  }
});

test('share create refuses what PHP refuses', async () => {
  const ok = { nameA: 'a', score: 1, tier: 't' };
  for (const [body, opts, want] of [
    [ok, { method: 'GET' }, [405, 'method_not_allowed']],
    [ok, { type: 'text/plain' }, [415, 'unsupported_media_type']],
    [ok, { type: '' }, [415, 'unsupported_media_type']],
    [{ ...ok, pad: 'x'.repeat(5000) }, {}, [400, 'body_too_large']],
    [{ ...ok, score: 101 }, {}, [400, 'invalid_score']],
    [{ ...ok, score: -1 }, {}, [400, 'invalid_score']],
    [{ ...ok, tier: 'a b' }, {}, [400, 'invalid_tier']],
    [{ score: 1, tier: 't', nameA: '  ' }, {}, [400, 'invalid_name']],
    ['nameA=a&score=1&tier=t', {}, [400, 'invalid_score']],
  ]) assert.deepEqual(answer(await call('share.php', 'create', body, opts)), want, JSON.stringify([body, opts]).slice(0, 80));
  assert.deepEqual(answer(await call('share.php', 'wipe', {})), [400, 'unknown_action']);
});
