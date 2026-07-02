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

/** localStorage 사람 목록 키. */
const PEOPLE_KEY = 'lumi:people';

/** relation 화이트리스트(서버 enum 과 동일 — 그 외는 저장 시 undefined 로 정규화). */
const RELATIONS = ['friend', 'partner', 'work', 'group'];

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
 * @param {string} action create|list|delete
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
