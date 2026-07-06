/**
 * LUMI — W7-1 방 kind 분리 유닛 테스트 (node --test)
 *
 * 커버(프론트 fetch 계약만 — api/room.php 는 백엔드가 소유):
 *  - createRoom({kind:'pair'})  → POST body 에 kind:'pair'  (소프트잠금 방).
 *  - createRoom({kind:'party'}) → POST body 에 kind:'party' (모임 방).
 *  - createRoom() (kind 미지정)  → body.kind === undefined  (서버 'party' 폴백 · 기존 파티 호출 회귀 0).
 *
 * fetch 는 전역 스텁(요청 body 캡처). 응답은 성공 shape 고정.
 */
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom } from './roomClient.js';

let _origFetch;
let _lastBody;

beforeEach(() => {
  _origFetch = globalThis.fetch;
  _lastBody = null;
  globalThis.fetch = async (_url, init) => {
    _lastBody = init && init.body ? JSON.parse(init.body) : null;
    return {
      status: 200,
      json: async () => ({ roomId: 'r_test', code: '123456' }),
    };
  };
});

afterEach(() => {
  globalThis.fetch = _origFetch;
});

test('W7-1: createRoom kind=pair → body.kind=pair', async () => {
  await createRoom({ birth: '1990-01-01', kind: 'pair' });
  assert.equal(_lastBody.kind, 'pair');
});

test('W7-1: createRoom kind=party → body.kind=party', async () => {
  await createRoom({ birth: '1990-01-01', kind: 'party' });
  assert.equal(_lastBody.kind, 'party');
});

test('W7-1: createRoom kind 미지정 → body.kind=undefined (서버 party 폴백 · 회귀 0)', async () => {
  await createRoom({ birth: '1990-01-01' });
  assert.equal(_lastBody.kind, undefined);
});
