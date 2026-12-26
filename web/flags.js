/**
 * LUMI — 기능 플래그 seam (web glue · 빌드리스 ESM) ★ O1
 *
 * country-scoped 런타임 기능 스위치의 단일 진입점. 화면 코드는 `country==='VN'`
 * 같은 직접 분기 대신 **전부 flag() 경유**한다(오케스트레이터 O1 원칙).
 *
 * 진실원 = locale/{country}/config.json 의 `features` 블록. boot 시 loadFlags(country)
 * 로 1회 로드·캐시. 네트워크/파싱 실패 시 **하드코딩 기본값(안전측)** 으로 폴백 →
 * 회귀 0(예: premiumEnabled 기본 true = 결제 퍼널을 절대 숨기지 않는 방향).
 *
 * 로드 규약은 settingsStore.getMinAge 와 동일: import.meta.url 기준 정적 fetch,
 * country('KR'/'VN') → kr/vn 폴더. (api/config.php 신설 금지 — 정적 config.json 재사용.)
 *
 * ── 클라이언트 상수 금지 목록(여기로 오면 안 되는 값 = 각자 SSOT 보유) ──────────
 *  · 리포트 가격(REPORT_PRICE_KRW/currency) → **api/report.php** 서버 authoritative.
 *  · 폴링 주기(nextPollMs/POLL_INTERVAL_MS)   → **poller**(room 폴러) 담당.
 *  · country별 기능 on/off(features)          → **locale/{country}/config.json → 이 모듈**.
 * 위 3종은 서로 중복 정의하지 않는다(SSOT 1개씩).
 *
 * web glue: 설정과 기기별 override. v2Art bootstrap도 이미 로드되는 이 모듈에 두어 꺼짐의 추가 요청을 막는다.
 * @module web/flags
 */

/** country(ISO-2) → locale config 폴더(소문자). getCountry() 는 'KR'/'VN' 반환. */
const COUNTRY_DIR = { KR: 'kr', VN: 'vn' };

/**
 * 하드코딩 안전 기본값(폴백). config 로드 전·실패 시 이 값이 쓰인다.
 * ⚠️ 이건 UI 카피가 아니라 설정값이므로 하드코딩 0 원칙(불변 #2) 위반이 아니다.
 *  - premiumEnabled: 결제/리포트 퍼널 노출. **안전측 기본 true**(실패해도 KR 회귀 0).
 *  - spicyDefault  : 매운맛 기본 노출 여부(기본 off = 안전).
 *  - lunarCalendar : 「나」 생일 칸에서 **처음 골라져 있는 칸**이 음력인가(판정 `0360` §9 Q-1 · 기본 off = 양력).
 *                    ⚠️보이느냐가 아니다 — 음력 칸은 **그 나라 음력 표가 있을 때만** 선다(`web/lunarCalendar.js calendarChoice`).
 *                    표 없는 나라(VN · 지금)는 이 값이 true 여도 칸 없음 · 양력(효과 0 · `lunarCalendar.test.js` C7 잠금).
 *  - installPrompt : PWA 설치 유도 허용(기본 허용).
 */
const DEFAULT_FLAGS = Object.freeze({
  premiumEnabled: true,
  spicyDefault: false,
  lunarCalendar: false,
  installPrompt: true,
  /* ★2026-09-02(지시 0148 조건 4) — 「왜 이렇게 나왔나요」 접기 노출.
   * 코드 기본은 **true**(회귀 0 · 유닛 43곳이 이 함수를 직접 부른다). **끄는 것은 국가 설정**이다
   * (`locale/kr`·`locale/vn` = false) — `premiumEnabled` 와 정확히 같은 형태.
   * ⚠️끄는 이유는 「값이 없어서」다: 실측(_workspace/0148/slot-*.txt) — why 풀 160셀 중 슬롯을 쓰는
   * 셀이 **5개(3.1%)** 뿐이고, 근거 소스 10 중 **8은 어떤 시드에서도 값을 못 보여 준다.**
   * 코드·콘텐츠·테스트는 남긴다(되돌리기 = 이 키를 true 로). */
  discoveryWhyEnabled: true,
  /* ★2026-09-03(지시 `0170` 조건 2-5) — **결과 버전 각주**(`report.version.stamp` =
   *   「생성 버전 · engine 1.0.0 · report pack 9」) 노출.
   *   ⚠️★그 문구는 **디버그 게이트가 없었다** — `ReportView` 최하단 평범한 각주라 `meta` 만 있으면
   *   **항상** 떴다. 지금 안 보이는 유일한 이유가 `premiumEnabled:false` 라서,
   *   ★**과금을 켜는 날 이 개발 문자열이 같이 켜진다**(`0167` §C-79 실측).
   *   ⇒ **기본 false.** 보려면 `?test=stamp`(브라우저 1대 · 로케일 config 무접촉 — 위 규약 그대로).
   *   ⛔문자열은 안 지운다(발주) — **가리는 조건을 붙이는 것**이지 없애는 게 아니다. */
  debugVersionStamp: false,
  /* ★2026-10-12(판정 `0352 §10-5 D4-3`) — v2 공유 버튼(오늘 ④ 끝 · 궁합 ⓒ 끝 · 판 RC24-L 16a/16b).
   *   **기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(0354 F · K-018 ①) · vn = false.
   *   시험은 `lumi:flagOverrides` 로 브라우저 1대에서만 켠다(⛔`?test=` 별칭 없음 — URL 로 못 켠다). */
  v2Share: false,
  /* 12/15 ㊽ 2번 — 「내일 다시 보기」 달력 파일(.ics) 버튼(오늘 면 끝 · web/v2Calendar.js). 코드 기본 false · vn 설정 false.
   *   kr 설정은 12/15 10:4x Kenny 답으로 켰다(VN 은 베트남어 문장이 초안이라 끔). 꺼지면 DOM 0. */
  v2Calendar: false,
  v2DatePaging: false,
  v2MeetCalendar: false,
  /* 12/15 design_1215(Kenny 답 · 총괄 12/15 09:0x) — 홈 아래 네 칸을 네 분류(오늘의 운 · 회사와 학교 · 한 사람 궁합 · 모임 궁합)로
   *   바꾸고 회사 입구를 「오늘의 서랍 열기」로 그린다. 코드 기본 false · kr/vn 설정 false. 꺼지면 앞 판 글자 그대로. */
  v2Category4: false,
  // First visit = one age question, then home (no birth form). Off = the birth form as before.
  ageOneTap: false,
  v2EntryScreens: false,
  v2TodayTalk: false,
  /* P3: card collection and 7-day look back, records kept on the device (web/keepStore.js). */
  v2Keep: false,
  /* P3: send the same question to a friend (the link carries only from=friend). */
  v2SameQuestion: false,
  /* P5: star joining and face-down cards to pick from on the group board. */
  v2GroupParts: false,
  // Additions on top of the today talk (approved mock 2026-12-24 p2-today-extras), Korean only.
  v2TodayExtras: false,
  // F1/F2 stay dark in every locale; only the solo Korean friend face can mount.
  v2FriendTalk: false,
  // G1/G2: memory-only group chat; every country stays off until G3.
  v2GroupTalk: false,
  // P1/P2: pair conversation remains dark until a later locale rollout.
  v2GroupPair: false,
  // Group play (yeona lane B), ko only. v2Play is the whole feature; the other three open parts of it.
  v2Play: false,
  v2PlayRomance: false,
  v2PlayClose: false,
  v2PlayInvite: false,
  v2Art: false,
  /* ★2026-10-20(판정 `0364 §3 DD` · `0362 §9-4` D-a~h · K-022 Q1 ③) — v2 궁합 **문**: `#/couple`(쿼리 무관) → `#/v2/couple`
   *   갈음 이동 · 홈 카드 bond/date · v1 링크 둘(그 사람 「나와의 케미 보기」 · 사람 상세)이 v2 로 간다.
   *   **기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(`locale/kr/config.json:17` · 10-27 `db5658e` 부터) · vn = false (켠 이력: 문 웨이브 끝 push · K-022 Q1 ③).
   *   VN 은 켜지 않는다(v2 걸음 팩이 한국어뿐 · 0362 §9-2). 꺼진 판 = v1 그대로(되돌리기 = 이 값). */
  v2CoupleDoor: false,
  // Compatibility start without the shared die and cards. Off everywhere until the screen is approved.
  v2CoupleStart: false,
  // Presentation, exam and lover chats (Korean only). Off = the current screens.
  v2PresentTalk: false,
  v2ExamTalk: false,
  v2LoverTalk: false,
  v2SeasonTool: false,
  v2Yut: false,
  // The five P1 today tools in a daily turn with the die (Korean only). Off = the current tool choice.
  v2P1Tools: false,
  // The sixth tool, the old almanac, in that turn (needs v2P1Tools). Separate so the five can go on without it.
  v2Almanac: false,
  v2Sound: false,
  // Background music (web/music.js) and its settings row. Off until the pair is picked and its files are in the repo.
  v2Music: false,
  // Push messages in the Android app (web/push.js). Off until the server, its key and a real phone are checked.
  v2Push: false,
  // Moving the records to a new phone with a code (web/moveData.js). Off until the server file and the policy are in.
  v2Move: false,
  // Decision and focus chats (Korean only). They stop before a result screen. Off = the current screens.
  v2DecideTalk: false,
  v2FocusTalk: false,
  // Class, group work, school friend, collaboration and work person chats (Korean only), same as above.
  v2ClassTalk: false,
  v2ProjectTalk: false,
  v2SchoolmateTalk: false,
  v2CollabTalk: false,
  v2CoworkerTalk: false,
  /* ★2026-11-13(판정 `0428 §5` R5 · 장 09 §2-g) — v2 오늘 면 **다시 열기**(회수 · 주간 · 30일 · 판 RC33-W 23a~23c).
   *   **코드 기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(2026-11-21 Kenny 「고지 없이 켜기」 · ○△× 는 기기 안 저장 · legal.json 손 안 댐) · vn = false(vi 값 `[VI-TODO]` 번역 전) — 되돌리기 = kr 의 이 키를 false.
   *   꺼지면 DOM 0 · journal 쓰기 0. 닿는 길 = v2 오늘 면뿐(옛 ritual 갈래 · 회사 3b · 생일 폼 0). */
  v2Revisit: false,
  /* ★2026-11-14(12-M · 판정 `0429` §4 행 3 · 설계 `_workspace/0413/R3v2-design.md` §5) — v2 두 사람 방 **카드 같이 열기**(판 RC34-X 24a~24g).
   *   **코드 기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(2026-11-23 총괄 01:2x 로컬 커밋 · ⚠️**push·배포는 12-S 서버 배포(K4) 뒤에만** — 서버에 picked 칸이 없으면 pick 이 42S22) · vn = 키 없음 — 되돌리기 = kr 의 이 키 삭제.
   *   브라우저 1대 덮어쓰기 = `lumi:flagOverrides`(`?test=` 별칭 0).
   *   가리는 것 = pick 요청 · 대기 폴러 · picked 키 읽기 · 걸음 ② 화면 둘. 꺼짐 = 두 사람 방 · 파티 방 요청 본문 · 화면 바이트 동일. */
  v2PairReveal: false,
  /* 2026-12-14 첫 소개 3장(시안 design_1213b (a)) — 생일 입력 앞에 한 번만. 코드 기본 false · kr = true · vn = 키 없음(vi 문장 번역 전). */
  introCards: false,
  /* ★2026-11-14(R4-14a · 판정 `0429` §4 행 8 · `0415` §2-1 · 판 live `14a`) — **옛 파티 보드**(`#/party → #/board`)의 3막 · 프로그레스 · Secret Queue · 게이트.
   *   **코드 기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(가지 `g-open-board2` 커밋 `6d22322` · 넷 묶음) · vn = 키 없음 — 되돌리기 = kr 의 이 키 삭제.
   *   브라우저 1대 덮어쓰기 = `lumi:flagOverrides`(시험 기준선 고정에도 쓴다).
   *   꺼짐 = 보드 화면 · 요청 본문 바이트 동일(호출부가 labels 에 `queue` 키를 안 넣는다). `#/v2/*` 표면에는 안 붙는다. */
  boardQueue: false,
  /* ★2026-11-14(R6b · 판정 `0430` §4-3 행 6 · `0411` §4 행 5 · 판 반입본 22f=14d · 22g=14j) — **옛 파티 보드**의 Event 카드(이번 모임 구성) + Event 3종(진행 이벤트).
   *   **코드 기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(가지 `g-open-board2` 커밋 `6d22322` · 넷 묶음) · vn = 키 없음 — 되돌리기 = kr 의 이 키 삭제.
   *   브라우저 1대 덮어쓰기 = `lumi:flagOverrides`(시험 기준선 고정에도 쓴다).
   *   꺼짐 = 보드 화면 · 요청 본문 바이트 동일(호출부가 labels 에 `event` 키를 안 넣는다). 매운맛 게이트 적용 0(0415 N5 · 22g 주석). */
  boardEvent: false,
  /* ★2026-11-14(R6c · 판정 `0430` §4-3 행 7 · `0411` §4 행 6 · 판 반입본 22d=14e · 22i=14i · 진입 = `0421` §3 항 5 ⓑ) — **옛 파티 보드** 다음날 홈 Replay 카드 + 히스토리 목록(사람 탭 머리 「지난 모임 ›」).
   *   **코드 기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(가지 `g-open-board2` 커밋 `6d22322` · 넷 묶음) · vn = 키 없음 — 되돌리기 = kr 의 이 키 삭제.
   *   브라우저 1대 덮어쓰기 = `lumi:flagOverrides`(시험 기준선 고정에도 쓴다).
   *   꺼짐 = 보드 화면 · 요청 본문 · 스냅샷 바이트 동일(호출부가 `replay` · `replayRow` · `historyEntry` 키를 **아예 안 넣고** 목록 라우트는 열리지 않는다). */
  boardReplay: false,
  /* ★2026-11-14(R6d · 판정 `0430` §4-3 행 8 · `0411` §4 행 7 · 판 반입본 22h=14f) — **옛 파티 보드** 봉인 카드(「카드 하나는 안 열었어요」 · 「오늘은 여기까지」).
   *   **코드 기본 false**(설정 미로드 폴백) · 국가 설정 kr = true(가지 `g-open-board2` 커밋 `6d22322` · 넷 묶음) · vn = 키 없음 — 되돌리기 = kr 의 이 키 삭제. 큐(`boardQueue`)가 서 있는 판에서만 의미가 있다(안 연 카드 = 큐 개념).
   *   브라우저 1대 덮어쓰기 = `lumi:flagOverrides`(시험 기준선 고정에도 쓴다).
   *   꺼짐 = 보드 화면 · 요청 본문 · 스냅샷 바이트 동일(호출부가 `seal` 키를 **아예 안 넣고** 개봉 호출도 안 한다). 호스트 기기 로컬(`lumi:history`)만 · 서버 0. */
  boardSeal: false,
});

/**
 * ★테스트 전용 오버라이드 저장 키(브라우저 1대에만 사는 값).
 * 서버·저장소·GA4 어디에도 안 나간다. `?test=` 쿼리로만 켜고 끈다.
 */
const OVERRIDE_KEY = 'lumi:flagOverrides';

/**
 * `?test=` 별칭 → 플래그 이름. **별칭만 받는다**(임의 플래그를 URL 로 못 켜게).
 * 지금 여는 것은 하나뿐이다 — 테스트 기간의 유료 리포트 **화면 도달**.
 */
const TEST_ALIASES = Object.freeze({ premium: 'premiumEnabled', stamp: 'debugVersionStamp' });

/** 세션 오버라이드 캐시(localStorage 미가용 시에도 이 판은 산다). */
let _overrides = null;

/** localStorage 에서 오버라이드를 1회 읽어 캐시. 실패는 무음(빈 오버라이드). */
function overrides() {
  if (_overrides) return _overrides;
  _overrides = {};
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(OVERRIDE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object') {
      for (const k of Object.keys(DEFAULT_FLAGS)) {
        if (typeof parsed[k] === 'boolean') _overrides[k] = parsed[k];
      }
    }
  } catch {
    /* private mode·quota·손상된 값 → 오버라이드 없음(안전측) */
  }
  return _overrides;
}

/**
 * ★★**테스트 전용 스위치**(지시 0148 조건 2) — Kenny 가 **자기 브라우저에서** 켠다.
 *
 *   켜기 : `…/public/index.html?test=premium`  (한 번만 열면 이 브라우저에 남는다)
 *   끄기 : `…/public/index.html?test=off`
 *
 * ⚠️★**`locale/kr/config.json` 은 손대지 않는다** — 그 파일은 **배포되고**, 켠 채로 오픈되면
 *   결제 퍼널이 실사용자에게 산다(GA4 과금 계열 발화 12곳 · `0139` 실측). 그래서 **켜는 자리와
 *   나가는 자리를 갈랐다**: 켜는 것은 브라우저 1대, 나가는 것은 게이트가 문다
 *   (`qa-gate` 의 `open1 flags` — 로케일 config 가 `premiumEnabled:true` 면 FAIL).
 *
 * @param {string} [search] `location.search`(없으면 아무것도 안 한다)
 * @returns {Record<string,boolean>} 적용된 오버라이드(빈 객체 = 없음)
 */
export function applyFlagOverrides(search = '') {
  const s = String(search || '');
  if (!s) return { ...overrides() };
  let value = '';
  try {
    value = new URLSearchParams(s.startsWith('?') ? s.slice(1) : s).get('test') || '';
  } catch {
    return { ...overrides() };
  }
  if (!value) return { ...overrides() };
  const next = { ...overrides() };
  if (value === 'off') {
    for (const k of Object.keys(next)) delete next[k];
  } else {
    for (const token of value.split(',')) {
      const name = TEST_ALIASES[token.trim()];
      if (name) next[name] = true;
    }
  }
  _overrides = next;
  try {
    if (typeof localStorage !== 'undefined') {
      if (Object.keys(next).length) localStorage.setItem(OVERRIDE_KEY, JSON.stringify(next));
      else localStorage.removeItem(OVERRIDE_KEY);
    }
  } catch {
    /* 저장 실패해도 이 판은 켜진 채로 동작(다음 판엔 원래대로) */
  }
  return { ...next };
}

/**
 * ★설정 fetch 시간 제한(ms) — 판정 `0401 §5` Q1-205 · OPEN-1 §109 (205) · **감독 판정 값 · 측정 뒤 바꿀 수 있음**.
 *   사유: boot 가 `await loadFlags` 뒤에 그리므로 응답이 늦은 동안 본문이 빈다(실측 지연 4 초 판 `early.body = ""`).
 *   넘기면 fetch 를 끊고 **지금 실패 폴백과 같은 길**(DEFAULT_FLAGS)로 간다 — 그 판은 v2 문 둘이 꺼진다(v1 궁합 · 판정서가 받은 부작용).
 *   ⛔로케일 config 값을 코드 기본값으로 베끼지 않는다(사본이 썩는다 · 판정 같은 자리).
 */
export const FLAGS_FETCH_TIMEOUT_MS = 3000;

/** 현재 유효 플래그(로드 전엔 기본값 사본). */
let _flags = { ...DEFAULT_FLAGS };
/** loadFlags 완료 여부(테스트·디버그용). */
let _loaded = false;

/**
 * config.features 를 안전 기본값 위에 병합(boolean 필드만 · 알 수 없는 키 무시).
 * config 미제공/형식 오류 시 순수 기본값. 순수 함수(fetch 없음) — 테스트 재사용.
 * @param {object|null} cfg locale config.json 파싱 결과
 * @returns {{premiumEnabled:boolean, spicyDefault:boolean, lunarCalendar:boolean, installPrompt:boolean}}
 */
export function parseFeatures(cfg) {
  const out = { ...DEFAULT_FLAGS };
  const f = cfg && cfg.features;
  if (f && typeof f === 'object') {
    for (const k of Object.keys(DEFAULT_FLAGS)) {
      if (typeof f[k] === 'boolean') out[k] = f[k];
    }
  }
  return out;
}

/** 나라 폴더 → 진행 중/끝난 config 읽기 약속((205b) 한 약속 · `_resetFlags` 가 비운다). */
const _configReads = new Map();

/** config 1회 읽기(시간 제한 · 본문 포함 · throw 0). @param {string} dir @returns {Promise<object|null>} */
function fetchConfigOnce(dir) {
  return new Promise((resolve) => {
    let done = false;
    let timer = null;
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const finish = (v) => {
      if (done) return; // 먼저 끝난 쪽(성공 · 실패 · 시간 초과)이 이긴다 — 늦게 온 것은 판을 안 뒤집는다
      done = true;
      if (timer !== null) clearTimeout(timer);
      resolve(v);
    };
    timer = setTimeout(() => {
      if (ctrl) ctrl.abort();
      finish(null);
    }, FLAGS_FETCH_TIMEOUT_MS);
    // node 시험의 영영 보류 가짜 fetch 가 프로세스를 제한 시각까지 붙잡지 않게(브라우저 타이머 = 숫자 · unref 없음 = 무동작).
    if (timer && typeof timer.unref === 'function') timer.unref();
    (async () => {
      const url = new URL(`../locale/${dir}/config.json`, import.meta.url);
      const res = await fetch(url, ctrl ? { cache: 'no-cache', signal: ctrl.signal } : { cache: 'no-cache' });
      if (!res.ok) return null;
      return await res.json(); // ★본문 읽기도 위 타이머 안(타이머는 finish 에서만 치운다 · N8 자리)
    })().then(finish, () => finish(null));
  });
}

/**
 * ★(205b) 나라별 config 읽기 **한 약속**(판정 `0402 §3-2` ①) — `locale/<dir>/config.json` 을 읽는 손은 이것 하나다.
 *   `loadFlags`(boot) · `getMinAge`(web/settingsStore.js — 온보딩 · 설정 · 손님 문) 가 둘 다 이 약속을 쓴다 → **부팅당 요청 1**.
 *   (전: 첫 방문에 `runOnboarding` 이 같은 파일을 시간 제한 없이 한 번 더 읽었고, 동시 두 `loadFlags` 는 늦은 시간 초과가 앞선 성공을 덮었다.)
 *   시간 제한 = FLAGS_FETCH_TIMEOUT_MS · **본문 `res.json()` 까지 그 안**.
 *   결과 = 파싱된 config 객체 · 실패/시간 초과/폴더 미매핑/fetch 없음 = null(던지지 않는다 · 폴백은 부르는 쪽 각자 몫).
 *   실패도 약속에 남는다 — 다시 읽지 않는다(부팅당 1). 순환 import 0: 이 모듈은 아무것도 import 하지 않는다.
 * @param {string} country ISO-2('KR' | 'VN')
 * @returns {Promise<object|null>}
 */
export function readCountryConfig(country) {
  const dir = COUNTRY_DIR[country];
  if (!dir || typeof fetch !== 'function') return Promise.resolve(null);
  let p = _configReads.get(dir);
  if (!p) {
    p = fetchConfigOnce(dir);
    _configReads.set(dir, p);
  }
  return p;
}

/**
 * boot 시 1회 호출 — locale/{country}/config.json 의 features 로드·캐시(읽기 = readCountryConfig 한 약속).
 * 실패(폴더 미매핑·fetch 없음·!ok·파싱 오류·FLAGS_FETCH_TIMEOUT_MS 초과)는 전부 안전 기본값 폴백(throw 0).
 * @param {string} country ISO-2('KR' | 'VN')
 * @returns {Promise<object>} 유효 플래그(캐시된 값)
 */
export async function loadFlags(country) {
  const cfg = await readCountryConfig(country);
  _flags = cfg ? parseFeatures(cfg) : { ...DEFAULT_FLAGS };
  _loaded = true;
  return _flags;
}

/**
 * 기능 플래그 동기 조회(loadFlags 이후). 로드 전이면 안전 기본값을 반환하므로
 * 어떤 시점에 불려도 회귀 없이 안전측으로 동작한다.
 * @param {string} name 'premiumEnabled' | 'spicyDefault' | 'lunarCalendar' | 'installPrompt'
 * @returns {boolean}
 */
export function flag(name) {
  // ★테스트 오버라이드가 이긴다(브라우저 1대 · `?test=` 로만 들어온다).
  const ov = overrides();
  if (Object.prototype.hasOwnProperty.call(ov, name)) return ov[name];
  if (Object.prototype.hasOwnProperty.call(_flags, name)) return _flags[name];
  if (Object.prototype.hasOwnProperty.call(DEFAULT_FLAGS, name)) return DEFAULT_FLAGS[name];
  return false;
}

/** 테스트 전용 — 캐시를 기본값으로 되돌린다(로드 상태·오버라이드 초기화). */
export function _resetFlags() {
  _flags = { ...DEFAULT_FLAGS };
  _loaded = false;
  _overrides = null;
  _configReads.clear(); // (205b) config 한 약속도 비운다 — fetch 스텁을 갈아 끼우는 시험끼리 안 새게
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(OVERRIDE_KEY);
  } catch {
    /* 미가용 → 캐시만 비운다 */
  }
}

/**
 * 테스트 전용 — `loadFlags` 없이 국가 설정값을 캐시에 앉힌다(fetch 미사용).
 * 이게 없으면 「설정은 false 인데 오버라이드가 이긴다」를 **잴 방법이 없다**(파일 fetch 가 테스트에서 죽는다).
 * @param {object} features locale config 의 features 블록
 * @returns {object} 적용된 플래그
 */
export function _setFlagsForTest(features) {
  _flags = parseFeatures({ features });
  _loaded = true;
  return { ..._flags };
}

/** 테스트/디버그 — loadFlags 완료 여부. @returns {boolean} */
export function isFlagsLoaded() {
  return _loaded;
}

// v2Art bootstrap lives in this already-loaded module: off adds no module/CSS/image request.
export const V2_ART_ANIMALS = Object.freeze(["rat","ox","tiger","rabbit","dragon","snake","horse","sheep","monkey","chicken","dog","pig"]);
export function v2ArtStyle() {
  if (!flag('v2Art') || !globalThis.document?.head) return;
  if (document.querySelector('link[data-v2-art]')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.setAttribute('data-v2-art', '');
  css.href = new URL('../public/assets/v2-art.css?v=20261216b', import.meta.url).href;
  document.head.appendChild(css);
}
export function v2ArtUrl(name) {
  if (!flag('v2Art')) return '';
  if (!['card-b.svg','stamp-b.webp','zodiac-cat.svg', ...V2_ART_ANIMALS.map(a=>'zodiac-'+a+'.svg')].includes(name)) throw new TypeError('v2Art asset');
  return new URL('../public/assets/v2-art/'+name+'?v=20261216a', import.meta.url).href;
}
export function v2ArtImage(name, size, cls = '') {
  if (!flag('v2Art')) return null;
  v2ArtStyle();
  const img = document.createElement('img'); img.className = 'v2-art-image '+cls;
  img.setAttribute('src',v2ArtUrl(name)); img.setAttribute('alt',''); img.setAttribute('aria-hidden','true');
  img.setAttribute('width',String(size)); img.setAttribute('height',String(size));
  return img;
}
const artBusy = new WeakSet();
export function v2ArtRun(control, target, kind, done = () => {}, options = {}) {
  if (!flag('v2Art')) { done(); return Promise.resolve(); }
  if (artBusy.has(control)) return Promise.resolve();
  artBusy.add(control);
  // 흐림 연출은 장식이다 — 막 나타난 화면의 누름(「다음」·「하나 열기」)을 삼키지 않는다. 잠금은 결과를 기다리는 동작만.
  const lock = kind !== 'fade' && kind !== 'fadeOut';
  const disabled = control.disabled;
  const busy = lock ? control.getAttribute('aria-busy') : null;
  const block = event => { event.preventDefault(); event.stopImmediatePropagation(); };
  if (lock) {
    control.addEventListener('click', block, true);
    control.disabled = true; control.setAttribute('aria-busy','true');
  }
  let timer;
  const load = Promise.race([import('./v2Art.js'), new Promise(resolve => { timer = setTimeout(() => resolve(null), 2000); })]);
  return load.then(mod => { clearTimeout(timer); return mod?.playArt(target,kind,options); }).catch(() => {}).then(() => {
    clearTimeout(timer);
    if (lock) {
      control.removeEventListener('click', block, true);
      control.disabled = disabled;
      if (busy == null) control.removeAttribute('aria-busy'); else control.setAttribute('aria-busy',busy);
    }
    try { done(); } finally { artBusy.delete(control); }
  });
}

// Native details retains its keyboard action. Only repeated toggles during the fade are held.
export function v2ArtFold(details) {
  if (!flag('v2Art') || !details) return;
  v2ArtStyle();
  details.classList.add('v2-art-fold');
  let busy = false;
  const summary = details.querySelector('summary');
  summary?.addEventListener('click', event => { if (busy) event.preventDefault(); });
  details.addEventListener('toggle', () => {
    if (!details.open || busy) return;
    busy = true;
    const children = [...details.children].filter(child => child !== summary);
    Promise.all(children.map(child => v2ArtRun(child,child,'fade',()=>{},{duration:140}))).finally(()=>{ busy=false; });
  });
}
