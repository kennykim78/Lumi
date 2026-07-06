/**
 * LUMI — poller 백오프 유닛 테스트 (node --test) ★ O5
 *
 * 커버:
 *   - 연속 실패 → 다음 폴링 지연이 ×1.5 씩 증가(백오프), 상한 20s 로 클램프.
 *   - 성공 tick → 실패 카운트 0 리셋 + 지연을 base(또는 서버 nextPollMs)로 복원(자동 재개).
 *   - onError 가 (err, failCount) 로 연속 실패 횟수를 노출.
 *   - 서버 nextPollMs 회귀 0: 성공 시 서버 지시형 간격 우선.
 *   - poke(): 대기 타이머 취소 후 즉시 1회 재시도(수동 재시도 버튼).
 *
 * setTimeout/clearTimeout 를 스텁으로 대체해 스케줄된 지연(ms)을 관찰한다. Node 엔 document
 * 가 없어 pauseWhenHidden 경로는 자동 비활성(hasDoc=false).
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startPolling } from './poller.js';

/** setTimeout 스텁: 예약 지연을 기록하고, 대기 콜백을 수동 발화(fire)로 실행. */
function makeHarness() {
  const realSetTimeout = global.setTimeout;
  const realClearTimeout = global.clearTimeout;
  const delays = [];
  let pending = null;
  global.setTimeout = (cb, ms) => {
    delays.push(ms);
    pending = cb;
    return 1;
  };
  global.clearTimeout = () => {
    pending = null;
  };
  return {
    delays,
    /** 대기 중인 예약 콜백(다음 tick)을 실행. */
    fire() {
      const cb = pending;
      pending = null;
      if (cb) cb();
    },
    hasPending() {
      return pending !== null;
    },
    /** 모든 마이크로태스크를 비운다(실제 매크로태스크 1턴). */
    flush() {
      return new Promise((r) => realSetTimeout(r, 0));
    },
    restore() {
      global.setTimeout = realSetTimeout;
      global.clearTimeout = realClearTimeout;
    },
  };
}

let h;
beforeEach(() => {
  h = makeHarness();
});
afterEach(() => {
  h.restore();
});

test('연속 실패 → 백오프로 지연이 ×1.5씩 증가', async () => {
  const handle = startPolling(() => Promise.reject(new Error('offline')), {
    intervalMs: 2500,
    pauseWhenHidden: false,
  });
  await h.flush(); // 즉시 tick(실패1) → delays[0]
  h.fire();
  await h.flush(); // tick(실패2) → delays[1]
  h.fire();
  await h.flush(); // tick(실패3) → delays[2]

  assert.equal(h.delays[0], 2500); // 실패1: base
  assert.equal(h.delays[1], 2500 * 1.5); // 실패2: ×1.5
  assert.equal(h.delays[2], 2500 * 1.5 * 1.5); // 실패3: ×1.5^2
  handle.stop();
});

test('백오프는 상한 20s 로 클램프', async () => {
  const handle = startPolling(() => Promise.reject(new Error('offline')), {
    intervalMs: 2500,
    pauseWhenHidden: false,
  });
  await h.flush();
  for (let i = 0; i < 12; i++) {
    h.fire();
    await h.flush();
  }
  const last = h.delays[h.delays.length - 1];
  assert.equal(last, 20000); // 충분히 실패하면 상한 20000 로 수렴
  handle.stop();
});

test('성공 tick → 실패 카운트/지연 리셋(자동 재개)', async () => {
  let calls = 0;
  const handle = startPolling(
    () => {
      calls += 1;
      return calls <= 2 ? Promise.reject(new Error('offline')) : Promise.resolve({ ok: true });
    },
    { intervalMs: 2500, pauseWhenHidden: false }
  );
  await h.flush(); // 실패1 → 2500
  h.fire();
  await h.flush(); // 실패2 → 3750
  h.fire();
  await h.flush(); // 성공 → base 복원

  assert.equal(h.delays[0], 2500);
  assert.equal(h.delays[1], 3750);
  assert.equal(h.delays[2], 2500); // 성공 시 base 로 리셋
  handle.stop();
});

test('onError 가 (err, failCount) 로 연속 실패 횟수 노출', async () => {
  const counts = [];
  const handle = startPolling(() => Promise.reject(new Error('offline')), {
    intervalMs: 2500,
    pauseWhenHidden: false,
    onError: (_err, failCount) => counts.push(failCount),
  });
  await h.flush();
  h.fire();
  await h.flush();
  h.fire();
  await h.flush();

  assert.deepEqual(counts, [1, 2, 3]);
  handle.stop();
});

test('서버 nextPollMs 회귀 0 — 성공 시 서버 지시형 간격 우선', async () => {
  const handle = startPolling(() => Promise.resolve({ nextPollMs: 5000 }), {
    intervalMs: 2500,
    pauseWhenHidden: false,
  });
  await h.flush(); // 성공 → 서버 5000

  assert.equal(h.delays[0], 5000);
  handle.stop();
});

test('poke() → 즉시 1회 재시도(fn 재호출)', async () => {
  let calls = 0;
  const handle = startPolling(
    () => {
      calls += 1;
      return Promise.reject(new Error('offline'));
    },
    { intervalMs: 2500, pauseWhenHidden: false }
  );
  await h.flush(); // 즉시 tick 1회
  assert.equal(calls, 1);

  handle.poke(); // 대기 타이머 취소 후 즉시 tick
  await h.flush();
  assert.equal(calls, 2); // 재시도로 fn 재호출
  handle.stop();
});
