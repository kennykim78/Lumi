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
  const raw = store ? store.getItem(key) : _memory.get(key);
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
  const raw = JSON.stringify(state);
  const store = safeStorage();
  if (store) {
    try { store.setItem(actionKey(face, when, pairId), raw); return; } catch { /* 용량 초과 → 폴백 */ }
  }
  _memory.set(actionKey(face, when, pairId), raw);
}

/**
 * 그날의 액션 상태. 없으면 **빈 상태**. ★열 때 **청소**한다(10장 §3).
 * @returns {{picks: object|null, tool: object|null, progress: object|null}}
 */
export function readAction(face, when, pairId = null) {
  const key = actionKey(face, when, pairId);
  sweep(when);
  const v = readRaw(key);
  return {
    picks: v && v.picks ? v.picks : null,
    tool: v && v.tool ? v.tool : null,
    progress: v && v.progress ? v.progress : null,
  };
}

/**
 * ★★**타로 선택을 한 번만 앉힌다**(10장 §2 첫 선택 고정).
 *
 * 이미 `picks` 가 있으면 ⛔**덮어쓰지 않고 있던 것을 돌려준다** — 「고른 것이 오늘의 사실」.
 * ⇒ 부르는 쪽은 **돌려받은 값**을 쓴다(자기가 보낸 것이 아니라).
 *
 * @returns {{picks: object, kept: boolean}} `kept` 가 `true` 면 **이미 있던 것**이다
 */
export function setPicksOnce(face, when, picks, pairId = null) {
  if (!picks || typeof picks !== 'object') throw new TypeError('actionStore: picks must be an object');
  const cur = readAction(face, when, pairId);
  if (cur.picks) return { picks: cur.picks, kept: true };      // ⛔덮어쓰지 않는다
  writeRaw(face, when, { ...cur, picks }, pairId);
  return { picks, kept: false };
}

/**
 * ⓑⓒ — 도구 결과·진행도. ★**덮어써도 된다**(사실이 아니라 장면이다 · 10장 §1).
 * ⛔`picks` 는 여기로 못 들어온다 — 그 자리는 `setPicksOnce` 하나다.
 */
export function setScene(face, when, patch) {
  if (!patch || typeof patch !== 'object') throw new TypeError('actionStore: patch must be an object');
  if ('picks' in patch) throw new TypeError('actionStore: picks goes through setPicksOnce (10 §2 first-choice-fixed)');
  const cur = readAction(face, when);
  writeRaw(face, when, { ...cur, ...patch });
  return readAction(face, when);
}

/** ⛔시험·데이터 삭제용 — in-memory 폴백을 비운다(저장소는 안 건드린다). */
export function _resetMemory() {
  _memory = new Map();
}
