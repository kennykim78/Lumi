/**
 * LUMI — 파티 방 API 클라이언트 (빌드리스 ESM)
 *
 * api/room.php(create|join|get) fetch 래퍼. 얇은 백엔드와의 fetch 계약을 한 곳에 고정.
 * 폴링(web/poller.js)이 getRoom 을 반복 호출한다(lumi-plan-v2 §1.2 B · 2~3초).
 *
 * 계약(api/room.php):
 *   create → { roomId, code }
 *   join   → { roomId, memberId }        (code 또는 roomId 중 하나 필수)
 *   get    → Room: { id, code, hostId, kind:'pair'|'party', members:[{id,nickname,birth}],
 *                    country, locale, createdAt, ttl, closeFriends:bool }
 *   update → { roomId, closeFriends }     (호스트 방 플래그 동기화)
 *   에러   → { error, message? } + 4xx/5xx status
 *
 * 정책: HTTP 에러 응답의 { error } 는 그대로 반환(호출부가 분기). throw 는 네트워크/파싱 실패만.
 * @module web/roomClient
 */

import { apiUrl } from './apiBase.js';

/**
 * room.php URL. apiBase(배포 seam) 경유 — 미설정 시 이 모듈(/web/roomClient.js)
 * 기준 상대 해석(→ /api/room.php, docroot=repo 루트 전제, 회귀 0).
 * @param {string} action create|join|get
 * @returns {URL}
 */
function endpoint(action) {
  const url = apiUrl('../api/room.php', import.meta.url);
  url.searchParams.set('action', action);
  return url;
}

/**
 * 방 플래그 동기화(호스트). closeFriends 를 서버에 반영 → 게스트 폴링(get)이 읽어 villain 표시.
 * 프라이버시: 기본 off·친한친구 한정(호스트가 명시 on 할 때만). 실패는 { error } 반환(호출부 무음 처리).
 * @param {{roomId:string, closeFriends:boolean}} opts
 * @returns {Promise<{roomId:string, closeFriends:boolean}|{error:string, message?:string}>}
 */
export function setRoomFlags(opts = {}) {
  return post('update', {
    roomId: opts.roomId,
    closeFriends: opts.closeFriends === true,
  });
}

/**
 * POST(JSON, UTF-8) 공통. 성공/HTTP에러 body(JSON)를 그대로 반환.
 * @param {string} action
 * @param {object} body
 * @returns {Promise<object>} 서버 JSON({...} 또는 {error,...})
 * @throws {Error} 네트워크 실패 또는 JSON 파싱 불가 시에만
 */
async function post(action, body) {
  let res;
  try {
    res = await fetch(endpoint(action), {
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

/**
 * GET 공통(get 폴링). 쿼리 파라미터로 roomId 전달.
 * @param {string} action
 * @param {Record<string,string>} params
 * @returns {Promise<object>}
 * @throws {Error} 네트워크 실패 시에만
 */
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
 * 응답 파싱: JSON 이면 그대로(에러 status 여도 body 반환). 파싱 실패는 throw.
 * @param {Response} res
 * @param {string} action
 * @returns {Promise<object>}
 */
async function parseJson(res, action) {
  let data;
  try {
    data = await res.json();
  } catch (e) {
    throw new Error(`bad_response: ${action} (${res.status})`, { cause: e });
  }
  return data;
}

/**
 * 방 생성(호스트). 호스트 본인 birth/nickname 은 선택(불변 #5: 선입력 강요 금지).
 * kind(W7-1): 'pair'(2인 소프트잠금·상한 2) | 'party'(모임·상한 12). 미지정/오값 → 서버 'party' 폴백
 * (기존 파티 호출 회귀 0). pair 는 startSoftLock 만 전송 — 게스트가 착지 UI를 kind 로 분기.
 * @param {{country?:string, locale?:string, birth?:string, nickname?:string, kind?:'pair'|'party'}} opts
 * @returns {Promise<{roomId:string, code:string}|{error:string, message?:string}>}
 */
export function createRoom(opts = {}) {
  return post('create', {
    country: opts.country,
    locale: opts.locale,
    birth: opts.birth,
    nickname: opts.nickname,
    kind: opts.kind,
  });
}

/**
 * 방 합류(게스트). code 또는 roomId(딥링크) 중 하나 필수. birth 필수(엔진 파생용).
 * @param {{code?:string, roomId?:string, birth:string, nickname?:string}} opts
 * @returns {Promise<{roomId:string, memberId:string}|{error:string, message?:string}>}
 */
export function joinRoom(opts = {}) {
  return post('join', {
    code: opts.code,
    roomId: opts.roomId,
    birth: opts.birth,
    nickname: opts.nickname,
  });
}

/**
 * 방 조회(폴링 · 로스터). Room shape 반환(engine 소비).
 * @param {string} roomId
 * @returns {Promise<object|{error:string, message?:string}>} Room 또는 {error}
 */
export function getRoom(roomId) {
  return get('get', { roomId });
}

/**
 * 응답이 에러 shape 인지 판별(호출부 분기 헬퍼).
 * @param {object} res
 * @returns {boolean}
 */
export function isError(res) {
  return res != null && typeof res.error === 'string';
}
