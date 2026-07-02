/**
 * LUMI — 관계 리포트 결제 API 클라이언트 (빌드리스 ESM · B5 골격)
 *
 * api/report.php(create|get|price) fetch 래퍼. roomClient 패턴 재사용 —
 * HTTP 에러 body({error}) 는 그대로 반환(호출부 분기), throw 는 네트워크/파싱 실패만.
 *
 * 계약(api/report.php — B5 보안수정):
 *   create ({pairKey,userId?,claimToken?}) → { orderId, claimToken, amount, currency, redirectUrl, reused? }
 *       ★ claimToken 은 응답에 1회만 반환(서버는 해시만 저장·재조회 불가) → 클라가 반드시 보관.
 *       ★ 재시도(멱등 재사용)는 claimToken 동반 필수 — 없으면 새 주문이 생김.
 *   get    (?order_id=…&claimToken=…) → { orderId, status, ... , report? }
 *       ★ order_id + claimToken 둘 다 필수(불일치 403 / pending 402 / paid 200). 응답에 pair_key 없음.
 *   callback (?mock=1, body{claimToken}) → dev 전용 mock 승격 seam(프로덕션 403 mock_disabled).
 *   price  ()                  → { amount, currency }  (서버 정본가)
 *   에러   → { error, message? } + 4xx/5xx status
 *
 * ★ pairKey 는 반드시 해시(hex 8~64) — 원시 생년월일 금지(report.php 가 400 거부).
 *   페어 키 생성은 app.js(궁합 seed 재사용)에서 담당, 이 모듈은 전송만.
 * @module web/reportClient
 */

import { apiUrl } from './apiBase.js';

/**
 * report.php URL. apiBase(배포 seam) 경유 — 미설정 시 이 모듈(/web/reportClient.js)
 * 기준 상대 해석(→ /api/report.php, 회귀 0).
 * @param {string} action create|get|price
 * @returns {URL}
 */
function endpoint(action) {
  const url = apiUrl('../api/report.php', import.meta.url);
  url.searchParams.set('action', action);
  return url;
}

/** 응답 파싱: JSON 이면 그대로(에러 status 여도 body 반환). 파싱 실패는 throw. */
async function parseJson(res, action) {
  try {
    return await res.json();
  } catch (e) {
    throw new Error(`bad_response: ${action} (${res.status})`, { cause: e });
  }
}

/** POST(JSON, UTF-8). 성공/HTTP에러 body 를 그대로 반환. extraParams=추가 쿼리(mock 등). */
async function post(action, body, extraParams = {}) {
  const url = endpoint(action);
  for (const [k, v] of Object.entries(extraParams)) url.searchParams.set(k, v);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
      cache: 'no-cache',
    });
  } catch (e) {
    throw new Error(`network_error: ${action}`, { cause: e });
  }
  return parseJson(res, action);
}

/** GET(쿼리 파라미터). */
async function get(action, params) {
  const url = endpoint(action);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  let res;
  try {
    res = await fetch(url, { method: 'GET', cache: 'no-cache' });
  } catch (e) {
    throw new Error(`network_error: ${action}`, { cause: e });
  }
  return parseJson(res, action);
}

/**
 * 리포트 주문 생성(pending). 서버 정본가로 주문 INSERT 후 결제 seam URL 반환.
 * ★ 응답의 claimToken 은 1회만 반환 — 클라가 반드시 보관(get·재시도에 필수).
 * ★ claimToken 을 동반하면 같은 pairKey 의 기존 pending 을 멱등 재사용(reused:true).
 * @param {{pairKey:string, userId?:string, claimToken?:string}} opts pairKey=해시 hex(원시 생년 금지)
 * @returns {Promise<{orderId:string, claimToken:string, amount:number, currency:string, redirectUrl:string, reused?:boolean}|{error:string, message?:string}>}
 */
export function createReport(opts = {}) {
  return post('create', {
    pairKey: opts.pairKey,
    userId: opts.userId,
    claimToken: opts.claimToken,
  });
}

/**
 * 주문 상태·리포트 조회. paid → {report}, pending → 402({status}), 불일치/토큰없음 → 403.
 * ★ orderId 와 claimToken 둘 다 필수 — 소유 증명(create 응답 토큰). 응답에 pair_key 없음.
 * @param {string} orderId
 * @param {string} claimToken create 응답에서 보관한 평문 토큰
 * @returns {Promise<object|{error:string, message?:string}>}
 */
export function getReport(orderId, claimToken) {
  return get('get', { order_id: orderId, claimToken });
}

/**
 * dev 전용 mock 결제 완료(데모 스모크). callback&mock=1 + claimToken POST →
 * 서버 app_env==='dev' 이고 claimToken 소유 일치일 때만 paid 승격.
 * ★ 프로덕션(app_env 미설정)은 서버가 403 mock_disabled 반환(승격 없음, pending 유지) —
 *   실 결제는 PG 서명 콜백(서버↔PG)이 대체하며 프론트가 직접 승격시키지 않는다.
 * @param {string} orderId
 * @param {string} claimToken
 * @returns {Promise<object|{error:string, message?:string}>}
 */
export function completeMockPayment(orderId, claimToken) {
  return post('callback', { order_id: orderId, claimToken }, { mock: '1' });
}

/**
 * 서버 정본 가격(클라 표시용). 클라 금액은 결제에 신뢰되지 않음(서버 상수만 근거).
 * @returns {Promise<{amount:number, currency:string}|{error:string, message?:string}>}
 */
export function getPrice() {
  return get('price', {});
}

/**
 * 응답이 에러 shape 인지 판별(호출부 분기 헬퍼 — roomClient.isError 와 동일 규약).
 * @param {object} res
 * @returns {boolean}
 */
export function isError(res) {
  return res != null && typeof res.error === 'string';
}
