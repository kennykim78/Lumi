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
 *
 * ★★`opened`(0104) — **호스트가 판을 열었다는 표시.** 실측(`0103`)에서 개시는 방 상태에
 *   흔적을 하나도 안 남겨서 게스트가 폴링으로 알 방법이 **원리적으로 없었다.**
 *   ⚠️**새 요청을 만들지 않는다** — 호스트는 보드를 열 때 이미 이 `update` 를 한 번 부른다.
 *   안 넘기면 서버는 지금까지와 똑같이 동작한다(회귀 0).
 *
 * @param {{roomId:string, closeFriends:boolean, opened?:boolean}} opts
 * @returns {Promise<{roomId:string, closeFriends:boolean, openedAt?:number|null}|{error:string, message?:string}>}
 */
export function setRoomFlags(opts = {}) {
  const body = {
    roomId: opts.roomId,
    closeFriends: opts.closeFriends === true,
  };
  if (opts.opened === true) body.opened = true;   // ★참일 때만 실어 보낸다(옛 서버는 모르는 키를 무시한다)
  return post('update', body);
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

/**
 * A3 재입장 dedup(P1) — 방id→memberId 매핑 sessionStorage 키.
 * sessionStorage: 새로고침·재스캔은 유지, 탭 종료 시 소멸(6h 방과 수명 정합 · localStorage 는
 * 방보다 오래 남아 부적합). private mode 등 미가용은 호출부가 try/catch 로 일반 join 폴백.
 * @param {string} roomId
 * @returns {string}
 */
function memberKey(roomId) {
  return `lumi:room:${roomId}:member`;
}

/**
 * 합류 성공 시 memberId 를 세션에 보존 → 같은 방 재진입 시 join 생략(중복 로스터 방지).
 * 저장 실패(private mode·quota)는 무음 — dedup 는 최적화이며 실패해도 기능 동작(일반 join 폴백).
 * @param {string} roomId
 * @param {string} memberId
 */
export function rememberMember(roomId, memberId) {
  if (!roomId || !memberId) return;
  try {
    sessionStorage.setItem(memberKey(roomId), memberId);
  } catch (_e) {
    /* sessionStorage 미가용(private mode 등) → 보존 생략(일반 join 폴백 · 회귀 0) */
  }
}

/**
 * 같은 방에 이미 합류했는지 조회. 값이 있으면 "재입장"으로 판정 → 호출부가 join 생략, 로스터 폴링 직행.
 * @param {string} roomId
 * @returns {string|null} 저장된 memberId 또는 null(신규 합류)
 */
export function recallMember(roomId) {
  if (!roomId) return null;
  try {
    return sessionStorage.getItem(memberKey(roomId)) || null;
  } catch (_e) {
    return null; // 미가용 → 신규 합류로 취급(일반 join)
  }
}

/**
 * 재입장 기록 파기. 방이 만료·삭제되어 재입장 dedup 이 무의미해졌을 때 호출 →
 * 새로고침 시 recallMember 가 null 을 반환해 정상 합류 폼으로 폴백(막다른 길 회복).
 * 저장 실패(private mode·quota)는 무음(rememberMember 와 동일 스타일).
 * @param {string} roomId
 */
export function forgetMember(roomId) {
  if (!roomId) return;
  try {
    sessionStorage.removeItem(memberKey(roomId));
  } catch (_e) {
    /* sessionStorage 미가용 → 정리 생략(다음 접근도 미가용이라 recall null·회귀 0) */
  }
}
