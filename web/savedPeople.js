/**
 * LUMI — 저장된 사람 로컬 스토어 (web glue · 빌드리스 ESM) ★ B6 사람 레이어
 *
 * 불변 #5(사람 저장은 결과지 시작이 아니다): 이 모듈은 "저장 기능"만 제공한다 —
 * 선입력 강요 UI 가 아니라, 공유·사용의 부산물로 호출부(SavePersonRow 등)가 append 한다.
 *
 * 진실원 = localStorage(키 lumi:people). 즉시·오프라인·제3자 데이터 서버 상주 최소화.
 * api/save.php 는 best-effort 백업 seam(다기기/네이티브 동기 대비) — 실패해도 로컬 성공 유지,
 * throw 0. owner 스코프는 익명 anonId(identity.getAnonId) — 타인 데이터 조회 경로 없음.
 *
 * localStorage 차단(사생활 모드) 시 in-memory 폴백(identity.safeStorage 패턴 재사용, throw 0).
 * 순수 web 모듈: localStorage·fetch 사용은 web/ 레이어라 허용(엔진 아님). DOM 없음.
 *
 * SavedPerson shape = { id, nickname?, birth, relation? } → RawMember 호환(personFromRaw 직결).
 *
 * @module web/savedPeople
 * @typedef {import('../engine/types').SavedPerson} SavedPerson
 */

import { getAnonId } from './identity.js';
import { apiUrl } from './apiBase.js';
import { holdPeopleDelete, setMoveDeleteSender, setMoveClearSender } from './moveDeleteHold.js';
setMoveDeleteSender(syncDelete);
setMoveClearSender(retryHeldClear);
import { hasFullBirth } from './resolution.js';

/** localStorage 사람 목록 키. */
const PEOPLE_KEY = 'lumi:people';

/** relation 화이트리스트(서버 enum 과 동일 — 그 외는 저장 시 undefined 로 정규화). */
const RELATIONS = ['friend', 'partner', 'work', 'group'];

/**
 * 성향 태그 화이트리스트(W4-2 L1) — 중립 어휘 고정 목록(자유입력 금지). 구조 키만
 * (라벨은 i18n signal.tag.<key> 소유). ★ 제3자 주관 평가라 로컬 전용 — bestEffortSync·
 * 공유 표면·GA4·URL 에 절대 유입 금지(엔진 미진입 · 콘텐츠 팁만).
 * @type {string[]}
 */
export const PERSON_TAGS = ['cheerful', 'calm', 'meticulous', 'active', 'warm'];

/** localStorage 차단 시 프로세스 수명 폴백(리로드 전까지만 안정). */
let _memoryPeople = null;
/** 저장소 접근은 가능하지만 사람 목록 쓰기에 실패하면 메모리가 최신 목록이다. */
let _peopleWriteFailed = false;

/**
 * localStorage 객체. 쓰기 탐침을 하지 않는다 — 저장 공간이 가득 차도 저장한 사람은 읽혀야 한다
 * (숨으면 「내 데이터 삭제」가 서버 삭제를 못 보낸다). 읽기·쓰기 예외는 호출부가 잡는다.
 * @returns {Storage|null}
 */
function safeStorage() {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 마지막 사람 목록 쓰기가 저장소에 남지 않았다(화면은 「저장했다」고 말하지 않는다). */
export function isPeopleUnsaved() {
  return _peopleWriteFailed;
}

/**
 * 저장소에서 배열 읽기. 파싱 실패/차단 시 in-memory 폴백 배열 반환(throw 0).
 * @returns {SavedPerson[]}
 */
function readAll() {
  if (_peopleWriteFailed) return _memoryPeople;
  const store = safeStorage();
  if (!store) {
    if (!_memoryPeople) _memoryPeople = [];
    return _memoryPeople;
  }
  try {
    const raw = store.getItem(PEOPLE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => x && typeof x === 'object') : [];
  } catch {
    // 손상된 값 → 빈 목록으로 취급(파괴적 삭제는 하지 않음).
    return [];
  }
}

/**
 * 배열 쓰기. 차단 시 in-memory 폴백에 보관(throw 0).
 * @param {SavedPerson[]} list
 */
function writeAll(list) {
  const store = safeStorage();
  if (!store) {
    _memoryPeople = list;
    _peopleWriteFailed = true;
    return;
  }
  try {
    store.setItem(PEOPLE_KEY, JSON.stringify(list));
    _peopleWriteFailed = false;
  } catch {
    // 저장 실패(quota 등) → 메모리 폴백으로 전환.
    _memoryPeople = list;
    _peopleWriteFailed = true;
  }
}

/**
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`clearPartnerHours` 선례 · 0334 mem-clear).
 *   저장소가 막힌 환경에선 저장한 사람(제3자 생일·별명·성향 태그)이 `_memoryPeople` 에만 있고
 *   `lumi:*` 일괄 삭제가 그걸 못 본다 ⇒ 여기서 비운다 · 저장소의 이 키도 같이 지운다.
 *   ⛔서버 삭제 동기(`_deleteSyncs`)는 안 건드린다 — 그건 데이터가 아니라 「지웠는지」의 결과다.
 *   잠금: `web/deleteData.test.js` DD3 · `web/deleteMemoryFallback.test.js` M2.
 */
export function clearPeople() {
  _memoryPeople = null;
  _peopleWriteFailed = false;
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(PEOPLE_KEY);
  } catch {
    /* 삭제 실패 무음 */
  }
}

/** relation 정규화: 화이트리스트 밖이면 undefined. @param {*} r @returns {string|undefined} */
function normalizeRelation(r) {
  return RELATIONS.includes(r) ? r : undefined;
}

/** 로컬 id 생성(crypto.randomUUID 우선). @returns {string} */
function makeId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `p_${crypto.randomUUID()}`;
    }
  } catch {
    /* fallthrough */
  }
  return `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * api/save.php URL. apiBase(배포 seam) 경유 — 미설정 시 이 모듈 기준 상대 해석
 * (→ /api/save.php, docroot=repo 루트 전제, 회귀 0).
 * @param {string} action create|list|delete|invite|upgrade|clear
 * @returns {URL}
 */
function endpoint(action) {
  const url = apiUrl('../api/save.php', import.meta.url);
  url.searchParams.set('action', action);
  return url;
}

/*
 * api/save.php 의 create 는 **다른 id**(같은 주인·이름·생일의 옛 행)를 돌려줄 수 있다 — 지우기에 실패한
 * 사람을 다시 저장한 경우다. 그 id 를 `serverIds`(로컬 전용)에 적어 두고 삭제 때 함께 지운다.
 */

/** 서버 delete 가 받는 id 형식(api/save.php valid_person_id). */
const SERVER_ID = /^(p_[0-9a-fA-F-]{36}|[a-f0-9]{8,32})$/;

/** 이 화면에서 지운 id — create 응답이 삭제보다 늦게 올 수 있다. */
const _deletedIds = new Set();

/*
 * One person's create and clear requests go one after another: a clear that overtakes a slow create
 * would leave the cleared birth date on the server. Delete does not wait (`_deletedIds` covers it).
 * A request still unanswered after POST_ACTION_TIMEOUT_MS stops holding the next one; if it then
 * lands late, or the page closes while a clear is waiting, pullMergeBirths clears again.
 */
const _queues = new Map();

/** Runs `send` now, or after this person's earlier request. `send` must not throw or reject. */
function inOrder(personId, send) {
  const before = _queues.get(personId);
  const run = before ? before.then(send) : send();
  const tail = run.then(() => {
    if (_queues.get(personId) === tail) _queues.delete(personId);
  });
  _queues.set(personId, tail);
}

/** POST whose answer goes to `onAnswer`. Resolves when answered, failed or waited long enough; never rejects. */
function sendInTurn(action, body, onAnswer) {
  let answer;
  try {
    answer = fetch(endpoint(action), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
      cache: 'no-cache',
    }).then(onAnswer).then(() => {}, () => {});
  } catch {
    return Promise.resolve(); /* 동기 예외도 무음 */
  }
  let timer;
  const waited = new Promise((done) => {
    timer = setTimeout(done, POST_ACTION_TIMEOUT_MS);
    timer?.unref?.();
  });
  return Promise.race([answer, waited]).then(() => clearTimeout(timer));
}

/**
 * best-effort 서버 create(fire-and-forget). 답의 id 만 챙긴다. 실패는 무음 — 로컬이 진실원이라
 * 절대 throw/reject 를 호출부로 전파하지 않는다(불변: 로컬 성공 유지).
 */
function bestEffortSync(body) {
  if (typeof fetch !== 'function') return;
  inOrder(body.id, () => (_deletedIds.has(body.id)
    ? Promise.resolve()
    : sendInTurn('create', body, async (res) => noteServerId(body, (await res.json())?.id))));
}

/**
 * best-effort 서버 clear: 지운 생일을 서버에서도 비운다. 옛 id(`serverIds`)의 행까지 보낸다.
 * 실패는 무음 — 다음 pullMergeBirths 가 서버에 남은 옛 생일을 보고 다시 보낸다.
 * @param {SavedPerson} person
 */
function syncClear(person, blocked = () => false) {
  if (typeof fetch !== 'function') return;
  const ownerId = getAnonId();
  const { nickname, relation } = person;
  inOrder(person.id, () => {
    if (blocked()) return Promise.resolve();
    // Read the ids at send time: the create waited for may have named an older row.
    const later = readAll().find((p) => p.id === person.id)?.serverIds || [];
    const ids = new Set([person.id, ...(person.serverIds || []), ...later]);
    return Promise.all([...ids].map((id) => sendClear({ ownerId, id, nickname, relation })));
  });
}

function sendClear(body) {
  if (holdPeopleDelete(body, false, 'clear')) return Promise.resolve({ ok: false });
  let ok = false;
  return sendInTurn('clear', body, res => { ok = res?.ok === true || (res?.status >= 200 && res.status < 300); })
    .then(() => ({ ok }));
}

// The hold ledger keeps identifiers only. Re-read the current person before resuming a clear.
function retryHeldClear(body) {
  const person = readAll().find(p => p.id === body.id || p.serverIds?.includes(body.id));
  if (getAnonId() !== body.ownerId || !person || hasFullBirth(person.birth)) return Promise.resolve({ ok: true });
  if (_queues.has(person.id)) return Promise.resolve({ ok: false });
  body.nickname = person.nickname;
  body.relation = person.relation;
  return sendClear(body);
}

/**
 * 늦게 온 답은 `serverIds` 만 더한다(다른 필드·지운 사람은 되살리지 않는다).
 * 이미 지운 사람이면 그 서버 행을 지운다 — 삭제가 create 보다 먼저 닿았을 수 있다.
 * 기기에 남은 다른 사람이 그 id 를 갖고 있으면 그 사람을 지울 때 함께 지워진다.
 */
function noteServerId({ ownerId, id }, serverId) {
  if (typeof serverId !== 'string' || !SERVER_ID.test(serverId)) return;
  const list = readAll().slice();
  if (_deletedIds.has(id)) {
    const held = list.some((p) => p.id === serverId || (p.serverIds || []).includes(serverId));
    if (!held) syncDelete({ ownerId, id: serverId });
    return;
  }
  if (serverId === id) return;
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0 || (list[idx].serverIds || []).includes(serverId)) return;
  list[idx] = { ...list[idx], serverIds: [...(list[idx].serverIds || []), serverId] };
  writeAll(list);
}

/**
 * ★★**삭제만은 결과를 붙잡아 둔다**(2026-08-31 · 지시 `0128` 조건 2).
 *
 * 방침이 「저장한 사람 정보는 서버에서도 **즉시 삭제**됩니다」라고 말한다. 그런데 삭제도
 * `bestEffortSync` 였다 — 성공도 실패도 안 봤다. ⇒ ★**「보냈다」이지 「지워졌다」가 아니었다.**
 * 「즉시 삭제됩니다」는 사용자가 **결과**를 기대하는 문장이므로, 결과를 본다.
 *
 * ⚠️★**요청은 안 늘린다** — `bestEffortSync` 를 **대신**하는 것이지 얹는 것이 아니다.
 * ⚠️★**로컬은 여전히 진실원이다** — 이 함수는 throw 하지 않고, 로컬 삭제를 되돌리지도 않는다.
 */
const _deleteSyncs = [];

/** 삭제 동기 한 건이 얼마나 기다리나. 사용자가 화면 앞에 있는 동작이라 짧게 잡는다. */
export const DELETE_SYNC_TIMEOUT_MS = 8000;

/**
 * 서버 삭제 한 건 — **결과를 `_deleteSyncs` 에 쌓는다**(호출부는 `flushDeleteSync` 로 걷는다).
 * ★`body` 를 결과에 그대로 담는다 — **재시도가 그 `ownerId` 를 다시 써야** 하기 때문이다.
 *   ⚠️「내 데이터 삭제」는 `clearAllLocal()` 이 `lumi:anonId` 까지 지우고, 그 뒤 `getAnonId()` 는
 *   **새 익명 id 를 발급**한다. 재시도에서 `getAnonId()` 를 다시 부르면 **다른 주인**으로 지우려 든다.
 * @param {{ownerId:string, id:string}} body
 */
function syncDelete(body) {
  if (holdPeopleDelete(body)) return;
  if (typeof fetch !== 'function') {
    _deleteSyncs.push(Promise.resolve({ ok: false, reason: 'nofetch', body }));
    return;
  }
  let ctrl = null;
  let timer = null;
  try {
    if (typeof AbortController === 'function') {
      ctrl = new AbortController();
      timer = setTimeout(() => { try { ctrl.abort(); } catch { /* 이미 끝났다 */ } }, DELETE_SYNC_TIMEOUT_MS);
      if (timer && typeof timer.unref === 'function') timer.unref();  // node 테스트가 이것 때문에 안 끝나지 않게
    }
    const p = fetch(endpoint('delete'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
      cache: 'no-cache',
      ...(ctrl ? { signal: ctrl.signal } : {}),
    }).then(
      (res) => {
        if (timer) clearTimeout(timer);
        // ★`res.ok` 가 없는 목/구현도 있다 — status 로 판정하고, 둘 다 없으면 **성공으로 안 친다**.
        const status = res && typeof res.status === 'number' ? res.status : 0;
        const ok = res && (res.ok === true || (status >= 200 && status < 300));
        return ok ? { ok: true, body } : { ok: false, reason: status ? `http${status}` : 'shape', body };
      },
      (err) => {
        if (timer) clearTimeout(timer);
        const aborted = err && (err.name === 'AbortError' || err.name === 'TimeoutError');
        return { ok: false, reason: aborted ? 'timeout' : 'network', body };
      }
    );
    _deleteSyncs.push(p);
    return p; // held move deletions retain failed ids until a later retry succeeds
  } catch {
    if (timer) clearTimeout(timer);
    _deleteSyncs.push(Promise.resolve({ ok: false, reason: 'network', body }));
  }
}

/**
 * ★쌓인 삭제 동기를 **걷는다**. 호출부가 이걸 안 부르면 예전과 똑같이 조용하다(회귀 0).
 * @returns {Promise<{total:number, failed:Array<{reason:string, body:object}>}>}
 */
export async function flushDeleteSync() {
  const pending = _deleteSyncs.splice(0);
  if (!pending.length) return { total: 0, failed: [] };
  const results = await Promise.all(pending);
  return { total: results.length, failed: results.filter((r) => !r.ok) };
}

/**
 * ★**실패한 것만 다시 보낸다** — `flushDeleteSync().failed` 를 그대로 받는다.
 *   ⚠️**기억하지 않는다** — 실패 목록은 그 화면의 메모리에만 있고 저장소에 안 남는다.
 *   ★`0122 §2` 의 결정 그대로다: **지우려고 이력을 남기면 남기지 않으려던 이유를 잃는다.**
 * @param {Array<{body:object}>} failed
 */
export async function retryDeleteSync(failed) {
  for (const f of failed || []) if (f && f.body) syncDelete(f.body);
  return flushDeleteSync();
}

/**
 * ★**말할까 말까의 판정만** — 순수 함수(DOM·`t()`·네트워크 0 · **키 이름만** 돌려준다).
 *
 * ★**꺼낸 이유**: 「실패하면 조용하지 않다」가 이 회차가 고치는 결함 그 자체인데, 그 판정이
 *   렌더 함수 안 산문으로 있으면 **테스트가 못 든다** — 실제로 못 들었다(뮤테이션 `M7` 이
 *   「아무 말도 안 함」으로 바꿔도 **아무도 안 울었다**). ⇒ 판정을 꺼내 테스트가 들게 한다.
 * ⚠️**문구를 짓지 않는다** — 이미 있는 키 이름만 고른다(조건 5 「새 문구 0」).
 * @param {{total:number, failed:Array}|null} result `flushDeleteSync()` 결과
 * @returns {{messageKey:string, actionKey:string, failed:Array}|null} 말할 것이 없으면 null
 */
export function deleteSyncNotice(result) {
  const failed = result && Array.isArray(result.failed) ? result.failed : [];
  if (!failed.length) return null;             // 성공 = 지금과 같다(조용하다)
  return { messageKey: 'error.generic', actionKey: 'common.retry', failed };
}

/**
 * 저장된 사람 목록(진실원=로컬).
 * @returns {SavedPerson[]} { id, nickname?, birth, relation? } 배열(사본)
 */
export function listPeople() {
  return readAll().slice();
}

/** The stored relation of the entry `savePerson` would merge into, else 'friend'. */
export function savedRelationOf(nickname, birth) {
  const list = readAll();
  const name = String(nickname || '');
  const hit = list.find((p) => p.birth === birth && (p.nickname || '') === name)
    || (name && list.find((p) => p.birth === birth && (p.pastNames || []).includes(name)));
  return (hit && hit.relation) || 'friend';
}

/**
 * 사람 저장(공유·사용의 부산물 append). 동일 nickname+birth 는 멱등 병합
 * (기존 id 유지, relation 만 갱신). 로컬 우선 성공 후 best-effort 서버 백업(throw 0).
 * @param {{nickname?:string, birth:string, relation?:string}} input
 * @returns {SavedPerson} 저장(또는 병합)된 항목
 */
export function savePerson(input = {}, opts = {}) {
  const nickname = input.nickname != null ? String(input.nickname) : undefined;
  const birth = input.birth != null ? String(input.birth) : '';
  const relation = normalizeRelation(input.relation);

  const list = readAll();
  // 중복 판별: nickname+birth 동일(둘 다 정확히 일치). undefined nickname 은 '' 로 비교.
  const key = `${nickname || ''} ${birth}`;
  let idx = list.findIndex((p) => `${p.nickname || ''} ${p.birth}` === key);
  // 이름을 바꾼 사람이 옛 이름의 결과에서 다시 저장되면 같은 사람이다(지금 이름 유지).
  let renamed = false;
  if (idx < 0 && birth && nickname) {
    idx = list.findIndex((p) => p.birth === birth && (p.pastNames || []).includes(nickname));
    renamed = idx >= 0;
  }

  let saved;
  if (idx >= 0) {
    // 멱등 병합: 기존 id 유지, relation 갱신(새 값이 있을 때만).
    saved = { ...list[idx], nickname: renamed ? list[idx].nickname : nickname, birth };
    if (relation !== undefined) saved.relation = relation;
    list[idx] = saved;
  } else {
    saved = { id: makeId(), nickname, birth };
    if (relation !== undefined) saved.relation = relation;
    list.push(saved);
  }
  writeAll(list);

  // ★R6c: `opts.local === true` = 서버 백업 없이 로컬에만(Replay 「이 멤버 저장」 — 이름만인 제3자 항목은 서버로 안 보낸다). 기본 = 그대로.
  if (opts.local === true) return saved;
  // The server keeps no name-only people (save.php answers 400 invalid_birth), so do not send one.
  if (!hasFullBirth(saved.birth)) return saved;

  // best-effort 서버 백업(owner=anonId). 실패해도 로컬 성공 불변.
  bestEffortSync({
    ownerId: getAnonId(),
    id: saved.id,
    nickname: saved.nickname,
    birth: saved.birth,
    relation: saved.relation,
  });

  return saved;
}

/**
 * 저장한 사람 수정(id·tags·birthHour 유지). savePerson 은 이름+생일로 병합하므로 수정에는 쓰지 않는다.
 * 다른 사람의 이름+생일과 같아지면 아무것도 바꾸지 않는다(병합 금지).
 * 옛 이름(pastNames)은 지난 모임을 계속 찾는 용도, 옛 생일(droppedBirths)은 pullMergeBirths 가
 * 서버의 옛 값을 되살리지 않게 하는 용도 — 둘 다 로컬 전용.
 * @param {string} id
 * @param {{nickname?:string, birth?:string, relation?:string}} patch 생략한 값은 그대로 둔다.
 * @returns {{person:SavedPerson}|{error:'missing'|'duplicate'}}
 */
export function updatePerson(id, patch = {}) {
  const list = readAll().slice();
  const idx = list.findIndex((p) => p && p.id === id);
  if (idx < 0) return { error: 'missing' };

  const current = list[idx];
  const oldName = current.nickname || '';
  const oldBirth = current.birth || '';
  const nickname = patch.nickname != null ? String(patch.nickname) : oldName;
  const birth = patch.birth != null ? String(patch.birth) : oldBirth;
  const relation = normalizeRelation(patch.relation);

  const changedKey = nickname !== oldName || birth !== oldBirth;
  // 이름은 그대로 두고 생일만 비우는 것은 병합이 아니다 — 동명이인도 생일을 지울 수 있어야 한다(서버 삭제까지).
  const clearingOnly = nickname === oldName && birth === '';
  if (changedKey && !clearingOnly && list.some((p) => p && p.id !== id && (p.nickname || '') === nickname && (p.birth || '') === birth)) {
    return { error: 'duplicate' };
  }

  const next = { ...current, nickname, birth };
  if (relation !== undefined) next.relation = relation;
  if (nickname !== oldName) {
    const past = [...new Set([...(current.pastNames || []), oldName])].filter((n) => n && n !== nickname);
    if (past.length > 0) next.pastNames = past;
    else delete next.pastNames;
  }
  if (birth !== oldBirth) {
    const dropped = [...new Set([...(current.droppedBirths || []), oldBirth])].filter((b) => hasFullBirth(b) && b !== birth);
    if (dropped.length > 0) next.droppedBirths = dropped;
    else delete next.droppedBirths;
  }
  list[idx] = next;
  writeAll(list);

  // create 는 완전한 생일만 받는다(invalid_birth) — 같은 id 로 upsert. 완전한 생일을 비우거나 줄이면 clear.
  if (hasFullBirth(birth)) bestEffortSync({ ownerId: getAnonId(), id, nickname, birth, relation: next.relation });
  else if (hasFullBirth(oldBirth)) syncClear(next);
  return { person: { ...next } };
}

/**
 * 지난 모임에서 이 사람을 찾을 이름들. 옛 이름을 지금 다른 저장한 사람이 쓰면 그 사람 것으로 본다.
 * @param {SavedPerson} person
 * @param {SavedPerson[]} [people]
 * @returns {string[]}
 */
export function historyNames(person, people = listPeople()) {
  const taken = new Set(people.filter((p) => p && p.id !== person.id).map((p) => p.nickname));
  return [person.nickname, ...(person.pastNames || []).filter((n) => !taken.has(n))].filter(Boolean);
}

/** 태그 배열 정규화: 화이트리스트 교집합·중복 제거(입력 순서 보존). @param {*} tags @returns {string[]} */
function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const out = [];
  for (const tRaw of tags) {
    const tag = String(tRaw);
    if (PERSON_TAGS.includes(tag) && !seen.has(tag)) {
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}

/**
 * ★ 로컬 전용 필드 갱신(W4-2 L1 태그 · L4 생시). savePerson 과 달리 **bestEffortSync 를
 * 절대 부르지 않는다** — tags(제3자 주관 평가)·birthHour(생시)는 서버·공유·GA4 미유입(프라이버시).
 * 로컬 진실원(localStorage lumi:people)에만 병합한다. id 미존재 시 null(무변경).
 *
 * @param {string} id 저장 id
 * @param {{tags?:string[], birthHour?:(number|null)}} patch 로컬 전용 패치
 *   - tags: 화이트리스트(PERSON_TAGS) 교집합만 저장. 빈 배열이면 태그 제거.
 *   - birthHour: 0..23 이면 저장, null 이면 제거(3주 폴백).
 * @returns {SavedPerson|null} 갱신된 항목(사본) 또는 null
 */
export function setPersonLocalFields(id, patch = {}) {
  const list = readAll();
  const idx = list.findIndex((p) => p && p.id === id);
  if (idx < 0) return null;

  const next = { ...list[idx] };
  if ('tags' in patch) {
    const tags = normalizeTags(patch.tags);
    if (tags.length > 0) next.tags = tags;
    else delete next.tags;
  }
  if ('birthHour' in patch) {
    const h = patch.birthHour;
    if (typeof h === 'number' && Number.isInteger(h) && h >= 0 && h <= 23) next.birthHour = h;
    else delete next.birthHour;
  }
  list[idx] = next;
  writeAll(list); // ★ 로컬만 — bestEffortSync 미호출(생시·태그 서버 미전송)
  return { ...next };
}

/**
 * 단일 사람 조회(진실원=로컬). 없으면 null.
 * @param {string} id 저장 id
 * @returns {SavedPerson|null}
 */
export function getPerson(id) {
  const found = readAll().find((p) => p && p.id === id);
  return found ? { ...found } : null;
}

/**
 * 사람 삭제(로컬 진실원). best-effort 서버 delete(throw 0).
 * @param {string} id 저장 id
 * @returns {boolean} 로컬에서 삭제되었으면 true
 */
export function deletePerson(id) {
  const list = readAll();
  const next = list.filter((p) => p.id !== id);
  const removed = next.length !== list.length;
  if (removed) writeAll(next);

  /* 서버에도 삭제(존재 여부와 무관). ★`bestEffortSync` 대신 `syncDelete` — **요청 수는 같고**
     결과만 붙잡는다. 호출부가 `flushDeleteSync()` 를 안 부르면 예전과 똑같이 조용하다(회귀 0). */
  const serverIds = list.find((p) => p.id === id)?.serverIds || [];
  _deletedIds.add(id);
  const ownerId = getAnonId();
  for (const sid of new Set([id, ...serverIds])) syncDelete({ ownerId, id: sid });

  return removed;
}

/* ── W4-3 완성 초대 딥링크(소유자↔당사자 다기기) ─────────────────────────────
 * bestEffortSync 와 달리 응답을 소비한다(토큰·병합 결과 필요). 그러나 계약은 동일 —
 * 실패(네트워크·파싱)는 throw 하지 않고 { error } 로 반환(호출부가 graceful 처리).
 * ★ 프라이버시: 초대 페이로드는 ownerId·personId(·token) 만 — 태그·닉네임·birth 미전송. */

/** 응답을 소비하는 POST의 fetch·본문 읽기 제한시간. 시험에서는 가짜 시계로 진행한다. */
export const POST_ACTION_TIMEOUT_MS = 18000;

/**
 * 응답을 소비하는 POST(throw 0). 성공/HTTP에러 body 를 그대로 반환, 네트워크/파싱 실패는 { error }.
 * @param {string} action invite|upgrade|list
 * @param {object} body
 * @returns {Promise<object>} 파싱된 JSON 또는 { error }
 */
async function postAction(action, body) {
  if (typeof fetch !== 'function') return { error: 'network' };
  let timer;
  try {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('network'));
        if (controller) controller.abort();
      }, POST_ACTION_TIMEOUT_MS);
    });
    const response = (async () => {
      const res = await fetch(endpoint(action), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(body),
        cache: 'no-cache',
        ...(controller ? { signal: controller.signal } : {}),
      });
      try {
        const data = await res.json();
        return data && typeof data === 'object' ? data : { error: 'bad_response' };
      } catch {
        return { error: 'bad_response' };
      }
    })();
    return await Promise.race([response, timeout]);
  } catch {
    return { error: 'network' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * ① 완성 초대 토큰 발급(소유자). 자기 소유 person 에 단발성 토큰을 받아 완성 링크를 만든다.
 * ★ 요청 = { ownerId(=본인 anonId), personId } 만 — 태그·닉네임·birth 미전송(§7.7 프라이버시).
 * @param {string} personId 완성 대상 SavedPerson id
 * @returns {Promise<{token:string}|{error:string, message?:string}>}
 */
export function requestInviteToken(personId) {
  // 새로 초대하면 예전에 지운 생일도 다시 받는다.
  const list = readAll().slice();
  const idx = list.findIndex((p) => p && p.id === personId && p.droppedBirths);
  if (idx >= 0) {
    const { droppedBirths, ...rest } = list[idx];
    list[idx] = rest;
    writeAll(list);
  }
  return postAction('invite', { ownerId: getAnonId(), personId });
}

/**
 * ② 초대받은 당사자(비-owner)가 자기 생일을 입력해 SavedPerson birth 를 업그레이드.
 * ★ 인증은 token 일치(서버 upgrade·personId 는 서버 PK). 응답에 제3자 PII 에코 없음({ok:true} 만).
 * ★ 프라이버시(HIGH 수정): ownerId 를 보내지 않는다 — 초대 링크에서 ownerId 제거(수신자의
 *   action=list 로스터 열람 벡터 차단). personId(PK)+token 만으로 서버가 단일 행 특정·인증.
 * @param {{personId:string, token:string, birth:string}} opts
 * @returns {Promise<{ok:true}|{error:string, message?:string}>}
 */
export function upgradePersonBirth({ personId, token, birth } = {}) {
  return postAction('upgrade', { personId, token, birth });
}

/** 지운 생일이 서버에 남아 있으면(오프라인 실패·늦게 닿은 create·옛 id 의 행) 한 번 더 비운다. */
function clearAgain(local, serverById, blocked) {
  const dropped = local.droppedBirths || [];
  if (!hasFullBirth(local.birth)
    && [local.id, ...(local.serverIds || [])].some((id) => dropped.includes(serverById.get(id)?.birth))) {
    syncClear(local, blocked);
  }
}

/** A phone that made a move code shares its owner number with the new phone. Unreadable storage counts as one. */
function madeMoveCode() {
  try {
    return !!safeStorage()?.getItem('lumi:moveCodes');
  } catch {
    return true;
  }
}

/** Sends a waiting clear again. Clears only: nothing on this phone changes. A moved phone sends nothing by itself. */
async function retryBirthClears() {
  if (madeMoveCode()) return;
  if (!readAll().some((p) => p?.droppedBirths?.length && !hasFullBirth(p.birth))) return;
  const data = await postAction('list', { ownerId: getAnonId() });
  // Asked again here and at send time: the records can move while a reply or an earlier request is out.
  if (madeMoveCode() || !data || data.error || !Array.isArray(data.people)) return;
  const serverById = new Map(data.people.map((s) => [s?.id, s]));
  for (const local of readAll()) if (local?.id) clearAgain(local, serverById, madeMoveCode);
}

/**
 * Retries waiting birth clears now (app start) and whenever the connection returns.
 * @param {EventTarget} target
 */
export function installBirthClearRetry(target) {
  retryBirthClears();
  target.addEventListener('online', retryBirthClears);
}

/**
 * ③ 소유자 pull-merge — 서버(save.php list)의 birth 가 로컬보다 완전하면(로컬 L1/L2 → 서버 full)
 * 로컬 savedPeople 의 **birth 만** 갱신한다. 태그·birthHour·relation·nickname 등 로컬 필드는 보존
 * (초대 완성으로 birth 가 채워졌을 때 대시보드 축을 해금하는 용도). best-effort·throw 0.
 * ★ 서버 nickname/relation 을 끌어오지 않는다 — birth 해상도 상승만(로컬 우선 원칙).
 * @returns {Promise<number>} 병합된 사람 수(0=변경 없음)
 */
export async function pullMergeBirths() {
  const data = await postAction('list', { ownerId: getAnonId() });
  if (!data || data.error || !Array.isArray(data.people)) return 0;

  const serverById = new Map();
  for (const s of data.people) {
    if (s && s.id) serverById.set(s.id, s);
  }

  const list = readAll();
  let merged = 0;
  let changed = false;
  for (let i = 0; i < list.length; i++) {
    const local = list[i];
    if (!local || !local.id) continue;
    clearAgain(local, serverById);
    const server = serverById.get(local.id);
    if (!server) continue;
    // birth 해상도 상승만: 로컬 부분(L1/L2) → 서버 완전 생일. birth 외 필드는 로컬 보존.
    // 수정 화면에서 지운 생일은 서버에 남아 있어도 되살리지 않는다.
    if (hasFullBirth(server.birth) && !hasFullBirth(local.birth) && !(local.droppedBirths || []).includes(server.birth)) {
      list[i] = { ...local, birth: String(server.birth) };
      merged++;
      changed = true;
    }
  }
  if (changed) writeAll(list);
  return merged;
}
