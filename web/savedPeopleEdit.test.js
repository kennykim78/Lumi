/**
 * 저장한 사람 수정(updatePerson) — id·태그·생시 유지 · 중복 병합 금지 · pull-merge 가 수정을 덮지 않음 ·
 * 이름을 바꿔도 지난 모임이 따라옴. 화면(시트·포커스·240px)은 여기서 안 본다.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listPeople, savePerson, setPersonLocalFields, getPerson, updatePerson, historyNames, pullMergeBirths } from './savedPeople.js';
import { saveReplayMembers } from './boardReplay.js';

let calls;
let serverPeople;

beforeEach(async () => {
  await new Promise((r) => setImmediate(r)); // requests still in line from the test before go out first
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
  calls = [];
  serverPeople = [];
  globalThis.fetch = (url, init) => {
    calls.push({ action: new URL(String(url)).searchParams.get('action'), body: JSON.parse(init.body) });
    return Promise.resolve({ ok: true, status: 200, json: async () => ({ people: serverPeople }) });
  };
});

const add = (nickname, birth, relation = 'friend') => savePerson({ nickname, birth, relation }, { local: true });

test('수정해도 id·태그·생시가 남고, 서버에는 같은 id 로 태그·생시 없이 보낸다', () => {
  const a = add('지훈', '1990-01-01');
  setPersonLocalFields(a.id, { tags: ['calm'], birthHour: 13 });
  const r = updatePerson(a.id, { nickname: '지후', birth: '1991-02-02', relation: 'work' });
  assert.equal(r.person.id, a.id);
  assert.deepEqual(r.person.tags, ['calm']);
  assert.equal(r.person.birthHour, 13);
  assert.equal(listPeople().length, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].action, 'create');
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['birth', 'id', 'nickname', 'ownerId', 'relation']);
  assert.equal(calls[0].body.id, a.id);
});

test('다른 사람의 이름+생일로는 못 바꾼다(병합 0 · 요청 0)', () => {
  add('지훈', '1990-01-01');
  const b = add('서연', '1992-03-03');
  const before = JSON.stringify(listPeople());
  assert.deepEqual(updatePerson(b.id, { nickname: '지훈', birth: '1990-01-01' }), { error: 'duplicate' });
  assert.equal(JSON.stringify(listPeople()), before);
  assert.equal(calls.length, 0);
});

test('이름만 있는 사람끼리도 같은 이름이면 막고, 자기 값 그대로 저장은 된다', () => {
  add('민수', '');
  const b = add('영희', '');
  assert.equal(updatePerson(b.id, { nickname: '민수' }).error, 'duplicate');
  assert.equal(updatePerson(b.id, { nickname: '영희', relation: 'partner' }).person.relation, 'partner');
  assert.equal(calls.length, 0, '생일 없는 행은 서버가 받지 않는다');
});

test('생일을 생략하면 그대로 둔다(연도만 있는 생일 보존) · 없는 id 는 missing', () => {
  const a = add('A', '1990');
  assert.equal(updatePerson(a.id, { nickname: 'B' }).person.birth, '1990');
  assert.equal(updatePerson('p_none', { nickname: 'x' }).error, 'missing');
});

test('pull-merge: 지운 생일은 서버 옛 값으로 되살아나지 않고, 새 값(초대 완성)은 들어온다', async () => {
  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '1991-01-01' });
  updatePerson(a.id, { birth: '' });
  for (const old of ['1990-01-01', '1991-01-01']) {
    serverPeople = [{ id: a.id, birth: old }];
    assert.equal(await pullMergeBirths(), 0);
    assert.equal(getPerson(a.id).birth, '');
  }
  serverPeople = [{ id: a.id, birth: '1993-05-05' }];
  assert.equal(await pullMergeBirths(), 1);
  assert.equal(getPerson(a.id).birth, '1993-05-05');
});

test('pull-merge: 고친 완전한 생일은 서버 옛 값이 덮지 않는다', async () => {
  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '1995-05-05' });
  serverPeople = [{ id: a.id, birth: '1990-01-01' }];
  assert.equal(await pullMergeBirths(), 0);
  assert.equal(getPerson(a.id).birth, '1995-05-05');
});

test('이름을 바꾸면 옛 이름도 지난 모임 이름이 되고, 다른 사람이 쓰는 이름은 빠진다', () => {
  const a = add('옛이름', '1990-01-01');
  updatePerson(a.id, { nickname: '새이름' });
  assert.deepEqual(historyNames(getPerson(a.id)), ['새이름', '옛이름']);
  assert.deepEqual(saveReplayMembers({ memberNicknames: ['옛이름', '새이름'] }).saved, []);
  add('옛이름', '2000-01-01');
  assert.deepEqual(historyNames(getPerson(a.id)), ['새이름']);
  updatePerson(a.id, { nickname: '옛이름' });
  assert.deepEqual(getPerson(a.id).pastNames, ['새이름']);
});

test('새 글자 키는 ko·vi 양쪽에 있다', () => {
  for (const lang of ['ko', 'vi']) {
    const pack = JSON.parse(readFileSync(new URL(`../i18n/${lang}.json`, import.meta.url), 'utf8'));
    for (const key of ['editTitle', 'editDuplicate']) assert.ok(pack.people[key], `${lang} people.${key}`);
    for (const key of ['edit', 'save']) assert.ok(pack.common[key], `${lang} common.${key}`);
  }
});

test('saving an old result after a rename does not duplicate the person', () => {
  const first = savePerson({ nickname: 'Anh', birth: '1990-01-01' });
  updatePerson(first.id, { nickname: 'Binh' });
  const again = savePerson({ nickname: 'Anh', birth: '1990-01-01' });
  assert.equal(again.id, first.id);
  assert.equal(again.nickname, 'Binh');
  assert.equal(listPeople().filter((p) => p.birth === '1990-01-01').length, 1);
});

/* Server data removal (plan 2b · T4, T6, T8). */
const sent = (action) => calls.filter((c) => c.action === action);

test('clearing a full date sends one clear with only ownerId, id, nickname, relation', () => {
  const nameOnly = add('영희', '');
  updatePerson(nameOnly.id, { nickname: '영' });
  assert.equal(calls.length, 0, 'a name edit without a date sends nothing');

  const a = add('지훈', '1990-01-01', 'work');
  updatePerson(a.id, { birth: '' });
  assert.deepEqual(calls.map((c) => c.action), ['clear']);
  assert.deepEqual(Object.keys(calls[0].body).sort(), ['id', 'nickname', 'ownerId', 'relation']);
  assert.equal(calls[0].body.id, a.id);
  assert.equal(calls[0].body.nickname, '지훈');
  assert.equal(calls[0].body.relation, 'work');
});

test('a full date changed to a year only sends clear, not create', () => {
  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '1990' });
  assert.deepEqual(calls.map((c) => c.action), ['clear']);
  assert.equal('birth' in calls[0].body, false);
});

test('pull-merge: a dropped date still on the server is cleared again, a new date is merged and not cleared', async () => {
  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '' });
  const b = add('B', '1991-01-01');
  updatePerson(b.id, { birth: '' });
  const older = 'a'.repeat(24);
  const stored = JSON.parse(localStorage.getItem('lumi:people'));
  stored.find((p) => p.id === b.id).serverIds = [older];
  localStorage.setItem('lumi:people', JSON.stringify(stored));

  calls = [];
  serverPeople = [{ id: a.id, birth: '1993-05-05' }];
  assert.equal(await pullMergeBirths(), 1);
  assert.equal(getPerson(a.id).birth, '1993-05-05');
  assert.equal(sent('clear').length, 0, 'a new date from an invite is not cleared');

  calls = [];
  serverPeople = [{ id: older, birth: '1991-01-01' }];
  assert.equal(await pullMergeBirths(), 0);
  assert.equal(getPerson(b.id).birth, '');
  assert.deepEqual(sent('clear').map((c) => c.body.id).sort(), [b.id, older].sort());
});

test('same name: the second person can still clear the birth date, and nothing merges', () => {
  const a = add('Sam', '1990-01-01');
  const b = add('Sam', '1991-02-02');
  assert.equal(updatePerson(a.id, { birth: '' }).person.birth, '');
  assert.equal(updatePerson(b.id, { birth: '' }).person.birth, '');
  assert.equal(listPeople().filter((p) => p.nickname === 'Sam').length, 2);
  assert.deepEqual(sent('clear').map((c) => c.body.id), [a.id, b.id]);
});

/* T8: passes before the change. Kept as a lock for the 1-year removal. */
test('pull-merge: a person missing from the server list stays on the device', async () => {
  add('A', '1990-01-01');
  add('B', '');
  const before = JSON.stringify(listPeople());
  serverPeople = [];
  assert.equal(await pullMergeBirths(), 0);
  assert.equal(JSON.stringify(listPeople()), before);
});

/* B10: a clear still waiting is sent again at app start and on reconnect, without opening the people screens. */
const settle = () => new Promise((r) => setImmediate(r));

test('app start and reconnect: a clear lost behind a slow create is sent again, other dates untouched', async () => {
  const answer = globalThis.fetch;
  globalThis.fetch = (url, init) => { answer(url, init); return new Promise(() => {}); }; // create unanswered
  const a = add('A', '1990-01-01');
  savePerson({ nickname: 'A2', birth: '1990-02-02' }, { local: false });
  const slow = savePerson({ nickname: 'S', birth: '1991-01-01' });
  updatePerson(slow.id, { birth: '' });
  assert.equal(sent('clear').length, 0, 'the clear waits for the create');

  const reopened = await import('./savedPeople.js?reopen'); // closed: the waiting clear is gone
  const net = new EventTarget();
  calls = [];
  globalThis.fetch = () => Promise.reject(new TypeError('offline'));
  reopened.installBirthClearRetry(net);
  await settle();
  const stored = localStorage.getItem('lumi:people');

  globalThis.fetch = answer;
  serverPeople = [
    { id: slow.id, birth: '1991-01-01' }, // the create landed late
    { id: a.id, birth: '1993-03-03' },
  ];
  net.dispatchEvent(new Event('online'));
  await settle();
  assert.deepEqual(sent('clear').map((c) => c.body.id), [slow.id]);
  assert.deepEqual(calls.map((c) => c.action), ['list', 'clear']);
  assert.equal(localStorage.getItem('lumi:people'), stored, 'nothing on the phone changes');
});

test('no retry request without a waiting clear, or on a phone that has made a move code', async () => {
  const { installBirthClearRetry } = await import('./savedPeople.js');
  add('B', '');
  add('C', '1990-01-01');
  calls = [];
  installBirthClearRetry(new EventTarget());
  await settle();
  assert.equal(calls.length, 0);

  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '' });
  await settle();
  localStorage.setItem('lumi:moveCodes', JSON.stringify([{ id: 'x', at: 0 }]));
  serverPeople = [{ id: a.id, birth: '1990-01-01' }];
  calls = [];
  const net = new EventTarget();
  installBirthClearRetry(net);
  net.dispatchEvent(new Event('online'));
  await settle();
  assert.equal(calls.length, 0);
});

test('app start while online: list then clear, with no online event', async () => {
  const { installBirthClearRetry } = await import('./savedPeople.js');
  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '' });
  await settle();
  calls = [];
  serverPeople = [{ id: a.id, birth: '1990-01-01' }];
  installBirthClearRetry(new EventTarget());
  await settle();
  assert.deepEqual(calls.map((c) => c.action), ['list', 'clear']);
});

test('the phone moves its records while a retry is on its way: no clear is sent', async () => {
  const { installBirthClearRetry } = await import('./savedPeople.js');
  const answer = globalThis.fetch;
  const held = {};
  globalThis.fetch = (url, init) => {
    const reply = answer(url, init);
    const action = new URL(String(url)).searchParams.get('action');
    if (action !== 'list' && action !== 'create') return reply;
    return new Promise((done) => { held[action] = () => done(reply); });
  };
  const move = () => localStorage.setItem('lumi:moveCodes', JSON.stringify([{ id: 'x', at: 0 }]));
  const a = add('A', '1990-01-01');
  updatePerson(a.id, { birth: '' });
  await settle();
  serverPeople = [{ id: a.id, birth: '1990-01-01' }];

  calls = [];
  installBirthClearRetry(new EventTarget());
  move(); // the list reply is still out
  held.list();
  await settle();
  assert.equal(sent('clear').length, 0, 'moved before the list reply');

  localStorage.removeItem('lumi:moveCodes');
  const b = savePerson({ nickname: 'B', birth: '1991-01-01' });
  updatePerson(b.id, { birth: '' }); // the person's own clear waits behind the create
  serverPeople = [{ id: b.id, birth: '1991-01-01' }];
  calls = [];
  installBirthClearRetry(new EventTarget());
  held.list();
  await settle(); // the retry is queued behind the same create
  move();
  held.create();
  await settle();
  assert.equal(sent('clear').length, 0, 'both the requested clear and its retry obey the move gate');
});

test('the app installs the retry when routing starts', () => {
  const app = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.match(app, /const proceed = \(\) => \{[\s\S]*?installBirthClearRetry\(window\);[\s\S]*?mount\(\);\r?\n  \};/);
});
