/**
 * LUMI — analytics 단위 테스트 (T6)
 *
 * 순수 로직만 검증: saved_count 버킷 경계. track()/gtag 는 브라우저 전역(window.gtag)에
 * 의존하므로 여기서 검증하지 않는다(스니펫 미적재 시 무음은 설계상 no-op).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bucketSavedCount } from './analytics.js';

test('bucketSavedCount: 경계값이 명세 버킷과 일치(0/1/2-3/4-7/8-15/16+)', () => {
  assert.equal(bucketSavedCount(0), '0');
  assert.equal(bucketSavedCount(1), '1');
  assert.equal(bucketSavedCount(2), '2-3');
  assert.equal(bucketSavedCount(3), '2-3');
  assert.equal(bucketSavedCount(4), '4-7');
  assert.equal(bucketSavedCount(7), '4-7');
  assert.equal(bucketSavedCount(8), '8-15');
  assert.equal(bucketSavedCount(15), '8-15');
  assert.equal(bucketSavedCount(16), '16+');
  assert.equal(bucketSavedCount(9999), '16+');
});

test('bucketSavedCount: 비정상 입력은 0 버킷으로 방어', () => {
  assert.equal(bucketSavedCount(-5), '0');
  assert.equal(bucketSavedCount(NaN), '0');
  assert.equal(bucketSavedCount(undefined), '0');
  assert.equal(bucketSavedCount('3'), '0'); // 숫자 아님 → 0(Number.isFinite=false)
});
