// #16 — 시트 아래 스와이프 닫기는 손잡이(상단 헤더 띠)에서 시작한 것만. 본문(폼) 안의 스크롤·당김은 닫지 않는다.
// ★한계: 판정 함수만 본다(실제 터치 이벤트·애니메이션은 Playwright 재현 로그 B/repro-*/log.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { swipeStartsOnHandle, attachSwipeClose, SWIPE_HANDLE_PX } from './bottomSheet.js';

test('손잡이 띠(시트 위쪽 SWIPE_HANDLE_PX 이내)에서 시작 → 닫기 후보', () => {
  assert.equal(swipeStartsOnHandle(300 + 4, 300), true);
  assert.equal(swipeStartsOnHandle(300 + SWIPE_HANDLE_PX - 1, 300), true);
});

test('본문 영역에서 시작 → 닫기 후보 아님(입력 중 스크롤 한 번에 시트가 닫히던 결함)', () => {
  assert.equal(swipeStartsOnHandle(300 + SWIPE_HANDLE_PX + 1, 300), false);
  assert.equal(swipeStartsOnHandle(300 + 400, 300), false);
});

test('시트 위치를 모르면(NaN) 닫기 후보 아님 — 모르면 닫지 않는다', () => {
  assert.equal(swipeStartsOnHandle(100, NaN), false);
  assert.equal(swipeStartsOnHandle(undefined, 300), false);
});

test('경계 64 는 띠 밖(d<64) · 스크롤된 시트(scrollTop>0)는 어디서 시작해도 후보 아님', () => {
  assert.equal(swipeStartsOnHandle(300 + SWIPE_HANDLE_PX, 300), false);
  assert.equal(swipeStartsOnHandle(300 + 4, 300, 120), false);
  assert.equal(swipeStartsOnHandle(300 + 4, 300, 0), true);
});

function fakeSheet({ top = 300, scrollTop = 0 } = {}) {
  const h = {};
  return {
    scrollTop,
    addEventListener(n, fn) { h[n] = fn; },
    getBoundingClientRect() { return { top }; },
    fire(n, y) { h[n]({ touches: [{ clientY: y }] }); },
  };
}

test('연결부: 띠에서 시작해 70px 초과로 당기면 close(swipe) 1회', () => {
  const sheet = fakeSheet(); const calls = [];
  attachSwipeClose(sheet, (r) => calls.push(r));
  sheet.fire('touchstart', 310); sheet.fire('touchmove', 400);
  assert.deepEqual(calls, ['swipe']);
});

test('연결부: 본문에서 시작(또는 스크롤됨)하면 아무리 당겨도 닫지 않는다(M6 방지)', () => {
  let s = fakeSheet(); const calls = [];
  attachSwipeClose(s, (r) => calls.push(r));
  s.fire('touchstart', 500); s.fire('touchmove', 700);
  s = fakeSheet({ scrollTop: 200 });
  attachSwipeClose(s, (r) => calls.push(r));
  s.fire('touchstart', 310); s.fire('touchmove', 700);
  assert.deepEqual(calls, []);
});
