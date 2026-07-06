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

/**
 * localStorage 안전 접근(identity.safeStorage 와 동일 규약). 사생활 모드/차단 시 null.
 * @returns {Storage|null}
 */
function safeStorage() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const probe = '__lumi_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    return localStorage;
  } catch {
    return null;
  }
}

/**
 * 저장소에서 배열 읽기. 파싱 실패/차단 시 in-memory 폴백 배열 반환(throw 0).
 * @returns {SavedPerson[]}
 */
function readAll() {
  const store = safeStorage();
  if (!store) {
    if (!_memoryPeople) _memoryPeople = [];
    return _memoryPeople;
  }
  try {
    const raw = store.getItem(PEOPLE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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
    return;
  }
  try {
    store.setItem(PEOPLE_KEY, JSON.stringify(list));
  } catch {
    // 저장 실패(quota 등) → 메모리 폴백으로 전환.
    _memoryPeople = list;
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
 * @param {string} action create|list|delete|invite|upgrade
 * @returns {URL}
 */
function endpoint(action) {
  const url = apiUrl('../api/save.php', import.meta.url);
  url.searchParams.set('action', action);
  return url;
}

/**
 * best-effort 서버 동기(fire-and-forget). 성공/실패 모두 무음 — 로컬이 진실원이라
 * 절대 throw/reject 를 호출부로 전파하지 않는다(불변: 로컬 성공 유지).
 * @param {string} action create|delete
 * @param {object} body
 */
function bestEffortSync(action, body) {
  if (typeof fetch !== 'function') return;
  try {
    const p = fetch(endpoint(action), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
      cache: 'no-cache',
    });
    // 반환 Promise 를 삼킨다(unhandledRejection 방지).
    if (p && typeof p.then === 'function') p.then(() => {}, () => {});
  } catch {
    /* 동기 예외도 무음 */
  }
}

/**
 * 저장된 사람 목록(진실원=로컬).
 * @returns {SavedPerson[]} { id, nickname?, birth, relation? } 배열(사본)
 */
export function listPeople() {
  return readAll().slice();
}

/**
 * 사람 저장(공유·사용의 부산물 append). 동일 nickname+birth 는 멱등 병합
 * (기존 id 유지, relation 만 갱신). 로컬 우선 성공 후 best-effort 서버 백업(throw 0).
 * @param {{nickname?:string, birth:string, relation?:string}} input
 * @returns {SavedPerson} 저장(또는 병합)된 항목
 */
export function savePerson(input = {}) {
  const nickname = input.nickname != null ? String(input.nickname) : undefined;
  const birth = input.birth != null ? String(input.birth) : '';
  const relation = normalizeRelation(input.relation);

  const list = readAll();
  // 중복 판별: nickname+birth 동일(둘 다 정확히 일치). undefined nickname 은 '' 로 비교.
  const key = `${nickname || ''} ${birth}`;
  const idx = list.findIndex((p) => `${p.nickname || ''} ${p.birth}` === key);

  let saved;
  if (idx >= 0) {
    // 멱등 병합: 기존 id 유지, relation 갱신(새 값이 있을 때만).
    saved = { ...list[idx], nickname, birth };
    if (relation !== undefined) saved.relation = relation;
    list[idx] = saved;
  } else {
    saved = { id: makeId(), nickname, birth };
    if (relation !== undefined) saved.relation = relation;
    list.push(saved);
  }
  writeAll(list);

  // best-effort 서버 백업(owner=anonId). 실패해도 로컬 성공 불변.
  bestEffortSync('create', {
    ownerId: getAnonId(),
    id: saved.id,
    nickname: saved.nickname,
    birth: saved.birth,
    relation: saved.relation,
  });

  return saved;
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

  // 서버에도 삭제 시도(존재 여부와 무관하게 best-effort).
  bestEffortSync('delete', { ownerId: getAnonId(), id });

  return removed;
}

/* ── W4-3 완성 초대 딥링크(소유자↔당사자 다기기) ─────────────────────────────
 * bestEffortSync 와 달리 응답을 소비한다(토큰·병합 결과 필요). 그러나 계약은 동일 —
 * 실패(네트워크·파싱)는 throw 하지 않고 { error } 로 반환(호출부가 graceful 처리).
 * ★ 프라이버시: 초대 페이로드는 ownerId·personId(·token) 만 — 태그·닉네임·birth 미전송. */

/**
 * 응답을 소비하는 POST(throw 0). 성공/HTTP에러 body 를 그대로 반환, 네트워크/파싱 실패는 { error }.
 * @param {string} action invite|upgrade|list
 * @param {object} body
 * @returns {Promise<object>} 파싱된 JSON 또는 { error }
 */
async function postAction(action, body) {
  if (typeof fetch !== 'function') return { error: 'network' };
  let res;
  try {
    res = await fetch(endpoint(action), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(body),
      cache: 'no-cache',
    });
  } catch {
    return { error: 'network' };
  }
  try {
    const data = await res.json();
    return data && typeof data === 'object' ? data : { error: 'bad_response' };
  } catch {
    return { error: 'bad_response' };
  }
}

/**
 * ① 완성 초대 토큰 발급(소유자). 자기 소유 person 에 단발성 토큰을 받아 완성 링크를 만든다.
 * ★ 요청 = { ownerId(=본인 anonId), personId } 만 — 태그·닉네임·birth 미전송(§7.7 프라이버시).
 * @param {string} personId 완성 대상 SavedPerson id
 * @returns {Promise<{token:string}|{error:string, message?:string}>}
 */
export function requestInviteToken(personId) {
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
    const server = serverById.get(local.id);
    if (!server) continue;
    // birth 해상도 상승만: 로컬 부분(L1/L2) → 서버 완전 생일. birth 외 필드는 로컬 보존.
    if (hasFullBirth(server.birth) && !hasFullBirth(local.birth)) {
      list[i] = { ...local, birth: String(server.birth) };
      merged++;
      changed = true;
    }
  }
  if (changed) writeAll(list);
  return merged;
}
