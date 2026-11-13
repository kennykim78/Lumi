// 두 사람 방(v2) — 순수 조각 · 판정 0364 §3 DR = 0362 §12-7 + §13-2 규칙 8 + 0364 §15-8 덧 5~10
//
// ★장 = 09장 §2-f 두 사람 방 · 10장 §3 §5 · 설계 원천 = _workspace/0362/P1/section.md.
// ★이 파일은 DOM 0 · 글자 0 · 네트워크 0 이다(그래서 시험이 바로 잰다). 화면은 v2-room-view.js 가 든다.
//
// ★층을 가른다(09장 §2-f): 공유층 입력 = 두 사람 다 **서버 get 값**(덧 7 · 내 기기 폼 값으로 갈음 0) ·
//   개인층(면 · 카드 · 장면)은 서버로 안 간다(R4 · 몸 키 목록이 든다).
// ★사람 식별 = id 로만(덧 6): 호스트 = get.hostId · 나 = create/join 의 memberId · 상대 = 나 아닌 id.
//   members[0] · 배열 순서 · createdAt 에 기대는 줄 0. memberId · hostId 는 비밀이 아니다(덧 8 · get 공개) —
//   이것으로 권한 · 소유를 가정하는 길 0 · 시드 · 키로 내는 길 0(09장 §2-f 금지).
//
// ⚠️이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.

import { v2PersonOf, tableOfMeta } from '../lunarCalendar.js';
import { partnerOf } from './v2-couple-steps.js';
import { DOOR_HASH } from './v2-door.js';

/**
 * ★태어난 시를 방에 보내는가(0362 §10-2 G2 · K-023 ② 되돌리기 = 이 상수 하나 + 19b 시 칸 숨김).
 *   거짓이면 몸의 hour 는 늘 null 이고 게스트 폼에 시 칸이 서지 않는다(서버 칸은 NULL 로 무해).
 */
export const ROOM_SENDS_HOUR = true;

/** 방 몸 키 — 두 사람 방이 서버로 보내도 되는 키 전부(09장 §2-f R4). ⛔picks · face · tarot · cards · stamp · scene 0. */
export const ROOM_BODY_KEYS = Object.freeze(['country', 'locale', 'birth', 'hour', 'cal', 'nickname', 'kind', 'day', 'code', 'roomId', 'memberId']);

const LEAP_WORD = Object.freeze({ leap: true, normal: false, unknown: null });

/** 서버 cal 꼴(room.php ROOM_CAL_RE 와 같은 꼴 · 실재 검사는 표가 한다). */
const CAL_SHAPE = /^lunar:(\d{4}-\d{2}-\d{2}):(leap|normal|unknown)$/;

/**
 * 「나」의 음력 메타(lumi:selfBirthCal 꼴 · readBirthEntry 의 meta) → 서버 cal 글자.
 * 메타 없음 · 양력 = null(칸 비움 · 양력). ⛔모르는 꼴은 던진다(조용히 양력으로 안 떨어진다).
 * @param {{cal:'solar'|'lunar', lunar?:string, leap?:boolean|null}|null|undefined} meta
 * @returns {string|null}
 */
export function calOfMeta(meta) {
  if (meta === undefined || meta === null) return null;
  if (typeof meta !== 'object') throw new TypeError('calOfMeta: meta must be an object');
  if (meta.cal === 'solar') return null;
  if (meta.cal !== 'lunar' || typeof meta.lunar !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(meta.lunar)) {
    throw new TypeError('calOfMeta: unknown calendar meta');
  }
  const word = meta.leap === true ? 'leap' : meta.leap === false ? 'normal' : meta.leap === null ? 'unknown' : '';
  if (!word) throw new TypeError('calOfMeta: leap must be true, false or null');
  return `lunar:${meta.lunar}:${word}`;
}

/**
 * 서버 cal 글자 → 음력 메타(v2PersonOf 가 받는 꼴). null · 빈 칸 = 양력(null).
 * ⛔꼴 밖이면 던진다 — 화면은 그때 「이 방은 열 수 없어요」(19g ③)로 간다.
 * @param {string|null|undefined} cal
 * @param {string} birth 서버 birth(저장 양력 = 평달 후보)
 * @returns {{v:1, cal:'lunar', lunar:string, leap:boolean|null, solar:string}|null}
 */
export function metaOfCal(cal, birth) {
  if (cal === undefined || cal === null || cal === '') return null;
  const m = typeof cal === 'string' ? CAL_SHAPE.exec(cal) : null;
  if (!m) throw new TypeError('metaOfCal: unknown room cal');
  return { v: 1, cal: 'lunar', lunar: m[1], leap: LEAP_WORD[m[2]], solar: birth };
}

/**
 * 두 사람 방 요청 몸의 시 · 음력 칸(create · join 공통).
 * @param {{hour?:number|null, meta?:object|null}} who
 * @returns {{hour:number|null, cal:string|null}}
 */
export function pairBodyOf({ hour = null, meta = null } = {}) {
  const h = ROOM_SENDS_HOUR && Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : null;
  return { hour: h, cal: calOfMeta(meta) };
}

/** 응답이 두 사람 방(v2)인가 — kind 가 pair 이고 방의 날이 글자로 있다(0362 §10-2 G5 A). */
export function isV2Room(room) {
  return !!room && typeof room === 'object' && room.kind === 'pair' && typeof room.day === 'string' && room.day.length === 10;
}

const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

/**
 * ★방이 서는가(덧 3 · 덧 9) — kind pair 일 때만 판정한다(파티 get 은 세 키가 원래 없다 · 0364 §15-2 c).
 *   'cantOpen' = 서버 키가 없다(마이그레이션 안 간 서버 · 옛 꼴) · 방의 날이 없다 · 사람 칸이 읽히지 않는다.
 * @param {object} room get 응답(에러 아님)
 * @returns {'ok'|'cantOpen'|'notPair'}
 */
export function roomShapeOf(room) {
  if (!room || typeof room !== 'object' || room.kind !== 'pair') return 'notPair';
  if (!own(room, 'day') || !isV2Room(room)) return 'cantOpen';
  const members = Array.isArray(room.members) ? room.members : null;
  if (!members) return 'cantOpen';
  for (const m of members) {
    if (!m || !own(m, 'hour') || !own(m, 'cal') || typeof m.birth !== 'string') return 'cantOpen';
  }
  return 'ok';
}

/**
 * ★나와 상대 — id 로만 가린다(덧 6). 나 = meId 가 가리키는 사람 · 상대 = 나 아닌 첫 사람(두 사람 방 = 하나).
 * @param {object} room
 * @param {string} meId 호스트면 room.hostId · 게스트면 join 응답 memberId
 * @returns {{me:object|null, them:object|null}}
 */
export function peopleOfRoom(room, meId) {
  const members = room && Array.isArray(room.members) ? room.members : [];
  const me = meId ? members.find((m) => m && m.id === meId) || null : null;
  const them = me ? members.find((m) => m && m.id !== meId) || null : null;
  return { me, them };
}

/**
 * ★12-M · 판 RC34-X — 「카드를 골랐다」 한 비트로 나오는 공개 상태(설계 R3v2-design §2-4 · 장 09 §2-f).
 *   unknown = 두 사람 방이 아니다 · 구성원이 둘 아니다 · 나 또는 상대에 picked 불리언이 없다(서버가 비트를 모른다 · 옛 서버)
 *   notYet  = 나 false (상대 비트가 무엇이든 — 상대만 true 여도 내 카드 공개의 조건이 아니다 · 헌법 115)
 *   waiting = 나 true ∧ 상대 false
 *   both    = 나 true ∧ 상대 true
 * ⛔키 부재를 false 로 읽지 않는다(영원한 대기가 된다) — 부재는 unknown 이다. 순수 함수 · DOM 0 · 저장 0.
 * @param {object|null} room get 응답 모양(kind · members[{id, picked}])
 * @param {string} meId 이 기기의 나(호스트 = hostId · 게스트 = join 응답 memberId)
 * @returns {'unknown'|'notYet'|'waiting'|'both'}
 */
export function revealPhase(room, meId) {
  if (!room || typeof room !== 'object' || room.kind !== 'pair') return 'unknown';
  const members = Array.isArray(room.members) ? room.members : [];
  if (members.length !== 2) return 'unknown';
  const { me, them } = peopleOfRoom(room, meId);
  if (!me || !them) return 'unknown';
  if (typeof me.picked !== 'boolean' || typeof them.picked !== 'boolean') return 'unknown';
  if (!me.picked) return 'notYet';
  return them.picked ? 'both' : 'waiting';
}

/**
 * ★「혼자 먼저 열기」가 서는 자리 — 공개가 **상대 선택에 걸려 있는 동안**뿐이다(장 09 §2-f 0428 정정 · 판 24b).
 *   waiting 에만 있다. both(3 · 2 · 1 · 24c) · unknown(24e · 기다림 0) · notYet(24a · 아직 걸음 ② 앞)에는 0.
 */
export function canOpenAlone(phase) {
  return phase === 'waiting';
}

/** 서버 hour → 수 또는 없음(undefined · v2PersonOf 의 「모름」 꼴). */
function hourOf(m) {
  return Number.isInteger(m.hour) && m.hour >= 0 && m.hour <= 23 ? m.hour : undefined;
}

/**
 * ★방 사람 → 「나」 입력(v2PersonOf 꼴 · 도장 셋째 칸 cal 포함). 호스트 기기의 로컬 「나」와 같은 손(R2).
 *   ⛔cal 이 표가 안 읽는 메타면 던진다(tableOfMeta · 모르면 터진다) — 화면은 19g ③.
 * @param {{birth:string, hour?:number|null, cal?:string|null}} m 서버 members[i]
 */
export function personOfMember(m) {
  const meta = metaOfCal(m.cal, m.birth);
  return v2PersonOf({ birth: m.birth, hour: hourOf(m), cal: meta });
}

/**
 * ★방 사람 → 상대 입력(partnerOf 꼴 · 폼으로 친 상대와 같은 판단 입력 · 덧 2 · 0364 DD 상대 주입 길).
 *   음력 윤달 「몰라요」 ∧ 두 후보면 후보를 싣는다 · ⛔평달로 채우지 않는다.
 * @param {{birth:string, hour?:number|null, cal?:string|null}} m
 */
export function partnerOfMember(m) {
  const meta = metaOfCal(m.cal, m.birth);
  const hour = hourOf(m);
  return partnerOf({ birth: m.birth, hour: hour === undefined ? null : hour, meta }, meta ? tableOfMeta(meta) : null);
}

/**
 * ★방의 공유층 입력 둘 — **둘 다 서버 get 값**(덧 7). 못 읽으면 null(화면 = 19g ③).
 * @returns {{me:object, them:object|null, meMember:object, themMember:object|null}|null}
 */
export function roomInputs(room, meId) {
  const { me, them } = peopleOfRoom(room, meId);
  if (!me) return null;
  try {
    return {
      me: personOfMember(me),
      them: them ? partnerOfMember(them) : null,
      meMember: me,
      themMember: them,
    };
  } catch {
    return null;
  }
}

/** 방의 날이 기기 오늘과 다른가(G4 — 「나의 오늘」 라벨 0 · 「그날의」 라벨 + 날짜 칩). */
export function dayDiffers(day, today) {
  return typeof day === 'string' && typeof today === 'string' && day !== today;
}

/* ── 방 포인터(호스트 · 다시 열기 19f) — 10장 §3 「방 포인터」 행 · localStorage ──
   키 = lumi:room:pair:<roomId> · 값 = {code, day, at}(at = 만든 시각 ms · 6 시간이 지나면 읽는 쪽이 버린다).
   ⛔상대 정보 0(사람이 아니라 방 번호). 방이 사라지면(get 404 · 410) 지운다. */

/** 방 수명(api/room.php ROOM_TTL_SECONDS 와 같은 6 시간 · 포인터가 방보다 오래 살지 않게). */
export const ROOM_POINTER_TTL_MS = 6 * 60 * 60 * 1000;
export const ROOM_POINTER_PREFIX = 'lumi:room:pair:';

function store() {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
}

/** 방을 만든 뒤 한 번 적는다. 막혀도 방은 선다(다시 열기만 안 된다). */
export function rememberRoomPointer(roomId, { code, day }, now = Date.now()) {
  const s = store();
  if (!s || !roomId) return;
  try { s.setItem(ROOM_POINTER_PREFIX + roomId, JSON.stringify({ code: String(code || ''), day: String(day || ''), at: now })); } catch { /* 막혀도 선다 */ }
}

/** 사라진 방 · 끝난 방 — 잔여 0. */
export function forgetRoomPointer(roomId) {
  const s = store();
  if (!s || !roomId) return;
  try { s.removeItem(ROOM_POINTER_PREFIX + roomId); } catch { /* 같다 */ }
}

/** 포인터 값이 살아 있나(꼴 · 6 시간 · 미래 아님) — latestRoomPointer 와 hasRoomPointer 가 **같은 규칙**을 쓴다(한쪽만 넓어지는 것을 막는다). */
function pointerAlive(v, now) {
  return !!(v && typeof v.at === 'number' && now - v.at < ROOM_POINTER_TTL_MS && now >= v.at);
}

/**
 * ★이 기기가 그 방의 호스트로 만든 살아 있는 포인터가 있나(0366 L1 · 읽기만 — **아무것도 지우지 않는다**: 남의 포인터 · 지난 포인터 포함).
 *   없으면 앱 방 주소(#/v2/room?id=)는 호스트 화면이 아니라 손님 길(join.html)이어야 한다 — 호스트 화면은 meId = hostId 로 서기 때문에
 *   포인터 없는 기기가 열면 남의 방의 호스트 시점(호스트 이름 · 시점)이 보인다.
 */
export function hasRoomPointer(roomId, now = Date.now()) {
  const s = store();
  if (!s || !roomId) return false;
  try {
    const raw = s.getItem(ROOM_POINTER_PREFIX + roomId);
    if (raw === null || raw === undefined) return false;
    return pointerAlive(JSON.parse(raw), now);
  } catch { return false; }
}

/**
 * ★가장 최근 포인터 하나(19f 행은 하나 · 둘 이상이어도 한 행 — 개수 정책 = 가장 늦게 만든 방).
 *   6 시간이 지난 것 · 꼴이 깨진 것은 읽는 김에 지운다(죽은 방으로 데려가지 않는다).
 * @returns {{roomId:string, code:string, day:string, at:number}|null}
 */
export function latestRoomPointer(now = Date.now()) {
  const s = store();
  if (!s) return null;
  let keys = [];
  try { for (let i = 0; i < s.length; i += 1) keys.push(s.key(i)); } catch { return null; }
  keys = keys.filter((k) => typeof k === 'string' && k.startsWith(ROOM_POINTER_PREFIX));
  let best = null;
  for (const k of keys) {
    let v = null;
    try { v = JSON.parse(s.getItem(k)); } catch { v = null; }
    const ok = pointerAlive(v, now);
    if (!ok) { try { s.removeItem(k); } catch { /* 같다 */ } continue; }
    if (!best || v.at > best.at) best = { roomId: k.slice(ROOM_POINTER_PREFIX.length), code: v.code, day: v.day, at: v.at };
  }
  return best;
}

/** 두 사람 방 주소(호스트) — id 없으면 새 방을 연다 · 있으면 그 방을 다시 연다.
 *  ★문 뒤의 주소다 — 문의 주소(DOOR_HASH)에서 짓는다(주소 글자는 문만 든다 · v2Door V2). */
export const ROOM_HASH = `${DOOR_HASH}/room`;
export const roomHashOf = (roomId) => (roomId ? `${ROOM_HASH}?id=${encodeURIComponent(roomId)}` : ROOM_HASH);
