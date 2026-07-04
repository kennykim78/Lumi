/**
 * Yeona — 띠 조화(干支 삼합·육합·충·형·해) (포터블 JS · 국가·로케일 무관) ★ R1
 *
 * 두 사람의 띠 인덱스(0~11, zodiac.js) → 관계 키. 오행 축과 독립된 "동양 궁합" 축.
 * 인덱스는 국가 공통 → 라벨/해설은 content/{locale}/relation-axes.json 이 소유(불변 #1·#2).
 * 순수·결정론·대칭(두 인덱스는 무순서). 텍스트·한글 0 — 구조 키만 반환.
 *
 * 우선순위: 삼합 > 육합 > 충 > 형 > 해 > none.
 *
 * @module engine/zodiacHarmony
 */

/**
 * 삼합(三合) 그룹: 세 띠가 하나의 국(局)을 이루는 최상성 조합.
 * 申子辰(8,0,4)水 · 亥卯未(11,3,7)木 · 寅午戌(2,6,10)火 · 巳酉丑(5,9,1)金.
 * @type {number[][]}
 */
const SAMHAP = [
  [8, 0, 4],
  [11, 3, 7],
  [2, 6, 10],
  [5, 9, 1],
];

/**
 * 육합(六合) 쌍: 두 띠가 서로 끌어당기는 짝.
 * (0,1)(2,11)(3,10)(4,9)(5,8)(6,7).
 * @type {number[][]}
 */
const YUKHAP = [
  [0, 1],
  [2, 11],
  [3, 10],
  [4, 9],
  [5, 8],
  [6, 7],
];

/**
 * 충(沖): 6칸 대각(정반대). (0,6)(1,7)(2,8)(3,9)(4,10)(5,11).
 * @param {number} a 띠 인덱스
 * @param {number} b 띠 인덱스
 * @returns {boolean} 대각(6칸 차)이면 true
 */
function isChung(a, b) {
  return ((a - b) % 12 + 12) % 12 === 6;
}

/**
 * 형(刑) 상호 그룹(멤버끼리 서로 형): 寅巳申(2,5,8) · 丑戌未(1,10,7).
 * @type {number[][]}
 */
const HYUNG_GROUPS = [
  [2, 5, 8],
  [1, 10, 7],
];

/**
 * 형(刑) 개별 쌍: 子卯(0,3) 무례지형.
 * @type {number[][]}
 */
const HYUNG_PAIRS = [
  [0, 3],
];

/**
 * 자형(自刑): 같은 띠끼리 형이 되는 대상. 辰午酉亥(4,6,9,11).
 * @type {number[]}
 */
const SELF_HYUNG = [4, 6, 9, 11];

/**
 * 해(害): 서로 방해하는 쌍. (0,7)(1,6)(2,5)(3,4)(8,11)(9,10).
 * @type {number[][]}
 */
const HAE = [
  [0, 7],
  [1, 6],
  [2, 5],
  [3, 4],
  [8, 11],
  [9, 10],
];

/**
 * 무순서 쌍이 pair 테이블에 존재하는지.
 * @param {number[][]} table 쌍 테이블
 * @param {number} a 인덱스
 * @param {number} b 인덱스
 * @returns {boolean} 존재하면 true
 */
function hasPair(table, a, b) {
  for (const [x, y] of table) {
    if ((x === a && y === b) || (x === b && y === a)) return true;
  }
  return false;
}

/**
 * 두 인덱스가 같은 그룹에 (서로 다른 멤버로) 함께 속하는지.
 * @param {number[][]} groups 그룹 테이블
 * @param {number} a 인덱스
 * @param {number} b 인덱스
 * @returns {boolean} 같은 그룹의 서로 다른 멤버면 true
 */
function inSameGroup(groups, a, b) {
  if (a === b) return false;
  for (const g of groups) {
    if (g.includes(a) && g.includes(b)) return true;
  }
  return false;
}

/**
 * 육합(六合) 파트너 띠 인덱스. 각 띠는 YUKHAP 에서 정확히 1개의 짝을 가진다
 * → 유일·대칭(파트너의 파트너는 자기 자신). 순수·결정론(rng 미소비).
 * 소환(engine/summon.js)의 "최고 케미 띠"가 소비. 라벨은 locale/{country}(불변 #1).
 * @param {number} index 띠 인덱스(0~11)
 * @returns {number} 육합 파트너 띠 인덱스(0~11)
 */
export function yukhapPartner(index) {
  const a = ((index % 12) + 12) % 12;
  for (const [x, y] of YUKHAP) {
    if (x === a) return y;
    if (y === a) return x;
  }
  // YUKHAP 은 0~11 전수 커버 → 도달 불가. 방어적 폴백.
  return a;
}

/**
 * 두 띠(干支) 인덱스 사이의 조화 관계 키.
 * 우선순위: 삼합 > 육합 > 충 > 형 > 해 > none. 무순서·결정론.
 * 같은 띠(zA==zB)는 자형 대상(4,6,9,11)이면 hyung, 아니면 none.
 * @param {number} zA 한쪽 띠 인덱스(0~11)
 * @param {number} zB 다른쪽 띠 인덱스(0~11)
 * @returns {{key: 'samhap'|'yukhap'|'chung'|'hyung'|'hae'|'none'}} 관계 키
 */
export function zodiacHarmony(zA, zB) {
  const a = ((zA % 12) + 12) % 12;
  const b = ((zB % 12) + 12) % 12;

  if (inSameGroup(SAMHAP, a, b)) return { key: 'samhap' };
  if (hasPair(YUKHAP, a, b)) return { key: 'yukhap' };
  if (isChung(a, b)) return { key: 'chung' };

  // 형: 상호 그룹 + 개별 쌍 + 자형(같은 띠).
  if (inSameGroup(HYUNG_GROUPS, a, b)) return { key: 'hyung' };
  if (hasPair(HYUNG_PAIRS, a, b)) return { key: 'hyung' };
  if (a === b && SELF_HYUNG.includes(a)) return { key: 'hyung' };

  if (hasPair(HAE, a, b)) return { key: 'hae' };

  return { key: 'none' };
}
