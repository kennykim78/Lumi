/**
 * LUMI — 액션 상태 저장 (10장 §1~§3 · 판정 `0280` §1-ⓐ)
 *
 * ★**한 줄**: 그날 **사용자가 한 것**을 담는다 — 타로 `picks`(ⓐ) · 도구 결과·진행도(ⓑⓒ).
 *   `planStore` 와 **같은 꼴**이다(자리·수명·청소·폴백). ⛔화면 배선은 부르는 쪽이 한다.
 *
 * ★★**첫 선택 고정**(10장 §2 · 제5조-b) — `picks` 가 **이미 있으면 덮어쓰지 않는다**.
 *   다시 뽑기 버튼은 **없다**(「고른 것이 오늘의 사실」). ⛔이 모듈에 갱신 함수를 두지 않는 이유다.
 *   ⚠️되돌리기 없음은 **규칙이지 결함이 아니다** — 화면은 고르기 **전에** 그 사실을 말한다(09장 슬롯).
 *
 * ★**ⓑ 는 아무것도 안 만든다**(10장 §1) — 주사위를 굴리기 **전에도** `flow.day.favor` 는 정해져 있다.
 *   ⇒ ★**액션 상태를 통째로 지우고 다시 계산해도 `trace` 는 바이트 동일**이어야 한다(ⓐ 를 뺀 상태에서).
 *   그 검사는 `web/actionStore.test.js` 가 든다 — 이 모듈의 존재 이유가 **정확성이 아니라 장면 복원**임을 잠근다.
 *
 * ★**자리와 수명**(10장 §3 표 그대로): `localStorage` `lumi:action:<face>:<date>` · **그날**.
 *   청소 = 「오래된 키는 **열 때**」 — `readAction` 이 그 자리다. ⛔타이머 0.
 * ⚠️★**키에 사람이 없다** — `plan` 과 **같은 부채**다(`OPEN-1` **(104)**). `0280` §1-ⓐ 가 「키 꼴은 그대로」라
 *   했으므로 여기서 안 고친다. 기기의 「나」가 바뀌면 그날 남은 시간 동안 옛 사람의 액션이 남는다.
 *
 * ⛔**시계를 안 읽는다** — `when` 을 인자로 받는다(`planStore` 와 같은 규율).
 * 순수 web 모듈: `localStorage` 사용은 `web/` 레이어라 허용(엔진 아님). DOM 없음.
 * @module web/actionStore
 */
import { dayIndex } from '../engine/element.js';
import { selfStamp, stampOf, isMine, STAMP_FIELD } from './selfStamp.js';
import { deckOrder } from '../engine/tarot2/spread.js';
import { flag } from './flags.js';
import { recordTodayState } from './keepStore.js';

/** 키 앞자리 — `lumi:action:<face>:<date>`(10장 §3). */
export const KEY_PREFIX = 'lumi:action';

/** ★면 우주 — 09장 §1 입력 행이 정본(`planStore` 와 같은 목록). */
export const FACES = Object.freeze(['today', 'couple', 'friend', 'lover', 'work', 'board', 'report']);

/** `localStorage` 차단 시 프로세스 수명 폴백 — `planStore`·`reportsStore` 규약. */
let _memory = new Map();

/** `localStorage` 안전 접근. 차단/미지원 → `null` → in-memory 폴백(throw 0). */
function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_aprobe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * ★**경로를 짓는 유일한 자리**. ⛔접두는 **글자로** 적는다 —
 * `web/storageKeys.test.js` 가 `setItem` 자리의 키를 읽어 「삭제가 잡는 접두인가」를 보는데,
 * 그 자는 함수형 키의 **반환 템플릿을 글자로** 읽는다(`planStore.planKey` 와 같은 이유).
 */
export function actionKey(face, when, pairId = null) {
  if (!FACES.includes(face)) throw new TypeError(`actionStore: unknown face '${face}'`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(when))) throw new TypeError(`actionStore: when must be YYYY-MM-DD, got '${when}'`);
  if (pairId == null) return `lumi:action:${face}:${when}`;
  /* ★★**궁합은 쌍이 키에 든다**(2026-09-22 · 10장 §3 개정 · `0286` §1-ⓓ · `0285 §A-4ⓓ`):
     `lumi:action:couple:<pairId>:<date>` · `pairId` = 08장 `pairDeckId` 와 **같은 정렬 이음**.
     ⇒ 같은 날 **다른 상대는 다른 키**다(앞사람 선택이 남아 다른 사람 카드가 뜨던 자리).
     ⚠️오늘 면 키에 **사람이 없는 것은 (104) 부채 그대로**다 — 장이 그 줄을 그대로 뒀다. */
  if (face !== 'couple') throw new TypeError(`actionStore: pairId is only for 'couple', got '${face}'`);
  if (!/^[^\s]+\|[^\s]+$/.test(String(pairId))) {
    throw new TypeError(`actionStore: pairId must be the sorted join 'a|b', got '${pairId}'`);
  }
  return `lumi:action:${face}:${pairId}:${when}`;
}

/**
 * 키를 되읽는다 — ★**청소가 쓰는 자리**라 두 꼴을 다 읽어야 한다.
 * ⚠️★`pairId` 안에 **`:` 가 있다**(`p:1985-12-24|p:1990-05-17`) ⇒ 가운데를 **탐욕적으로** 잡고
 *   날짜만 끝에서 떼어 낸다. ⛔`[^:]+` 로 두면 궁합 키가 **청소에서 빠져** 그날이 지나도 남는다.
 */
function parseKey(key) {
  const m = /^lumi:action:(.+):(\d{4}-\d{2}-\d{2})$/.exec(String(key));
  if (!m) return null;
  const scope = m[1];
  return { scope, face: scope.split(':')[0], date: m[2] };
}

/**
 * ★**오래된 키를 청소한다** — 10장 §3 「오래된 키는 **열 때** 청소」.
 * ⚠️경계는 `dayIndex`(자정) · ⛔**앞날 키는 안 지운다**(시계가 틀어졌을 수 있다 — 지우면 값을 잃는다).
 * @returns {number} 지운 키 수
 */
export function sweep(today) {
  const cutoff = dayIndex(today);
  const store = safeStorage();
  if (!store) {
    let n = 0;
    for (const key of [..._memory.keys()]) {
      const p = parseKey(key);
      if (p && dayIndex(p.date) < cutoff) { _memory.delete(key); n += 1; }
    }
    return n;
  }
  const doomed = [];
  for (let i = 0; i < store.length; i += 1) {
    const key = store.key(i);
    const p = parseKey(key);
    if (p && dayIndex(p.date) < cutoff) doomed.push(key);
  }
  for (const key of doomed) store.removeItem(key);
  return doomed.length;
}

/** 날것 읽기 — 없거나 깨졌으면 `null`. ⛔깨진 값을 고쳐 쓰지 않는다(버린다). */
function readRaw(key) {
  const store = safeStorage();
  let raw;
  try { raw = _memory.has(key) ? _memory.get(key) : store ? store.getItem(key) : null; }
  catch { raw = _memory.get(key); }
  if (raw == null) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    return v;
  } catch {
    return null;
  }
}

function writeRaw(face, when, state, pairId = null) {
  // Today's cards and topics also go to the collection and the 7-day record (flag v2Keep).
  if (face === 'today' && flag('v2Keep') === true) recordTodayState(when, state, state[STAMP_FIELD]);
  const raw = JSON.stringify(state);
  const store = safeStorage();
  if (store) {
    try { store.setItem(actionKey(face, when, pairId), raw); _memory.delete(actionKey(face, when, pairId)); return; } catch { /* 용량 초과 → 폴백 */ }
  }
  _memory.set(actionKey(face, when, pairId), raw);
}

/**
 * 그날의 액션 상태. 없으면 **빈 상태**. ★열 때 **청소**한다(10장 §3).
 * @returns {{picks: object|null, tool: object|null, progress: object|null}}
 */
export function readAction(face, when, pairId = null, self = selfStamp()) {
  const key = actionKey(face, when, pairId);
  sweep(when);
  let v = readRaw(key);
  /* ★★**(104) — 옛 「나」를 잊는다**(2026-09-23 · `0290` §2-② · `OPEN-1 §10`):
     이 레코드가 **지금 입력에서 나온 것**인가를 **도장**으로 묻는다(`web/selfStamp.js`).
     다르면 **버린다** — 「입력은 고쳤는데 옛 입력의 출력이 남는」 자리가 (104) 였다.
     ⛔키 꼴은 안 바꿨다(`0271`) · ⛔시계도 안 읽는다 — **열 때** 알아챈다.
     ★같은 값 재저장은 도장이 같아 **안 지워진다**(첫 선택 고정을 지킨다) ·
     ★상대만 바뀌면 그건 **다른 키**라 오늘 면 자리는 애초에 안 건드린다. */
  // Today read without a birth date: entering one keeps the chosen cards and the rolled die.
  if (face === 'today' && v && !isMine(v, self) && v[STAMP_FIELD] === stampOf({}) && self !== stampOf({})) {
    v = { ...v, [STAMP_FIELD]: self };
    writeRaw(face, when, v, pairId);
  }
  if (v && !isMine(v, self)) { forget(key); v = null; }
  return {
    picks: v && v.picks ? v.picks : null,
    tool: v && v.tool ? v.tool : null,
    progress: v && v.progress ? v.progress : null,
    ...(face === 'today' ? { selection: v && v.selection ? v.selection : null } : {}),
    ...((face === 'today' || face === 'couple') && v && v.talk ? { talk: v.talk } : {}),
  };
}

/** RC41: the first seven seats use the unchanged engine order. Only append, never replace. */
export function appendTodayPick(person, when, slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 6) throw new TypeError('actionStore: slot must be 0..6');
  const self = stampOf(person, person.cal);
  const cur = readAction('today', when, null, self);
  if (cur.picks) return cur;
  const selection = cur.selection || { slots: [], cards: [] };
  if (selection.slots.includes(slot)) return cur;
  // Without a birth date the deck is seeded by the anonymous id; that id stays with these three cards.
  const deck = selection.deck || (person.birth ? null : `a:${person.anonId}`);
  const order = deckOrder(person.birth ? `p:${person.birth}` : deck, when);
  const card = selection.cards.includes(order[slot]) ? order.find(id => !selection.cards.includes(id)) : order[slot];
  const own = deck ? { deck } : {};
  const next = { slots: [...selection.slots, slot], cards: [...selection.cards, card], ...own };
  writeRaw('today', when, { ...cur, selection: next, [STAMP_FIELD]: self });
  if (next.cards.length === 3) setPicksOnce('today', when, { spread: 'today-3', cards: next.cards, ...own }, null, self);
  return readAction('today', when, null, self);
}

/**
 * ★★**타로 선택을 한 번만 앉힌다**(10장 §2 첫 선택 고정).
 *
 * 이미 `picks` 가 있으면 ⛔**덮어쓰지 않고 있던 것을 돌려준다** — 「고른 것이 오늘의 사실」.
 * ⇒ 부르는 쪽은 **돌려받은 값**을 쓴다(자기가 보낸 것이 아니라).
 *
 * @returns {{picks: object, kept: boolean}} `kept` 가 `true` 면 **이미 있던 것**이다
 */
export function setPicksOnce(face, when, picks, pairId = null, self = selfStamp()) {
  if (!picks || typeof picks !== 'object') throw new TypeError('actionStore: picks must be an object');
  const cur = readAction(face, when, pairId, self);
  if (cur.picks) return { picks: cur.picks, kept: true };      // ⛔덮어쓰지 않는다
  writeRaw(face, when, { ...cur, picks, [STAMP_FIELD]: self }, pairId);
  return { picks, kept: false };
}

/**
 * ⓑⓒ — 도구 결과·진행도. ★**덮어써도 된다**(사실이 아니라 장면이다 · 10장 §1).
 * ⛔`picks` 는 여기로 못 들어온다 — 그 자리는 `setPicksOnce` 하나다.
 * ★궁합은 `pairId` 를 넷째 자리로 받는다(`setPicksOnce` 와 같은 차례 · 10장 §3 「같은 키 안」 · `0334 §3` B1) —
 *   ⛔새 키를 짓지 않는다: `picks` 가 앉은 그 키(`lumi:action:couple:<pairId>:<date>`)에 장면을 더한다.
 */
export function setScene(face, when, patch, pairId = null, self = selfStamp()) {
  if (!patch || typeof patch !== 'object') throw new TypeError('actionStore: patch must be an object');
  if ('picks' in patch) throw new TypeError('actionStore: picks goes through setPicksOnce (10 §2 first-choice-fixed)');
  if ('selection' in patch) throw new TypeError('actionStore: selection goes through appendTodayPick');
  const cur = readAction(face, when, pairId, self);
  const next = { ...cur, ...patch, [STAMP_FIELD]: self };
  const key = actionKey(face, when, pairId);
  const store = safeStorage();
  // 비교용 읽기가 던져도 저장은 막지 않는다(못 읽었으면 「다르다」).
  let raw;
  try { raw = store ? store.getItem(key) : _memory.get(key); } catch { raw = undefined; }
  // 복원 때 같은 장면을 다시 앉혀도 레코드 쓰기는 없다(탐침은 기존 규약 그대로).
  if (JSON.stringify(next) !== raw) writeRaw(face, when, next, pairId);
  return readAction(face, when, pairId, self);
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
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`clearPartnerHours`·`clearCallNames` 선례 · 0334 B1/B2 qa).
 *   궁합 키는 상대 생일을 담는다(`lumi:action:couple:p:<생일>|…`) — 저장소가 막힌 환경에선 그 키가 `_memory` 에만 있고
 *   `lumi:*` 일괄 삭제는 그걸 못 본다 ⇒ 지우지 않으면 같은 사람을 다시 열 때 굴린·드러낸 장면이 되살아난다.
 *   잠금: `web/deleteMemoryFallback.test.js` · `web/deleteData.test.js` DD3.
 */
export function clearActions() {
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
