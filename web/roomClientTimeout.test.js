/**
 * 관측: 실제 roomClient/poller 모듈 + 가짜 fetch/시계. 서버·실브라우저는 보지 않는다.
 * 원자료: node:test stdout. 소스 추출/파싱 없음. 시간과 응답을 고정한다.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, getRoom, joinRoom } from './roomClient.js';
import { startPolling } from './poller.js';

const real = {
  fetch: globalThis.fetch,
  setTimeout: globalThis.setTimeout,
  clearTimeout: globalThis.clearTimeout,
  AbortController: globalThis.AbortController,
  AbortSignal: globalThis.AbortSignal,
};
let timers;
let sequence;
const flush = () => new Promise(resolve => real.setTimeout(resolve, 0));
const pending = () => new Promise(() => {});
function deadline() {
  const entries = [...timers.entries()].filter(([, timer]) => timer.ms >= 15000 && timer.ms <= 20000);
  assert.equal(entries.length, 1, '방 요청마다 15~20초 제한시간 하나가 필요하다');
  return entries[0];
}
function fire(id) {
  const timer = timers.get(id);
  assert.ok(timer, '실행할 타이머가 없다');
  timers.delete(id);
  timer.fn();
}

beforeEach(() => {
  timers = new Map();
  sequence = 0;
  globalThis.setTimeout = (fn, ms) => {
    const id = ++sequence;
    timers.set(id, { fn, ms });
    return id;
  };
  globalThis.clearTimeout = id => timers.delete(id);
});
afterEach(() => Object.assign(globalThis, real));

for (const [action, request] of [
  ['create', () => createRoom({ kind: 'party' })],
  ['get', () => getRoom('room-test')],
  ['join', () => joinRoom({ roomId: 'room-test', birth: '1990-01-01' })],
]) {
  for (const legacy of [false, true]) {
    test(`timeout ${action}: fetch 정지 → network_error (${legacy ? 'Abort API 없음' : 'AbortController 있음'})`, async () => {
      if (legacy) {
        globalThis.AbortController = undefined;
        globalThis.AbortSignal = undefined;
      }
      let options;
      globalThis.fetch = (_url, init) => { options = init; return pending(); };
      const result = request();
      const [id] = deadline();
      const rejection = assert.rejects(result, new RegExp(`network_error: ${action}`));
      fire(id);
      await rejection;
      assert.equal(timers.size, 0, '완료 뒤 제한시간 타이머 정리');
      if (legacy) assert.equal(options.signal, undefined);
      else assert.equal(options.signal.aborted, true, '지원 브라우저는 요청도 취소');
    });
  }
}

for (const [action, request] of [
  ['create', () => createRoom()],
  ['get', () => getRoom('room-test')],
]) {
  test(`timeout ${action}: 헤더 수신 뒤 JSON body 정지도 제한시간에 포함`, async () => {
    globalThis.fetch = async () => ({ status: 200, json: pending });
    const result = request();
    await flush();
    const [id] = deadline();
    const rejection = assert.rejects(result, new RegExp(`network_error: ${action}`));
    fire(id);
    await rejection;
    assert.equal(timers.size, 0);
  });
}

test('timeout: 성공·서버 오류·통신 오류·파싱 오류의 기존 계약과 타이머 정리', async () => {
  for (const body of [{ id: 'room-test' }, { error: 'db_error' }, { error: 'room_not_found' }]) {
    globalThis.fetch = async () => ({ status: body.error ? 500 : 200, json: async () => body });
    assert.deepEqual(await getRoom('room-test'), body);
    assert.equal(timers.size, 0);
  }
  globalThis.fetch = async () => { throw new TypeError('offline'); };
  await assert.rejects(createRoom(), /network_error: create/);
  assert.equal(timers.size, 0);
  globalThis.fetch = async () => ({ status: 502, json: async () => { throw new SyntaxError('bad json'); } });
  await assert.rejects(getRoom('room-test'), /bad_response: get \(502\)/);
  assert.equal(timers.size, 0);
});

test('timeout: 취소 API 없는 환경에서 늦게 온 성공이 실패 결과를 뒤집지 않는다', async () => {
  globalThis.AbortController = undefined;
  globalThis.AbortSignal = undefined;
  let finish;
  globalThis.fetch = () => new Promise(resolve => { finish = resolve; });
  const result = getRoom('room-test');
  const [id] = deadline();
  const rejection = assert.rejects(result, /network_error: get/);
  fire(id);
  await rejection;
  finish({ status: 200, json: async () => ({ id: 'late' }) });
  await flush();
  await assert.rejects(result, /network_error: get/);
  assert.equal(timers.size, 0);
});

test('timeout: 실제 폴러가 실패 뒤 재시도하고 성공 시 서버 간격으로 복귀한다', async () => {
  const failures = [];
  const updates = [];
  let calls = 0;
  globalThis.fetch = () => {
    calls += 1;
    return calls === 1 ? pending() : Promise.resolve({
      status: 200, json: async () => ({ id: 'room-test', nextPollMs: 5000 }),
    });
  };
  const handle = startPolling(() => getRoom('room-test'), {
    pauseWhenHidden: false,
    onError: (error, count) => failures.push([error.message, count]),
    onUpdate: result => updates.push(result.id),
  });
  try {
    handle.poke();
    assert.equal(calls, 1, '요청 중 poke는 요청을 겹치지 않는다');
    const [id] = deadline();
    fire(id);
    await flush();
    assert.deepEqual(failures, [['network_error: get', 1]]);
    assert.equal(timers.size, 1);
    const [retryId, retry] = [...timers.entries()][0];
    assert.equal(retry.ms, 2500);
    fire(retryId);
    await flush();
    assert.deepEqual(updates, ['room-test']);
    assert.equal(calls, 2);
    assert.equal(timers.size, 1);
    assert.equal([...timers.values()][0].ms, 5000);
  } finally {
    handle.stop();
  }
  assert.equal(timers.size, 0);
});
