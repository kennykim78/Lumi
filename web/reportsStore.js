/**
 * LUMI — 유료 리포트 로컬 구매 이력 (빌드리스 ESM · W3-4 재열람 훅)
 *
 * 결제 완료(mock 승격→paid) 직후 이 기기에 구매 레코드를 누적한다. 방/리포트는 서버에서
 * TTL 소멸할 수 있으므로 재열람은 순수 로컬 재계산(generateReport)로 지탱한다 —
 * 리포트 본문은 클라 계산이라 pair(두 사람 최소 정보)만 있으면 재현 가능(불변 #3 결정론).
 *
 * ★ 프라이버시(W3-4):
 *   - claimToken 은 **로컬 전용** — 공유 표면·GA4·어떤 fetch 페이로드에도 유입 금지(이 모듈은 저장만).
 *   - pair 는 재계산에 필요한 최소 정보(id·생일·표시명·생시)만 — savedPeople 와 동일 로컬 저장 등급.
 *   - 서버로 아무것도 보내지 않는다(순수 localStorage). 차단 시 in-memory 폴백(throw 0).
 *
 * pairKey dedupe(같은 두 사람 재구매는 갱신) + 최신 앞 + FIFO 20.
 * 순수 web 모듈: localStorage 사용은 web/ 레이어라 허용(엔진 아님). 엔진 import 0.
 * @module web/reportsStore
 */

const KEY = 'lumi:reports';
const MAX = 20;

/** localStorage 차단(사생활 모드) 시 프로세스 수명 폴백. */
let _memory = null;

/** localStorage 안전 접근(history/savedPeople 규약). 차단 시 null → in-memory 폴백. */
function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_rprobe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/** 전체 구매 이력 읽기(최신순). 파싱 실패/차단 → []. @returns {object[]} */
function readAll() {
  const store = safeStorage();
  if (!store) return Array.isArray(_memory) ? _memory : [];
  try {
    const raw = store.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** 전체 쓰기(차단/quota → in-memory 폴백, throw 0). @param {object[]} list */
function writeAll(list) {
  const store = safeStorage();
  if (!store) {
    _memory = list;
    return;
  }
  try {
    store.setItem(KEY, JSON.stringify(list));
  } catch {
    _memory = list;
  }
}

/**
 * 구매 레코드 저장(pairKey dedupe + 최신 앞 + FIFO 20). pairKey·orderId 없으면 무시.
 * @param {object} rec
 * @param {string} rec.pairKey 정렬 페어 해시(원시 생년 아님)
 * @param {string} rec.orderId 주문 id
 * @param {string} [rec.claimToken] 소유 토큰(로컬 전용 — 서버 재검증 대비 보관)
 * @param {{a:object,b:object,ctx:string,situation?:string}} [rec.pair] 재계산용 최소 pair
 * @param {{engineVersion:string,packVersions:object}} [rec.meta] 생성 당시 버전 스탬프(O7) — 재열람 표시용
 */
export function saveReport(rec) {
  /* ★★2026-09-07(지시 `0202` · Kenny) — **`orderId` 를 더 이상 요구하지 않는다.**
   *   결제가 사라져 주문이 없는데 그것을 필수로 두면 **핀이 통째로 안 걸린다**(실브라우저 실측:
   *   본문은 떴는데 `lumi:reports` 가 `null` 이었다). 핀은 「산 것」이 아니라 **「본 것」**을 지킨다(15장 §0 v2).
   *   ⚠️필드는 **남긴다**(`orderId: null`) — 결제가 돌아오면 그 자리가 다시 채워진다(발주 §1 「해제 ≠ 삭제」). */
  if (!rec || !rec.pairKey) return;
  const entry = {
    pairKey: rec.pairKey,
    /* ⚠️★`orderId`·`claimToken` 은 **과금이 돌아올 때까지 늘 `null`** 이다(`0202` 해제 · `0204` 등재).
     *   **「있다」고 읽지 마라** — 자리만 남겨 둔 것이고, 지금 경로에서 채워지는 곳이 0 이다(15장 §0). */
    orderId: rec.orderId || null,
    claimToken: rec.claimToken || null,
    pair: rec.pair || null,
    // O7 생성 당시 결과 버전(engine·pack) — 재열람 시 현재 버전이 아닌 이 값을 표시. 부재면 null.
    meta: rec.meta || null,
    ts: Date.now(),
  };
  const list = readAll().filter((r) => r && r.pairKey !== rec.pairKey);
  list.unshift(entry);
  writeAll(list.slice(0, MAX));
}

/** 최신순 구매 이력 목록. @returns {object[]} */
export function listReports() {
  return readAll();
}

/** 가장 최근 구매 레코드(없으면 null). @returns {object|null} */
export function latestReport() {
  const list = readAll();
  return list.length > 0 ? list[0] : null;
}

/** 특정 pairKey 구매 레코드. @param {string} pairKey @returns {object|null} */
export function getReportRecord(pairKey) {
  return readAll().find((r) => r && r.pairKey === pairKey) || null;
}

/**
 * 구매 이력 전량 삭제 — "내 데이터 삭제"(clearAllLocal)에서 호출.
 * localStorage 키 제거 + **in-memory 폴백(_memory)도 초기화**(사생활 모드에서 claimToken·
 * 제3자 생일이 세션에 잔존하지 않게). 차단 환경도 throw 0.
 */
export function clearReports() {
  _memory = null;
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(KEY);
  } catch {
    /* 삭제 실패 무음(부분 삭제라도 진행) */
  }
}
