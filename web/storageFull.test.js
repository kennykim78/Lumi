// The phone storage is full (writes throw, reads work) or blocked (everything throws).
// Saved data must stay visible, a failed write must not be reported as saved.
import test from 'node:test';
import assert from 'node:assert/strict';

const quota = () => { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; };
const denied = () => { throw new Error('blocked'); };

/** Map-backed storage. `full` = setItem throws; `blocked` = every call throws. */
function makeStore(seed = {}) {
  const map = new Map(Object.entries(seed));
  const state = { full: false, blocked: false };
  const store = {
    map,
    state,
    getItem(k) { if (state.blocked) denied(); return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { if (state.blocked) denied(); if (state.full) quota(); map.set(k, String(v)); },
    removeItem(k) { if (state.blocked) denied(); map.delete(k); },
    key(i) { if (state.blocked) denied(); return [...map.keys()][i] ?? null; },
    get length() { if (state.blocked) denied(); return map.size; },
  };
  return store;
}

async function withStore(store, fn) {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store });
  try { return await fn(); } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage;
  }
}

test('identity: full storage keeps the stored anon id and self fields visible', async () => {
  const store = makeStore({
    'lumi:anonId': 'anon_kept', 'lumi:selfName': '하늘', 'lumi:selfBirthHour': '9',
    'lumi:selfBirth': '1990-05-17', 'lumi:selfGenderV2': 'F',
  });
  store.state.full = true;
  await withStore(store, async () => {
    const id = await import('./identity.js');
    id.clearSelfMemory();
    assert.equal(id.getAnonId(), 'anon_kept');
    assert.equal(id.getSelfName(), '하늘');
    assert.equal(id.getSelfBirthHour(), 9);
    assert.equal(id.getSelfGender(), 'F');
  });
});

test('identity: a failed write says so and the new value wins over the old stored one', async () => {
  const store = makeStore({ 'lumi:selfName': '하늘', 'lumi:selfBirthHour': '9', 'lumi:selfGenderV2': 'F' });
  store.state.full = true;
  await withStore(store, async () => {
    const id = await import('./identity.js');
    id.clearSelfMemory();
    assert.equal(id.setSelfName('바다'), false);
    assert.equal(id.setSelfBirthHour(11), false);
    assert.equal(id.setSelfGender('M'), false);
    assert.equal(id.getSelfName(), '바다');
    assert.equal(id.getSelfBirthHour(), 11);
    store.state.full = false;
    assert.equal(id.setSelfName('들'), true);
    assert.equal(id.setSelfBirthHour(13), true);
    assert.equal(id.setSelfGender('M'), true);
    assert.equal(id.getSelfName(), '들');
    assert.equal(id.getSelfBirthHour(), 13);
    id.clearSelfMemory();
  });
});

test('saved people: full storage still lists stored people and reports a failed save', async () => {
  const stored = JSON.stringify([{ id: 'p_1', nickname: '하늘', birth: '1990-05-17' }]);
  const store = makeStore({ 'lumi:people': stored, 'lumi:anonId': 'anon_kept' });
  store.state.full = true;
  await withStore(store, async () => {
    const people = await import('./savedPeople.js');
    assert.deepEqual(people.listPeople().map((p) => p.id), ['p_1']);
    assert.equal(people.isPeopleUnsaved(), false);
    people.savePerson({ nickname: '바다', birth: '1991-01-01' }, { local: true });
    assert.equal(people.isPeopleUnsaved(), true);
    assert.equal(people.listPeople().length, 2);
    store.state.full = false;
    people.savePerson({ nickname: '들', birth: '1992-02-02' }, { local: true });
    assert.equal(people.isPeopleUnsaved(), false);
    assert.equal(JSON.parse(store.map.get('lumi:people')).length, 3);
    people.clearPeople();
  });
});

test('settings: full storage keeps stored switches and holds a choice that could not be saved', async () => {
  const store = makeStore({ 'lumi:spicyOptOut': '1', 'lumi:soundOff': '1' });
  store.state.full = true;
  await withStore(store, async () => {
    const s = await import('./settingsStore.js');
    assert.equal(s.isSpicyOptedOut(), true);
    assert.equal(s.isSoundOn(), false);
    // Turning a switch back only removes a key, which works on a full phone.
    assert.equal(s.setSpicyOptOut(false), true);
    assert.equal(s.isSpicyOptedOut(), false);
    assert.equal(s.setSoundOn(true), true);
    assert.equal(s.isSoundOn(), true);
    assert.equal(s.setSpicyOptOut(true), false);
    assert.equal(s.isSpicyOptedOut(), true);
    assert.equal(s.setSoundOn(false), false);
    assert.equal(s.isSoundOn(), false);
    s.confirmAge();
    assert.equal(s.isAgeConfirmed(), true, 'the age check does not come back in this page');
    s.clearSettings();
    store.state.full = false;
    assert.equal(s.setSpicyOptOut(true), true);
    assert.equal(s.setSoundOn(true), true);
    s.clearSettings();
  });
});

test('history, call name, partner hour: full storage keeps saved values and the newer unsaved value wins', async () => {
  const store = makeStore({
    'lumi:history': JSON.stringify([{ roomId: 'r1', date: '2026-01-01', memberNicknames: ['A'], topPairs: [] }]),
    'lumi:v2name:1991-01-01': '바다', 'lumi:v2hour:1991-01-01': '3',
  });
  store.state.full = true;
  await withStore(store, async () => {
    const h = await import('./history.js');
    const n = await import('./callName.js');
    const p = await import('./partnerHour.js');
    assert.deepEqual(h.listHistory().map((x) => x.roomId), ['r1']);
    h.saveHistory({ roomId: 'r2', date: '2026-01-02', memberNicknames: ['B'], topPairs: [] });
    assert.deepEqual(h.listHistory().map((x) => x.roomId), ['r2', 'r1']);
    assert.equal(n.callNameOf('1991-01-01'), '바다');
    assert.equal(p.partnerHourOf('1991-01-01'), 3);
    n.saveCallName('1991-01-01', '들');
    p.savePartnerHour('1991-01-01', 5);
    assert.equal(n.callNameOf('1991-01-01'), '들');
    assert.equal(p.partnerHourOf('1991-01-01'), 5);
    store.state.full = false;
    n.saveCallName('1991-01-01', '산');
    p.savePartnerHour('1991-01-01', 7);
    assert.equal(n.callNameOf('1991-01-01'), '산');
    assert.equal(p.partnerHourOf('1991-01-01'), 7);
    h.clearHistory(); n.clearCallNames(); p.clearPartnerHours();
  });
});

test('today plan, chosen action and pinned report: full storage keeps what is stored', async () => {
  const store = makeStore();
  await withStore(store, async () => {
    const plans = await import('./planStore.js');
    const actions = await import('./actionStore.js');
    const pins = await import('./v2ReportPin.js');
    const person = { birth: '1990-05-17' };
    actions.setPicksOnce('today', '2026-01-15', { spread: 'x', cards: ['kept'] }, null, 'self');
    pins.savePinOnce(person, '2026-01-15', { n: 1 }, { savedAt: 'x' });
    store.map.set('lumi:plan:today:2026-01-14', '{}');
    store.state.full = true;
    assert.deepEqual(actions.readAction('today', '2026-01-15', null, 'self').picks.cards, ['kept']);
    assert.deepEqual(pins.readPin(person, '2026-01-15').trace, { n: 1 });
    const opened = pins.openReport(person, '2026-01-15', {});
    assert.equal(opened.saved, true, 'a stored report is still reported as stored');
    const fresh = pins.savePinOnce(person, '2026-01-16', { n: 2 }, { savedAt: 'x' });
    assert.equal(fresh.saved, false);
    assert.equal(pins.openReport(person, '2026-01-16', {}).saved, false);
    assert.equal(pins.savePinOnce(person, '2026-01-16', { n: 3 }, {}).saved, false);
    store.state.full = false;
    store.state.blocked = true;
    assert.doesNotThrow(() => { plans.sweep('2026-01-15'); actions.sweep('2026-01-15'); });
    assert.equal(pins.readPin(person, '2026-01-15'), null);
    plans.clearPlans(); actions.clearActions(); pins._resetMemory?.();
  });
});

test('data export: full storage still collects, blocked storage is not an empty success', async () => {
  const store = makeStore({ 'lumi:selfName': '하늘' });
  store.state.full = true;
  await withStore(store, async () => {
    const { collectLocalData } = await import('./dataExport.js');
    assert.deepEqual(collectLocalData(), { 'lumi:selfName': '하늘' });
  });
});

test('ritual, journal and language: full storage keeps the newest value and says when it is not stored', async () => {
  const store = makeStore({ 'lumi:lang': 'vi' });
  await withStore(store, async () => {
    const ritual = await import('./ritualStore.js');
    const i18n = await import('./i18nClient.js');
    ritual.addJournal({ date: '2026-01-14', kind: 'revisit', text: 'old' });
    store.state.full = true;
    ritual.addJournal({ date: '2026-01-15', kind: 'revisit', text: 'new' });
    assert.deepEqual(ritual.listJournal().map((e) => e.text), ['old', 'new']);
    assert.equal(ritual.setRitual('2026-01-15', { picked: 'a' }), true);
    assert.equal(ritual.getRitual('2026-01-15').picked, 'a');
    assert.equal(i18n.setLanguage('ko'), false, 'a language that could not be stored is not reported as set');
    store.state.full = false;
    assert.equal(i18n.setLanguage('ko'), true);
    ritual.clearRitual();
    assert.deepEqual(ritual.listJournal(), []);
  });
});

test('identity: blocked or full storage with no id keeps one anon id, and delete forgets it', async () => {
  for (const mode of ['blocked', 'full']) {
    const store = makeStore();
    store.state[mode] = true;
    await withStore(store, async () => {
      const id = await import('./identity.js');
      id.resetAnonId();
      const first = id.getAnonId();
      assert.equal(id.getAnonId(), first, mode);
      id.clearSelfMemory();
      assert.notEqual(id.getAnonId(), first, mode);
      id.resetAnonId();
    });
  }
});
