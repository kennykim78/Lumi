/**
 * LUMI — 공유 코드 API 클라이언트 (6i 공유 시트 · 딥링크 /c/<code> · 빌드리스 ESM)
 *
 * api/share.php(create|get) fetch 래퍼. roomClient.js 패턴 미러(같은 apiBase seam·같은 에러 계약).
 *
 * 계약(api/share.php — 백엔드 완성본 · 변경 금지):
 *   POST ?action=create   헤더 Content-Type: application/json (필수 · 폼/쿼리 폴백 없음 → 없으면 415)
 *     body { nameA:string|null, nameB:string|null, score:0..100 int, tier:string }  (≤4096B · 이름 최소 1개)
 *     200 → { code:'a7k2f9xq' }  (base32 8자 → 딥링크 <origin>/c/<code>)
 *     400 { error:'invalid_score'|'invalid_tier'|'invalid_name'|'body_too_large' } · 405 · 415 · 429 · 500
 *   GET  ?action=get&code=<code>
 *     200 → { nameA, nameB, score, tier } · 404 { error:'not_found' } · 429 { error:'rate_limited' }
 *
 * ★ 프라이버시(security-auditor 계약): 이 모듈은 **전달받은 4필드만** 직렬화한다.
 *   호출부는 birth·birthHour·gender·selfName(실명)·personId/anonId/원시 id·리포트 본문·축 상세 점수를
 *   절대 넘기지 않는다(넘어와도 아래 payload 화이트리스트가 버린다 — 여기서 키를 추가하지 말 것).
 *
 * 정책: HTTP 에러 응답의 { error } 는 그대로 반환(호출부가 분기 — 404/429 친절 처리).
 *       throw 는 네트워크/파싱 실패만.
 * @module web/shareClient
 */

import { apiUrl } from './apiBase.js';

/**
 * share.php URL. apiBase(배포 seam) 경유 — 미설정 시 이 모듈(/web/shareClient.js) 기준
 * 상대 해석(→ /api/share.php · docroot=repo 루트 전제 · roomClient 와 동일).
 * @param {string} action create|get
 * @returns {URL}
 */
function endpoint(action) {
  const url = apiUrl('../api/share.php', import.meta.url);
  url.searchParams.set('action', action);
  return url;
}

/** 응답 파싱: JSON 이면 그대로(에러 status 여도 body 반환). 파싱 실패는 throw. */
async function parseJson(res, action) {
  let data;
  try {
    data = await res.json();
  } catch (e) {
    throw new Error(`bad_response: ${action} (${res.status})`, { cause: e });
  }
  return data;
}

const REQUEST_TIMEOUT_MS = 18000; // same limit as roomClient

/** Fetch and body read under one time limit, so a silent server ends in a rejection. */
async function request(url, init, action) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller && setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let res;
    try {
      res = await fetch(url, controller ? { ...init, signal: controller.signal } : init);
    } catch (e) {
      throw new Error(`network_error: ${action}`, { cause: e });
    }
    return await parseJson(res, action);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 공유 카드 생성 → 코드 발급. **표시명·점수·등급 4필드만** 전송(계약).
 * @param {{nameA?:string|null, nameB?:string|null, score:number, tier:string}} card
 *   nameA/nameB = **화면에 이미 노출된 표시명**만(실명·원시 id 금지 · 기본 익명 라벨).
 *   score = 클라 엔진이 이미 계산한 값(신규 계산 0) · tier = 등급 키(예 't7-1').
 * @returns {Promise<{code:string}|{error:string, message?:string}>}
 * @throws {Error} 네트워크/파싱 실패 시에만
 */
export async function createShare(card = {}) {
  // ★ 화이트리스트 직렬화 — 이 4키 외에는 어떤 필드도 바디에 실리지 않는다.
  const payload = {
    nameA: card.nameA == null ? null : String(card.nameA),
    nameB: card.nameB == null ? null : String(card.nameB),
    score: Number(card.score),
    tier: String(card.tier || ''),
  };
  return request(endpoint('create'), {
    method: 'POST',
    // ★ 415 방지: application/json 필수(서버가 폼 단순요청을 거부 — drive-by 생성 차단).
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    cache: 'no-cache',
  }, 'create');
}

/**
 * 공유 카드 조회(랜딩 /c/<code>). 부재·만료 → { error:'not_found' }(404).
 * @param {string} code base32 코드
 * @returns {Promise<{nameA:string|null, nameB:string|null, score:number, tier:string}|{error:string}>}
 * @throws {Error} 네트워크/파싱 실패 시에만
 */
export async function getShare(code) {
  const url = endpoint('get');
  url.searchParams.set('code', String(code || ''));
  return request(url, { method: 'GET', cache: 'no-cache' }, 'get');
}

/**
 * 응답이 에러 shape 인지 판별(호출부 분기 헬퍼 · roomClient.isError 대칭).
 * @param {object} res
 * @returns {boolean}
 */
export function isError(res) {
  return res != null && typeof res.error === 'string';
}

/**
 * 코드 → 공유 딥링크 절대 URL(<origin>/c/<code>). 컴프 6i 외형(yeona.app/c/8f2a).
 * ★ origin = 현재 프론트 오리진(Vercel) — 코드에 도메인 리터럴 없음(불변 #2 · apiBase 정신).
 * @param {string} code
 * @param {string} [origin] 테스트 주입용(기본 location.origin)
 * @returns {string}
 */
export function shareLinkFor(code, origin) {
  const base =
    origin || (typeof location !== 'undefined' && location.origin ? location.origin : '');
  return `${base}/c/${encodeURIComponent(String(code || ''))}`;
}

/**
 * 링크 표시용 축약(컴프: "yeona.app/c/8f2a·나×민수"). 스킴 제거만(도메인 리터럴 0).
 * @param {string} url
 * @returns {string}
 */
export function shareLinkDisplay(url) {
  return String(url || '').replace(/^https?:\/\//, '');
}
