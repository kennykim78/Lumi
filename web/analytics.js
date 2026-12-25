/**
 * LUMI — Analytics (GA4 gtag 래퍼)
 *
 * lumi-plan-v2 §8 KPI. 웹=GA4, 네이티브 전환 시 Firebase Analytics 로 동일 이벤트명 재사용.
 * 공유율(card_share_tap/share_complete)·저장률(person_save)이 최우선 신호.
 *
 * 측정 ID는 코드에 박지 않는다(하드코딩 0) — index.html/join.html 이 window.LUMI_CONFIG.gaId
 * (배포 config, apiBase 와 동일 seam)를 읽어 gtag 를 동적 적재한다. 미설정(로컬/프리뷰)이면
 * 스니펫 미적재 → 아래 track() 이 무음(회귀 0).
 * session_start 는 부팅 시 1회 — 나머지는 상수 정의 + 발화 헬퍼(호출은 각 흐름에서 배선).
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
  REPORT_PURCHASE: 'report_purchase', // (step, pair_key…) ★ 유료 리포트 퍼널
  DROP_OFF: 'drop_off',
  PARTY_TO_SAVE: 'party_to_save', // (relation) ★ 북극성 퍼널: 파티 → 사람 저장 (T6)
  SAVE_TO_RETURN: 'save_to_return', // (days_away) ★ 리텐션: 저장 보유자 익일+ 재방문 (T6)
  HISTORY_VIEW: 'history_view', // 지난 모임 상세 조회 (T6)
  CURIOUS_OPEN: 'curious_open', // (origin: 'today'|'people'|'direct') P7 일방향 관계 카드 진입
  CURIOUS_RESULT: 'curious_result', // P7 일방향 결과 도달(마운트당 1회)
  /* (depth: 25|50|75|100, pair_key) W5-4 완독률.
   * ★★`0202`(2026-09-07) 전후가 **다른 모집단**이다 — 전 = 결제한 사람(KR 은 리포트가 아예 안 열렸다) ·
   *   후 = **누구나**. 같은 이름이지만 분모가 바뀌었으니 **한 시계열로 그리지 마라**
   *   (완독률이 떨어져 보이면 이탈이 아니라 문이 열린 것일 수 있다). `lumi-analytics-dictionary.md` §경계선. */
  REPORT_SCROLL_DEPTH: 'report_scroll_depth',
  SECTION_EXPAND: 'section_expand', // (group, pair_key) W5-4 리포트 그룹 펼침
  PEOPLE_VIEW: 'people_view', // W5-4 사람(관계 대시보드) 목록 진입율
  // Today chat: counts only, never an answer, card or step.
  TODAY_TALK_START: 'today_talk_start',
  TODAY_TALK_FINISH: 'today_talk_finish',
  TODAY_TALK_SEE_NOW: 'today_talk_see_now',
  TODAY_TALK_SKIP: 'today_talk_skip', // skipped one question, the tool, or hand picking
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
  // The code per couple stays in the app (report archive, report.php); GA never gets it.
  const { pair_key: _pairKey, ...sent } = params;
  g('event', eventName, sent);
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

/**
 * ★ 저장률 신호(불변 #5: 사람 저장은 결과의 부산물). 정의만 — 실배선은 B6(저장 UI).
 * relation 값은 sql/schema.sql saved_people.relation enum 과 일치해야 한다:
 *   'friend' | 'partner' | 'work' | 'group'.
 * 이 시점 미발화는 의도된 것(호출부 없음). B6 저장 제안 흐름에서만 호출한다.
 */
export function trackPersonSave(relation, situation = '') {
  // W5-4 카테고리 귀속: 어느 상황(카테고리) 결과에서 저장했는지(situation 부재면 미부착).
  //   PII 금지 — relation(enum)·situation(구조값)만.
  const params = { relation };
  if (situation) params.situation = situation;
  track(EVENTS.PERSON_SAVE, params);
}

/**
 * ★ 유료 리포트 퍼널(B5). intent→initiated→completed 전환율 추적.
 * step: 'intent' | 'initiated' | 'completed' | 'failed'.
 * params 예: { pair_key } — 결정론 페어 키(정렬페어). 결제 골격은 B5, PG 배선은 백엔드.
 */
export function trackReportPurchase(step, params = {}) {
  track(EVENTS.REPORT_PURCHASE, { step, ...params });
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

/* ── T6 북극성 퍼널·리텐션 계측 ─────────────────────────────────── */

/**
 * ★ 북극성 퍼널: 파티(보드) 결과에서 사람 저장이 발생. person_save 와 별개로
 * "파티 유래 저장" 만 집계해 파티→관계 축적 전환율을 본다.
 * @param {string} relation saved_people.relation enum('friend'|'partner'|'work'|'group')
 */
export function trackPartyToSave(relation) {
  track(EVENTS.PARTY_TO_SAVE, { relation });
}

/**
 * ★ 리텐션: 저장 보유자가 마지막 방문 다음날 이후 재방문(부팅 시 1회).
 * @param {number} daysAway 마지막 방문일로부터 경과일(정수)
 */
export function trackSaveToReturn(daysAway) {
  track(EVENTS.SAVE_TO_RETURN, { days_away: daysAway });
}

/** 지난 모임 상세(유효 스냅샷) 조회 1회. */
export function trackHistoryView() {
  track(EVENTS.HISTORY_VIEW);
}

/**
 * ★ P7 일방향 관계 카드(그 사람, 궁금해) 진입 1회. 상대는 알 수 없는 조회(서버 흔적 0).
 * @param {'today'|'people'|'direct'} origin 진입 출처(심심 오늘·저장된 사람·직접)
 */
export function trackCuriousOpen(origin) {
  track(EVENTS.CURIOUS_OPEN, { origin });
}

/** ★ P7 일방향 결과 도달(화면 마운트당 1회 · 중복 가드는 호출부). */
export function trackCuriousResult() {
  track(EVENTS.CURIOUS_RESULT);
}

/* ── W5-4 유료 리포트 참여 계측(완독률·펼침) ─────────────────────── */

/**
 * ★ 리포트 완독률(스크롤 임계 25/50/75/100% 각 1회). PII 금지 — depth(정수)·pair_key(해시)만.
 * @param {25|50|75|100} depth 도달 스크롤 비율
 * @param {{pair_key?:string}} [params] 결정론 페어 해시(원시 생년 금지)
 */
export function trackReportScrollDepth(depth, params = {}) {
  track(EVENTS.REPORT_SCROLL_DEPTH, { depth, ...params });
}

/**
 * ★ 리포트 섹션 그룹(<details>) 펼침 1회(그룹별). PII 금지 — group(구조 키)·pair_key(해시)만.
 * @param {string} group 섹션 그룹 키(overview·strengths·phases·advice·forecast)
 * @param {{pair_key?:string}} [params]
 */
export function trackSectionExpand(group, params = {}) {
  track(EVENTS.SECTION_EXPAND, { group, ...params });
}

/** ★ 사람(관계 대시보드) 목록 진입 1회 — people 방문율(§7.5 대시보드 채택률). */
export function trackPeopleView() {
  track(EVENTS.PEOPLE_VIEW);
}

/**
 * saved_count 를 GA4 사용자 속성 버킷 문자열로(카디널리티 억제).
 * 버킷: 0 / 1 / 2-3 / 4-7 / 8-15 / 16+. 북극성 KPI 의 유일 계측 지점.
 * @param {number} n 저장 인원 수
 * @returns {string}
 */
export function bucketSavedCount(n) {
  const c = Number.isFinite(n) ? n : 0;
  if (c <= 0) return '0';
  if (c === 1) return '1';
  if (c <= 3) return '2-3';
  if (c <= 7) return '4-7';
  if (c <= 15) return '8-15';
  return '16+';
}

/**
 * GA4 사용자 속성 `saved_count`(버킷) 설정 — 세션 시작 시 1회.
 * 스니펫 미적재(로컬/프리뷰)면 무음. 이후 이벤트·세션에 속성이 부착된다.
 * @param {number} count 저장 인원 수
 */
export function setSavedCountProperty(count) {
  const g = gtag();
  if (!g) return;
  g('set', 'user_properties', { saved_count: bucketSavedCount(count) });
}
