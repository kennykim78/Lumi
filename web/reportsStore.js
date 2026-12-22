/**
 * LUMI — 유료 리포트 로컬 구매 이력 (빌드리스 ESM · W3-4 재열람 훅)
 *
 * 리포트를 처음 열 때 이 기기에 레코드를 누적한다.
 * ~~재열람은 순수 로컬 재계산(generateReport)로 지탱한다~~ ⛔**0324 로 뒤집혔다** — 재계산은 「본 것」이
 *   조용히 달라지는 결함이었다(엔진·팩·날짜가 움직이면 값이 바뀐다). ⇒ 처음 열 때 **답 전부**(`answers`)와
 *   계산 날짜(`when`)를 저장하고, 재열람은 **그것만 그린다**. 답 없는 옛 레코드는 **아무 값도 새로 만들지 않는다**.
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
  // A write that failed this session is newer than what the device holds.
  if (Array.isArray(_memory)) return _memory;
  // No write probe here: a full storage still reads.
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/**
 * 전체 쓰기(차단/quota → in-memory 폴백, throw 0).
 * ★0324 — **실패를 말한다**: 예전엔 `QuotaExceededError` 를 조용히 메모리로 넘겨 「저장됐다」와 구별이 안 됐다.
 *   ⛔오래된 것을 말없이 지우지 않는다(FIFO 20 은 기존 규약 그대로 · 15장 §0-1-1).
 * @param {object[]} list
 * @returns {{saved:boolean, reason:string|null}}
 */
function writeAll(list) {
  const store = safeStorage();
  if (!store) {
    _memory = list;
    return { saved: false, reason: 'storage blocked' };
  }
  try {
    store.setItem(KEY, JSON.stringify(list));
    _memory = null;
    return { saved: true, reason: null };
  } catch (e) {
    _memory = list;
    return { saved: false, reason: e && e.name ? e.name : 'setItem failed' };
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
 * @param {{report:object, forecastPoints:Array<{value:number}>, weekAction:string}} [rec.answers]
 *   ★0324 핀 — 처음 열 때 화면이 엔진·결정론 픽으로 얻은 **답 전부**. 재열람은 이것만 그린다(엔진 호출 0).
 *   ⛔없으면 `null` — 그 레코드는 「보관되지 않았다」(판별 = 답의 유무 · `meta.engineVersion` 아님: 전부 `1.0.0`).
 * @param {string} [rec.when] 답을 계산한 날짜 `YYYY-MM-DD`(예보의 기준일과 같은 한 번의 시계 읽기)
 * @returns {{saved:boolean, reason:string|null}} ★쓰기 실패(가득 참·차단)를 말한다 — 화면이 속성으로 든다
 */
export function saveReport(rec) {
  /* ★★2026-09-07(지시 `0202` · Kenny) — **`orderId` 를 더 이상 요구하지 않는다.**
   *   결제가 사라져 주문이 없는데 그것을 필수로 두면 **핀이 통째로 안 걸린다**(실브라우저 실측:
   *   본문은 떴는데 `lumi:reports` 가 `null` 이었다). 핀은 「산 것」이 아니라 **「본 것」**을 지킨다(15장 §0 v2).
   *   ⚠️필드는 **남긴다**(`orderId: null`) — 결제가 돌아오면 그 자리가 다시 채워진다(발주 §1 「해제 ≠ 삭제」). */
  if (!rec || !rec.pairKey) return { saved: false, reason: 'no pairKey' };
  const entry = {
    pairKey: rec.pairKey,
    /* ⚠️★`orderId`·`claimToken` 은 **과금이 돌아올 때까지 늘 `null`** 이다(`0202` 해제 · `0204` 등재).
     *   **「있다」고 읽지 마라** — 자리만 남겨 둔 것이고, 지금 경로에서 채워지는 곳이 0 이다(15장 §0). */
    orderId: rec.orderId || null,
    claimToken: rec.claimToken || null,
    pair: rec.pair || null,
    // O7 생성 당시 결과 버전(engine·pack) — 재열람 시 현재 버전이 아닌 이 값을 표시. 부재면 null.
    meta: rec.meta || null,
    // ★0324 핀 — 답 전부 + 계산 날짜. 없으면 null(옛 꼴과 같은 판별 = 재열람은 재계산 0 · 「보관되지 않았다」).
    answers: rec.answers || null,
    when: rec.when || null,
    ts: Date.now(),
  };
  const list = readAll().filter((r) => r && r.pairKey !== rec.pairKey);
  list.unshift(entry);
  return writeAll(list.slice(0, MAX));
}

function isEmptyReport(answers) {
  const sections = answers && answers.report && answers.report.sections;
  return Array.isArray(sections) && sections.length === 0;
}

/**
 * ★0326 §3-① — **핀은 한 번만**(v2 `savePinOnce` 와 같은 규율 · 15장 §0 「리포트는 기록」).
 *   같은 `pairKey` 에 **답 있는** 레코드가 있으면 ⛔덮지 않는다(답·`when`·`ts`·순서 그대로 → `kept:true`).
 *   **답 없는** 옛 레코드뿐이면 `saveReport` 로 덮는다(그때부터 보관된다 · `report.archive.notKept` 가 약속한 그대로).
 *   ⚠️`saveReport` 자체의 「같은 키 갱신」 규약은 그대로 둔다 — 「한 번만」은 이 입구의 몫이다.
 * @param {object} rec `saveReport` 와 같은 모양
 * @returns {{saved:boolean, reason:string|null, kept:boolean}}
 */
export function pinReportOnce(rec) {
  if (rec && rec.pairKey && storedAnswers(getReportRecord(rec.pairKey))) {
    return { saved: true, reason: null, kept: true };
  }
  // A failed pack load gives 0 sections: do not record it, the next open computes again.
  if (isEmptyReport(rec && rec.answers)) return { saved: false, reason: 'empty report', kept: false };
  return { ...saveReport(rec), kept: false };
}

/**
 * ★0324 — 레코드에 **핀된 답**이 있나. 판별은 답의 유무 하나다(`meta.engineVersion` 으로 가르지 않는다 — 전부 `1.0.0`).
 * @param {object|null} rec
 * @returns {object|null} 답(`{report, forecastPoints, weekAction}`) 또는 null
 */
export function storedAnswers(rec) {
  const a = rec && rec.answers;
  return a && typeof a === 'object' && a.report && typeof a.report === 'object' && !isEmptyReport(a) ? a : null;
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
  // No write probe: removing must also work when the storage is full.
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(KEY);
  } catch {
    /* 삭제 실패 무음(부분 삭제라도 진행) */
  }
}
