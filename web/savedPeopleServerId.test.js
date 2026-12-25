/**
 * api/save.php can answer a create with an OLDER row's id (same owner, name and birth).
 * The client must remember that id and delete it too. The fake server below merges the same way.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { savePerson, deletePerson, updatePerson, listPeople, clearPeople, flushDeleteSync, POST_ACTION_TIMEOUT_MS } from './savedPeople.js';

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

/** `failDelete` drops delete requests; `holdCreate` parks creates until `release()`. */
function makeServer() {
  const rows = new Map();
  const held = [];
  const creates = [];
  const server = { rows, creates, failDelete: false, holdCreate: false };
  const answer = (body) => ({ ok: true, status: 200, json: async () => body });
  const create = (b) => {
    const same = (r) => r.ownerId === b.ownerId && b.nickname && r.nickname === b.nickname && r.birth === b.birth;
    const row = rows.get(b.id) || [...rows.values()].find(same);
    if (!row) rows.set(b.id, { ...b });
    else Object.assign(row, { nickname: b.nickname, birth: b.birth, relation: b.relation });
    return answer({ id: row ? row.id : b.id });
  };
  server.release = async () => {
    for (const run of held.splice(0)) run();
    await settle();
  };
  server.fetch = async (url, init) => {
    const b = JSON.parse(init.body);
    if (/action=create/.test(String(url))) {
      creates.push(b);
      if (!server.holdCreate) return create(b);
      return new Promise((resolve) => held.push(() => resolve(create(b))));
    }
    if (/action=clear/.test(String(url))) {
      const row = rows.get(b.id);
      const mine = !!row && row.ownerId === b.ownerId;
      if (mine) Object.assign(row, { birth: '', nickname: b.nickname, relation: b.relation });
      return answer({ cleared: mine });
    }
    if (server.failDelete) throw new TypeError('Failed to fetch');
    const gone = rows.get(b.id)?.ownerId === b.ownerId && rows.delete(b.id);
    return answer({ deleted: !!gone });
  };
  return server;
}

const settle = () => new Promise((r) => setImmediate(r));
const WHO = { nickname: 'Jun', birth: '1990-01-01' };
let server;

beforeEach(async () => {
  globalThis.localStorage = makeStorage();
  server = makeServer();
  globalThis.fetch = server.fetch;
  clearPeople();
  await flushDeleteSync();
});

async function add(who = WHO) {
  const p = savePerson(who);
  await settle();
  return p;
}

async function remove(id) {
  deletePerson(id);
  const result = await flushDeleteSync();
  await settle();
  return result;
}

/** Leaves one row on the server that the device no longer has. */
async function leaveOldRow() {
  const old = await add();
  server.failDelete = true;
  assert.equal((await remove(old.id)).failed.length, 1);
  server.failDelete = false;
  return old;
}

test('failed delete, re-add the same person, delete again: no row left', async () => {
  const old = await leaveOldRow();
  const again = await add();
  assert.notEqual(again.id, old.id);
  assert.deepEqual(listPeople()[0].serverIds, [old.id]);
  const result = await remove(again.id);
  assert.equal(result.failed.length, 0, 'deleted:false for the never-stored local id is not a failure');
  assert.equal(server.rows.size, 0);
});

test('a failed second delete keeps every known id for retry', async () => {
  const old = await leaveOldRow();
  const again = await add();
  server.failDelete = true;
  const result = await remove(again.id);
  assert.deepEqual(result.failed.map((f) => f.body.id).sort(), [old.id, again.id].sort());
});

test('the server id stays local: not in the create body, kept through edits and re-saves', async () => {
  const old = await leaveOldRow();
  const again = await add();
  savePerson({ ...WHO, relation: 'work' });
  updatePerson(again.id, { nickname: 'Junho' });
  await settle();
  for (const body of server.creates) assert.equal('serverIds' in body, false);
  assert.deepEqual(listPeople()[0].serverIds, [old.id]);
});

test('a create answered after the delete removes that row and does not bring the person back', async () => {
  server.holdCreate = true;
  const p = savePerson(WHO);
  await remove(p.id);
  globalThis.localStorage.removeItem('lumi:anonId'); // delete-all rotates the owner id
  await server.release();
  assert.equal(server.rows.size, 0);
  assert.deepEqual(listPeople(), []);
});

test('a late answer naming an older row deletes that row too', async () => {
  await leaveOldRow();
  server.holdCreate = true;
  const p = savePerson(WHO);
  await remove(p.id);
  await server.release();
  assert.equal(server.rows.size, 0);
  assert.deepEqual(listPeople(), []);
});

test('a late answer after an edit only adds the id', async () => {
  const old = await leaveOldRow();
  server.holdCreate = true;
  const p = savePerson(WHO);
  updatePerson(p.id, { nickname: 'Junho' });
  await server.release();
  const [now] = listPeople();
  assert.equal(now.nickname, 'Junho');
  assert.ok(now.serverIds.includes(old.id));
  await remove(p.id);
  assert.equal(server.rows.size, 0);
});

test('a late answer does not delete a row that a person still on the device holds', async () => {
  server.holdCreate = true;
  const first = savePerson(WHO);
  await remove(first.id);
  server.holdCreate = false;
  const second = await add(); // stored under its own id
  server.holdCreate = true;
  await server.release(); // the first create now merges into the second row
  assert.deepEqual([...server.rows.keys()], [second.id]);
});

/* One person's create and clear go one after another: a late create must not bring a cleared date back. */
const dates = () => [...server.rows.values()].map((r) => r.birth);
async function releaseAll() {
  server.holdCreate = false;
  await server.release();
}

test('date cleared while the create is still unanswered: no date stays on the server', async () => {
  server.holdCreate = true;
  const p = savePerson(WHO);
  updatePerson(p.id, { birth: '' });
  await settle();
  await releaseAll();
  assert.deepEqual(dates(), ['']);
});

test('the same when the create lands on an older row', async () => {
  await leaveOldRow();
  server.holdCreate = true;
  const p = savePerson(WHO);
  updatePerson(p.id, { birth: '' });
  await settle();
  await releaseAll();
  assert.deepEqual(dates(), ['']);
});

test('a date entered again after the clear is the one that stays', async () => {
  server.holdCreate = true;
  const p = savePerson(WHO);
  updatePerson(p.id, { birth: '' });
  updatePerson(p.id, { birth: '1991-02-02' });
  await releaseAll();
  assert.deepEqual(dates(), ['1991-02-02']);
});

test('a create that is never answered does not hold the clear back for good', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sent = [];
  globalThis.fetch = (url, init) => {
    sent.push(new URL(url).searchParams.get('action'));
    return sent.length === 1 ? new Promise(() => {}) : server.fetch(url, init);
  };
  const p = savePerson(WHO);
  updatePerson(p.id, { birth: '' });
  await settle();
  assert.deepEqual(sent, ['create']);
  t.mock.timers.tick(POST_ACTION_TIMEOUT_MS);
  await settle();
  assert.deepEqual(sent, ['create', 'clear']);
});

test('a waiting create of a person deleted meanwhile is not sent', async () => {
  server.holdCreate = true;
  const p = savePerson(WHO);
  updatePerson(p.id, { nickname: 'Junho' });
  await remove(p.id);
  await releaseAll();
  assert.equal(server.creates.length, 1);
  assert.equal(server.rows.size, 0);
});

/* Server data removal (plan 2b · T5). */
test('clearing the date reaches the older server row too', async () => {
  const old = await leaveOldRow();
  const again = await add();
  assert.equal(server.rows.get(old.id).birth, WHO.birth);
  updatePerson(again.id, { birth: '' });
  await settle();
  assert.deepEqual([...server.rows.values()].map((r) => r.birth), ['']);
});
