/**
 * LUMI — 지난 모임 히스토리 (빌드리스 ESM · T4)
 *
 * 보드 리빌 시 방 스냅샷을 localStorage(`lumi:history`)에 누적한다. 방은 TTL 로 곧 소멸하므로
 * 히스토리는 순수 로컬(서버 호출 없음). ★ 프라이버시(공유카드와 동일 원칙): 스냅샷엔
 * **닉네임 + 점수만** 저장 — 생년월일·원시 멤버 id 저장 금지. villain(매운맛) 카드 미저장.
 * 최대 20건 FIFO(오래된 것 삭제), roomId 로 dedupe(같은 방 재오픈은 갱신).
 *
 * "오늘 다시 보면": 저장된 스냅샷 topPair 중 **양쪽 모두 저장된 사람(생일 보유)** 인 경우에 한해
 * generatePairwise(ctx=오늘)로 오늘 점수를 재계산 → 그날 점수와 비교해 델타 라인(content delta)을 고른다.
 * 한쪽이라도 저장 안 된 페어는 재계산 불가(생일 없음) → 스냅샷 표시만(의도).
 *
 * 순수 web 모듈: localStorage 사용은 web/ 레이어라 허용(엔진 아님). 엔진(score/relationship)은 import 만.
 * @module web/history
 */
import { toBand } from '../engine/score.js';

const KEY = 'lumi:history';
const MAX = 20;
/** ★FX-D(0431 §3 ⓔ) 「이 판을 남겨 두기」 상한 — 남겨 둔 기록은 MAX 밀림에서 빠지고 따로 20 개까지(합 ≤ 40). */
const KEPT_MAX = 20;
/** 델타 판정 임계(오늘-그날 점수 차). */
const DELTA_THRESHOLD = 5;

/** localStorage 차단(사생활 모드) 시 프로세스 수명 폴백. */
let _memory = null;
/** 마지막 쓰기가 저장소에 남지 않았다 — 메모리 목록이 최신이다. */
let _writeFailed = false;

/**
 * localStorage 안전 접근(savedPeople/identity 규약). 차단 시 null → in-memory 폴백.
 * @returns {Storage|null}
 */
function safeStorage() {
  try {
    // 쓰기 탐침 없음 — 가득 차도 저장한 기록은 읽혀야 한다.
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** 전체 히스토리 배열 읽기(최신순). 파싱 실패/차단 → []. @returns {object[]} */
function readAll() {
  if (_writeFailed) return _memory;
  const store = safeStorage();
  if (!store) return Array.isArray(_memory) ? _memory : [];
  try {
    const raw = store.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => x && typeof x === 'object') : [];
  } catch {
    return [];
  }
}

/** 전체 히스토리 쓰기(차단/quota → in-memory 폴백, throw 0). @param {object[]} list */
function writeAll(list) {
  const store = safeStorage();
  if (!store) {
    _memory = list;
    return false;
  }
  try {
    store.setItem(KEY, JSON.stringify(list));
    _writeFailed = false;
    return true;
  } catch {
    _memory = list;
    _writeFailed = true;
    return false;
  }
}

/**
 * 방+보드 → 프라이버시 스냅샷 빌드(닉네임·점수만, 생일·id 없음).
 * topPairs 는 board.pairScores(id 키) 를 닉네임으로 매핑해 점수 내림차순 top 3.
 * villain 등 카드는 저장하지 않음(pairScores 기반이라 애초에 미포함).
 * @param {object} room Room({id, members:[{id,nickname,birth}]})
 * @param {object} board ChemistryBoard({pairScores:{'aId-bId':score}})
 * @param {{date:string, closeFriends?:boolean, anonymousLabel?:string}} opts
 * @returns {{roomId:string, date:string, memberNicknames:string[], topPairs:{a:string,b:string,score:number,band:string}[], closeFriends:boolean}}
 */
export function buildSnapshot(room, board, opts = {}) {
  const anonLabel = opts.anonymousLabel || '';
  const members = Array.isArray(room && room.members) ? room.members : [];
  // 닉네임 없는 멤버 표시명 폴백(boardView 규약과 동일: id 정렬 순번). 저장은 표시명만(id 미저장).
  const anonIds = members.filter((m) => m && !m.nickname).map((m) => m.id).sort();
  const single = anonIds.length <= 1;
  const nameOf = (id) => {
    const m = members.find((x) => x && x.id === id);
    if (!m) return anonLabel;
    if (m.nickname) return m.nickname;
    return single ? anonLabel : `${anonLabel} ${anonIds.indexOf(id) + 1}`;
  };

  const memberNicknames = members.map((m) => nameOf(m && m.id));

  const ps = (board && board.pairScores && typeof board.pairScores === 'object') ? board.pairScores : {};
  const topPairs = Object.keys(ps)
    .map((k) => {
      const parts = k.split('-');
      if (parts.length !== 2) return null; // 예기치 못한 키 형식 방어
      const score = Number(ps[k]);
      if (!Number.isFinite(score)) return null;
      return { a: nameOf(parts[0]), b: nameOf(parts[1]), score, band: toBand(score) };
    })
    .filter(Boolean)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3);

  const snap = {
    roomId: room && room.id,
    date: opts.date,
    memberNicknames,
    topPairs,
    closeFriends: opts.closeFriends === true,
  };
  /* ★R6c(플래그 boardReplay · 기본 꺼짐) — 호출부가 `replay: true` 를 줄 때만 다음날 Replay 카드의 재료 둘을 더한다:
   *   열린 시각(`openedAt` · 호출부가 준 ms) · 집계 근거(`agg` = {traitKey, n, total, majority} 뿐 — 수 · 원소 키 · 참/거짓, 이름 · 생일 · id 0 · FX-G: 다시 그릴 때 14d · 제목 갈래를 엔진 값 그대로 쓰려면 둘이 필요하다).
   *   꺼짐이면 위 다섯 키 그대로(바이트 동일 · web/boardReplay.test.js R3). */
  if (opts.replay === true) {
    if (Number.isFinite(opts.openedAt)) snap.openedAt = opts.openedAt;
    const agg = board && board.aggregate;
    if (agg && agg.shown === true && typeof agg.traitKey === 'string' && Number.isInteger(agg.n)) {
      snap.agg = { traitKey: agg.traitKey, n: agg.n };
      if (Number.isInteger(agg.total)) snap.agg.total = agg.total;
      if (typeof agg.majority === 'boolean') snap.agg.majority = agg.majority;   // 참/거짓이 아니면 키를 안 둔다 → 읽는 쪽이 「모르면 B」
    }
  }
  return snap;
}

/**
 * 스냅샷 저장(roomId dedupe + 최신 앞 + FIFO 20). roomId 없으면 무시.
 * @param {object} snapshot buildSnapshot 결과
 */
export function saveHistory(snapshot) {
  if (!snapshot || !snapshot.roomId) return;
  const prev = readAll().find((h) => h && h.roomId === snapshot.roomId);
  const list = readAll().filter((h) => h && h.roomId !== snapshot.roomId);
  // R6c: 같은 방을 다시 열어도 「지금은 괜찮아요」 표지는 산다(꺼짐 = prev 에 이 키가 없어 무동작).
  if (prev && prev.replayDismissed === true && snapshot.replayDismissed !== true) snapshot = { ...snapshot, replayDismissed: true };
  // R6d: 같은 방을 다시 열어도 봉인(「오늘은 여기까지」)은 산다(꺼짐 = prev 에 이 키가 없어 무동작).
  if (prev && prev.seal && !snapshot.seal) snapshot = { ...snapshot, seal: prev.seal };
  // FX-D: 같은 방을 다시 열어도 「남겨 두기」 표지는 산다(남기지 않은 기록은 prev 에 이 키가 없어 무동작).
  if (prev && prev.kept === true && snapshot.kept !== true) snapshot = { ...snapshot, kept: true };
  // The meetup keeps the day it was first held: reopening the board after midnight must not move it.
  if (prev && prev.date) snapshot = { ...snapshot, date: prev.date };
  list.unshift(snapshot);
  writeAll(trimHistory(list));
}

/**
 * FIFO 밀림 — 남겨 두지 않은 기록은 최신 20 개까지(오래된 것부터 밀림) · 남겨 둔 기록은 그 풀과 따로 최신 20 개까지(합 ≤ 40). 순서(최신순)는 그대로.
 * @param {object[]} list 최신순
 * @returns {object[]}
 */
function trimHistory(list) {
  let open = 0;
  let kept = 0;
  return list.filter((h) => {
    if (h && h.kept === true) { kept += 1; return kept <= KEPT_MAX; }
    open += 1;
    return open <= MAX;
  });
}

/**
 * ★FX-D(0431 §3 ⓔ) 「이 판을 남겨 두기」 — 그 방 `lumi:history` 기록에 `kept:true` 하나(새 키 0 · 이름 외 새 필드 0 · 내 데이터 삭제가 기록째 지운다).
 *   남겨 둔 기록은 20 개 밀림에서 빠지고, 남겨 둔 것끼리는 20 개까지. 이미 남긴 방 = `kept`(멱등) · 가득 = `full`(쓰기 0) · 기록 없음 = `none`(쓰기 0).
 * @param {string} roomId
 * @returns {'kept'|'full'|'none'|'failed'} `failed` = the device did not store it (nothing is marked kept)
 */
export function keepHistory(roomId) {
  const list = readAll();
  const i = list.findIndex((h) => h && h.roomId === roomId);
  if (i < 0) return 'none';
  if (list[i].kept === true) return 'kept';
  if (list.filter((h) => h && h.kept === true).length >= KEPT_MAX) return 'full';
  const next = list.slice();
  next[i] = { ...list[i], kept: true };
  if (writeAll(next)) return 'kept';
  _memory = list;
  return 'failed';
}

/**
 * 「남겨 두기」 버튼의 열기 전 상태 — 이미 남김 = `kept` · 남기지 않았고 남길 자리가 없음 = `full` · 그 밖 = `open`.
 * @param {string} roomId
 * @returns {'kept'|'full'|'open'}
 */
export function keepState(roomId) {
  const list = readAll();
  const h = list.find((x) => x && x.roomId === roomId);
  if (h && h.kept === true) return 'kept';
  return list.filter((x) => x && x.kept === true).length >= KEPT_MAX ? 'full' : 'open';
}

/**
 * ★「내 데이터 삭제」(`clearAllLocal`)에서 부른다 — **인메모리 폴백까지** 지운다(`clearReports` 선례 · 0334 mem-clear).
 *   저장소가 막힌 환경에선 지난 모임(함께한 사람 별명·페어 점수)이 `_memory` 에만 있고
 *   `lumi:*` 일괄 삭제가 그걸 못 본다 ⇒ 여기서 비운다 · 저장소의 이 키도 같이 지운다.
 *   잠금: `web/deleteData.test.js` DD3 · `web/deleteMemoryFallback.test.js` M2.
 */
export function clearHistory() {
  _memory = null;
  _writeFailed = false;
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(KEY);
  } catch {
    /* 삭제 실패 무음 */
  }
}

/**
 * ★R6c — 「지금은 괜찮아요」 · 「이 멤버 저장」 뒤 그 방의 Replay 카드를 다시 안 세운다. 같은 `lumi:history` 기록 안의 표지 하나(새 키 0 ·
 *   내 데이터 삭제가 기록째 지운다). 방 id 없음 · 기록 없음 = 무동작.
 * @param {string} roomId
 */
export function markReplayDismissed(roomId) {
  const list = readAll();
  const i = list.findIndex((h) => h && h.roomId === roomId);
  if (i < 0) return;
  list[i] = { ...list[i], replayDismissed: true };
  writeAll(list);
}

/**
 * ★R6d(플래그 boardSeal) — 「오늘은 여기까지」: 그 방 기록에 봉인 표지 `{n, at}` 하나(안 연 카드 수 · 누른 시각 ms)를 단다.
 *   **판 전체 대상** — 이름 · 카드 id · 멤버 지목 0. 같은 `lumi:history` 기록 안(새 키 0 · 서버 0 · 내 데이터 삭제가 기록째 지운다).
 *   방 id 없음 · 기록 없음 · n 이 정수 아님 · at 이 유한수 아님 = 무동작.
 * @param {string} roomId
 * @param {{n: number, at: number}} seal
 */
export function markSealed(roomId, seal) {
  if (!seal || !Number.isInteger(seal.n) || !Number.isFinite(seal.at)) return;
  const list = readAll();
  const i = list.findIndex((h) => h && h.roomId === roomId);
  if (i < 0) return;
  list[i] = { ...list[i], seal: { n: seal.n, at: seal.at } };
  writeAll(list);
}

/** ★R6d — 봉인한 뒤 마지막 카드를 열었다 = 봉인을 거둔다. 기록 없음 = 무동작. */
export function unseal(roomId) {
  const list = readAll();
  const i = list.findIndex((h) => h && h.roomId === roomId);
  if (i < 0 || !list[i].seal) return;
  const { seal: _gone, ...rest } = list[i];
  list[i] = rest;
  writeAll(list);
}

/**
 * ★R6d — 「다음 모임 개봉」: 다른 방의 모임이 **봉인 시각보다 늦게** 열렸으면 그 봉인에 `releasedAt` 을 단다(이미 연 것은 다시 안 센다).
 *   ⚠️기기 시계 의존 — `nowMs` 는 **호출부가 준 값**이다(이 함수는 시계를 읽지 않는다 · 시험은 가짜 시계). 같은 방 · 같은 시각 · 더 이른 시각 = 안 열림.
 *   화면에 무엇을 그리는지는 컴프(22h)에 글자가 없어 정하지 않았다 — 상태 표지만 만든다.
 * @param {string} currentRoomId 지금 열린 모임의 방 id
 * @param {number} nowMs 지금(기기 시계 ms · 주입)
 * @returns {number} 이번에 연 봉인 수
 */
export function releaseSeals(currentRoomId, nowMs) {
  if (!Number.isFinite(nowMs)) return 0;
  const list = readAll();
  let n = 0;
  const next = list.map((h) => {
    if (!h || h.roomId === currentRoomId || !h.seal || h.seal.releasedAt != null || !(nowMs > h.seal.at)) return h;
    n += 1;
    return { ...h, seal: { ...h.seal, releasedAt: nowMs } };
  });
  if (n > 0) writeAll(next);
  return n;
}

/** 최신순 히스토리 목록. @returns {object[]} */
export function listHistory() {
  return readAll();
}

/** 단일 방 스냅샷. @param {string} roomId @returns {object|null} */
export function getHistory(roomId) {
  return readAll().find((h) => h && h.roomId === roomId) || null;
}

/**
 * 델타 셀 판정: 오늘 점수 vs 그날 점수. 리듬 서사(사람 부정 아님).
 * @param {number} snapshotScore 그날 점수
 * @param {number} todayScore 오늘 점수
 * @param {string} todayBand 오늘 밴드(good/mid/caution)
 * @returns {'rising'|'falling'|'steadyHigh'|'steadyLow'}
 */
export function deltaCell(snapshotScore, todayScore, todayBand) {
  const d = Number(todayScore) - Number(snapshotScore);
  if (d > DELTA_THRESHOLD) return 'rising';
  if (d < -DELTA_THRESHOLD) return 'falling';
  return todayBand === 'good' ? 'steadyHigh' : 'steadyLow';
}

/**
 * delta 팩에서 결정론적으로 한 줄 선택(같은 seed → 같은 줄).
 * @param {object|null} pack delta.json({rising,falling,steadyHigh,steadyLow})
 * @param {string} cell deltaCell 결과
 * @param {number} seed hashSeed 값(비음수 정수)
 * @returns {string} 라인('' 폴백)
 */
export function pickDeltaLine(pack, cell, seed) {
  const arr = pack && Array.isArray(pack[cell]) ? pack[cell] : [];
  if (arr.length === 0) return '';
  const i = ((Number(seed) % arr.length) + arr.length) % arr.length;
  return arr[i];
}
