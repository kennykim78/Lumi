/**
 * LUMI — 로컬 개발용 목(mock) 백엔드 (Node · php/MySQL 불필요 · dev 전용)
 *
 * 왜: Cafe24 PHP 백엔드(api/*.php)는 로컬에 php+MySQL 설치·연동이 번거로워 방 생성/합류/
 *   폴링·유료 리포트 퍼널을 로컬에서 확인하기 어렵다. 이 모듈은 api/room.php·report.php·
 *   save.php 의 **fetch 계약(요청/응답 shape)** 만 인메모리로 재현해, tools/dev-server.mjs 가
 *   정적 클라이언트와 같은 출처(/api/*)에 마운트한다 → apiBase='' 그대로 로컬 E2E 가능.
 *
 * ★ 이건 개발 도구다 — 배포 산출물 아님. 프로덕션 진실은 api/*.php(그대로 불변).
 *   목은 PHP 로직을 100% 복제하지 않는다(결정론·프라이버시 계약이 아니라 "화면 흐름 확인"용).
 * ★ dev 규약: report 는 항상 paid 로 승격(개발단계 유료 리포트 확인). 실 PG·서명 검증 없음.
 * ★ 상태는 프로세스 인메모리(재시작 시 초기화). 방 TTL 6h(실서버와 동일 감각).
 *
 * 계약 출처: web/roomClient.js·web/reportClient.js 주석 + api/room.php·api/report.php.
 */
import { randomUUID, randomInt, createHash } from 'node:crypto';

const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // 6시간(실서버 ROOM_TTL_SECONDS 감각)
const PAIR_MAX = 2;
const PARTY_MAX = 12;
const NEXT_POLL_MS = 2500; // 서버 제어 폴링 간격(실서버 poll_ms seam)
const REPORT_PRICE_KRW = 4900;
const REPORT_CURRENCY = 'KRW';

// ── 인메모리 스토어(프로세스 수명) ─────────────────────────────
const rooms = new Map(); // roomId -> { id, code, hostId, kind, country, locale, closeFriends, createdAt, expiresAt, members:[{id,nickname,birth,createdAt}] }
const codeIndex = new Map(); // code -> roomId
const reports = new Map(); // orderId -> { orderId, pairKey, amount, currency, status }

/**
 * ★ 결정론 모드(`LUMI_MOCK_DETERMINISTIC=1`) — **하네스 전용**이다.
 *
 * 왜: 멤버 id 가 궁합 시드(정렬 페어 id)에 들어가므로, 무작위 id 면 방 기반 화면의 점수·밴드색이
 *   **실행마다 달라진다.** 그 상태로 재면 하네스가 재현되지 않는다(실측: 3d 가 3회 3가지).
 *   기본값은 그대로 무작위 — `npm run dev` 동작은 안 바뀐다.
 */
const DETERMINISTIC = process.env.LUMI_MOCK_DETERMINISTIC === '1';
let idSeq = 0, codeSeq = 0;
function genId() {
  if (DETERMINISTIC) { idSeq += 1; return `det${String(idSeq).padStart(21, '0')}`; }
  return randomUUID().replace(/-/g, '').slice(0, 24);
}
function freshCode() {
  let code;
  do {
    if (DETERMINISTIC) { codeSeq += 1; code = String(100000 + codeSeq); }
    else code = String(Math.floor(100000 + Math.random() * 900000)); // 6자리
  } while (codeIndex.has(code));
  return code;
}
/** room.php valid_birth: shape, 1900..this year, and a date that exists. */
function validBirth(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const that = new Date(y, m - 1, d);
  return y >= 1900 && y <= new Date().getFullYear() && that.getMonth() === m - 1 && that.getDate() === d;
}

/* ── 0364 DB — 두 사람 방(v2) 칸 셋(hour · cal · day) — `api/room.php` 와 **같은 키 · 같은 검증** ──
 *   ★정규식 원문 = room.php ROOM_CAL_RE · ROOM_DAY_RE(`/D` 빼고 · JS 의 `$` 는 끝 줄바꿈을 안 받는다 = PHP `/D`).
 *     `tools/room-pair-cols.test.mjs` PC7 이 글자로 잠근다.
 *   ★옛 서버 흉내 스위치 `LUMI_MOCK_NO_PAIR_COLS=1` — 검증은 하고 세 키는 저장도 응답도 안 한다
 *     (마이그레이션 안 간 room.php 가 정확히 이 모양 · PC5). */
export const MOCK_CAL_RE = /^lunar:(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|30):(?:leap|normal|unknown)$/;
export const MOCK_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MOCK_HOUR_RE = /^\d{1,2}$/;
const noPairCols = () => process.env.LUMI_MOCK_NO_PAIR_COLS === '1';

/* 「카드를 골랐다」 한 비트(pick 액션 + get 의 members[].picked). 12-S 부터 **기본 켜짐**(진짜 room.php 와 같다 — 12-M 때는 옵트인
 *   `LUMI_MOCK_PICK=1` 이었고 그 스위치는 12-S 에서 지웠다). ★옛 서버 흉내 = `LUMI_MOCK_NO_PICK=1` — get 의 picked 키 부재 + pick 은 400 unknown_action
 *   (응답 두 곳 다 끈다). 칸 없는 DB 흉내(LUMI_MOCK_NO_PAIR_COLS=1)에서도 꺼진다(v1 꼴 = picked 없음). 저장은 구성원 객체의 불리언 하나뿐 — 시각 0. */
const pickOn = () => process.env.LUMI_MOCK_NO_PICK !== '1' && !noPairCols();

/** hour — 0..23 정수(정수값 수 · 숫자 문자열 포함) → 수 · 그 밖(bool 포함) → null. 400 없음. */
function parseHour(v) {
  let h = null;
  if (typeof v === 'number' && Number.isInteger(v)) h = v;
  else if (typeof v === 'string' && MOCK_HOUR_RE.test(v)) h = Number(v);
  return h !== null && h >= 0 && h <= 23 ? h : null;
}
/** cal — 없음/null/'' → { ok, value:null } · 꼴 밖(비문자열 포함) → { ok:false }. */
function parseCal(v) {
  if (v === undefined || v === null || v === '') return { ok: true, value: null };
  if (typeof v !== 'string' || !MOCK_CAL_RE.test(v)) return { ok: false };
  return { ok: true, value: v };
}
/** 로컬 날짜 YYYY-MM-DD 의 「오늘과의 일 수」 — DB 의 DATEDIFF(?, NOW()) 대응(목 = 프로세스 시계). */
function dayDiffFromToday(s) {
  const [y, m, d] = s.split('-').map(Number);
  const that = new Date(y, m - 1, d);
  if (that.getFullYear() !== y || that.getMonth() !== m - 1 || that.getDate() !== d) return null; // checkdate
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((that - today) / 86400000);
}
/** day(create 만) — 없음/null/'' → { ok, value:null } · 꼴 ∧ 실재 ∧ ±1 일 아니면 { ok:false }. */
function parseDay(v) {
  if (v === undefined || v === null || v === '') return { ok: true, value: null };
  if (typeof v !== 'string' || !MOCK_DAY_RE.test(v)) return { ok: false };
  const diff = dayDiffFromToday(v);
  if (diff === null || Math.abs(diff) > 1) return { ok: false };
  return { ok: true, value: v };
}

/** 요청 바디 읽기(JSON 우선, 폼/쿼리 폴백). */
async function readInput(req, url) {
  const q = Object.fromEntries(url.searchParams.entries());
  if (req.method === 'GET') return q;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  let body = {};
  if (raw) {
    try {
      body = JSON.parse(raw);
    } catch {
      body = Object.fromEntries(new URLSearchParams(raw).entries());
    }
  }
  const merged = { ...q, ...body };
  /* pick 만 쓴다 — 쿼리를 섞지 않은 **몸만**(쿼리에 memberId 가 실리면 접근 로그 요청 줄에 남는다). 열거되지 않는다. */
  Object.defineProperty(merged, '__body', { value: body, enumerable: false });
  /* share.php reads a JSON body only and caps its size, so keep that body and its byte length apart. */
  let json = null;
  try { json = JSON.parse(raw); } catch { /* not JSON */ }
  Object.defineProperty(merged, '__json', { value: json && typeof json === 'object' ? json : {}, enumerable: false });
  Object.defineProperty(merged, '__bytes', { value: Buffer.byteLength(raw), enumerable: false });
  return merged;
}

function send(res, status, obj) {
  const buf = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': buf.length,
  });
  res.end(buf);
}

/* ─────────────────────────  room.php  ───────────────────────── */
/** Same 40-character cut as api/room.php (mb_substr counts code points). */
const cutNickname = (v) => (v === undefined || v === null || typeof v === 'object'
  ? null : Array.from(String(v)).slice(0, 40).join(''));
/** room.php: create and get delete every expired room before they answer. */
function sweepExpired() {
  for (const r of rooms.values()) {
    if (r.expiresAt < Date.now()) { rooms.delete(r.id); codeIndex.delete(r.code); }
  }
}
/** room.php input_bool (PHP FILTER_VALIDATE_BOOLEAN): null = absent or unreadable. */
function parseBool(v) {
  if (typeof v === 'boolean') return v;
  if (v === undefined || v === null || typeof v === 'object') return null;
  const t = String(v).trim().toLowerCase();
  if (['1', 'true', 'on', 'yes'].includes(t)) return true;
  return ['0', 'false', 'off', 'no', ''].includes(t) ? false : null;
}

function roomCreate(inp, res) {
  const country = String(inp.country || 'KR').slice(0, 2).toUpperCase();
  const locale = String(inp.locale || 'ko').slice(0, 5).toLowerCase();
  const birth = inp.birth || null;
  const nickname = cutNickname(inp.nickname);
  let kind = inp.kind;
  if (kind !== 'pair' && kind !== 'party') kind = 'party';
  if (birth && !validBirth(birth)) return send(res, 400, { error: 'invalid_birth' });
  // 0364 — room.php 와 같은 자리 · 같은 순서(hour → cal → day → 파티 방 day 거절).
  // 0364 §16 D1 — 시 · 음력은 두 사람 방(pair)만 읽고 꼴 검사. 파티 방은 꼴 검사 전에 버린다(400 아니고 null).
  let hour = null;
  const cal = { ok: true, value: null };
  if (kind === 'pair') {
    hour = parseHour(inp.hour);
    Object.assign(cal, parseCal(inp.cal));
    if (!cal.ok) return send(res, 400, { error: 'invalid_cal' });
  }
  // 파티 방 + day(있으면) → 400 은 day 검증(DATEDIFF) **앞**(0364 §15 LOW-2 · room.php 와 같은 순서).
  if (kind !== 'pair' && inp.day !== undefined && inp.day !== null && inp.day !== '') return send(res, 400, { error: 'invalid_day' });
  const day = parseDay(inp.day);
  if (!day.ok) return send(res, 400, { error: 'invalid_day' });
  const cols = !noPairCols();

  sweepExpired();
  const now = Date.now();
  const roomId = genId();
  const hostId = genId();
  const code = freshCode();
  const members = [];
  if (birth) {
    members.push({ id: hostId, nickname, birth, createdAt: now,
      ...(cols ? { hour, cal: cal.value } : {}), ...(pickOn() && kind === 'pair' ? { picked: false } : {}) });
  }
  rooms.set(roomId, {
    id: roomId, code, hostId, kind, country, locale,
    closeFriends: false, createdAt: now, expiresAt: now + ROOM_TTL_MS, members,
    ...(cols ? { day: day.value } : {}),
  });
  codeIndex.set(code, roomId);
  return send(res, 200, { roomId, code });
}

function findRoom({ code, roomId }) {
  if (code) {
    const id = codeIndex.get(String(code));
    return id ? rooms.get(id) : null;
  }
  if (roomId) return rooms.get(String(roomId)) || null;
  return null;
}

function roomJoin(inp, res) {
  const { code, roomId, birth } = inp;
  const nickname = cutNickname(inp.nickname);
  if (!birth) return send(res, 400, { error: 'missing_fields', message: 'birth 필요' });
  if (!validBirth(birth)) return send(res, 400, { error: 'invalid_birth' });
  // 0364 — 합류는 hour · cal 만(day 는 호스트 create 의 방의 날).
  const cols = !noPairCols();
  if (!code && !roomId) return send(res, 400, { error: 'missing_fields', message: 'code 또는 roomId 필요' });

  const room = findRoom({ code, roomId });
  if (!room) return send(res, 404, { error: 'room_not_found' });
  if (room.expiresAt < Date.now()) {
    rooms.delete(room.id);
    codeIndex.delete(room.code);
    return send(res, 410, { error: 'room_expired' });
  }
  // 0364 §16 D1 — 시 · 음력은 방 kind 를 본 뒤에(room.php: 락 안 kind) 읽고 꼴 검사. 파티 방은 꼴 밖 값도 버린다.
  let hour = null;
  const cal = { ok: true, value: null };
  if (room.kind === 'pair') {
    hour = parseHour(inp.hour);
    Object.assign(cal, parseCal(inp.cal));
    if (!cal.ok) return send(res, 400, { error: 'invalid_cal' });
  }
  // 멱등 재합류: 같은 (birth, nickname) 멤버가 있으면 기존 memberId 반환.
  const existing = room.members.find((m) => m.birth === birth && m.nickname === nickname);
  if (existing) {
    // 0364 §15 MED-2 — 재합류는 쓰지 않는다(첫 값이 남는다 · room.php 와 같음).
    return send(res, 200, { roomId: room.id, memberId: existing.id });
  }

  const cap = room.kind === 'pair' ? PAIR_MAX : PARTY_MAX;
  if (room.members.length >= cap) {
    return send(res, 409, { error: 'room_full', message: `방 인원 상한(${cap}) 초과` });
  }
  const memberId = genId();
  room.members.push({ id: memberId, nickname, birth, createdAt: Date.now(),
    ...(cols ? { hour, cal: cal.value } : {}), ...(pickOn() && room.kind === 'pair' ? { picked: false } : {}) });
  return send(res, 200, { roomId: room.id, memberId });
}

/* 0364 §18 DB4 — resolve: code → { roomId } 읽기 전용(api/room.php room_resolve 와 같은 규칙 · 키 집합 [roomId]).
 *   오류 = 기존 문자열만(missing_fields 400 · room_not_found 404 · room_expired 410). 멤버 · 방 불변.
 *   ⚠️목은 레이트리밋을 흉내 내지 않는다(다른 액션도 같다) — 통 분리는 하네스(실 DB)가 본다. */
function roomResolve(inp, res) {
  const { code } = inp;
  // 0364 §21 DB5 F2 — room.php input() 처럼 비스칼라(객체 · 배열)는 없는 값 취급 → 400. (resolve 만 · join 의 옛 차이는 손 0)
  if (code === undefined || code === null || code === '' || typeof code === 'object') return send(res, 400, { error: 'missing_fields' });
  const id = codeIndex.get(String(code));
  const room = id ? rooms.get(id) : null;
  if (!room) return send(res, 404, { error: 'room_not_found' });
  if (room.expiresAt < Date.now()) {
    rooms.delete(room.id);
    codeIndex.delete(room.code);
    return send(res, 410, { error: 'room_expired' });
  }
  // 0364 §21 DB5 F1 — 410 뒤 · 200 앞: join 과 같은 cap · 같은 몸(room.php room_resolve 와 같은 규칙 · 쓰기 0).
  const cap = room.kind === 'pair' ? PAIR_MAX : PARTY_MAX;
  if (room.members.length >= cap) return send(res, 409, { error: 'room_full', message: `방 인원 상한(${cap}) 초과` });
  return send(res, 200, { roomId: room.id });
}

function roomGet(inp, res) {
  sweepExpired();
  const roomId = inp.roomId;
  if (!roomId) return send(res, 400, { error: 'missing_roomId' });
  const room = rooms.get(String(roomId));
  if (!room) return send(res, 404, { error: 'room_not_found' });
  // 0364 — 세 키는 칸이 있을 때만(옛 서버 흉내면 셋 다 아예 안 싣는다 · room.php $hasPairCols 와 같음).
  // + 두 사람 방(kind='pair')에만(0364 §15 MED-1 c) — 파티 get 은 세 키 0.
  const cols = !noPairCols() && room.kind === 'pair';
  return send(res, 200, {
    id: room.id,
    code: room.code,
    hostId: room.hostId,
    kind: room.kind,
    members: room.members.map((m) => ({ id: m.id, nickname: m.nickname, birth: m.birth,
      ...(cols ? { hour: m.hour ?? null, cal: m.cal ?? null } : {}),
      ...(cols && pickOn() ? { picked: !!m.picked } : {}) })),
    country: room.country,
    locale: room.locale,
    createdAt: room.createdAt,
    ttl: Math.max(0, Math.round((room.expiresAt - Date.now()) / 1000)),
    closeFriends: !!room.closeFriends,
    /* ★★0104 — **호스트가 판을 연 시각.** `null` = 아직 안 열림.
     *   실측(`0103`): 개시는 방 상태에 흔적을 **하나도** 안 남겨서(11 필드 전수 대조)
     *   게스트가 폴링으로 알 방법이 **원리적으로** 없었다. 이 한 필드가 그 구멍이다.
     *   ⚠️★**응답에 이 키가 없어도 클라는 지금처럼 동작해야 한다**(앞뒤 호환) —
     *     실서버(`api/room.php`)에 아직 안 갔기 때문이다. 그 두 경우를 잠금이 둘 다 든다. */
    /* ★★**옛 서버 흉내 스위치** — `LUMI_MOCK_NO_OPENED=1` 이면 이 키를 **아예 안 싣는다.**
     *   `api/room.php` 에 마이그레이션이 안 간 상태가 정확히 이 모양이다.
     *   ⚠️★뮤테이션을 **파일을 고쳤다 되돌리는 식으로** 하면 되돌리기를 잊는다(그리고 그 사이 커밋이 난다).
     *     ⇒ **음성 대조군을 스위치로 고정**한다 — 아무 때나 다시 돌릴 수 있어야 대조군이다. */
    ...(process.env.LUMI_MOCK_NO_OPENED === '1' ? {} : { openedAt: room.openedAt || null }),
    nextPollMs: NEXT_POLL_MS,
    ...(cols ? { day: room.day ?? null } : {}),
  });
}

/* 12-M — pick: 몸 {roomId, memberId} 만 읽는다(쿼리 폴백 0) · 쓰기는 **리터럴 true 하나**(되돌리는 길이 구조상 없다) · 시각 0.
 *   오류 순서 = 설계 §2-3: missing_fields → 방 없음 404 → 만료 410 → 파티 방 400 not_pair → 구성원 없음 404(방 없음과 같은 문자열). */
function roomPick(inp, res) {
  const body = inp.__body && typeof inp.__body === 'object' ? inp.__body : {};
  const scalar = (v) => (typeof v === 'string' || typeof v === 'number') && String(v) !== '';
  if (!scalar(body.roomId) || !scalar(body.memberId)) return send(res, 400, { error: 'missing_fields' });
  const room = rooms.get(String(body.roomId));
  if (!room) return send(res, 404, { error: 'room_not_found' });
  if (room.expiresAt < Date.now()) {
    rooms.delete(room.id);
    codeIndex.delete(room.code);
    return send(res, 410, { error: 'room_expired' });
  }
  if (room.kind !== 'pair') return send(res, 400, { error: 'not_pair' });
  const me = room.members.find((m) => m.id === String(body.memberId));
  if (!me) return send(res, 404, { error: 'room_not_found' });
  me.picked = true;
  return send(res, 200, { roomId: room.id, members: room.members.map((m) => ({ id: m.id, picked: !!m.picked })) });
}

function roomUpdate(inp, res) {
  const roomId = inp.roomId;
  if (!roomId) return send(res, 400, { error: 'missing_roomId' });
  const flag = parseBool(inp.closeFriends);
  if (flag === null) return send(res, 400, { error: 'invalid_closeFriends', message: 'closeFriends 는 불리언(0/1)만' });
  const room = rooms.get(String(roomId));
  if (!room) return send(res, 404, { error: 'room_not_found' });
  room.closeFriends = flag;
  /* ★개시 표시 — **한 번 열리면 그 시각이 고정된다**(다시 눌러도 안 바뀐다).
   *   호스트는 보드를 열 때 이미 `update` 를 한 번 부른다(closeFriends 최종 동기화) →
   *   **새 요청을 안 만들고** 그 한 번에 얹는다. */
  if (parseBool(inp.opened) === true) {
    room.openedAt = room.openedAt || Date.now();
  }
  /* ★옛 서버 흉내는 **응답 두 곳 다** 덮어야 한다 — `get` 만 껐더니 `update` 응답에서 갈라져
   *   대조군이 「어긋남 2」로 나왔다(0 이 아니면 대조군이 아니다 · 0104 실측). */
  return send(res, 200, {
    roomId, closeFriends: flag,
    ...(process.env.LUMI_MOCK_NO_OPENED === '1' ? {} : { openedAt: room.openedAt || null }),
  });
}

/* ─────────────────────────  report.php (dev = 항상 paid)  ───────────────────────── */
function validPairKey(s) {
  return typeof s === 'string' && /^[0-9a-f]{8,64}$/.test(s);
}
function reportCreate(inp, res) {
  const pairKey = inp.pairKey;
  if (!pairKey) return send(res, 400, { error: 'missing_fields', message: 'pairKey 필요' });
  if (!validPairKey(pairKey)) return send(res, 400, { error: 'invalid_pair_key' });
  const orderId = genId();
  const claimToken = genId() + genId();
  reports.set(orderId, { orderId, pairKey, amount: REPORT_PRICE_KRW, currency: REPORT_CURRENCY, status: 'pending', claimToken });
  return send(res, 200, {
    orderId,
    claimToken,
    amount: REPORT_PRICE_KRW,
    currency: REPORT_CURRENCY,
    redirectUrl: `report.php?action=callback&order_id=${encodeURIComponent(orderId)}&mock=1`,
  });
}
function reportCallback(inp, res) {
  const orderId = inp.order_id || inp.orderId;
  if (!orderId) return send(res, 400, { error: 'missing_order_id' });
  const row = reports.get(String(orderId));
  if (!row) return send(res, 404, { error: 'order_not_found' });
  row.status = 'paid'; // dev mock 승격
  return send(res, 200, { orderId, status: 'paid' });
}
function reportGet(inp, res) {
  const orderId = inp.order_id || inp.orderId;
  if (!orderId) return send(res, 400, { error: 'missing_order_id' });
  const row = reports.get(String(orderId));
  if (!row) return send(res, 404, { error: 'order_not_found' });
  // ★ dev: 주문이 존재하면 항상 paid 로 승격해 유료 리포트 확인 가능(개발단계).
  row.status = 'paid';
  return send(res, 200, { orderId, status: 'paid' });
}
function reportPrice(_inp, res) {
  return send(res, 200, { amount: REPORT_PRICE_KRW, currency: REPORT_CURRENCY });
}

/* ─────────────────────────  save.php  ───────────────────────── */
/* Same checks and answers as the PHP. Not copied: rate limits, the accent/case-blind DB collation. */
const savedPeople = new Map(); // id -> { id, ownerId, birth, nickname, relation, token }
const RELATIONS = ['friend', 'partner', 'work', 'group'];
/** PHP (string) cast of a scalar; null for absent or object. */
const scalarText = (v) => (v === undefined || v === null || typeof v === 'object' ? null : v === false ? '' : v === true ? '1' : String(v));
/** PHP trim + 40 code points; empty becomes null. */
function cutName(s) {
  const t = String(s ?? '').replace(/^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g, '');
  return t === '' ? null : Array.from(t).slice(0, 40).join('');
}
const validOwner = (s) => s !== null && /^[A-Za-z0-9_-]{8,64}$/.test(s);
const validPersonId = (s) => s !== null && (/^p_[0-9a-fA-F-]{36}$/.test(s) || /^[a-f0-9]{8,32}$/.test(s));

function saveHandle(action, inp, res) {
  const get = (k) => scalarText(inp[k]);
  const fail = (status, error) => send(res, status, { error });
  const ownerId = get('ownerId');
  const birth = get('birth');
  switch (action) {
    case 'create': {
      let id = get('id');
      const nickname = cutName(get('nickname'));
      const relation = get('relation') || 'friend';
      if (!validOwner(ownerId)) return fail(400, 'invalid_owner');
      if (id && !validPersonId(id)) return fail(400, 'invalid_id');
      id = id || genId();
      if (!birth || !validBirth(birth)) return fail(400, 'invalid_birth');
      if (!RELATIONS.includes(relation)) return fail(400, 'invalid_relation');
      const same = (p) => p.ownerId === ownerId && nickname !== null && p.nickname === nickname && p.birth === birth;
      const row = savedPeople.get(id) || [...savedPeople.values()].find(same);
      if (!row) savedPeople.set(id, { id, ownerId, birth, nickname, relation, token: null });
      else if (row.ownerId === ownerId) Object.assign(row, { birth, nickname, relation, token: null });
      return send(res, 200, { id: row && row.ownerId === ownerId ? row.id : id });
    }
    case 'list': {
      if (!validOwner(ownerId)) return fail(400, 'invalid_owner');
      const people = [...savedPeople.values()].filter((p) => p.ownerId === ownerId).reverse()
        .map(({ id, nickname, birth: b, relation }) => ({ id, nickname, birth: b, relation }));
      return send(res, 200, { people });
    }
    case 'delete': {
      const id = get('id');
      if (!validOwner(ownerId)) return fail(400, 'invalid_owner');
      if (!validPersonId(id)) return fail(400, 'invalid_id');
      return send(res, 200, { deleted: savedPeople.get(id)?.ownerId === ownerId && savedPeople.delete(id) });
    }
    case 'clear': {
      const id = get('id');
      const nickname = cutName(get('nickname'));
      const relation = get('relation') || 'friend';
      if (!validOwner(ownerId)) return fail(400, 'invalid_owner');
      if (!validPersonId(id)) return fail(400, 'invalid_id');
      if (!RELATIONS.includes(relation)) return fail(400, 'invalid_relation');
      const row = savedPeople.get(id);
      if (!row || row.ownerId !== ownerId) return send(res, 200, { cleared: false });
      /* The database compares names ignoring case and accents, and keeps one blank row per name. */
      const twin = nickname !== null && [...savedPeople.values()].some((p) => p !== row && p.ownerId === ownerId
        && p.birth === '' && p.nickname !== null && p.nickname.localeCompare(nickname, 'und', { sensitivity: 'base' }) === 0);
      if (twin) savedPeople.delete(id);
      else Object.assign(row, { birth: '', nickname, relation, token: null });
      return send(res, 200, { cleared: true });
    }
    case 'invite': {
      const personId = get('personId');
      if (!validOwner(ownerId)) return fail(400, 'invalid_owner');
      if (!validPersonId(personId)) return fail(400, 'invalid_id');
      let row = savedPeople.get(personId);
      if (row && row.ownerId !== ownerId) return fail(404, 'not_found');
      const open = [...savedPeople.values()].filter((p) => p.ownerId === ownerId && p.token && p.id !== personId).length;
      // Map keeps insertion order: a simple stand-in for "oldest first"
      if (open >= 30) [...savedPeople.values()].find((p) => p.ownerId === ownerId && p.token && p.id !== personId).token = null;
      if (!row) {
        row = { id: personId, ownerId, birth: '', nickname: null, relation: 'friend', token: null };
        savedPeople.set(personId, row);
      }
      row.token = randomUUID().replace(/-/g, '');
      return send(res, 200, { token: row.token });
    }
    case 'upgrade': {
      const personId = get('personId');
      const token = get('token');
      if (!validPersonId(personId)) return fail(400, 'invalid_id');
      if (token === null || !/^[a-f0-9]{32,64}$/.test(token)) return fail(400, 'invalid_token');
      if (!birth || !validBirth(birth)) return fail(400, 'invalid_birth');
      const row = savedPeople.get(personId);
      if (!row || row.token !== token) return fail(403, 'forbidden');
      Object.assign(row, { birth, token: null });
      return send(res, 200, { ok: true });
    }
    default:
      return fail(400, 'unknown_action');
  }
}

/* ─────────────────────────  share.php  ───────────────────────── */
/* Same checks and answers as the PHP. Not copied: rate limits, the 7-day TTL. */
const shares = new Map(); // code -> { nameA, nameB, score, tier }
const HIDDEN_CHARS = /[\x00-\x1F\x7F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u2028\u2029\uFEFF]/g;
const shareName = (v) => cutName(cutName(scalarText(v))?.replace(HIDDEN_CHARS, ''));

function shareHandle(action, req, inp, res) {
  const fail = (status, error) => send(res, status, { error });
  if (action === 'get') {
    const card = shares.get(String(inp.code ?? ''));
    return card ? send(res, 200, card) : fail(404, 'not_found');
  }
  if (action !== 'create') return fail(400, 'unknown_action');
  if (req.method !== 'POST') return fail(405, 'method_not_allowed');
  if (!String(req.headers?.['content-type'] ?? '').trim().toLowerCase().startsWith('application/json')) return fail(415, 'unsupported_media_type');
  if (inp.__bytes > 4096) return fail(400, 'body_too_large');
  const body = inp.__json;
  const nameA = shareName(body.nameA);
  const nameB = shareName(body.nameB);
  const score = scalarText(body.score);
  const tier = scalarText(body.tier);
  if (score === null || !/^\d{1,3}$/.test(score) || Number(score) > 100) return fail(400, 'invalid_score');
  if (tier === null || !/^[A-Za-z0-9_.-]{1,24}$/.test(tier)) return fail(400, 'invalid_tier');
  if (nameA === null && nameB === null) return fail(400, 'invalid_name');
  /* Hex digits are all inside the server alphabet; the server picks from a wider one. */
  const code = genId().slice(-8);
  shares.set(code, { nameA, nameB, score: Number(score), tier });
  return send(res, 200, { code });
}

/* ─────────────────────────  move.php  ───────────────────────── */
/* Locked records on their way to a new phone: one row per code, read once, gone after 10 minutes.
 * A row that was read stays 30 days without its records, so the old phone can ask whether its code was used. */
const moves = new Map(); // id -> { data (null = taken), until }
const MOVE_SECONDS = 600;
const MOVE_TAKEN_MS = 30 * 86400000;
const MOVE_ID_RE = /^[0-9a-f]{32}$/;
function moveHandle(action, req, inp, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });
  const { id, data, old } = inp.__json;
  for (const [key, row] of moves) if (row.until <= Date.now()) moves.delete(key);
  if (!MOVE_ID_RE.test(String(id))) return send(res, 400, { error: 'invalid_input' });
  if (action === 'put') {
    if (inp.__bytes > 2_000_000) return send(res, 413, { error: 'too_big' });
    if (!/^[A-Za-z0-9+/]{38,}={0,2}$/.test(String(data))) return send(res, 400, { error: 'invalid_input' });
    if (moves.has(id)) return send(res, 409, { error: 'taken' });
    if (moves.get(old)?.data) moves.delete(old);
    moves.set(id, { data, until: Date.now() + MOVE_SECONDS * 1000 });
    return send(res, 200, { seconds: MOVE_SECONDS });
  }
  const row = moves.get(id);
  if (action === 'state') return send(res, 200, { taken: row?.data === null });
  if (action !== 'take') return send(res, 400, { error: 'unknown_action' });
  if (!row?.data) return send(res, 404, { error: 'not_found' });
  moves.set(id, { data: null, until: Date.now() + MOVE_TAKEN_MS });
  return send(res, 200, { data: row.data });
}

/* ─────────────────────────  play.php  ───────────────────────── */
/* A group game on several phones: a sealed log of rounds and random numbers per room, no game rules.
 * There is no server file for it yet. LUMI_MOCK_NO_PLAY=1 answers like a server without it. */
const PLAY_BODY_MAX = 2048, PLAY_ROUNDS_MAX = 400, PLAY_POLL_MS = 2000;
const PLAY_KEY_RE = /^[0-9a-f]{32}$/;
/** Tests move the clock and may fix the numbers. */
export const _play = { now: () => Date.now(), draw: () => randomInt(1e9) };
const fourDraws = () => Array.from({ length: 4 }, () => _play.draw());
const isInt = (v, low, high) => Number.isInteger(v) && v >= low && v <= high;

function playClose(round) {
  round.closed = true;
  round.draws = fourDraws();
  delete round.until;
}

/** Returns [status, error] when the request is refused. */
function playAct(room, memberId, inp) {
  const play = room.play;
  const last = play?.rounds.at(-1);
  if (last && !last.closed && _play.now() >= last.until) playClose(last);

  if (inp.start !== undefined) {
    const { seats, rules } = inp.start || {};
    const members = new Set(room.members.map((m) => m.id));
    if (!Array.isArray(seats) || !isInt(seats.length, 2, 8) || new Set(seats).size !== seats.length
      || !seats.every((id) => members.has(id)) || !isInt(rules, 1, 1000)) return [400, 'invalid_start'];
    if (inp.game === (play?.game ?? 0) + 1) {
      if (play?.rounds.at(-1)?.closed === false && !play.seats.includes(memberId)) return [409, 'game_running'];
      room.play ={ game: inp.game, rules, seats: [...seats], draws: fourDraws(), rounds: [] };
      return null;
    }
  }
  /* A phone that is behind sent its moves for another game. */
  if (!play || inp.game !== play.game) return null;
  const seat = play.seats.indexOf(memberId);

  if (inp.open !== undefined) {
    const { n, wait, need, secs } = inp.open || {};
    if (seat < 0) return [403, 'no_seat'];
    if (!isInt(n, 0, PLAY_ROUNDS_MAX - 1) || !Array.isArray(wait) || !wait.length || new Set(wait).size !== wait.length
      || !wait.every((x) => isInt(x, 0, play.seats.length - 1)) || !isInt(need, 1, wait.length) || !isInt(secs, 10, 60)) {
      return [400, 'invalid_open'];
    }
    const had = play.rounds[n];
    if (had) {
      if (had.need !== need || String(had.wait) !== String(wait)) return [409, 'round_differs'];
    } else {
      if (n !== play.rounds.length || play.rounds.at(-1)?.closed === false) return [409, 'round_differs'];
      play.rounds.push({ n, wait: [...wait], need, moves: [], closed: false, until: _play.now() + secs * 1000 });
    }
  }

  if (inp.move !== undefined) {
    const { n, value } = inp.move || {};
    if (seat < 0) return [403, 'no_seat'];
    if (!isInt(n, 0, PLAY_ROUNDS_MAX - 1) || typeof value !== 'string' || !isInt(value.length, 1, 8)) return [400, 'invalid_move'];
    const round = play.rounds[n];
    if (!round || round.closed) return [409, 'round_closed'];
    if (!round.wait.includes(seat)) return [409, 'not_waiting'];
    if (!round.moves.some(([who]) => who === seat)) round.moves.push([seat, value]);
    if (round.moves.length >= round.need) playClose(round);
  }
  return null;
}

/** What this phone may see: closed rounds, the number of the open one and its own move in it. */
function playView(room, memberId, inp) {
  const play = room.play;
  if (!play) return { game: 0, rules: null, seats: [], draws: [], rounds: [], open: null, mine: null, nextPollMs: PLAY_POLL_MS };
  const since = inp.game === play.game && isInt(inp.since, 0, PLAY_ROUNDS_MAX) ? inp.since : 0;
  const last = play.rounds.at(-1);
  const current = last && !last.closed ? last : null;
  const seat = play.seats.indexOf(memberId);
  return {
    game: play.game, rules: play.rules, seats: play.seats, draws: play.draws,
    rounds: play.rounds.filter((r) => r.closed && r.n >= since),
    open: current ? current.n : null,
    mine: current?.moves.find(([who]) => who === seat)?.[1] ?? null,
    nextPollMs: PLAY_POLL_MS,
  };
}

function playHandle(req, inp, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });
  if (inp.__bytes > PLAY_BODY_MAX) return send(res, 413, { error: 'too_big' });
  const body = inp.__json;
  const { roomId, memberId, key } = body;
  if (typeof roomId !== 'string' || typeof memberId !== 'string' || !PLAY_KEY_RE.test(String(key))) {
    return send(res, 400, { error: 'invalid_input' });
  }
  const room = rooms.get(roomId);
  if (!room) return send(res, 404, { error: 'room_not_found' });
  if (room.expiresAt < Date.now()) return send(res, 410, { error: 'room_expired' });
  if (!room.members.some((m) => m.id === memberId)) return send(res, 403, { error: 'forbidden' });
  /* get shows every memberId, so the first request of a member claims it with a secret. */
  const hash = createHash('sha256').update(key).digest('hex');
  room.playKeys ??= new Map();
  if (!room.playKeys.has(memberId)) room.playKeys.set(memberId, hash);
  else if (room.playKeys.get(memberId) !== hash) return send(res, 403, { error: 'forbidden' });

  const refused = playAct(room, memberId, body);
  if (refused) return send(res, refused[0], { error: refused[1] });
  return send(res, 200, playView(room, memberId, body));
}

/* ─────────────────────────  push.php  ───────────────────────── */
/* Keeps the app's push token on the seat or the invited person. Nothing is sent: a mock has no Google. */
function pushHandle(req, inp, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method_not_allowed' });
  if (inp.__bytes > 2048) return send(res, 413, { error: 'too_big' });
  const { roomId, memberId, key, ownerId, personId, token } = inp.__json;
  const isRoom = !!roomId && !!memberId && PLAY_KEY_RE.test(String(key));
  if (!/^[A-Za-z0-9_:-]{20,512}$/.test(String(token)) || !(isRoom || (ownerId && personId))) {
    return send(res, 400, { error: 'invalid_input' });
  }
  if (isRoom) {
    const room = rooms.get(roomId);
    const seated = room && room.expiresAt >= Date.now() && room.members.some((m) => m.id === memberId);
    const hash = createHash('sha256').update(key).digest('hex');
    if (!seated || (room.playKeys?.get(memberId) ?? hash) !== hash) return send(res, 403, { error: 'forbidden' });
    (room.playKeys ??= new Map()).set(memberId, hash);
    (room.pushTokens ??= new Map()).set(memberId, token);
  } else {
    const row = savedPeople.get(personId);
    if (!row || row.ownerId !== ownerId || !row.token) return send(res, 403, { error: 'forbidden' });
    row.pushToken = token;
  }
  return send(res, 200, { ok: true });
}

/**
 * /api/*.php 요청을 목 핸들러로 라우팅. 매치 없으면 false 반환(호출부가 정적/404 처리).
 * @returns {Promise<boolean>} 처리했으면 true.
 */
export async function handleMockApi(req, res, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/')) return false;
  // 0391 SM(190) ⓕ — CORS 프리플라이트(OPTIONS)는 실서버처럼 2xx(204)다. 예전엔 action 이 없어 400 unknown_action 이었다.
  //   ACAO 는 일부러 안 보낸다(smoke.test S4 가 「목 = ACAO 없음」 을 전제로 센다) — 상태만 서버 꼴.
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return true; }
  const file = path.slice('/api/'.length); // room.php, report.php, save.php ...
  const action = url.searchParams.get('action') || '';
  const inp = await readInput(req, url);

  try {
    if (file === 'room.php') {
      if (action === 'create') return void roomCreate(inp, res), true;
      if (action === 'join') return void roomJoin(inp, res), true;
      if (action === 'get') return void roomGet(inp, res), true;
      if (action === 'update') return void roomUpdate(inp, res), true;
      if (action === 'resolve') return void roomResolve(inp, res), true;
      if (action === 'pick' && pickOn()) return void roomPick(inp, res), true;
      send(res, 400, { error: 'unknown_action', message: 'action 은 create|join|get|update' });
      return true;
    }
    if (file === 'play.php') {
      if (process.env.LUMI_MOCK_NO_PLAY === '1') send(res, 404, { error: 'not_found' });
      else playHandle(req, inp, res);
      return true;
    }
    if (file === 'push.php') {
      pushHandle(req, inp, res);
      return true;
    }
    if (file === 'move.php') {
      moveHandle(action, req, inp, res);
      return true;
    }
    if (file === 'report.php') {
      if (action === 'create') return void reportCreate(inp, res), true;
      if (action === 'callback') return void reportCallback(inp, res), true;
      if (action === 'get') return void reportGet(inp, res), true;
      if (action === 'price') return void reportPrice(inp, res), true;
      send(res, 400, { error: 'unknown_action', message: 'action 은 create|callback|get|price' });
      return true;
    }
    if (file === 'save.php') {
      saveHandle(action, inp, res);
      return true;
    }
    if (file === 'share.php') {
      shareHandle(action, req, inp, res);
      return true;
    }
    // 그 외 api(content 등) — 관대한 성공(로컬 흐름 차단 방지). content 는 정적 서빙이 우선.
    send(res, 200, { ok: true });
    return true;
  } catch (e) {
    send(res, 500, { error: 'mock_error', message: String(e && e.message) });
    return true;
  }
}

/** 진단용(테스트) — 인메모리 스토어 접근. */
export const _stores = { rooms, codeIndex, reports, moves };
