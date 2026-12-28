// No sockets or servers: actual client functions, stubbed fetch/storage, extracted app deletion/boot hooks.
// Every scenario is also run against the exact pre-0579 sources and must reject an assertion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeMoveDeleteHold } from '../tools/measure/0579-move-delete-hold.mjs';

const HOLD = 'lumi:moveDeleteHold';
const CODE = 'a'.repeat(32);
const PERSON = { id: 'p_person', nickname: 'PRIVATE_NAME', birth: '1981-02-03', serverIds: ['b'.repeat(32)] };
const settle = () => new Promise(resolve => setImmediate(resolve));
let serial = 0;
function storage(entries = {}) {
  const data = new Map(Object.entries(entries));
  return {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
    key: i => [...data.keys()][i] ?? null,
    get length() { return data.size; },
    entries: () => Object.fromEntries(data),
  };
}
function source(file, old) {
  const text = readFileSync(new URL(file, import.meta.url), 'utf8');
  return old ? beforeMoveDeleteHold('web/' + file.slice(2), text) : text;
}
function moduleUrl(file, old, overrides = {}) {
  const base = new URL(file, import.meta.url);
  const code = source(file, old)
    .replace(/from '(\.[^']+)'/g, (_, rel) => `from '${overrides[rel] || new URL(rel, base).href}'`)
    .replaceAll('import.meta.url', JSON.stringify(base.href));
  return 'data:text/javascript;base64,' + Buffer.from(code + `\n// instance ${serial++}`).toString('base64');
}

async function setup(old, entries) {
  globalThis.localStorage = storage(entries || {
    'lumi:anonId': 'owner-old', 'lumi:people': JSON.stringify([PERSON]),
    'lumi:moveCodes': JSON.stringify([{ id: CODE, at: Date.now() }]),
    'lumi:selfName': 'PRIVATE_NAME', 'lumi:selfBirth': '1981-02-03', 'other:keep': 'yes',
  });
  globalThis.sessionStorage = storage({ 'lumi:session': 'private', 'other:keep': 'yes' });
  globalThis.location = { hash: '#/settings' };
  const calls = [];
  const state = { answer: { taken: false }, status: 200, error: null, jsonError: false };
  globalThis.fetch = async (url, init) => {
    const action = new URL(url).searchParams.get('action');
    const body = JSON.parse(init.body);
    calls.push({ action, body });
    if (action === 'state') {
      if (state.error) throw state.error;
      return { status: state.status, json: async () => {
        if (state.jsonError) throw new SyntaxError('bad JSON');
        return state.answer;
      } };
    }
    if (action === 'put') return { status: state.status, json: async () => ({ seconds: 600 }) };
    return { status: 200, ok: true, json: async () => ({ ok: true }) };
  };
  const guardUrl = moduleUrl('./moveDeleteHold.js', false);
  const guard = old ? {
    MOVE_DELETE_HOLD: HOLD, preserveMoveDeleteHolds() {}, installMoveDeleteRetry() {},
    retryMoveDeleteHolds: async () => {},
  } : await import(guardUrl);
  const peopleUrl = moduleUrl('./savedPeople.js', old, { './moveDeleteHold.js': guardUrl });
  const people = await import(peopleUrl);
  const moveUrl = moduleUrl('./moveData.js', old, { './moveDeleteHold.js': guardUrl, './savedPeople.js': peopleUrl });
  const move = await import(moveUrl);
  const app = source('./app.js', old);
  const wipeSource = app.slice(app.indexOf('function clearAllLocal() {'), app.indexOf('\n}', app.indexOf('function clearAllLocal() {')) + 2);
  const noops = Object.fromEntries([...wipeSource.matchAll(/^  (\w+)\(\);/gm)].map(m => [m[1], () => {}]));
  const wipeDeps = { ...noops, clearPeople: people.clearPeople, MOVE_DELETE_HOLD: HOLD, preserveMoveDeleteHolds: guard.preserveMoveDeleteHolds };
  const wipe = new Function(...Object.keys(wipeDeps), wipeSource + '\nreturn clearAllLocal;')(...Object.values(wipeDeps));
  const confirmSource = app.slice(app.indexOf('let _deletionAsked = false;'), app.indexOf('\n}', app.indexOf('async function confirmSettingsDeletion()')) + 2)
    .replace("import('./moveData.js')", `import('${moveUrl}')`);
  const deps = {
    flag: () => false, keepOn: () => false, t: x => x, confirmDialog: async () => true,
    listPeople: people.listPeople, deletePerson: people.deletePerson, pushForget() {},
    clearAllLocal: wipe, restartAfterDataDeletion: async () => {}, reportDeleteSync: people.flushDeleteSync,
  };
  const confirm = new Function(...Object.keys(deps), confirmSource + '\nreturn confirmSettingsDeletion;')(...Object.values(deps));
  // Execute the actual boot prefix up to the first existing service, without starting any service.
  const bootAt = app.indexOf('export async function boot() {') + 'export async function boot() {'.length;
  const prefix = app.slice(bootAt, app.indexOf('enableDeferredFonts(document);', bootAt));
  const boot = target => new Function('window', 'installMoveDeleteRetry', prefix)(target, guard.installMoveDeleteRetry);
  const drain = async () => { await settle(); await guard.retryMoveDeleteHolds(); await people.flushDeleteSync(); await settle(); };
  return { state, calls, people, move, guard, wipe, confirm, boot, drain,
    deleted: () => calls.filter(c => c.action === 'delete'),
    queue: () => JSON.parse(localStorage.getItem(HOLD) || '[]'),
  };
}

function branch(name, scenario) {
  test(name + ' (pre-change must fail)', async t => {
    await scenario(false, t);
    await assert.rejects(() => scenario(true, t), { name: 'AssertionError' });
  });
}

branch('never made a code: identical single/all delete; making a code activates the hold even with flag off', async old => {
  const h = await setup(old, { 'lumi:anonId': 'owner-old', 'lumi:people': JSON.stringify([PERSON]) });
  assert.equal(h.people.deletePerson(PERSON.id), true);
  await h.drain();
  assert.deepEqual(h.deleted().map(c => c.body), [PERSON.id, ...PERSON.serverIds].map(id => ({ ownerId: 'owner-old', id })));
  assert.equal(h.calls.some(c => c.action === 'state'), false);
  localStorage.setItem('lumi:people', JSON.stringify([PERSON]));
  h.calls.length = 0;
  await h.confirm();
  assert.equal(h.deleted().length, 2);
  assert.deepEqual(localStorage.entries(), {});
  localStorage.setItem('lumi:anonId', 'owner-old');
  localStorage.setItem('lumi:people', JSON.stringify([PERSON]));
  localStorage.setItem('lumi:moveCodes', JSON.stringify([{ id: CODE, at: Date.now() }]));
  h.state.error = new Error('offline');
  h.calls.length = 0;
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.deepEqual(h.deleted(), []);
});

for (const [name, response] of [
  ['offline', { error: new TypeError('offline') }],
  ['timeout', { error: Object.assign(new Error('timeout'), { name: 'TimeoutError' }) }],
  ['HTTP error even with taken true', { status: 500, answer: { taken: true } }],
  ['bad JSON', { jsonError: true }],
  ['null', { answer: null }], ['array', { answer: [] }],
  ['odd boolean', { answer: { taken: 'true' } }],
  ['contradictory response', { answer: { taken: true, error: 'failed' } }],
  ['usable code is not final non-use', { answer: { taken: false } }],
  ['invented expiry field is not a server contract', { answer: { taken: false, expired: true } }],
]) branch('single delete holds: ' + name, async old => {
  const h = await setup(old);
  Object.assign(h.state, response);
  assert.equal(h.people.deletePerson(PERSON.id), true);
  assert.deepEqual(h.people.listPeople(), [], 'local delete is synchronous');
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue()[0].ids, [PERSON.id, ...PERSON.serverIds]);
  const raw = localStorage.getItem(HOLD);
  assert.ok(!raw.includes(PERSON.nickname) && !raw.includes(PERSON.birth));
});

branch('confirmed moved single delete: local only, pending identifiers discarded, proof survives offline/reload', async old => {
  const h = await setup(old);
  h.state.answer = { taken: true };
  h.people.deletePerson(PERSON.id);
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue(), [{ ownerId: 'owner-old', codes: [], ids: [], moved: true }]);
  const reload = await setup(old, localStorage.entries());
  reload.state.error = new Error('offline');
  assert.equal(await reload.move.movedAway(), true);
  await reload.people.retryDeleteSync([{ body: { ownerId: 'owner-old', id: PERSON.id } }]);
  assert.deepEqual(reload.calls, []);
});

branch('confirmed moved whole-phone deletion stays local with the feature flag off', async old => {
  const h = await setup(old);
  h.state.answer = { taken: true };
  await h.confirm();
  await h.drain();
  assert.equal(localStorage.getItem('lumi:people'), null);
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue(), [{ ownerId: 'owner-old', codes: [], ids: [], moved: true }]);
});

branch('no response at all: local deletion immediate, bounded check holds even a late false reply', async (old, t) => {
  const h = await setup(old);
  let release;
  const fetch = globalThis.fetch;
  globalThis.fetch = (url, init) => new URL(url).searchParams.get('action') === 'state'
    ? new Promise(resolve => { release = () => resolve({ status: 200, json: async () => ({ taken: false }) }); })
    : fetch(url, init);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    h.people.deletePerson(PERSON.id);
    assert.deepEqual(h.people.listPeople(), []);
    assert.deepEqual(h.deleted(), []);
    t.mock.timers.tick(5001);
    await settle();
    assert.deepEqual(h.queue()[0].ids, [PERSON.id, ...PERSON.serverIds]);
    release();
    await settle();
    assert.deepEqual(h.deleted(), []);
    assert.deepEqual(h.queue()[0].ids, [PERSON.id, ...PERSON.serverIds]);
  } finally { t.mock.timers.reset(); }
});

branch('any used code wins over false and failed checks; overlapping checks keep all held ids', async old => {
  const h = await setup(old);
  localStorage.setItem('lumi:moveCodes', JSON.stringify([{ id: CODE, at: 0 }, { id: 'd'.repeat(32), at: 0 }]));
  const fetch = globalThis.fetch;
  globalThis.fetch = (url, init) => new URL(url).searchParams.get('action') === 'state' && JSON.parse(init.body).id !== CODE
    ? Promise.resolve({ status: 200, json: async () => ({ taken: true }) }) : fetch(url, init);
  h.people.deletePerson(PERSON.id);
  const retry = h.guard.retryMoveDeleteHolds();
  h.people.deletePerson('another');
  await retry;
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue(), [{ ownerId: 'owner-old', codes: [], ids: [], moved: true }]);
});

branch('all data delete survives wipe and a real module reload; app start/reconnect recheck original owner only', async old => {
  const h = await setup(old);
  h.state.error = new Error('offline');
  await h.confirm();
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.equal(localStorage.getItem('lumi:people'), null);
  assert.equal(localStorage.getItem('lumi:anonId'), null);
  assert.equal(localStorage.getItem('lumi:moveCodes'), null);
  assert.deepEqual(sessionStorage.entries(), { 'other:keep': 'yes' });
  assert.deepEqual(Object.keys(localStorage.entries()).sort(), [HOLD, 'other:keep'].sort());
  const reload = await setup(old, { ...localStorage.entries(), 'lumi:anonId': 'owner-new' });
  const net = new EventTarget();
  reload.boot(net);
  await settle();
  assert.equal(reload.calls.filter(c => c.action === 'state').length, 1, 'retry before onboarding finishes');
  assert.deepEqual(reload.queue()[0].ids, [PERSON.id, ...PERSON.serverIds]);
  reload.state.answer = { taken: true };
  net.dispatchEvent(new Event('online'));
  await reload.drain();
  assert.deepEqual(reload.deleted(), []);
  assert.deepEqual(reload.queue(), [{ ownerId: 'owner-old', codes: [], ids: [], moved: true }]);
  assert.equal(localStorage.getItem('lumi:anonId'), 'owner-new');
});

branch('history older than 30 days, malformed or empty is never permission to send', async old => {
  for (const history of [JSON.stringify([{ id: CODE, at: 0 }]), 'broken', '{}', '[]']) {
    const h = await setup(old);
    localStorage.setItem('lumi:moveCodes', history);
    await h.confirm();
    await h.drain();
    assert.deepEqual(h.deleted(), [], history);
    assert.equal(h.queue()[0].ownerId, 'owner-old');
  }
});

branch('manual retries cannot bypass move checks', async old => {
  const h = await setup(old);
  await h.people.retryDeleteSync([{ body: { ownerId: 'owner-old', id: PERSON.id } }]);
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue()[0].ids, [PERSON.id]);
});

branch('late create alias after local wipe is also held', async old => {
  const h = await setup(old);
  let release;
  const fetch = globalThis.fetch;
  globalThis.fetch = (url, init) => new URL(url).searchParams.get('action') === 'create'
    ? new Promise(resolve => { release = () => resolve({ json: async () => ({ id: 'c'.repeat(32) }) }); })
    : fetch(url, init);
  const p = h.people.savePerson({ nickname: 'LATE', birth: '1992-03-04' });
  h.people.deletePerson(p.id);
  h.wipe();
  release();
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.ok(h.queue()[0].ids.includes('c'.repeat(32)));
});

branch('queue persistence retried after wipe frees storage', async old => {
  const h = await setup(old);
  const set = localStorage.setItem;
  localStorage.setItem = (k, v) => {
    if (k === HOLD && localStorage.getItem('lumi:selfName')) throw new Error('quota');
    return set(k, v);
  };
  await h.confirm();
  await h.drain();
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue()[0].ids, [PERSON.id, ...PERSON.serverIds]);
});

branch('queue survives a full local wipe even when session storage is unavailable', async old => {
  const h = await setup(old);
  globalThis.sessionStorage = undefined;
  const set = localStorage.setItem;
  localStorage.setItem = (k, v) => {
    if (k === HOLD && localStorage.getItem('lumi:selfName')) throw new Error('quota');
    return set(k, v);
  };
  h.people.deletePerson(PERSON.id);
  h.wipe();
  assert.deepEqual(h.deleted(), []);
  assert.deepEqual(h.queue()[0].ids, [PERSON.id, ...PERSON.serverIds]);
  await h.drain();
});

branch('new codes retain old evidence beyond five codes and 30 days; failed upload is still uncertain', async old => {
  const h = await setup(old);
  const original = Array.from({ length: 6 }, (_, i) => ({ id: String(i).repeat(32), at: 0 }));
  localStorage.setItem('lumi:moveCodes', JSON.stringify(original));
  h.state.status = 500;
  await h.move.makeMoveCode();
  const saved = JSON.parse(localStorage.getItem('lumi:moveCodes'));
  assert.deepEqual(saved.slice(0, 6), original);
  assert.equal(saved.length, 7, 'persist attempt before a put reply can be lost');
});

branch('full history storage prevents an untracked usable code upload', async old => {
  const h = await setup(old);
  const set = localStorage.setItem;
  localStorage.setItem = (k, v) => { if (k === 'lumi:moveCodes') throw new Error('quota'); return set(k, v); };
  assert.deepEqual(await h.move.makeMoveCode(), { error: 'network' });
  assert.equal(h.calls.some(c => c.action === 'put'), false);
});

branch('move payload never carries deletion holds; replacing a phone preserves its own held owner', async old => {
  const h = await setup(old);
  localStorage.setItem(HOLD, JSON.stringify([{ ownerId: 'source-pending', codes: [CODE], ids: ['source-id'], moved: false }]));
  let payload;
  const fetch = globalThis.fetch;
  globalThis.fetch = (url, init) => {
    const action = new URL(url).searchParams.get('action');
    if (action === 'put') payload = JSON.parse(init.body).data;
    if (action === 'take') return Promise.resolve({ status: 200, json: async () => ({ data: payload }) });
    return fetch(url, init);
  };
  const made = await h.move.makeMoveCode();
  assert.ok(made.code);
  globalThis.localStorage = storage({
    'lumi:anonId': 'receiver-old-owner',
    'lumi:people': JSON.stringify([{ ...PERSON, id: 'receiver-person' }]),
    'lumi:moveCodes': JSON.stringify([{ id: 'e'.repeat(32), at: Date.now() }]),
    [HOLD]: JSON.stringify([{ ownerId: 'receiver-pending', codes: [], ids: ['receiver-id'], moved: false }]),
  });
  assert.deepEqual(await h.move.takeMoveCode(made.code), { ok: true });
  await h.drain();
  assert.deepEqual(h.deleted(), [], 'replacement cleanup must not bypass a previous move');
  assert.equal(h.queue().some(r => r.ownerId === 'source-pending'), false);
  assert.deepEqual(h.queue().find(r => r.ownerId === 'receiver-pending').ids, ['receiver-id']);
  assert.deepEqual(h.queue().find(r => r.ownerId === 'receiver-old-owner').ids, ['receiver-person', ...PERSON.serverIds]);
});
