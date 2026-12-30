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
 *            ★0364 DB — kind='pair' ∧ 칸 있는 서버면 + day · members[].hour · members[].cal(파티 get 은 세 키 없음).
 *   update → { roomId, closeFriends }     (호스트 방 플래그 동기화)
 *   에러   → { error, message? } + 4xx/5xx status
 *
 * 정책: HTTP 에러 응답의 { error } 는 그대로 반환(호출부가 분기). throw 는 네트워크/파싱 실패만.
 * @module web/roomClient
 */

import { apiUrl } from './apiBase.js';

const REQUEST_TIMEOUT_MS = 18000;

/** fetch와 본문 읽기 전체에 제한시간을 둔다. 취소 API가 없어도 호출자는 실패로 돌아온다. */
async function request(url, init, action) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`network_error: ${action}`));
      if (controller) controller.abort();
    }, REQUEST_TIMEOUT_MS);
  });
  const response = (async () => {
    let res;
    try {
      res = await fetch(url, controller ? { ...init, signal: controller.signal } : init);
    } catch (e) {
      throw new Error(`network_error: ${action}`, { cause: e });
    }
    return parseJson(res, action);
  })();
  try {
    return await Promise.race([response, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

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

/* The host's friend-mode choice per room (decision 0454). It stays on this device and is sent only with the
 * open-board request. Opening locks it: the lock survives a reload, and other tabs of the room are told. */
const friendChoices = new Map(); // roomId → { on, locked }
function friendKey(roomId) {
  return `lumi:room:${roomId}:friendLocked`;
}
function keepFriendChoice(roomId, on, locked) {
  const kept = recallFriendChoice(roomId);
  if (kept?.locked && (on || !kept.on)) return false; // a lock only ever moves towards off
  friendChoices.set(roomId, { on, locked });
  if (locked) {
    try { sessionStorage.setItem(friendKey(roomId), on ? '1' : '0'); } catch (_e) { /* memory copy only */ }
  }
  return true;
}
const friendChannel = typeof window !== 'undefined' && typeof BroadcastChannel === 'function' ? new BroadcastChannel('lumi:friend') : null;
friendChannel?.unref?.(); // Node only: an open channel must not keep a test run alive
friendChannel?.addEventListener('message', ({ data }) => {
  keepFriendChoice(data.roomId, data.on === true, data.locked === true);
});
export function rememberFriendChoice(roomId, on, locked = false) {
  if (keepFriendChoice(roomId, on, locked)) friendChannel?.postMessage({ roomId, on, locked });
}
/** @returns {{on:boolean, locked:boolean}|null} null = nothing known on this device */
export function recallFriendChoice(roomId) {
  if (friendChoices.has(roomId)) return friendChoices.get(roomId);
  try {
    const saved = sessionStorage.getItem(friendKey(roomId));
    return saved === null ? null : { on: saved === '1', locked: true };
  } catch (_e) { return null; }
}

/** Guest side, fail closed: the value counts only once the host's opening (which carries it) has arrived. */
export function friendModeOn(room) {
  return room.closeFriends === true && !!room.openedAt;
}

/**
 * POST(JSON, UTF-8) 공통. 성공/HTTP에러 body(JSON)를 그대로 반환.
 * @param {string} action
 * @param {object} body
 * @returns {Promise<object>} 서버 JSON({...} 또는 {error,...})
 * @throws {Error} 네트워크 실패 또는 JSON 파싱 불가 시에만
 */
async function post(action, body) {
  return request(endpoint(action), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
    cache: 'no-cache',
  }, action);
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
  return request(url, { method: 'GET', cache: 'no-cache' }, action);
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
  return post('create', createBody(opts));
}

/**
 * ★create 몸(순수 · 시험이 바로 잰다). 0364 DR — 두 사람 방(kind='pair')만 hour · cal · day 를 싣는다.
 *   ⛔파티 방 몸에 세 키 0(덧 ⑤ · 서버가 버려도 클라는 안 싣는다 · 0364 §15-2). 값이 없어도 키를 싣지 않는다.
 * @param {{country?:string, locale?:string, birth?:string, nickname?:string, kind?:string,
 *   hour?:number|null, cal?:string|null, day?:string}} opts
 */
export function createBody(opts = {}) {
  const body = {
    country: opts.country,
    // The server keeps 5 characters of the locale, so zh-Hans goes as zh.
    locale: opts.locale === 'zh-Hans' ? 'zh' : opts.locale,
    birth: opts.birth,
    nickname: opts.nickname,
    kind: opts.kind,
  };
  if (opts.kind === 'pair' && typeof opts.day === 'string') {
    body.hour = Number.isInteger(opts.hour) ? opts.hour : null;
    body.cal = typeof opts.cal === 'string' ? opts.cal : null;
    body.day = opts.day;
  }
  return body;
}

/**
 * 방 합류(게스트). code 또는 roomId(딥링크) 중 하나 필수. birth 필수(엔진 파생용).
 * ★0364 DR — `pair:true`(두 사람 방 v2 합류 폼)일 때만 hour · cal 을 싣는다(덧 ⑤ · 파티 합류 몸 = 앞 판 그대로).
 * @param {{code?:string, roomId?:string, birth:string, nickname?:string, pair?:boolean, hour?:number|null, cal?:string|null}} opts
 * @returns {Promise<{roomId:string, memberId:string}|{error:string, message?:string}>}
 */
export function joinRoom(opts = {}) {
  return post('join', joinBody(opts));
}

/** ★join 몸(순수). pair 아니면 앞 판 키 넷 그대로(바이트 동일). */
export function joinBody(opts = {}) {
  const body = {
    code: opts.code,
    roomId: opts.roomId,
    birth: opts.birth,
    nickname: opts.nickname,
  };
  if (opts.pair === true) {
    body.hour = Number.isInteger(opts.hour) ? opts.hour : null;
    body.cal = typeof opts.cal === 'string' ? opts.cal : null;
  }
  return body;
}

/**
 * ★0364 §18 DB4 — 합류 코드 → roomId 읽기(쓰기 0 · 응답 키 = [roomId] 하나). 오류 = 기존 문자열(room_not_found · room_expired …).
 *   옛 서버(action 모름) = 오류 모양 응답 → 호출부가 HEAD 길로 폴백한다(이 함수는 판단하지 않는다).
 * @param {string} code
 * @returns {Promise<{roomId:string}|{error:string, message?:string}>}
 */
export function resolveCode(code) {
  return post('resolve', { code });
}

/**
 * 방 조회(폴링 · 로스터). Room shape 반환(engine 소비).
 * @param {string} roomId
 * @returns {Promise<object|{error:string, message?:string}>} Room 또는 {error}
 */
export function getRoom(roomId) {
  return get('get', { roomId }).then(keepSeenOrder);
}

/* 서버 순서는 created_at(1초)이고 동점 규칙이 없어 폴링 사이에 두 사람이 자리를 바꿀 수 있다.
 * 게임 자리·로스터 색은 순서를 따르므로, 이 화면이 먼저 본 순서를 지키고 새 사람은 뒤에 붙인다. */
const seenOrder = new Map(); // room id → member ids, in the order first seen

function keepSeenOrder(room) {
  if (!room?.id || !Array.isArray(room.members)) return room;
  const seen = seenOrder.get(room.id) ?? [];
  for (const m of room.members) if (m?.id && !seen.includes(m.id)) seen.push(m.id);
  seenOrder.set(room.id, seen);
  const at = (m) => { const i = seen.indexOf(m?.id); return i < 0 ? seen.length : i; };
  return { ...room, members: [...room.members].sort((a, b) => at(a) - at(b)) };
}

/**
 * ★12-M — 두 사람 방 「카드를 골랐다」 비트 하나(플래그 v2PairReveal 켜짐 ∧ 최근 get 에 picked 키가 있을 때만 부른다).
 *   몸 = {roomId, memberId} 정확히 — 값(picked)을 싣지 않는다(「거짓」을 보낼 자리가 없다) · 쿼리에 id 0(접근 로그).
 *   응답 = {roomId, members:[{id, picked}]} · 옛 서버 = {error:'unknown_action'} → 호출부가 unknown 으로 떨어진다.
 * @param {{roomId:string, memberId:string}} opts
 * @returns {Promise<{roomId:string, members:Array<{id:string, picked:boolean}>}|{error:string, message?:string}>}
 */
export function pickRoom(opts = {}) {
  return post('pick', pickBody(opts));
}

/** ★pick 몸(순수 · 시험이 바로 잰다) — 키 둘뿐. */
export function pickBody(opts = {}) {
  return { roomId: opts.roomId, memberId: opts.memberId };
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

/* ══════════════════════════════════════════════════════════════════════════
 * ★★**게스트가 어느 방에 있었나**(2026-08-28 · 지시 `0108` 조건 1).
 *
 * ★**왜** — `memberKey` 는 **방을 알 때만** 쓸 수 있다(키에 `roomId` 가 들어간다).
 *   그런데 **코드로** 들어온 게스트는 URL 에 방이 없어서, 리로드하면 **어느 방이었는지조차 모른다.**
 *   실측(`0107` §D): 코드 게스트는 **못 돌아오고** 딥링크 게스트는 **남는다.**
 *   ⇒ ★**같은 사람이 어떤 문으로 들어왔느냐로 다르게 대접받는다** — 그건 설계가 아니다.
 *
 * ★**호스트와 같은 형태다**(`web/app.js` `activeParty`): **세션 범위 + 만료 동봉.**
 *   ⚠️프라이버시 결정은 그대로 — 금지된 것은 **기기에 이력이 쌓이는 것**이지
 *   **한 판이 리로드를 견디는 것**이 아니다(`0106 §3ⓐ` 감독 판정). **`localStorage` 는 안 쓴다.**
 * ══════════════════════════════════════════════════════════════════════════ */

/** 방 TTL 과 같은 수명(`api/room.php` `ROOM_TTL_SECONDS` = 6h) — 핸들이 방보다 오래 살지 않게. */
const ACTIVE_ROOM_TTL_MS = 6 * 60 * 60 * 1000;
const ACTIVE_ROOM_KEY = 'lumi:activeRoom';

/**
 * 내가 지금 있는 방을 세션에 적는다(코드로 들어와도 리로드에서 찾아오게).
 * ⚠️**돌려 쓰기에서는 부르지 않는다** — `rememberMember` 와 같은 이유다(그 사람은 이 기기의 정체가 아니다).
 * @param {string} roomId
 */
export function rememberActiveRoom(roomId) {
  if (!roomId) return;
  try {
    sessionStorage.setItem(ACTIVE_ROOM_KEY,
      JSON.stringify({ roomId, expiresAt: Date.now() + ACTIVE_ROOM_TTL_MS }));
  } catch (_e) {
    /* 미가용(private mode 등) → 보존 생략. 딥링크 경로는 그대로 동작(회귀 0) */
  }
}

/**
 * 마지막으로 있던 방(세션·만료 지나면 없음).
 * ⚠️★**만료는 읽는 쪽에서 버린다** — 쓰는 쪽만 믿으면 탭이 6시간 넘게 열려 있을 때
 *   **죽은 방으로 데려간다**(그건 막다른 길이다). 모양이 깨진 값도 같이 버린다.
 * @returns {string|null}
 */
export function recallActiveRoom() {
  let raw = null;
  try { raw = sessionStorage.getItem(ACTIVE_ROOM_KEY); } catch (_e) { return null; }
  if (!raw) return null;
  let saved = null;
  try { saved = JSON.parse(raw); } catch (_e) { saved = null; }
  const ok = saved && typeof saved.roomId === 'string' && saved.roomId
    && typeof saved.expiresAt === 'number' && saved.expiresAt > Date.now();
  if (!ok) { forgetActiveRoom(); return null; }
  return saved.roomId;
}

/** 방이 사라졌거나 판이 끝났을 때 — 잔여 0. */
export function forgetActiveRoom() {
  try { sessionStorage.removeItem(ACTIVE_ROOM_KEY); } catch (_e) { /* 위와 같다 */ }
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
