/**
 * reportsStore.pin.test.js — **v1 리포트 핀의 저장 쪽 잠금**(0324 §3-② · 무DOM · node --test).
 *
 * ★무엇을 잠그나(관측 대상을 먼저 적는다):
 *   P1 `saveReport` 가 **`{saved, reason}` 을 돌려준다**(지금까지 `undefined` — 쓰기 실패가 말없이 메모리로 넘어갔다).
 *   P2 「답」(`answers`)과 계산 날짜(`when`)가 **레코드에 그대로 남는다**(재열람이 그것만 그린다).
 *   P3 가득 차면(`QuotaExceededError`) `saved:false` + 이유 · ⛔**오래된 것을 말없이 지우지 않는다**(있던 레코드 그대로).
 *   P4 답 없는 레코드(옛 꼴)는 `answers:null`·`when:null` 로 읽힌다(판별 = 답의 유무 · 버전 도장 아님).
 *   ── 0326 §3-① 더함(P1~P4 무수정) ── 핀은 **한 번만**(v2 `savePinOnce` 와 같은 규율 · 15장 §0 「리포트는 기록」):
 *   P5 `pinReportOnce` — 같은 `pairKey` 에 **답 있는** 레코드가 있으면 덮지 않는다(`kept:true` · 저장소 바이트 = 답·when·ts·순서 그대로).
 *   P6 `pinReportOnce` — 같은 키에 **답 없는** 옛 레코드만 있으면 덮는다(`kept:false` · 그 키 1 건 · 새 답·when).
 *   ⚠️`saveReport` 자체의 「같은 키 갱신」 규약(`reportsStore.test.js`)은 그대로 — 한 번만은 새 입구의 몫이다.
 * ⛔안 보는 것: 화면(재열람 분기·공유 카드는 `tools/measure/0324-report-pin.mjs` L1~L6 실브라우저 몫) ·
 *   레코드 바이트(같은 자가 실측해 찍는다).
 * ★각 시험 파일은 별 프로세스다 — 가짜 `localStorage` 를 여기서만 세운다(`reportsStore.test.js` 는 메모리 폴백 경로를 본다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/** 가짜 저장소 — `full` 이면 `lumi:reports` 쓰기만 `QuotaExceededError`(탐침 키는 통과). */
function fakeStorage() {
  const m = new Map();
  const s = {
    full: false,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => {
      if (s.full && k === 'lumi:reports') {
        const e = new Error('quota');
        e.name = 'QuotaExceededError';
        throw e;
      }
      m.set(k, String(v));
    },
    removeItem: (k) => { m.delete(k); },
    raw: m,
  };
  return s;
}
const store = fakeStorage();
globalThis.localStorage = store;

const { saveReport, latestReport, listReports, pinReportOnce, storedAnswers, getReportRecord } = await import('./reportsStore.js');

const ANSWERS = {
  report: { score: 61, band: 'mid', sections: [{ key: 'summary', text: 'x' }] },
  forecastPoints: [{ value: 1 }, { value: 2 }],
  weekAction: 'w',
};

test('P1 saveReport 는 {saved, reason} 을 돌려준다', () => {
  const r = saveReport({ pairKey: 'pin-a', pair: null, meta: null, answers: ANSWERS, when: '2026-09-30' });
  assert.deepEqual(r, { saved: true, reason: null });
  const bad = saveReport({ answers: ANSWERS });
  assert.equal(bad.saved, false, 'pairKey 없는 입력 = 저장 안 됨(말한다)');
  assert.equal(typeof bad.reason, 'string');
});

test('P2 답과 when 이 레코드에 그대로 남는다', () => {
  saveReport({ pairKey: 'pin-b', answers: ANSWERS, when: '2026-09-30' });
  const rec = latestReport();
  assert.equal(rec.pairKey, 'pin-b');
  assert.deepEqual(rec.answers, ANSWERS, '답 전부');
  assert.equal(rec.when, '2026-09-30', '계산 날짜');
  /* 실제 저장소 바이트에도 있다(메모리 폴백이 아니라) */
  assert.ok(JSON.parse(store.raw.get('lumi:reports'))[0].answers, '저장소에 답이 있다');
});

test('P3 가득 차면 saved:false + 이유 · 있던 레코드는 말없이 지워지지 않는다', () => {
  const before = JSON.parse(store.raw.get('lumi:reports'));
  store.full = true;
  const r = saveReport({ pairKey: 'pin-c', answers: ANSWERS, when: '2026-09-30' });
  store.full = false;
  assert.equal(r.saved, false);
  assert.equal(r.reason, 'QuotaExceededError');
  assert.deepEqual(JSON.parse(store.raw.get('lumi:reports')), before, '저장소의 옛 레코드 그대로');
});

test('P4 답 없는 옛 레코드는 answers:null · when:null 로 읽힌다', () => {
  saveReport({ pairKey: 'pin-old', orderId: 'ord', claimToken: 'tok' });
  const rec = listReports().find((x) => x.pairKey === 'pin-old');
  assert.equal(rec.answers, null);
  assert.equal(rec.when, null);
});

/* ── 0326 P5·P6 — 새 입구(구조분해에 섞지 않는다: 없으면 `undefined` 로 P5·P6 만 빨갛다) ── */
const ANSWERS2 = {
  report: { score: 12, band: 'caution', sections: [{ key: 'summary', text: 'y' }] },
  forecastPoints: [{ value: 9 }],
  weekAction: 'v',
};

test('P5 같은 키에 답 있는 레코드가 있으면 덮지 않는다(답·when·ts·순서 그대로)', () => {
  assert.equal(typeof pinReportOnce, 'function', 'pinReportOnce 가 있다');
  const first = pinReportOnce({ pairKey: 'pin-p5', answers: ANSWERS, when: '2026-09-30' });
  assert.deepEqual(first, { saved: true, reason: null, kept: false }, '첫 핀 = 새로 저장');
  saveReport({ pairKey: 'pin-p5-next', answers: ANSWERS, when: '2026-09-30' }); // pin-p5 가 맨 앞이 아니게
  const before = store.raw.get('lumi:reports');
  const again = pinReportOnce({ pairKey: 'pin-p5', answers: ANSWERS2, when: '2026-10-01' });
  assert.deepEqual(again, { saved: true, reason: null, kept: true }, '두 번째 = 있던 것 유지');
  assert.equal(store.raw.get('lumi:reports'), before, '저장소 바이트 그대로(답·when·ts·순서)');
});

test('P6 같은 키에 답 없는 옛 레코드만 있으면 덮는다', () => {
  assert.equal(typeof pinReportOnce, 'function', 'pinReportOnce 가 있다');
  saveReport({ pairKey: 'pin-p6', orderId: 'ord6', claimToken: 'tok6' }); // 옛 꼴(답 없음)
  const r = pinReportOnce({ pairKey: 'pin-p6', answers: ANSWERS, when: '2026-09-30' });
  assert.deepEqual(r, { saved: true, reason: null, kept: false }, '옛 레코드는 덮는다');
  const same = listReports().filter((x) => x.pairKey === 'pin-p6');
  assert.equal(same.length, 1, '그 키 1 건');
  assert.deepEqual(same[0].answers, ANSWERS, '새 답');
  assert.equal(same[0].when, '2026-09-30', '새 when');
});

/* P7: a failed pack load yields a report with 0 sections. It must not become the record of the day. */
const EMPTY_ANSWERS = { ...ANSWERS, report: { score: 61, band: 'mid', sections: [] } };

test('P7 pinReportOnce does not save a report with 0 sections', () => {
  const before = store.raw.get('lumi:reports');
  const r = pinReportOnce({ pairKey: 'pin-empty', answers: EMPTY_ANSWERS, when: '2026-12-23' });
  assert.equal(r.saved, false);
  assert.equal(r.kept, false);
  assert.equal(typeof r.reason, 'string');
  assert.equal(store.raw.get('lumi:reports'), before, 'storage untouched');
});

test('P8 an already saved 0-section record counts as no answers and is replaced', () => {
  saveReport({ pairKey: 'pin-poisoned', answers: EMPTY_ANSWERS, when: '2026-12-22' });
  assert.equal(storedAnswers(getReportRecord('pin-poisoned')), null);
  const r = pinReportOnce({ pairKey: 'pin-poisoned', answers: ANSWERS, when: '2026-12-23' });
  assert.deepEqual(r, { saved: true, reason: null, kept: false });
  assert.deepEqual(getReportRecord('pin-poisoned').answers, ANSWERS);
});
