// No network: actual client modules, controlled storage, state replies and clock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const HOLD = 'lumi:moveDeleteHold', CODES = 'lumi:moveCodes';
const A = 'a'.repeat(32), B = 'b'.repeat(32);
const LIVE = Date.parse('2026-12-28T09:12:00+09:00');
const PERSON = { id: 'p_one', serverIds: ['alias'], nickname: 'PRIVATE', birth: '1990-01-01' };
let serial = 0;
function storage(entries = {}) {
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
const settle = () => new Promise(resolve => setImmediate(resolve));
function blockStorage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('blocked'); } });
  t.after(() => Object.defineProperty(globalThis, 'localStorage', descriptor));
}
async function setup(t, codes = [{ id: A, at: LIVE }]) {
  let now = LIVE;
  t.mock.method(Date, 'now', () => now);
  globalThis.localStorage = storage({ 'lumi:anonId': 'owner', 'lumi:people': JSON.stringify([PERSON]),
    ...(codes ? { [CODES]: JSON.stringify(codes) } : {}) });
  globalThis.sessionStorage = storage();
  const calls = [], answers = new Map(), payloads = new Map();
  globalThis.fetch = async (url, init) => {
    const action = new URL(url).searchParams.get('action'), body = JSON.parse(init.body);
    calls.push({ action, body });
    let data = { ok: true };
    if (action === 'state') {
      const value = answers.get(body.id);
      if (value instanceof Error) throw value;
      data = { taken: value ?? false };
    }
    if (action === 'put') { payloads.set(body.id, body.data); data = { seconds: 600 }; }
    if (action === 'take') { data = { data: payloads.get(body.id) }; answers.set(body.id, true); }
    if (action === 'list') data = { people: [PERSON, { ...PERSON, id: 'alias' }] };
    return { status: 200, ok: true, json: async () => data };
  };
  const guardUrl = moduleUrl('./moveDeleteHold.js');
  const guard = await import(guardUrl);
  const peopleUrl = moduleUrl('./savedPeople.js', { './moveDeleteHold.js': guardUrl, './identity.js': moduleUrl('./identity.js') });
  const people = await import(peopleUrl);
  const move = await import(moduleUrl('./moveData.js', { './moveDeleteHold.js': guardUrl, './savedPeople.js': peopleUrl }));
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const start = app.indexOf('function clearAllLocal() {');
  const wipeSource = app.slice(start, app.indexOf('\n}', start) + 2);
  const noops = Object.fromEntries([...wipeSource.matchAll(/^  (\w+)\(\);/gm)].map(m => [m[1], () => {}]));
  const deps = { ...noops, clearPeople: people.clearPeople, MOVE_DELETE_HOLD: HOLD, preserveMoveDeleteHolds: guard.preserveMoveDeleteHolds };
  const wipe = new Function(...Object.keys(deps), wipeSource + '\nreturn clearAllLocal;')(...Object.values(deps));
  const drain = async () => { await settle(); await guard.retryMoveDeleteHolds(); await people.flushDeleteSync(); await settle(); };
  return { guard, people, move, calls, answers, wipe, drain, time: n => { now = n; },
    deletes: () => calls.filter(c => c.action === 'delete'), clears: () => calls.filter(c => c.action === 'clear') };
}

for (const whole of [false, true]) for (const answer of [true, new Error('offline')]) {
  test(`corrected slow clock: saved unused is rechecked on ${whole ? 'all' : 'single'} delete (${answer === true ? 'taken' : 'no answer'})`, async t => {
    const h = await setup(t, null);
    const made = await h.move.makeMoveCode();
    assert.ok(made.code);
    const code = JSON.parse(localStorage.getItem(CODES))[0];
    h.time(LIVE + 3600_000); // correcting the phone clock did not expire the server's ten-minute code
    await h.drain();
    assert.equal(JSON.parse(localStorage.getItem(HOLD))[0].codes[0].checked, true);
    localStorage.setItem(CODES, JSON.stringify([code, { id: B, at: LIVE }]));
    h.answers.set(code.id, answer);
    h.people.deletePerson(PERSON.id);
    if (whole) h.wipe();
    await h.drain();
    assert.deepEqual(h.deletes(), []);
    assert.deepEqual(h.people.listPeople(), []);
    assert.ok(h.calls.filter(c => c.action === 'state' && c.body.id === code.id).length >= 2);
  });
}

for (const confirmed of [true, false]) test(`A to B to A resets ${confirmed ? 'moved proof' : 'unconfirmed history and pending ids'}`, async t => {
  const h = await setup(t, null);
  const phoneA = localStorage;
  const out = await h.move.makeMoveCode();
  globalThis.localStorage = storage();
  assert.deepEqual(await h.move.takeMoveCode(out.code), { ok: true });
  const phoneB = localStorage;
  globalThis.localStorage = phoneA;
  if (!confirmed) {
    const code = JSON.parse(localStorage.getItem(CODES))[0];
    h.answers.set(code.id, new Error('offline'));
    await h.people.retryDeleteSync([{ body: { ownerId: 'owner', id: 'old-pending' } }]);
    await h.drain();
  }
  assert.equal(await h.move.movedAway(), confirmed);
  globalThis.localStorage = phoneB;
  const back = await h.move.makeMoveCode();
  globalThis.localStorage = phoneA;
  assert.deepEqual(await h.move.takeMoveCode(back.code), { ok: true });
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.deepEqual(h.deletes().map(c => c.body.id), [PERSON.id, 'alias']);
  assert.equal(await h.move.movedAway(), false);
  assert.ok(!JSON.parse(localStorage.getItem(HOLD)).some(row => row.ownerId === 'owner'));
});

for (const mode of ['getter', 'getItem']) test(`blocked localStorage ${mode}: never-moved phone still sends deletion`, async t => {
  const h = await setup(t, null);
  if (mode === 'getter') blockStorage(t);
  else localStorage.getItem = () => { throw new Error('blocked'); };
  const person = h.people.savePerson({ nickname: 'memory', birth: '1990-01-01' }, { local: true });
  h.people.deletePerson(person.id);
  await h.drain();
  assert.deepEqual(h.deletes().map(c => c.body.id), [person.id]);
});

test('code made in this session stays guarded when storage becomes blocked before any check', async t => {
  const h = await setup(t, null);
  assert.ok((await h.move.makeMoveCode()).code);
  const code = JSON.parse(localStorage.getItem(CODES))[0];
  h.answers.set(code.id, new Error('offline'));
  blockStorage(t);
  await h.people.retryDeleteSync([{ body: { ownerId: 'owner', id: PERSON.id } }]);
  await h.drain();
  assert.deepEqual(h.deletes(), []);
  assert.ok(h.calls.some(c => c.action === 'state' && c.body.id === code.id), 'session remembers and checks the code');
});

for (const moved of [true, false]) test(`birthday clear and merged retry share the delete gate (${moved ? 'moved' : 'uncertain'})`, async t => {
  const h = await setup(t);
  h.answers.set(A, moved ? true : new Error('offline'));
  await h.drain();
  h.people.updatePerson(PERSON.id, { birth: '' });
  await h.drain();
  assert.equal(h.people.getPerson(PERSON.id).birth, '');
  assert.deepEqual(h.clears(), []);
  await h.people.pullMergeBirths();
  const target = new EventTarget();
  h.people.installBirthClearRetry(target);
  target.dispatchEvent(new Event('online'));
  await h.drain();
  assert.deepEqual(h.clears(), []);
  assert.deepEqual(h.deletes(), []);
  if (!moved) {
    h.time(LIVE + 700_000);
    h.answers.set(A, false);
    await h.drain();
    assert.deepEqual(h.clears().map(c => c.body.id), [PERSON.id, 'alias']);
    assert.deepEqual(h.deletes(), [], 'a held clear must never become a person delete');
  }
});

for (const moved of [true, false]) test(`merged birthday retry alone obeys the gate (${moved ? 'moved' : 'uncertain'})`, async t => {
  const h = await setup(t);
  h.answers.set(A, moved ? true : new Error('offline'));
  await h.drain();
  localStorage.setItem('lumi:people', JSON.stringify([{ ...PERSON, birth: '', droppedBirths: [PERSON.birth] }]));
  await h.people.pullMergeBirths();
  await h.drain();
  assert.deepEqual(h.clears(), []);
  assert.deepEqual(h.deletes(), []);
});

test('each alias send rechecks every code while the window is open', async t => {
  const h = await setup(t, [{ id: A, at: LIVE }, { id: B, at: LIVE }]);
  h.time(LIVE + 700_000);
  const fetch = globalThis.fetch;
  globalThis.fetch = (url, init) => {
    const result = fetch(url, init);
    if (new URL(url).searchParams.get('action') === 'delete') h.answers.set(B, true);
    return result;
  };
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.deepEqual(h.deletes().map(c => c.body.id), [PERSON.id]);
  assert.equal(h.calls.filter(c => c.action === 'state' && c.body.id === A).length, 2);
  assert.equal(h.calls.filter(c => c.action === 'state' && c.body.id === B).length, 2);
});
