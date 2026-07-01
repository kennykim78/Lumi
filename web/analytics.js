/**
 * LUMI — Analytics (GA4 gtag 래퍼)
 *
 * lumi-plan-v2 §8 KPI. 웹=GA4, 네이티브 전환 시 Firebase Analytics 로 동일 이벤트명 재사용.
 * 공유율(card_share_tap/share_complete)·저장률(person_save)이 최우선 신호.
 *
 * 측정 ID는 index.html gtag 스니펫의 플레이스홀더(G-PLACEHOLDER). 실 ID 주입은 배선 단계(D-3).
 * session_start 만 부팅 시 1회 발화 — 나머지는 상수 정의 + 발화 헬퍼(seam, 호출은 B3~B5).
 */

/** §8 이벤트명 상수(오타·드리프트 방지 단일 출처). */
export const EVENTS = Object.freeze({
  SESSION_START: 'session_start',
  SITUATION_SELECT: 'situation_select', // (situation)
  BOARD_GENERATE: 'board_generate', // (memberCount)
  CARD_SHARE_TAP: 'card_share_tap', // (kind, surface) ★ 공유율
  SHARE_COMPLETE: 'share_complete', // (kind, surface) ★ 공유율
  PERSON_SAVE: 'person_save', // (relation) ★ 저장률
  ROOM_JOIN: 'room_join', // (via: 'app' | 'web')
  FORTUNE_REVEAL: 'fortune_reveal',
  DROP_OFF: 'drop_off',
});

/** gtag 존재 여부(스니펫 미적재/CI 환경에서 안전). */
function gtag() {
  if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
    return window.gtag;
  }
  return null;
}

/** 범용 발화 헬퍼. params 는 GA4 커스텀 파라미터. */
export function track(eventName, params = {}) {
  const g = gtag();
  if (!g) return; // 스니펫 미적재 → 무음(검증/오프라인 안전)
  g('event', eventName, params);
}

let _sessionStarted = false;

/** 부팅 시 1회만 발화(중복 가드). */
export function trackSessionStart(params = {}) {
  if (_sessionStarted) return;
  _sessionStarted = true;
  track(EVENTS.SESSION_START, params);
}

/* ── §8 이벤트별 발화 헬퍼(시그니처만 — 호출 배선은 B3~B5) ──────── */

export function trackSituationSelect(situation) {
  track(EVENTS.SITUATION_SELECT, { situation });
}

export function trackBoardGenerate(memberCount) {
  track(EVENTS.BOARD_GENERATE, { member_count: memberCount });
}

export function trackCardShareTap(kind, surface) {
  track(EVENTS.CARD_SHARE_TAP, { kind, surface });
}

export function trackShareComplete(kind, surface) {
  track(EVENTS.SHARE_COMPLETE, { kind, surface });
}

export function trackPersonSave(relation) {
  track(EVENTS.PERSON_SAVE, { relation });
}

export function trackRoomJoin(via) {
  track(EVENTS.ROOM_JOIN, { via });
}

export function trackFortuneReveal() {
  track(EVENTS.FORTUNE_REVEAL);
}

export function trackDropOff(screen) {
  track(EVENTS.DROP_OFF, { screen });
}
