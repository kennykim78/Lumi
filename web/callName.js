/**
 * LUMI — ★**부르는 이름**(03장 한 줄 · 7판 7e·7g · 판정 `0293` §2-4)
 *
 * ★**한 줄**: 상대·구성원을 **화면에서 부르는 말**. 선택 · **6자** · **이 기기에만** ·
 *   ⛔**계산 입력이 아니다**(03장: 「이름은 표현용」).
 *
 * ★★**왜 모듈을 따로 두나**: 이름이 **계산 인자로 흘러 들어가는 것**을 막으려면
 *   ⓐ 이름을 **다른 자리**에서 읽고 ⓑ 그 자리가 엔진을 **부르지 않아야** 한다.
 *   ⇒ 이 파일은 `engine/` 을 **아무것도 수입하지 않는다** — 그 사실이 잠금의 절반이다
 *   (나머지 절반: 이름을 바꿔도 트레이스 sha 가 **안 움직인다** · `web/callName.test.js`).
 *
 * ★**자리와 수명**: `localStorage` `lumi:v2name:<생일>` · **무기한**(기록이 아니라 **부르는 말**이라
 *   그 사람을 다시 넣으면 그대로 뜬다). ⛔`lumi:` 접두라 「내 데이터 삭제」가 자동으로 잡는다.
 * ⚠️★**서버로 안 나간다** — 이 모듈에 네트워크가 없다(PII 최소화 · 불변 #3 · 제3자 보호).
 *
 * ⛔시계를 안 읽는다 · DOM 없음.
 * @module web/callName
 */

/** 키 앞자리 — ⛔글자로 적는다(`web/storageKeys.test.js` 가 이 자리를 읽는다). */
export const KEY_PREFIX = 'lumi:v2name';

/** ★한도 — 7판 7g 「부르는 이름 6자」. ⛔두 곳에 안 적는다(화면은 이 상수를 쓴다). */
export const NAME_MAX = 6;

let _memory = new Map();

function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_nprobe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/** 경로를 짓는 **유일한 자리**. */
export function callNameKey(birth) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birth))) throw new TypeError(`callName: birth must be YYYY-MM-DD, got '${birth}'`);
  return `lumi:v2name:${birth}`;
}

/**
 * ★**다듬는다** — 앞뒤 공백을 떼고 **6자까지**. 빈 것은 `null`(= 안 부른다).
 * ⚠️★글자 수는 **코드 포인트**로 센다 — 이모지 하나가 두 칸으로 세어지면 「6자」가 거짓이 된다.
 */
export function trimName(raw) {
  const s = String(raw == null ? '' : raw).trim();
  if (!s) return null;
  return [...s].slice(0, NAME_MAX).join('');
}

/** 저장 — 빈 것이면 **지운다**(⛔빈 글자를 이름으로 남기지 않는다). */
export function saveCallName(birth, raw) {
  const name = trimName(raw);
  const key = callNameKey(birth);
  const store = safeStorage();
  if (name == null) {
    if (store) { try { store.removeItem(key); } catch { /* 막혔으면 폴백만 */ } }
    _memory.delete(key);
    return null;
  }
  if (store) {
    try { store.setItem(callNameKey(birth), name); return name; } catch { /* 용량 초과 → 폴백 */ }
  }
  _memory.set(key, name);
  return name;
}

/** 읽기 — 없으면 `null`. ⛔부를 말이 없으면 **화면이 제 자리 글자**를 쓴다(여기서 짓지 않는다). */
export function callNameOf(birth) {
  const key = callNameKey(birth);
  const store = safeStorage();
  let raw = null;
  try { raw = store ? store.getItem(key) : _memory.get(key); } catch { raw = null; }
  if (raw == null) raw = _memory.get(key) || null;
  return trimName(raw);
}

/** ⛔시험용 — in-memory 폴백을 비운다. */
export function _resetMemory() {
  _memory = new Map();
}

/**
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`clearReports`·`clearRitual` 선례).
 *   `lumi:*` 일괄 삭제는 저장소가 막힌 환경의 `_memory` 를 못 본다 ⇒ 여기서 비운다 · 저장소의 이 접두 키도 같이 지운다.
 *   잠금: `web/v2CoupleHourRefill.test.js` R5 · `web/deleteData.test.js` DD3.
 */
export function clearCallNames() {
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
