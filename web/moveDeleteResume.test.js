// Offline regression tests: real client modules and app hooks, fake clock/storage/fetch only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const HOLD = 'lumi:moveDeleteHold';
const CODES = 'lumi:moveCodes';
const A = 'a'.repeat(32), B = 'b'.repeat(32);
const LIVE = Date.parse('2026-12-28T09:12:00+09:00');
const LIFE = 600_000, MARGIN = 86400_000, DAYS = 30 * 86400_000;
const PERSON = { id: 'p_one', serverIds: ['alias'], nickname: 'PRIVATE', birth: '1990-01-01' };
let serial = 0;
function storage(entries) {
  const data = new Map(Object.entries(entries));
  return {
    getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k), key: i => [...data.keys()][i] ?? null,
    get length() { return data.size; }, entries: () => Object.fromEntries(data),
  };
}
function moduleUrl(file, overrides = {}) {
  const base = new URL(file, import.meta.url);
  const code = readFileSync(base, 'utf8')
    .replace(/from '(\.[^']+)'/g, (_, rel) => `from '${overrides[rel] || new URL(rel, base).href}'`)
    .replaceAll('import.meta.url', JSON.stringify(base.href));
  return 'data:text/javascript;base64,' + Buffer.from(code + `\n// ${serial++}`).toString('base64');
}
async function setup(t, codes = [{ id: A, at: LIVE }], entries) {
  let now = LIVE + MARGIN;
  t.mock.method(Date, 'now', () => now);
  globalThis.localStorage = storage(entries ?? {
    'lumi:anonId': 'old-owner', 'lumi:people': JSON.stringify([PERSON]), [CODES]: JSON.stringify(codes),
  });
  globalThis.sessionStorage = storage({});
  const calls = [], responses = new Map();
  let deleteStatus = 200;
  globalThis.fetch = async (url, init) => {
    const action = new URL(url).searchParams.get('action'), body = JSON.parse(init.body);
    calls.push({ action, body, at: now });
    if (action === 'state') {
      const response = responses.get(body.id);
      if (response instanceof Error) throw response;
      if (typeof response === 'function') return response();
      return { status: 200, json: async () => response ?? { taken: false } };
    }
    return { status: deleteStatus, ok: deleteStatus === 200, json: async () => ({ ok: true }) };
  };
  const guardUrl = moduleUrl('./moveDeleteHold.js');
  const guard = await import(guardUrl);
  const peopleUrl = moduleUrl('./savedPeople.js', { './moveDeleteHold.js': guardUrl });
  const people = await import(peopleUrl);
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const start = app.indexOf('function clearAllLocal() {');
  const wipeSource = app.slice(start, app.indexOf('\n}', start) + 2);
  const noops = Object.fromEntries([...wipeSource.matchAll(/^  (\w+)\(\);/gm)].map(m => [m[1], () => {}]));
  const deps = { ...noops, clearPeople: people.clearPeople, MOVE_DELETE_HOLD: HOLD, preserveMoveDeleteHolds: guard.preserveMoveDeleteHolds };
  const wipe = new Function(...Object.keys(deps), wipeSource + '\nreturn clearAllLocal;')(...Object.values(deps));
  const bootStart = app.indexOf('export async function boot() {') + 'export async function boot() {'.length;
  const bootPrefix = app.slice(bootStart, app.indexOf('enableDeferredFonts(document);', bootStart));
  const boot = target => new Function('window', 'installMoveDeleteRetry', bootPrefix)(target, guard.installMoveDeleteRetry);
  const drain = async () => { await guard.retryMoveDeleteHolds(); await people.flushDeleteSync(); };
  return { guard, people, responses, calls, wipe, boot, drain,
    time: value => { now = value; }, failDelete: value => { deleteStatus = value; },
    deletes: () => calls.filter(c => c.action === 'delete'), states: () => calls.filter(c => c.action === 'state'),
    queue: () => JSON.parse(localStorage.getItem(HOLD) || '[]'),
  };
}

test('expired unused code resumes single deletion and aliases, proof survives reload beyond 30 days', async t => {
  const h = await setup(t);
  h.people.deletePerson(PERSON.id);
  assert.deepEqual(h.people.listPeople(), []);
  await h.drain();
  assert.deepEqual(h.deletes().map(c => c.body), ['p_one', 'alias'].map(id => ({ ownerId: 'old-owner', id })));
  assert.deepEqual(h.queue()[0].ids, []);
  const next = await setup(t, [], localStorage.entries());
  next.time(LIVE + 2 * DAYS);
  next.responses.set(A, new Error('offline'));
  next.people.deletePerson('later');
  await next.drain();
  assert.equal(next.deletes().length, 1);
  assert.equal(next.states().length, 0);
});

test('saved unused proof survives reload inside the receipt window, including moved confirmation', async t => {
  const h = await setup(t);
  await h.drain();
  assert.equal(h.queue()[0].codes[0].checked, true);
  const next = await setup(t, [], localStorage.entries());
  next.responses.set(A, new Error('must not ask again'));
  next.people.deletePerson(PERSON.id);
  await next.drain();
  assert.equal(await next.guard.confirmedMovedAway(), false);
  assert.equal(next.deletes().length, 2);
  assert.equal(next.states().length, 0);
});

test('still usable / safety margin holds; false asked before expiry is not reused afterwards', async t => {
  const h = await setup(t);
  h.time(LIVE + MARGIN - 1);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  h.time(LIVE + MARGIN);
  await h.drain();
  assert.equal(h.deletes().length, 2);
});

test('whole local wipe persists code times and held deletes; boot resumes original owner', async t => {
  const h = await setup(t);
  h.time(LIVE + 1000);
  h.people.deletePerson(PERSON.id);
  h.wipe();
  await h.drain();
  assert.equal(localStorage.getItem(CODES), null);
  assert.equal(h.deletes().length, 0);
  const next = await setup(t, [], { ...localStorage.entries(), 'lumi:anonId': 'new-owner' });
  next.boot(new EventTarget());
  await next.drain();
  assert.equal(next.deletes().length, 2);
  assert.ok(next.deletes().every(c => c.body.ownerId === 'old-owner'));
  assert.ok(!JSON.stringify(next.queue()).includes('PRIVATE'));
});

test('boot and reconnect confirm codes before deletion; saved unused is sufficient after 30 days', async t => {
  const h = await setup(t);
  const target = new EventTarget();
  h.responses.set(A, new Error('offline'));
  h.boot(target);
  await h.drain();
  assert.ok(h.states().length > 0);
  h.responses.delete(A);
  target.dispatchEvent(new Event('online'));
  await h.drain();
  const count = h.states().length;
  h.time(LIVE + 2 * DAYS);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.states().length, count);
  assert.equal(h.deletes().length, 2);
});

test('every code needs final proof; an already confirmed code is never rechecked', async t => {
  const h = await setup(t, [{ id: A, at: LIVE }, { id: B, at: LIVE + LIFE }]);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  const aCount = h.states().filter(c => c.body.id === A).length;
  h.time(LIVE + LIFE + MARGIN);
  await h.drain();
  assert.equal(h.states().filter(c => c.body.id === A).length, aCount);
  assert.equal(h.deletes().length, 2);
});

for (const [name, response] of [
  ['offline', new Error('offline')], ['odd', { taken: 'false' }], ['extra field', { taken: false, expired: true }],
  ['array', []], ['HTTP error', () => ({ status: 500, json: async () => ({ taken: false }) })],
  ['invalid JSON', () => ({ status: 200, json: async () => { throw new SyntaxError('bad'); } })],
]) test(`${name} holds until valid false on reconnect`, async t => {
  const h = await setup(t);
  h.responses.set(A, response);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  h.responses.delete(A);
  await h.drain();
  assert.equal(h.deletes().length, 2);
});

test('unconfirmed 30-day expiry and malformed/empty histories stay held permanently', async t => {
  for (const history of [JSON.stringify([{ id: A, at: LIVE }]), 'broken', '[]', JSON.stringify([{ id: A, at: 0 }])]) {
    const h = await setup(t);
    localStorage.setItem(CODES, history);
    h.time(LIVE + DAYS - MARGIN);
    h.people.deletePerson(PERSON.id);
    await h.drain();
    assert.equal(h.deletes().length, 0);
    h.time(LIVE + 2 * DAYS);
    await h.drain();
    assert.equal(h.deletes().length, 0);
  }
});

test('legacy no-time codes: observe then wait 24 hours, using launch as receipt lower bound', async t => {
  const h = await setup(t, [{ id: A }]);
  h.time(LIVE + 3600_000);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  const next = await setup(t, [], localStorage.entries());
  next.time(LIVE + 3600_000 + MARGIN);
  await next.drain();
  assert.equal(next.deletes().length, 2);
});

test('legacy no-time code first seen too late cannot prove non-use', async t => {
  const h = await setup(t, [{ id: A }]);
  h.time(LIVE + DAYS);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  h.time(LIVE + DAYS + MARGIN);
  await h.drain();
  assert.equal(h.deletes().length, 0);
});

test('old string-only holds recover times from surviving history, or observe legacy codes after wipe', async t => {
  for (const history of [JSON.stringify([{ id: A, at: LIVE }]), null]) {
    const entries = { 'lumi:anonId': 'old-owner', [HOLD]: JSON.stringify([{ ownerId: 'old-owner', codes: [A], ids: ['p_one'], moved: false }]) };
    if (history) entries[CODES] = history;
    const h = await setup(t, [], entries);
    await h.drain();
    if (!history) {
      assert.equal(h.deletes().length, 0);
      h.time(LIVE + 2 * MARGIN);
      await h.drain();
    }
    assert.equal(h.deletes().length, 1);
  }
});

test('any taken true is permanent local-only, including after another code was confirmed unused', async t => {
  const h = await setup(t, [{ id: A, at: LIVE }, { id: B, at: LIVE }]);
  h.responses.set(B, { taken: true });
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  assert.equal(h.queue()[0].moved, true);
  assert.deepEqual(h.queue()[0].ids, []);
  h.responses.clear();
  h.time(LIVE + 2 * DAYS);
  h.people.deletePerson('late');
  await h.drain();
  assert.equal(h.deletes().length, 0);
});

test('failed resumed server deletion keeps ids and reuses final code proofs on retry', async t => {
  const h = await setup(t);
  h.failDelete(500);
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.deepEqual(h.queue()[0].ids, ['p_one', 'alias']);
  const count = h.states().length;
  h.failDelete(200);
  await h.drain();
  assert.equal(h.states().length, count);
  assert.deepEqual(h.queue()[0].ids, []);
});

test('a newly issued code, including reuse of an id, invalidates permission before the next delete', async t => {
  const h = await setup(t);
  await h.drain();
  localStorage.setItem(CODES, JSON.stringify([{ id: A, at: LIVE }, { id: A, at: Date.now() }]));
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  h.time(LIVE + 2 * MARGIN);
  await h.drain();
  assert.equal(h.deletes().length, 2);
});

test('false must be asked after expiry, even when the answer arrives after expiry', async t => {
  const h = await setup(t);
  h.time(LIVE + MARGIN - 1);
  let release;
  h.responses.set(A, () => new Promise(resolve => { release = resolve; }));
  h.people.deletePerson(PERSON.id);
  const pending = h.guard.retryMoveDeleteHolds();
  h.time(LIVE + MARGIN);
  release({ status: 200, json: async () => ({ taken: false }) });
  await pending;
  assert.equal(h.deletes().length, 0);
  h.responses.delete(A);
  await h.drain();
  assert.equal(h.deletes().length, 2);
});

test('false just before receipt cutoff confirms; an answer crossing cutoff stays held', async t => {
  const safe = await setup(t);
  safe.time(LIVE + DAYS - MARGIN - 1);
  safe.people.deletePerson(PERSON.id);
  await safe.drain();
  assert.equal(safe.deletes().length, 2);
  const late = await setup(t);
  late.time(LIVE + DAYS - MARGIN - 1);
  late.responses.set(A, () => {
    late.time(LIVE + DAYS - MARGIN);
    return { status: 200, json: async () => ({ taken: false }) };
  });
  late.people.deletePerson(PERSON.id);
  await late.drain();
  assert.equal(late.deletes().length, 0);
});

test('new code while a state check is pending prevents resumed deletion', async t => {
  const h = await setup(t);
  let release;
  h.responses.set(A, () => new Promise(resolve => { release = resolve; }));
  h.people.deletePerson(PERSON.id);
  const pending = h.guard.retryMoveDeleteHolds();
  localStorage.setItem(CODES, JSON.stringify([{ id: A, at: LIVE }, { id: B, at: Date.now() }]));
  release({ status: 200, json: async () => ({ taken: false }) });
  await pending;
  assert.equal(h.deletes().length, 0);
  assert.deepEqual(h.states().map(c => c.body.id), [A, B], 'new code is asked in the same pass');
  h.responses.delete(A); // only the newly made code still needs proof
  h.time(LIVE + 2 * MARGIN);
  await h.drain();
  assert.equal(h.deletes().length, 2);
});

test('a code made during a delete send is checked before the next send', async t => {
  const h = await setup(t);
  const fetch = globalThis.fetch;
  globalThis.fetch = (url, init) => {
    const result = fetch(url, init);
    if (new URL(url).searchParams.get('action') === 'delete') {
      h.guard.rememberMoveCode('old-owner', { id: B, at: Date.now() });
    }
    return result;
  };
  h.people.deletePerson(PERSON.id);
  await h.guard.retryMoveDeleteHolds();
  assert.deepEqual(h.deletes().map(c => c.body.id), [PERSON.id]);
  assert.deepEqual(h.states().map(c => c.body.id), [A, B]);
  assert.deepEqual(h.queue()[0].ids, ['alias']);
});

for (const failure of ['429', 'offline', 'timeout']) test(`${failure} ends state asking for the whole retry pass`, async t => {
  const h = await setup(t, [{ id: A, at: LIVE }, { id: B, at: LIVE }]);
  const third = 'c'.repeat(32);
  h.guard.rememberMoveCode('another-owner', { id: third, at: LIVE });
  if (failure === '429') h.responses.set(A, () => ({ status: 429, json: async () => ({ taken: false }) }));
  if (failure === 'offline') h.responses.set(A, new Error('offline'));
  if (failure === 'timeout') {
    h.responses.set(A, () => new Promise(() => {}));
    t.mock.timers.enable({ apis: ['setTimeout'] });
  }
  h.people.deletePerson(PERSON.id);
  const pending = h.guard.retryMoveDeleteHolds();
  if (failure === 'timeout') t.mock.timers.tick(5001);
  await pending;
  assert.deepEqual(h.states().map(c => c.body.id), [A]);
  assert.equal(h.deletes().length, 0);
  h.responses.delete(A);
  await h.drain();
  assert.deepEqual(h.states().map(c => c.body.id), [A, A, B, third]);
  assert.equal(h.deletes().length, 2);
});

test('no answer times out; a late false cannot confirm, but a fresh valid answer resumes', async t => {
  const h = await setup(t);
  let release;
  h.responses.set(A, () => new Promise(resolve => { release = resolve; }));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  h.people.deletePerson(PERSON.id);
  const pending = h.guard.retryMoveDeleteHolds();
  t.mock.timers.tick(5001);
  await pending;
  release({ status: 200, json: async () => ({ taken: false }) });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.deletes().length, 0);
  h.responses.delete(A);
  await h.drain();
  assert.equal(h.deletes().length, 2);
});

test('more than five codes all resolve and a revoked earlier code still needs final false', async t => {
  const codes = Array.from({ length: 8 }, (_, i) => ({ id: String(i).repeat(32), at: LIVE }));
  const h = await setup(t, codes);
  h.responses.set(codes[0].id, new Error('offline'));
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.equal(h.deletes().length, 0);
  assert.equal(new Set(h.states().map(c => c.body.id)).size, 1);
  h.responses.clear();
  await h.drain();
  assert.equal(new Set(h.states().map(c => c.body.id)).size, 8);
  assert.equal(h.deletes().length, 2);
});
