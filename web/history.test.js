/**
 * LUMI — web/history.js 유닛테스트 (node --test, 무의존).
 * Node 환경엔 localStorage 없음 → safeStorage null → in-memory 폴백 경로를 검증.
 * 프라이버시(생일·id 미저장) · FIFO/dedupe · delta 판정/선택 결정론.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSnapshot,
  saveHistory,
  listHistory,
  getHistory,
  deltaCell,
  pickDeltaLine,
} from './history.js';

const room2 = {
  id: 'room1',
  members: [
    { id: 'aaa', nickname: 'Kim', birth: '1990-01-01' },
    { id: 'bbb', nickname: 'Lee', birth: '1992-02-02' },
  ],
};
const board2 = { pairScores: { 'aaa-bbb': 80 } };

test('buildSnapshot: 닉네임·점수만 (생일·원시 id 미저장)', () => {
  const snap = buildSnapshot(room2, board2, { date: '2026-07-02', closeFriends: false, anonymousLabel: '익명' });
  assert.equal(snap.roomId, 'room1');
  assert.equal(snap.date, '2026-07-02');
  assert.deepEqual(snap.memberNicknames, ['Kim', 'Lee']);
  assert.equal(snap.topPairs.length, 1);
  assert.deepEqual(Object.keys(snap.topPairs[0]).sort(), ['a', 'b', 'band', 'score']);
  assert.equal(snap.topPairs[0].score, 80);
  assert.equal(snap.topPairs[0].band, 'good');
  assert.equal(snap.closeFriends, false);
  // ★ 프라이버시: 직렬화에 생일·원시 멤버 id 부재.
  const json = JSON.stringify(snap);
  assert.ok(!json.includes('1990-01-01') && !json.includes('1992-02-02'), 'no birth');
  assert.ok(!json.includes('aaa') && !json.includes('bbb'), 'no raw member id');
});

test('buildSnapshot: 닉네임 없는 멤버는 anonymousLabel 폴백', () => {
  const room = {
    id: 'r2',
    members: [
      { id: 'x1', nickname: '', birth: '1990-01-01' },
      { id: 'x2', nickname: '', birth: '1991-01-01' },
    ],
  };
  const snap = buildSnapshot(room, { pairScores: { 'x1-x2': 50 } }, { date: 'd', anonymousLabel: '익명' });
  assert.deepEqual(snap.memberNicknames, ['익명 1', '익명 2']);
  assert.equal(snap.topPairs[0].a, '익명 1');
  assert.equal(snap.topPairs[0].b, '익명 2');
});

test('buildSnapshot: topPairs 점수 내림차순 top 3', () => {
  const room = { id: 'r3', members: [
    { id: 'a', nickname: 'A' }, { id: 'b', nickname: 'B' }, { id: 'c', nickname: 'C' }, { id: 'd', nickname: 'D' },
  ] };
  const board = { pairScores: { 'a-b': 10, 'a-c': 90, 'b-c': 50, 'a-d': 70 } };
  const snap = buildSnapshot(room, board, { date: 'd' });
  assert.deepEqual(snap.topPairs.map((p) => p.score), [90, 70, 50]);
});

test('saveHistory/listHistory: 최신 앞 + roomId dedupe + FIFO 20', () => {
  // in-memory 폴백을 깨끗이: 21건 저장 → 20 유지.
  for (let i = 0; i < 25; i++) {
    saveHistory({ roomId: `room-${i}`, date: 'd', memberNicknames: [], topPairs: [], closeFriends: false });
  }
  const list = listHistory();
  assert.equal(list.length, 20, 'FIFO cap 20');
  assert.equal(list[0].roomId, 'room-24', '최신이 앞');
  // dedupe: 기존 roomId 재저장 → 갱신(중복 아님), 앞으로 이동.
  const before = listHistory().length;
  saveHistory({ roomId: 'room-24', date: 'd2', memberNicknames: ['new'], topPairs: [], closeFriends: true });
  const after = listHistory();
  assert.equal(after.length, before, '중복 생성 안 함');
  assert.equal(after[0].roomId, 'room-24');
  assert.equal(after[0].date, 'd', '모인 날은 처음 값');
  assert.deepEqual(after[0].memberNicknames, ['new'], '갱신됨');
  assert.equal(getHistory('room-24').closeFriends, true);
});

test('deltaCell: 임계 기반 셀 판정', () => {
  assert.equal(deltaCell(70, 80, 'good'), 'rising'); // +10 > 5
  assert.equal(deltaCell(80, 70, 'mid'), 'falling'); // -10 < -5
  assert.equal(deltaCell(80, 82, 'good'), 'steadyHigh'); // |2|<=5, band good
  assert.equal(deltaCell(40, 42, 'mid'), 'steadyLow'); // |2|<=5, band !good
});

test('pickDeltaLine: 결정론 선택 + 빈 팩 폴백', () => {
  const pack = { rising: ['a', 'b', 'c'], falling: [], steadyHigh: [], steadyLow: [] };
  assert.equal(pickDeltaLine(pack, 'rising', 0), 'a');
  assert.equal(pickDeltaLine(pack, 'rising', 4), 'b'); // 4 % 3 = 1
  assert.equal(pickDeltaLine(pack, 'rising', 4), 'b'); // 동일 seed → 동일
  assert.equal(pickDeltaLine(pack, 'falling', 1), ''); // 빈 셀
  assert.equal(pickDeltaLine(null, 'rising', 1), ''); // 팩 없음
});

test('saving the same room again keeps the day of the meetup and takes the new data', () => {
  const save = (date, nick) => saveHistory(buildSnapshot({ id: 'keep-date', members: [{ id: 'aaa', nickname: nick }, { id: 'bbb', nickname: 'Lee' }] }, board2, { date, closeFriends: false, anonymousLabel: '익명' }));
  save('2026-12-22', 'Kim');
  save('2026-12-23', 'Park');
  assert.equal(getHistory('keep-date').date, '2026-12-22');
  assert.deepEqual(getHistory('keep-date').memberNicknames, ['Park', 'Lee']);
});
