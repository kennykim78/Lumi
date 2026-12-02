import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as packs from './v2Pack.js';
import * as people from './savedPeople.js';

const originalFetch = globalThis.fetch;
const originalAbortController = globalThis.AbortController;
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
const pending = Symbol('pending');
const never = () => new Promise(() => {});
const response = (data) => ({ ok: true, json: async () => data });
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

function makeStorage() {
  const values = new Map();
  return {
    failPeopleWrites: false,
    getItem: (key) => values.get(key) ?? null,
    setItem(key, value) {
      if (key === 'lumi:people' && this.failPeopleWrites) throw new Error('quota');
      values.set(key, String(value));
    },
    removeItem: (key) => values.delete(key),
  };
}

beforeEach(() => {
  packs._resetV2Cache();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: makeStorage() });
  people.clearPeople();
});
afterEach(() => {
  people.clearPeople();
  if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
  else delete globalThis.localStorage;
  globalThis.fetch = originalFetch;
  globalThis.AbortController = originalAbortController;
  packs._resetV2Cache();
});

// 가짜 시계로 18초 경계를 즉시 검사한다. 멈춘 Promise 자체를 await하지 않아 수정 전에도 종료한다.
async function expectTimeout(t, start, expected) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let result = pending;
  start().then((value) => { result = value; }, (error) => { result = error; });
  await flush();
  t.mock.timers.tick(17999);
  await flush();
  assert.equal(result, pending, '제한시간 전에는 대기한다');
  t.mock.timers.tick(1);
  await flush();
  assert.deepEqual(result, expected, '18초 경계에서 실패값으로 끝나야 한다');
}

test('A1·A2 실제 제한시간은 18000ms', () => {
  assert.equal(packs.V2_PACK_TIMEOUT_MS, 18000);
  assert.equal(people.POST_ACTION_TIMEOUT_MS, 18000);
});

for (const [label, start, expected] of [
  ['A1', () => packs.loadV2Pack('step'), null],
  ['A2', () => people.requestInviteToken('p_test'), { error: 'network' }],
]) {
  test(`${label} 늦은 응답의 본문도 요청 시작부터 18초 안에 끝난다`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    let resolveFetch;
    let readBody = false;
    globalThis.fetch = () => new Promise((resolve) => { resolveFetch = resolve; });
    let result = pending;
    start().then((value) => { result = value; }, (error) => { result = error; });
    t.mock.timers.tick(17999);
    resolveFetch({ ok: true, json: () => { readBody = true; return never(); } });
    await flush();
    assert.equal(readBody, true);
    assert.equal(result, pending);
    t.mock.timers.tick(1);
    await flush();
    assert.deepEqual(result, expected, '본문 읽기에 별도의 18초를 더 주지 않는다');
  });
}

for (const phase of ['fetch', 'json']) {
  test(`A1 ${phase} 무한 대기 → null · 실패 뒤 새 fetch · 성공은 캐시`, async (t) => {
    let calls = 0;
    let signal;
    const pack = { 'step.test': 'ok' };
    globalThis.fetch = (_url, init) => {
      calls++;
      signal = init.signal;
      if (calls > 1) return Promise.resolve(response(pack));
      return phase === 'fetch' ? never() : Promise.resolve({ ok: true, json: never });
    };
    await expectTimeout(t, () => packs.loadV2Pack('step'), null);
    assert.equal(signal?.aborted, true, '요청 취소도 전달한다');
    assert.deepEqual(await packs.loadV2Pack('step'), pack);
    assert.equal(await packs.loadV2Pack('step'), pack);
    assert.equal(calls, 2);
  });
}

test('A1 AbortController 없어도 무한 대기는 null', async (t) => {
  globalThis.AbortController = undefined;
  globalThis.fetch = never;
  await expectTimeout(t, () => packs.loadV2Pack('step'), null);
});

for (const failure of ['network', 'parse', 'http', 'shape']) {
  test(`A1 ${failure} 실패는 null · 다음 호출 재시도`, async () => {
    let calls = 0;
    const pack = { 'step.test': 'ok' };
    globalThis.fetch = async () => {
      if (++calls > 1) return response(pack);
      if (failure === 'network') throw new Error('offline');
      if (failure === 'parse') return { ok: true, json: async () => { throw new SyntaxError('json'); } };
      return failure === 'http' ? { ok: false } : response([]);
    };
    assert.equal(await packs.loadV2Pack('step'), null);
    assert.equal(await packs.loadV2Pack('step'), pack);
    assert.equal(calls, 2);
  });
}

test('A1 목록 밖 이름·로케일은 동기 예외 유지', () => {
  globalThis.fetch = () => assert.fail('잘못된 이름으로 요청하면 안 된다');
  assert.throws(() => packs.loadV2Pack('unknown'), /unknown pack/);
  assert.throws(() => packs.loadV2Pack('step', 'unknown'), /unknown locale/);
});

for (const phase of ['fetch', 'json']) {
  test(`A2 ${phase} 무한 대기 → network · 요청 취소`, async (t) => {
    let signal;
    globalThis.fetch = (_url, init) => {
      signal = init.signal;
      return phase === 'fetch' ? never() : Promise.resolve({ json: never });
    };
    await expectTimeout(t, () => people.requestInviteToken('p_test'), { error: 'network' });
    assert.equal(signal?.aborted, true);
  });
}

test('A2 AbortController 없어도 무한 대기는 network', async (t) => {
  globalThis.AbortController = undefined;
  globalThis.fetch = never;
  await expectTimeout(t, () => people.requestInviteToken('p_test'), { error: 'network' });
});

test('A2 성공·서버 오류·네트워크·파싱 응답 규약 유지', async () => {
  for (const data of [{ token: 'test-token' }, { error: 'not_found' }]) {
    globalThis.fetch = async () => response(data);
    assert.deepEqual(await people.requestInviteToken('p_test'), data);
  }
  globalThis.fetch = async () => { throw new Error('offline'); };
  assert.deepEqual(await people.requestInviteToken('p_test'), { error: 'network' });
  globalThis.fetch = async () => ({ json: async () => { throw new SyntaxError('json'); } });
  assert.deepEqual(await people.requestInviteToken('p_test'), { error: 'bad_response' });
});

test('A3 setItem 실패 뒤 저장한 사람이 목록에 남는다', () => {
  const first = people.savePerson({ nickname: 'first', birth: '1990-01-01' }, { local: true });
  localStorage.failPeopleWrites = true;
  const second = people.savePerson({ nickname: 'second', birth: '1991-01-01' }, { local: true });
  assert.deepEqual(JSON.parse(localStorage.getItem('lumi:people')), [first], '저장소는 이전 목록 그대로');
  assert.deepEqual(people.listPeople(), [first, second], '메모리의 최신 목록을 읽어야 한다');
  const third = people.savePerson({ nickname: 'third', birth: '1992-01-01' }, { local: true });
  assert.deepEqual(people.listPeople(), [first, second, third]);
});

test('A3 쓰기 복구 시 메모리 목록을 저장하고 이후 저장소 값을 읽는다', () => {
  localStorage.failPeopleWrites = true;
  const first = people.savePerson({ nickname: 'first', birth: '1990-01-01' }, { local: true });
  localStorage.failPeopleWrites = false;
  const second = people.savePerson({ nickname: 'second', birth: '1991-01-01' }, { local: true });
  assert.deepEqual(JSON.parse(localStorage.getItem('lumi:people')), [first, second]);
  localStorage.setItem('lumi:people', JSON.stringify([second]));
  assert.deepEqual(people.listPeople(), [second], '성공한 쓰기는 메모리 우선 표시를 푼다');
});

test('A3 clearPeople은 메모리와 폴백 표시까지 지운다', () => {
  localStorage.failPeopleWrites = true;
  people.savePerson({ nickname: 'first', birth: '1990-01-01' }, { local: true });
  people.clearPeople();
  assert.deepEqual(people.listPeople(), []);
  localStorage.failPeopleWrites = false;
  const stored = { id: 'p_existing', nickname: 'stored', birth: '1991-01-01' };
  localStorage.setItem('lumi:people', JSON.stringify([stored]));
  assert.deepEqual(people.listPeople(), [stored]);
});

test('A3 저장소 완전 차단 시 기존 메모리 저장·삭제 유지', () => {
  localStorage.setItem = () => { throw new Error('blocked'); };
  const saved = people.savePerson({ nickname: 'blocked', birth: '1990-01-01' }, { local: true });
  assert.deepEqual(people.listPeople(), [saved]);
  people.clearPeople();
  assert.deepEqual(people.listPeople(), []);
});
