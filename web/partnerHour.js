/**
 * LUMI — ★**상대의 태어난 시**(0332 §9-1 D5 · B9 · 컴프 RC21-I 13e · K-002 결정 행 · K-011 = 성별 칸 0)
 *
 * ★**한 줄**: 궁합 상대의 태어난 시 — 선택 · **시 단위 0..23**(분 안 받음) · 「몰라요」 1급 · **이 기기에만** ·
 *   ⛔**서버로 안 나간다**(이 모듈에 네트워크가 없다 · 제3자 정보 최소화 · 14장).
 *
 * ★★**계산에 들어가는 자리는 둘** — `judgePair` 의 상대 `hour` + 상대 보기 `judgeToday` 의 `hour`
 *   (`web/screens/v2-curious-steps.js` · 0336 A1 · 궁합 면이 이미 받은 시를 걸음 ① 카드와 같은 입력으로 넘긴다) — 둘 다 사주 축 정밀화(불변 #3 P5 규칙).
 *   ⛔시드(쌍 덱 id · 카드 배치 · 액션 키 · 도장 · 부르는 이름 키)에는 **안 들어간다** — 그 자리들은 생일만 받는다.
 *   잠금: `web/v2CoupleHour.test.js` H0(이 모듈 · 순수 · 키 · 지우기 · 수입 0) · H1~H8(화면 · 네트워크 · 시드 인자) ·
 *   `web/v2CoupleHourRefill.test.js`(다시 채우기 · 데이터 삭제의 인메모리 폴백) · `web/v2CoupleHourGa4.test.js`(분석 값 0).
 *   ★다시 읽는 자리 = 궁합 상대 칸(`web/screens/v2-couple-steps.js` · 생년월일 여덟 자리 → `partnerHourOf` → 시 칸).
 *
 * ★**자리와 수명**: `localStorage` `lumi:v2hour:<생일>` · 부르는 이름(`web/callName.js`)과 같은 꼴 ·
 *   「몰라요」 또는 빈 칸이면 **지운다**(⛔「모름」을 값으로 남기지 않는다 — 엔진 입력은 0..23 또는 없음 둘뿐).
 *   ⛔`lumi:` 접두라 「내 데이터 삭제」가 자동으로 잡는다(`web/storageKeys.test.js`).
 *
 * ⛔`engine/` 을 수입하지 않는다 · 시계를 안 읽는다 · DOM 없음.
 * @module web/partnerHour
 */

/** 키 앞자리 — ⛔글자로 적는다(`web/storageKeys.test.js` 가 이 자리를 읽는다). */
export const KEY_PREFIX = 'lumi:v2hour';

/** ★고를 수 있는 시의 수 — 0시 ~ 23시(13e 「스물넷」). ⛔두 곳에 안 적는다(화면은 이 상수를 쓴다). */
export const HOURS = 24;

let _memory = new Map();

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_hprobe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/** 경로를 짓는 **유일한 자리**. */
export function partnerHourKey(birth) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birth))) throw new TypeError(`partnerHour: birth must be YYYY-MM-DD, got '${birth}'`);
  return `lumi:v2hour:${birth}`;
}

/**
 * ★값 다듬기 — 0..23 의 정수만 시다. 그 밖(빈 것 · 「몰라요」 · 분 · 문자)은 전부 `null`(= 엔진에 안 넘긴다).
 * ⚠️★문자열 「14」 는 14 로 읽는다(고르기 칸 값이 문자열이다) · 「14.5」·「1430」·「-1」 은 `null`.
 */
export function normalizeHour(raw) {
  if (raw == null || raw === '') return null;
  const s = String(raw).trim();
  if (!/^\d{1,2}$/.test(s)) return null;
  const h = Number(s);
  return h >= 0 && h < HOURS ? h : null;
}

/** 저장 — `null` 이면 **지운다**. 돌려주는 값이 엔진에 넘길 값이다(0..23 또는 `null`). */
export function savePartnerHour(birth, raw) {
  const hour = normalizeHour(raw);
  const key = partnerHourKey(birth);
  const store = safeStorage();
  if (hour == null) {
    if (store) { try { store.removeItem(key); } catch { /* 막혔으면 폴백만 */ } }
    _memory.delete(key);
    return null;
  }
  if (store) {
    try { store.setItem(partnerHourKey(birth), String(hour)); return hour; } catch { /* 용량 초과 → 폴백 */ }
  }
  _memory.set(key, hour);
  return hour;
}

/** 읽기 — 없으면 `null`. */
export function partnerHourOf(birth) {
  const key = partnerHourKey(birth);
  const store = safeStorage();
  let raw = null;
  try { raw = store ? store.getItem(key) : _memory.get(key); } catch { raw = null; }
  if (raw == null) raw = _memory.get(key);
  return normalizeHour(raw);
}

/** ⛔시험용 — in-memory 폴백을 비운다. */
export function _resetMemory() {
  _memory = new Map();
}

/**
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`clearReports`·`clearRitual` 선례).
 *   `lumi:*` 일괄 삭제는 저장소가 막힌 환경의 `_memory` 를 못 본다 ⇒ 여기서 비운다 · 저장소의 이 접두 키도 같이 지운다.
 *   잠금: `web/v2CoupleHourRefill.test.js` R4 · `web/deleteData.test.js` DD3.
 */
export function clearPartnerHours() {
  _memory = new Map();
  const store = safeStorage();
  if (!store) return;
  try {
    const keys = [];
    for (let i = 0; i < store.length; i += 1) {
      const k = store.key(i);
      if (k && k.indexOf(KEY_PREFIX + ':') === 0) keys.push(k);
    }
    for (const k of keys) store.removeItem(k);
  } catch { /* 삭제 실패 무음 */ }
}
