// 저장소가 막힌 기기: 두 번째 열람도 「저장됨」이라고 말하지 않는다(0451③ 검증 지적).
import test from 'node:test';
import assert from 'node:assert/strict';
import { openReport } from './v2ReportPin.js';

test('저장소가 막히면 1회차·2회차 모두 saved=false 이고 두 번째는 다시 계산하지 않는다', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => null, setItem: () => { throw new Error('blocked'); }, removeItem: () => {} },
  });
  try {
    let calls = 0;
    const deps = { judge: () => { calls += 1; return { marker: 1 }; }, packs: {}, savedAt: '2026-12-02' };
    const person = { birth: '1985-03-02' };
    const first = openReport(person, '2026-12-02', deps);
    const second = openReport(person, '2026-12-02', deps);
    assert.equal(first.saved, false);
    assert.equal(second.saved, false);
    assert.equal(second.fresh, false);
    assert.equal(calls, 1);
  } finally {
    if (had) Object.defineProperty(globalThis, 'localStorage', had);
    else delete globalThis.localStorage;
  }
});
