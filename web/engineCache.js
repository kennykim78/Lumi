/**
 * LUMI — engine result cache (web glue · 빌드리스 ESM)
 *
 * 불변 #3: "결정론 시드 — 생성 1회 후 캐시". 엔진(engine/*.js)은 순수(storage 금지)이므로
 * 캐시는 web/ 레이어가 소유한다. key 기반 memo — 동일 key 재호출 시 fn 미실행·캐시 반환.
 *
 * couple 키 예: `couple:${pairSeed}` 또는 정렬페어|ctx.
 * board  키 예: `board:${roomId}:${sortedMemberIds}`.
 * (키 생성은 호출부 책임 — 이 모듈은 순수 memo 컨테이너.)
 *
 * 순수 JS: DOM/네트워크/스토리지 없음(프로세스 수명 동안 메모리 캐시).
 * @module web/engineCache
 */

/** @type {Map<string, unknown>} 프로세스 수명 메모리 캐시. */
const _cache = new Map();

/**
 * key 로 캐시 조회 → 히트 시 저장값 반환(fn 미실행), 미스 시 fn() 실행·저장 후 반환.
 * fn 의 반환이 undefined 여도 "계산됨"으로 저장(재실행 방지).
 * @template T
 * @param {string} key 결정론 캐시 키(호출부가 시드/정렬입력으로 구성)
 * @param {() => T} fn 미스 시 1회 실행할 순수 계산
 * @returns {T} 캐시된(또는 새로 계산된) 결과
 */
export function memo(key, fn) {
  if (_cache.has(key)) {
    return /** @type {T} */ (_cache.get(key));
  }
  const value = fn();
  _cache.set(key, value);
  return value;
}

/**
 * 특정 key 존재 여부(테스트/디버그용).
 * @param {string} key 캐시 키
 * @returns {boolean} 존재하면 true
 */
export function has(key) {
  return _cache.has(key);
}

/**
 * 캐시 무효화. key 지정 시 해당 항목만, 미지정 시 전체 비움.
 * @param {string} [key] 삭제할 키(생략 시 전체)
 */
export function invalidate(key) {
  if (key === undefined) {
    _cache.clear();
    return;
  }
  _cache.delete(key);
}

/**
 * 현재 캐시 항목 수(테스트/관측용).
 * @returns {number} 항목 수
 */
export function size() {
  return _cache.size;
}
