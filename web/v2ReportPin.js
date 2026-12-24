/**
 * LUMI — ★★**리포트 핀**(15장 §0·§0-1 · 판정 `0290` §2-①)
 *
 * ★**한 줄**: 리포트를 **여는 순간** 그때의 답을 통째로 얼린다 — 다시 열면 **그 답을 다시 그린다**.
 *
 * ★★**왜**(15장 §0 실측): 같은 리포트 레코드를 교정 뒤 다시 열었더니 **62점 → 38점**이었고
 *   화면은 **아무 말도 안 했다**. 리포트는 무기한 살고 배포는 값을 바꾼다 ⇒ 「본 것이 조용히 달라진다」.
 *   ⇒ 15장은 v1(옛 코드를 얼린다)을 버리고 **v2(옛 답을 얼린다)** 를 골랐다(§0-1) — 이 모듈이 그것이다.
 *
 * ★**무엇을 박나**(§0-1 ①②): `engineVersion` + `packVersions` + ★**그 시점 `trace` JSON 통째**.
 * ★**재열람**(③): 저장된 트레이스를 **재렌더**한다 — ⛔**엔진 호출 0**(이 모듈이 `judge` 를 **안 부른다**).
 * ★**옛 레코드**(④): `engineVersion` 이 없는 레코드는 「엔진 판이 적히기 전」 갈래다 — ⛔**재계산 0**.
 *
 * ⚠️★**`packVersions` 에 채울 정본이 없다**(감독자리 · 이 회차에 올린다): `content/ko/_versions.json`
 *   은 **v1 도메인 팩** 목록이고 `_v2` 팩에는 **판 번호가 없다**. ⇒ ⛔번호를 지어내지 않는다 —
 *   `null` 로 두고, 대신 **그 판에 실제로 쓴 글자의 지문**(`packHash`)을 같이 박는다(사실만 적는다 · 제3조).
 *
 * ★**자리와 수명**: `localStorage` `lumi:v2report:<생일>[:h<생시>][:lunar<음력><n|l|u>][:g<F|M>]:<날짜>` · ★**무기한**(15장 §0 표).
 *   달력 칸은 음력일 때만(0393 §2-4 C · (130)) — 양력 키는 앞 판과 바이트 동일.
 *   성별 칸은 F/M 일 때만(0394 §3-3 EN ⓓ) — 성별 없음(몰라요 · 안 넣음) 키는 앞 판과 바이트 동일.
 *   ⛔청소 없음 — 그날이 지나도 **안 지운다**(리포트는 그날의 상태가 아니라 **기록**이다).
 *   ⚠️키에 사람이 **들어 있다** — `plan`·`action` 의 (104) 부채가 여기엔 **애초에 없다**
 *   (다른 사람이 열면 다른 레코드다). ⛔`lumi:` 접두를 쓰므로 「내 데이터 삭제」가 **자동으로** 잡는다.
 *
 * ⚠️★**용량**(15장 §0-1-1): `QuotaExceededError` 를 **잡되 조용히 넘기지 않는다** —
 *   저장에 실패하면 `saved:false` 와 **이유**를 돌려준다(⛔오래된 것을 말없이 지우지 않는다).
 *   그 날의 화면은 **핀 없는 판**이 되고, 그 사실을 화면이 속성으로 든다.
 *
 * ⛔시계를 안 읽는다 — `when` 도 `savedAt` 도 **인자**로 받는다(`planStore`·`actionStore` 와 같은 규율).
 * 순수 web 모듈: `localStorage` 사용은 `web/` 레이어라 허용(엔진 아님). DOM 없음.
 * @module web/v2ReportPin
 */
import { hashSeed } from '../engine/seed.js';
import { ENGINE_VERSION } from '../engine/version.js';

/** 키 앞자리 — `lumi:v2report:<사람>:<날짜>`. ⛔`lumi:` 를 벗어나면 삭제가 못 잡는다. */
export const KEY_PREFIX = 'lumi:v2report';

/** `localStorage` 차단 시 프로세스 수명 폴백 — `planStore`·`actionStore` 규약. */
let _memory = new Map();

/** `localStorage` 안전 접근. 차단/미지원 → `null` → in-memory 폴백(throw 0). */
function safeStorage() {
  try {
    // 쓰기 탐침 없음 — 가득 차도 저장한 리포트는 읽혀야 한다. 예외는 호출부가 잡는다.
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 음력 「나」의 윤달 답 → 키 글자 한 자(평달 n · 윤달 l · 몰라요 u). */
const LEAP_MARK = Object.freeze({ false: 'n', true: 'l', null: 'u' });

/**
 * ★달력 칸 — **음력일 때만**(판정 `0393 §2-4` C · OPEN-1 (130)). 양력이면 빈 글자(⇒ 양력 키 바이트 동일).
 *   음력 = `:lunar<음력날짜><윤달 답>` — 같은 양력 X 를 쓰는 양력 · 음력 몰라요(평달 후보 X) · 음력 평달 확정이 서로 다른 키가 된다.
 *   ⛔음력이라 해 놓고 음력 날짜나 윤달 답이 없으면 터진다(평달로 떨어뜨리지 않는다).
 */
function calendarSlot(person) {
  if (person.calendar === undefined || person.calendar === 'solar') return '';
  if (person.calendar !== 'lunar') throw new TypeError(`v2ReportPin: unknown calendar '${person.calendar}'`);
  const lunar = person.lunarDate;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(lunar))) throw new TypeError(`v2ReportPin: lunar person needs lunarDate YYYY-MM-DD, got '${lunar}'`);
  const leap = LEAP_MARK[String(person.leapMonth)];
  if (!leap || (person.leapMonth !== true && person.leapMonth !== false && person.leapMonth !== null)) {
    throw new TypeError(`v2ReportPin: lunar person leapMonth must be true, false or null, got '${person.leapMonth}'`);
  }
  return `:lunar${lunar}${leap}`;
}

/**
 * ★성별 칸 — **'F'|'M' 일 때만**(판정 0394 §3-3 EN ⓓ · 성별은 대운 방향을 바꾼다 ⇒ 같은 생일이라도 다른 답).
 *   없음(undefined · null = 「몰라요」·안 넣음) = 빈 글자 ⇒ 성별 없는 키는 앞 판과 바이트 동일(RC1 · EN15a).
 *   ⛔그 밖 값은 터진다(조용히 「성별 없음」 핀으로 떨어뜨리지 않는다 — 호출자가 genderForJudge 로 거른다).
 */
function genderSlot(person) {
  const g = person.gender;
  if (g === undefined || g === null) return '';
  if (g !== 'F' && g !== 'M') throw new TypeError(`v2ReportPin: gender must be 'F', 'M' or null, got '${g}'`);
  return `:g${g}`;
}

/**
 * ★**경로를 짓는 유일한 자리**. ⛔접두는 **글자로** 적는다 —
 * `web/storageKeys.test.js` 가 `setItem` 자리의 키를 읽어 「삭제가 잡는 접두인가」를 본다.
 * 양력 = `lumi:v2report:<생일>[:h<시>]:<날짜>`(앞 판 바이트 그대로) · 음력 = 시 칸 뒤에 달력 칸(`calendarSlot`).
 * @param {{birth:string, hour?:number, calendar?:'solar'|'lunar', leapMonth?:boolean|null, lunarDate?:string}} person
 * @param {string} when 'YYYY-MM-DD'
 */
export function pinKey(person, when) {
  const birth = person && person.birth;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birth))) throw new TypeError(`v2ReportPin: birth must be YYYY-MM-DD, got '${birth}'`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(when))) throw new TypeError(`v2ReportPin: when must be YYYY-MM-DD, got '${when}'`);
  const hour = Number.isInteger(person.hour) ? `:h${person.hour}` : '';
  return `lumi:v2report:${birth}${hour}${calendarSlot(person)}${genderSlot(person)}:${when}`;
}

/** 글자 지문 — ⛔판 번호가 **아니다**(그 정본이 없다 · 머리 참조). 같은 글자면 같은 값이다. */
export function packHash(pack) {
  if (!pack || typeof pack !== 'object') return null;
  const keys = Object.keys(pack).sort();
  /* ⚠️★구분자는 **코드로 짓는다** — escape 로 타이핑하면 편집기가 **진짜 바이트**로 굳힌다(`K1` 실측). */
  const cell = String.fromCharCode(0);
  const row = String.fromCharCode(1);
  return hashSeed(keys.map((k) => [k, pack[k]].join(cell)).join(row)).toString(36);
}

/** 날것 읽기 — 없거나 깨졌으면 `null`. ⛔깨진 값을 고쳐 쓰지 않는다(버린다). */
function readRaw(key) {
  const store = safeStorage();
  let raw = null;
  // 메모리에 있다 = 저장하지 못한 핀이다.
  try { raw = _memory.has(key) || !store ? _memory.get(key) : store.getItem(key); } catch { raw = null; }
  if (raw == null) return null;
  try {
    const v = JSON.parse(raw);
    /* ★핀의 본체는 **트레이스**다 — 그것이 없으면 재렌더를 못 한다 ⇒ 없는 것으로 친다. */
    if (!v || typeof v !== 'object' || !v.trace || typeof v.trace !== 'object') return null;
    return v;
  } catch {
    return null;
  }
}

/**
 * 저장된 핀. 없으면 `null`. ⛔여기서 **계산하지 않는다**.
 * @returns {{engineVersion:string|null, packVersions:object, packHash:object, trace:object, savedAt:string|null}|null}
 */
export function readPin(person, when) {
  return readRaw(pinKey(person, when));
}

/**
 * ★★**핀을 박는다 — 한 번만**(15장 §0: 리포트는 **기록**이다).
 *
 * 이미 있으면 ⛔**덮어쓰지 않고** 있던 것을 돌려준다 — 「그때의 계산」이 나중 계산으로 갈리면
 * 핀이 아니다(`actionStore` 의 첫 선택 고정과 **같은 규율** · 이유는 다르다).
 *
 * @returns {{pin:object, kept:boolean, saved:boolean, reason:string|null}}
 */
export function savePinOnce(person, when, trace, meta = {}) {
  if (!trace || typeof trace !== 'object') throw new TypeError('v2ReportPin: trace must be an object');
  const key = pinKey(person, when);
  const found = readRaw(key);
  if (found) {
    const saved = !_memory.has(key);
    return { pin: found, kept: true, saved, reason: saved ? null : 'storage blocked' };
  }
  const pin = {
    engineVersion: meta.engineVersion || ENGINE_VERSION,
    /* ⚠️판 번호는 **모른다** — `_v2` 팩에 그 값이 없다(머리). ⛔`unknown` 같은 글자를 지어내지 않는다. */
    packVersions: meta.packVersions || null,
    packHash: meta.packHash || null,
    savedAt: meta.savedAt || null,
    trace,
  };
  const raw = JSON.stringify(pin);
  const store = safeStorage();
  if (store) {
    try {
      store.setItem(pinKey(person, when), raw);
      return { pin, kept: false, saved: true, reason: null };
    } catch (e) {
      /* ★가득 찼다 — ⛔오래된 리포트를 **말없이 지우지 않는다**(15장 §0-1-1). 사실을 돌려준다. */
      _memory.set(key, raw);
      return { pin, kept: false, saved: false, reason: e && e.name ? e.name : 'setItem failed' };
    }
  }
  _memory.set(key, raw);
  return { pin, kept: false, saved: false, reason: 'storage blocked' };
}

/**
 * ★★**리포트를 연다** — 핀이 있으면 **그 트레이스**로, 없으면 **한 번 계산해서 박는다**.
 *
 * ⛔**재열람은 엔진을 안 부른다** — 이 함수가 `judge` 를 부르는 갈래는 **핀이 없을 때뿐**이고,
 *   그 사실을 `engineCalls` 로 **수로** 돌려준다(15장 §0-1-2: 「같은 값이 나와도 재계산이면 v2 가 아니다」
 *   ⇒ 값이 아니라 **호출 수**로 잠근다).
 *
 * @param {{birth:string, hour?:number}} person
 * @param {string} when 'YYYY-MM-DD'
 * @param {{judge:function, packs?:object, savedAt?:string}} deps ⛔`judge` 는 **주입**이다(시험이 센다)
 * @returns {{trace:object, pin:object, fresh:boolean, saved:boolean, reason:string|null, engineCalls:number}}
 */
export function openReport(person, when, deps = {}) {
  const found = readPin(person, when);
  if (found) {
    // 메모리 사본은 저장됐다고 말하지 않는다.
    const durable = !_memory.has(pinKey(person, when));
    return { trace: found.trace, pin: found, fresh: false, saved: durable, reason: durable ? null : 'storage blocked', engineCalls: 0 };
  }
  const judge = deps.judge;
  if (typeof judge !== 'function') throw new TypeError('v2ReportPin: openReport needs a judge to make the first pin');
  /* ★성별(F/M)이 있을 때만 싣는다 — 없으면 judge 입력이 앞 판 {birth, hour, when} 과 바이트 동일(RC4b). */
  const input = { birth: person.birth, hour: person.hour, when };
  if (person.gender === 'F' || person.gender === 'M') input.gender = person.gender;
  const trace = judge(input, {});
  trace.when = when;
  const hashes = {};
  for (const [name, pack] of Object.entries(deps.packs || {})) hashes[name] = packHash(pack);
  const out = savePinOnce(person, when, trace, {
    savedAt: deps.savedAt || null,
    packHash: Object.keys(hashes).length ? hashes : null,
  });
  return { trace: out.pin.trace, pin: out.pin, fresh: true, saved: out.saved, reason: out.reason, engineCalls: 1 };
}

/** ⛔시험·데이터 삭제용 — in-memory 폴백을 비운다(저장소는 안 건드린다). */
export function _resetMemory() {
  _memory = new Map();
}

/**
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`clearPlans` 선례 · 0334 mem-clear).
 *   핀 키는 사람의 생일을 담는다(`lumi:v2report:<생일>…`) — 저장소가 막혔거나 가득 찬 환경에선 그 핀이
 *   `_memory` 에만 있고 `lumi:*` 일괄 삭제가 못 본다 ⇒ 여기서 비운다 · 저장소의 이 접두 키도 같이 지운다.
 *   잠금: `web/deleteData.test.js` DD3 · `web/deleteMemoryFallback.test.js` M2.
 */
export function clearPins() {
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
