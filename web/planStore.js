/**
 * LUMI — `plan` 저장 (10장 §7-2 · 판정 `0269` 4)
 *
 * ★**한 줄**: 같은 날 같은 도구. `plan` 은 결정론이라 **저장이 없어도 같은 값**이 나오지만,
 *   열 때마다 다시 고르지 않게 **그날치를 저장한다**(10장 §7-2).
 *
 * ⚠️★**저장은 정확성이 아니라 「일관성과 비용」을 위한 것이다**(§7-2 꼬리) —
 *   그래서 이 모듈의 잠금은 ★**「저장을 비우고 다시 계산해도 바이트 동일인가」**다.
 *   ⛔저장이 답을 **만들지** 않는다. 저장은 **답을 되풀이**할 뿐이다.
 *
 * ★**자리와 수명**(10장 §7-2 표 그대로):
 *   자리 `localStorage` `lumi:plan:<face>:<date>` · 수명 **그날**(`dayIndex` 경계).
 *   청소 = **§3 규칙을 같이 탄다** — 「오래된 키는 **열 때** 청소」. ⇒ `readPlan` 이 그 자리다.
 *   ⛔타이머·주기 작업을 만들지 않는다(장에 없다 · `web/poller.js` 무접촉).
 *
 * ⚠️★**시계를 안 읽는다** — `when` 을 **인자로 받는다**. 엔진이 그렇듯(`judgeToday` 는 `when` 없으면 던진다)
 *   이 모듈도 「오늘이 며칠인가」를 정하지 않는다. ★**날짜를 어느 시간대로 자르는가는 부르는 쪽의 일**이고
 *   10장 §7-2 는 그 경계를 `dayIndex` 로만 말한다 ⇒ 여기서 지어내지 않는다.
 *
 * ⛔**화면 배선 0** — 이 모듈을 부르는 화면은 **아직 없다**(`0269` 4-④ · `4a~4d` 닫힘).
 * 순수 web 모듈: `localStorage` 사용은 `web/` 레이어라 허용(엔진 아님). DOM 없음.
 * @module web/planStore
 */
import { dayIndex } from '../engine/element.js';
import { planFor } from '../engine/plan.js';
import { stampOf, isMine, STAMP_FIELD } from './selfStamp.js';

/** 키 앞자리 — `lumi:plan:<face>:<date>`(10장 §7-2). */
export const KEY_PREFIX = 'lumi:plan';

/**
 * ★면(`face`) 우주 — **09장 §1 입력 행이 정본**이다(`today/couple/friend/lover/work/board/report`).
 * ⛔여기서 고르거나 늘리지 않는다. 장이 늘면 이 줄을 같이 연다.
 */
export const FACES = Object.freeze(['today', 'couple', 'friend', 'lover', 'work', 'board', 'report']);

/** `localStorage` 차단(사생활 모드) 시 프로세스 수명 폴백 — `reportsStore`·`identity` 규약. */
let _memory = new Map();

/** `localStorage` 안전 접근. 차단/미지원 → `null` → in-memory 폴백(throw 0). */
function safeStorage() {
  try {
    // 쓰기 탐침 없음 — 가득 차도 저장한 값은 읽혀야 한다. 예외는 호출부가 잡는다.
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/**
 * 키를 짓는다 — ⛔**꼴을 여기 한 곳에서만 정한다**(두 곳에 적으면 언젠가 갈린다).
 * @param {string} face 09장 §1 의 면
 * @param {string} when 'YYYY-MM-DD'
 */
export function planKey(face, when) {
  if (!FACES.includes(face)) throw new TypeError(`planStore: unknown face '${face}'`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(when))) throw new TypeError(`planStore: when must be YYYY-MM-DD, got '${when}'`);
  /* ⚠️★**접두를 상수가 아니라 글자로 쓴다**(`roomClient.memberKey` 선례 · `0269` 4).
     `web/storageKeys.test.js` 가 **`setItem` 자리의 키를 읽어** 「삭제가 잡는 접두인가」를 본다.
     그 자는 함수형 키의 **반환 템플릿을 글자로** 읽으므로, 여기에 `${KEY_PREFIX}` 를 쓰면
     ★**「lumi: 로 시작하지 않는 키」로 읽혀** 삭제 그물이 못 잡는 것처럼 보인다.
     ⇒ 글자로 적고, `KEY_PREFIX` 와 어긋나지 않는지는 **잠금 `S1` 이 따로 든다**(선언 ↔ 출력은 다른 축). */
  return `lumi:plan:${face}:${when}`;
}

/** 이 모듈이 쓰는 키인가 + 그 키의 날짜. 아니면 `null`. */
function parseKey(key) {
  const m = /^lumi:plan:([^:]+):(\d{4}-\d{2}-\d{2})$/.exec(String(key));
  return m ? { face: m[1], date: m[2] } : null;
}

/**
 * ★**오래된 키를 청소한다** — 10장 §3 「오래된 키는 **열 때** 청소」(§7-2 가 그 규칙을 같이 탄다).
 * ⚠️경계는 `dayIndex` 다(§3 「자정 = `dayIndex` 경계」) — 문자열 비교가 아니라 **일수**로 가른다.
 * ⛔`today` 보다 **뒤**인 키는 안 지운다(시계가 틀어졌거나 앞날을 미리 연 것일 수 있다 — 지우면 값을 잃는다).
 * @param {string} today 'YYYY-MM-DD' — 기준 날
 * @returns {number} 지운 키 수
 */
export function sweep(today) {
  const cutoff = dayIndex(today);
  const store = safeStorage();
  const old = (key) => { const p = parseKey(key); return !!p && dayIndex(p.date) < cutoff; };
  const doomed = new Set([..._memory.keys()].filter(old));
  for (const key of doomed) _memory.delete(key);
  try {
    const stored = [];
    for (let i = 0; i < store.length; i += 1) stored.push(store.key(i));
    for (const key of stored.filter(old)) { store.removeItem(key); doomed.add(key); }
  } catch { /* 저장소 차단 — 청소는 다음에 */ }
  return doomed.size;
}

/** 날것 읽기 — 없거나 깨졌으면 `null`. ⛔깨진 값을 고쳐 쓰지 않는다(버리고 다시 계산한다). */
function readRaw(key) {
  const store = safeStorage();
  let raw;
  try { raw = _memory.has(key) ? _memory.get(key) : store ? store.getItem(key) : null; }
  catch { raw = null; }
  if (raw == null) return null;
  try {
    const v = JSON.parse(raw);
    /* ★레코드 = `{self, plan}`(위 `writeRaw`) — 도장이 없으면 **(104) 시절의 레코드**다. */
    if (!v || typeof v !== 'object') return null;
    const plan = v.plan;
    /* ★꼴이 10장 §7-1 이 아니면 **없는 것으로 친다** — 반쪽 값을 화면에 올리지 않는다. */
    if (!plan || !plan.instrument || typeof plan.instrument.id !== 'string' || !plan.instrument.why) return null;
    return { [STAMP_FIELD]: v[STAMP_FIELD], plan };
  } catch {
    return null;
  }
}

/* ★`setItem` 자리에 **키 함수를 그대로** 둔다 — `web/storageKeys.test.js` 가 이 자리를 읽는다.
   ⛔변수로 받아 넘기면 그 자가 「값을 못 읽은 자리」로 세고, 그건 눈감기의 시작이다. */
function writeRaw(face, when, plan, self) {
  /* ★★**레코드는 「도장 + 계획」이다**(2026-09-23 · `0290` §2-② · (104)) — 돌려주는 값은 **계획뿐**이다.
     ⛔계획 객체 안에 도장을 섞지 않는다: 그러면 「저장을 비우고 다시 계산해도 바이트 동일」이 깨진다. */
  const raw = JSON.stringify({ [STAMP_FIELD]: self, plan });
  const store = safeStorage();
  if (store) {
    try { store.setItem(planKey(face, when), raw); _memory.delete(planKey(face, when)); return; } catch { /* 용량 초과 등 → 폴백 */ }
  }
  _memory.set(planKey(face, when), raw);
}

/**
 * ★**그날의 `plan`** — 있으면 저장에서, 없으면 `engine/plan.js` 로 계산해서 쓰고 돌려준다.
 *
 * ⚠️**저장이 답을 바꾸지 않는다** — 저장이 비어 있어도, 막혀 있어도 **같은 값**이다(10장 §7-2 꼬리).
 * ★부수효과 둘: ⓐ 오래된 키 청소(§3) ⓑ 오늘치 쓰기.
 *
 * @param {{birth: string, hour?: number}} person
 * @param {string} when 'YYYY-MM-DD' — ⛔이 모듈은 시계를 안 읽는다
 * @param {string} [face='today'] 09장 §1 의 면
 */
export function readPlan(person, when, face = 'today') {
  const key = planKey(face, when);
  sweep(when);                                   // ★열 때 청소(§3) — 읽기 경로에 붙는다
  /* ★★**(104) — 옛 「나」를 잊는다**(2026-09-23 · `0290` §2-② · `OPEN-1 §10`):
     이 레코드가 **지금 입력에서 나온 것**인가를 **도장**으로 묻는다. 다르면 버리고 다시 고른다.
     ⛔키 꼴은 안 바꿨다 · ⛔시계도 안 읽는다 — **열 때** 알아챈다(`web/selfStamp.js` 머리).
     ★같은 사람을 다시 저장해도 도장이 같아 **안 지워진다**(비교는 값이다). */
  const stamp = stampOf(person, person.cal);       // 음력 메타 = 셋째 칸(D-6 · 양력 사용자 `cal` 없음 = 옛 도장)
  const cached = readRaw(key);
  if (cached && isMine(cached, stamp)) return cached.plan;
  if (cached) forget(key);                       // 옛 입력의 계획 — ★남기지 않는다(입력과 안 맞는 출력)
  const plan = planFor(person, when);
  writeRaw(face, when, plan, stamp);
  return plan;
}

/** 한 자리를 지운다 — 저장소와 폴백 **둘 다**(한쪽만 지우면 다음 읽기가 되살린다). */
function forget(key) {
  const store = safeStorage();
  if (store) { try { store.removeItem(key); } catch { /* 막혔으면 폴백만 지운다 */ } }
  _memory.delete(key);
}

/** ⛔시험·데이터 삭제용 — in-memory 폴백을 비운다(저장소는 안 건드린다). */
export function _resetMemory() {
  _memory = new Map();
}

/**
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`actionStore.clearActions` 와 같은 꼴 · 0334 B1/B2 qa).
 *   레코드의 도장은 「나」의 생일·생시에서 나온다 — 저장소가 막힌 환경에선 `_memory` 에만 있고 `lumi:*` 일괄 삭제가 못 본다.
 *   잠금: `web/deleteMemoryFallback.test.js` · `web/deleteData.test.js` DD3.
 */
export function clearPlans() {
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

/** ⛔시험용 — 폴백에 남은 키 목록(삭제가 정말 비웠는지 잴 자리 · 값은 안 내보낸다). */
export function _memoryKeys() {
  return [..._memory.keys()];
}
