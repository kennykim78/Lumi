/**
 * reportsStore.test.js — 로컬 구매 이력(W3-4) 계약(무DOM · node --test).
 * localStorage 미존재 환경 → in-memory 폴백 경로를 검증(dedupe·FIFO·최신순·claimToken 보관).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { saveReport, listReports, latestReport, getReportRecord, clearReports } from './reportsStore.js';

// 각 테스트는 순차 실행 — 폴백 배열이 프로세스 전역이라 앞 테스트가 남긴 상태에 유의.
// 유일 pairKey 로 격리(전역 폴백 오염 회피).

test('saveReport: 저장 후 listReports 최신 앞', () => {
  saveReport({ pairKey: 'k-a1', orderId: 'o1', claimToken: 't1' });
  saveReport({ pairKey: 'k-a2', orderId: 'o2', claimToken: 't2' });
  const list = listReports();
  assert.equal(list[0].pairKey, 'k-a2', '최신 저장이 앞');
  assert.equal(list[0].claimToken, 't2', 'claimToken 보관');
  assert.ok(typeof list[0].ts === 'number', 'ts 기록');
});

test('saveReport: pairKey dedupe(재구매 갱신·중복 0)', () => {
  saveReport({ pairKey: 'k-dup', orderId: 'oX', claimToken: 'tX' });
  saveReport({ pairKey: 'k-dup', orderId: 'oY', claimToken: 'tY' });
  const same = listReports().filter((r) => r.pairKey === 'k-dup');
  assert.equal(same.length, 1, 'pairKey 중복 제거');
  assert.equal(same[0].orderId, 'oY', '최신 orderId 로 갱신');
});

test('saveReport: pairKey/orderId 없으면 무시', () => {
  /* ★2026-09-07(지시 `0202`) — **필수는 `pairKey` 하나로 줄었다.** 결제가 사라져 `orderId` 가 없다.
   *   ⇒ 「`orderId` 없으면 무시」를 그대로 두면 **핀이 통째로 안 걸린다**(실브라우저에서 실제로 그랬다). */
  const before = listReports().length;
  saveReport({ pairKey: '', orderId: 'o' });
  saveReport({ orderId: 'o' });          // pairKey 가 없다 → 여전히 무시
  saveReport(null);
  assert.equal(listReports().length, before, '무효 입력 저장 안 됨');
  // ★그리고 **주문 없이도 저장된다**(핀은 「본 것」을 지킨다 · 15장 §0 v2).
  saveReport({ pairKey: 'k-noorder' });
  const rec = listReports().find((r) => r.pairKey === 'k-noorder');
  assert.ok(rec, 'orderId 없이도 저장돼야 한다');
  assert.equal(rec.orderId, null, '자리는 남는다(결제가 돌아오면 채워진다)');
});

test('latestReport / getReportRecord', () => {
  saveReport({ pairKey: 'k-last', orderId: 'oL', claimToken: 'tL', pair: { a: { birth: '1990-01-01' }, b: { birth: '1992-02-02' }, ctx: '2026-07-06' } });
  const latest = latestReport();
  assert.equal(latest.pairKey, 'k-last', 'latestReport = 최신');
  assert.ok(latest.pair && latest.pair.ctx === '2026-07-06', 'pair 재계산 정보 보관');
  const rec = getReportRecord('k-last');
  assert.equal(rec.orderId, 'oL', 'pairKey 로 조회');
  assert.equal(getReportRecord('nope'), null, '미존재 → null');
});

test('saveReport: meta(O7 버전 스탬프) 보관 · 부재 시 null', () => {
  saveReport({ pairKey: 'k-meta', orderId: 'oM', meta: { engineVersion: '1.0.0', packVersions: { report: 5 } } });
  const rec = getReportRecord('k-meta');
  assert.equal(rec.meta.engineVersion, '1.0.0', 'engineVersion 보관');
  assert.equal(rec.meta.packVersions.report, 5, 'packVersions.report 보관');
  // meta 미지정(구레코드 경로) → null 로 정규화(재열람 시 graceful 스탬프 생략).
  saveReport({ pairKey: 'k-nometa', orderId: 'oN' });
  assert.equal(getReportRecord('k-nometa').meta, null, 'meta 부재 → null');
});

test('clearReports: in-memory 폴백까지 비운다(데이터 삭제·claimToken 잔존 0)', () => {
  saveReport({ pairKey: 'k-clear', orderId: 'oC', claimToken: 'secret', pair: { a: { birth: '1990-01-01' }, b: { birth: '1992-02-02' }, ctx: '2026-07-06' } });
  assert.ok(listReports().length > 0, '삭제 전 이력 존재');
  clearReports();
  assert.equal(listReports().length, 0, 'clearReports 후 이력 0(폴백 _memory 초기화)');
  assert.equal(latestReport(), null, '최신 레코드도 없음');
});

test('full storage: the new report is read back, earlier ones stay, delete removes them', () => {
  const data = new Map();
  let full = false;
  globalThis.localStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { if (full) throw Object.assign(new Error('full'), { name: 'QuotaExceededError' }); data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
  try {
    saveReport({ pairKey: 'k-full', when: '2026-01-01' });
    saveReport({ pairKey: 'k-other' });
    full = true;
    assert.equal(saveReport({ pairKey: 'k-full', when: '2026-02-02' }).saved, false);
    assert.equal(getReportRecord('k-full').when, '2026-02-02', 'the report just seen');
    assert.ok(getReportRecord('k-other'), 'earlier reports stay listed');
    clearReports();
    assert.equal(listReports().length, 0, 'delete works on a full storage');
  } finally {
    delete globalThis.localStorage;
  }
});
