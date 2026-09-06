/**
 * Yeona — 십이운성(十二運星) (포터블 JS · 국가·로케일 무관 · 순수) ★L1
 *
 * 일간 × 지지 → 12상태(장생·목욕·관대·건록·제왕·쇠·병·사·묘·절·태·양).
 * ⛔**텍스트 0** — 이름 표기·해설은 콘텐츠 팩 소관(불변 #1). 이 파일은 **키와 순서**만 안다.
 *
 * ── 규칙 (spec-v2 04장 §3) ───────────────────────────────────────────────
 *   일간마다 **장생 지지**가 정해지고, **양간은 순행 · 음간은 역행**(陽順陰逆).
 *   ⚠️성별이 안 들어간다 — 순행/역행은 **일간 음양**만 본다(대운은 06장이고 거긴 성별이 들어간다).
 *
 * ── ★출처와 **갈림** (지시 `0186` 조건 3 · 계보가 다른 곳을 넷 봤다) ──────
 *   여덟 간(甲乙丙丁庚辛壬癸)은 넷 다 같다. ★**戊己 에서 갈린다** — 감독이 갈릴 곳으로 지목한 그 칸이다.
 *
 *   | 계보 | 戊 | 己 | 학설 |
 *   |---|---|---|---|
 *   | 일본 사주추명(ja.wikipedia 十二運) | 寅 | 酉 | 火土同宮 |
 *   | 중국 명리(imlht.com 十二长生) | 寅 | 酉 | 火土同宮(「丙戊同宮·丁己同」이라 적는다) |
 *   | 한국 명리(ko.wikipedia 십이운성) | 寅 | 酉 | 火土同宮(화토동법) |
 *   | 중국어 도구 사이트(freetoolhouse.com) | 申 | 卯 | 水土同宮 |
 *
 *   ⇒ **火土同宮을 쓴다**(감독이 지시서에 박은 표와 같다 · 3/4). ⛔단 이것은 **학설 선택**이지
 *     측정으로 가른 것이 **아니다** — 아래 교차 검산의 한계를 같이 읽어라.
 *
 * ── 교차 검산: 십간록(建祿) 표 ────────────────────────────────────────────
 *   이 표에서 **건록 자리**를 뽑으면 널리 쓰이는 십간록(甲祿寅·乙祿卯·丙戊祿巳·丁己祿午·
 *   庚祿申·辛祿酉·壬祿亥·癸祿子)과 **10/10 일치**해야 한다(`twelveStages.test.js` S3).
 *   ⚠️★**그런데 이 검산은 戊己 에서는 독립이 아니다** — 십간록의 `丙戊`·`丁己` 자체가
 *     火土同宮을 전제한 표기다. ⇒ **여덟 간에서는 독립 검산이고, 갈린 두 칸에서는 같은 전제의 되풀이다.**
 *     그 사실을 안 적으면 「다른 표로 확인했다」가 과장이 된다.
 *
 * 순수 · rng 0 · DOM/저장/네트워크 0 · Date 0 · 한글 리터럴 0.
 * @module engine/twelveStages
 */

/**
 * 십이운성 키 — ★**순서가 곧 규약**(장생에서 시작해 한 바퀴). 표기는 콘텐츠 팩이 소유한다.
 * geollok(建祿)은 임관(臨官)으로도 불린다 — 같은 자리다.
 * @type {readonly string[]}
 */
export const TWELVE_STAGE_KEYS = Object.freeze([
  'jangsaeng', 'mogyok', 'gwandae', 'geollok', 'jewang', 'soe',
  'byeong', 'sa', 'myo', 'jeol', 'tae', 'yang',
]);

/**
 * 일간(0갑..9계) → **장생 지지**(0자..11해). 火土同宮 — 위 표 참조.
 * 갑亥(11) 을午(6) 병寅(2) 정酉(9) 무寅(2) 기酉(9) 경巳(5) 신子(0) 임申(8) 계卯(3).
 * @type {readonly number[]}
 */
export const LONG_LIFE_BRANCH = Object.freeze([11, 6, 2, 9, 2, 9, 5, 0, 8, 3]);

/**
 * ⚠️**갈린 학설(水土同宮)의 값** — 쓰지 않는다. **적어 두는 이유**: 이 값이 어딘가에 없으면
 * 다음 사람이 「갈림이 있었다」를 문장으로만 읽고 **어느 칸이 어떻게 다른지** 다시 찾아야 한다.
 * 감독이 학설을 바꾸면 `LONG_LIFE_BRANCH` 의 4·5번째만 이 값으로 바꾸면 된다(소비자 0).
 * @type {readonly {stem:number, branch:number}[]}
 */
export const WATER_EARTH_VARIANT = Object.freeze([
  { stem: 4, branch: 8 },   // 戊 → 申
  { stem: 5, branch: 3 },   // 己 → 卯
]);

const mod = (n, k) => (((n % k) + k) % k);

/**
 * 일간 × 지지 → 십이운성 키.
 * @param {number} dayStem 0..9 @param {number} branch 0..11
 * @returns {string} `TWELVE_STAGE_KEYS` 중 하나
 */
export function stageOf(dayStem, branch) {
  if (!Number.isInteger(dayStem) || dayStem < 0 || dayStem > 9) throw new RangeError(`twelveStages: dayStem ${dayStem}`);
  if (!Number.isInteger(branch) || branch < 0 || branch > 11) throw new RangeError(`twelveStages: branch ${branch}`);
  const start = LONG_LIFE_BRANCH[dayStem];
  const forward = dayStem % 2 === 0;            // 양간 순행 · 음간 역행
  const step = forward ? mod(branch - start, 12) : mod(start - branch, 12);
  return TWELVE_STAGE_KEYS[step];
}

/**
 * 원국 각 기둥의 십이운성 — **지지마다** 하나(일간 기준). 일간 자신도 일지에 대해 하나 갖는다.
 * @param {{year:number[],month:number[],day:number[],hour?:number[]}} pillars
 * @returns {{year:string, month:string, day:string, hour?:string}}
 */
export function twelveStagesOf(pillars) {
  const dayStem = pillars.day[0];
  /** @type {any} */
  const out = {
    year: stageOf(dayStem, pillars.year[1]),
    month: stageOf(dayStem, pillars.month[1]),
    day: stageOf(dayStem, pillars.day[1]),
  };
  if (Array.isArray(pillars.hour)) out.hour = stageOf(dayStem, pillars.hour[1]);
  return out;
}
