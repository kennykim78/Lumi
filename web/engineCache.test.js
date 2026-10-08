/**
 * LUMI — engineCache 유닛 테스트 (node --test)
 * 불변 #3 관측: 동일 key 2회 호출 → fn 1회만 실행.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memo, has, invalidate, size } from './engineCache.js';

test('동일 key 2회 호출 → fn 1회만 실행, 동일 결과 반환', () => {
  invalidate();
  let calls = 0;
  const fn = () => {
    calls += 1;
    return { n: 42 };
  };
  const first = memo('k1', fn);
  const second = memo('k1', fn);
  assert.equal(calls, 1, 'fn 은 정확히 1회 실행');
  assert.equal(first, second, '캐시 히트는 동일 참조 반환');
  assert.equal(first.n, 42);
});

test('다른 key → 각각 실행', () => {
  invalidate();
  let calls = 0;
  const fn = () => ++calls;
  memo('a', fn);
  memo('b', fn);
  assert.equal(calls, 2);
  assert.equal(size(), 2);
});

test('undefined 반환도 캐시(재실행 방지)', () => {
  invalidate();
  let calls = 0;
  const fn = () => {
    calls += 1;
    return undefined;
  };
  memo('u', fn);
  memo('u', fn);
  assert.equal(calls, 1);
  assert.equal(has('u'), true);
});

test('invalidate() 전체 비움 — 2건 memo 뒤 size()===0 · has() 둘 다 false (삭제 훅 계약 · 0336 A2)', () => {
  // ★앞 시험이 남긴 항목 수를 **재서** 기준으로 쓴다 — 첫 `invalidate()` 가 0 으로 만든다는 가정에 기대지 않는다
  //   (그 가정이 곧 이 시험이 증명할 대상이다 · 앞에 호출하면 「비웠다」가 공짜로 통과한다).
  const base = size();
  memo('del-a', () => ({ birth: '1985-02-12' }));
  memo('del-b', () => 2);
  assert.equal(size(), base + 2, `전제: 기준 ${base} 건 위에 2건이 더 들어 있다`);
  invalidate();
  assert.equal(size(), 0, '★invalidate() 뒤 캐시가 비어야 한다(삭제한 사람의 계산 결과 잔존 0)');
  assert.equal(has('del-a'), false);
  assert.equal(has('del-b'), false);
  // 재호출은 fn 을 다시 돈다(죽은 분기 `if (false) clear` 가 아니라 실제로 비웠다는 증거).
  let calls = 0;
  memo('del-a', () => ++calls);
  assert.equal(calls, 1);
});

test('invalidate(key) 후 재계산', () => {
  invalidate();
  let calls = 0;
  const fn = () => ++calls;
  memo('x', fn);
  invalidate('x');
  memo('x', fn);
  assert.equal(calls, 2);
});
