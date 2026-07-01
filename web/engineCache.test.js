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

test('invalidate(key) 후 재계산', () => {
  invalidate();
  let calls = 0;
  const fn = () => ++calls;
  memo('x', fn);
  invalidate('x');
  memo('x', fn);
  assert.equal(calls, 2);
});
