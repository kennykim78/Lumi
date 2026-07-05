/**
 * LUMI — 결정론 시드 (포터블 JS · 국가·로케일 무관)
 * lumi-plan-v1 §3.1 완성형 hashSeed·rng 그대로 + 헬퍼.
 *
 * 불변 #3: 같은 입력 → 같은 출력. 모든 무작위성은 rng(hashSeed(...)) 한 소스에서만.
 * Math.random()·Date.now()·new Date() 사용 금지(날짜는 호출자가 문자열로 주입).
 *
 * @module engine/seed
 */

/**
 * 문자열 → 32비트 부호없는 정수 시드 (FNV류 해시).
 * @param {string} s 시드 입력 문자열
 * @returns {number} 0..2^32-1 범위의 부호없는 정수
 */
export function hashSeed(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

/**
 * mulberry32 PRNG. 같은 seed → 같은 난수 시퀀스.
 * @param {number} seed 32비트 정수 시드
 * @returns {() => number} 호출마다 [0,1) 난수를 반환하는 함수
 */
export function rng(seed) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 데일리 시드 = hashSeed("userId:date").
 * @param {string} userId 사용자 id
 * @param {string} date 'YYYY-MM-DD' (호출자가 로컬 자정 기준으로 주입)
 * @returns {number} 결정론 시드
 */
export function dailySeed(userId, date) {
  return hashSeed(`${userId}:${date}`);
}

/**
 * 페어 시드 = hashSeed(정렬된 [aId,bId] + ":" + ctx).
 * id 를 정렬하므로 (a,b) 와 (b,a) 가 동일 시드 → 대칭 보장.
 * @param {string} aId 한쪽 id
 * @param {string} bId 다른쪽 id
 * @param {string} ctx 컨텍스트(roomId 또는 date)
 * @returns {number} 대칭 결정론 시드
 */
export function pairSeed(aId, bId, ctx) {
  const pair = [aId, bId].sort();
  return hashSeed(`${pair[0]}:${pair[1]}:${ctx}`);
}

/**
 * 상황(situation) 축을 시드 컨텍스트에 optional 접미 salt 로 붙인다.
 * 불변 #3 확장: situation falsy(부재/빈값/neutral 미전달) → ctx 를 **그대로** 반환(레거시
 * 바이트 동일 · freeze 보존). 명명 상황(bored·bond·party·date·work) → `${ctx}:sit:${situation}`
 * salt → 시드 완전 분기. 순수·결정론(문자열 연결만·rng 미소비).
 * @param {string} ctx 기존 시드 컨텍스트 문자열(예: `birth:date` 또는 roomId)
 * @param {import('./types').Situation} [situation] 상황 축(부재 → salt 없음)
 * @returns {string} salt 적용된(또는 원본 그대로의) 컨텍스트 문자열
 */
export function withSituation(ctx, situation) {
  return situation ? `${ctx}:sit:${situation}` : ctx;
}
