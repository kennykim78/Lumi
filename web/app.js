/**
 * LUMI — 웹 클라이언트 진입 + 해시 라우터 (빌드리스 ESM)
 *
 * 화면(lumi-plan-v2 §4): #/(상황 홈 S1)·#/today·#/couple·#/party/:id·#/share·#/people·#/settings.
 * 불변 #2: 모든 노출 문자열은 t() 경유(하드코딩 0). #4: 홈은 상황 카드로 진입.
 * #5: 사람 저장은 결과의 부산물 — 홈은 선입력 폼이 아니라 seam("저장한 사람" 섹션)만.
 *
 * 본문은 대부분 t() placeholder + // B3/B4 — 실제 엔진 배선은 후속 트랙.
 */
import { initI18n, t, getLanguage, getCountry, setLanguage } from './i18nClient.js';
import {
  isAgeConfirmed,
  confirmAge,
  getMinAge,
  isSpicyOptedOut,
  setSpicyOptOut,
} from './settingsStore.js';
import { loadFlags, flag } from './flags.js';
import {
  trackSessionStart,
  trackSituationSelect,
  trackBoardGenerate,
  trackCardShareTap,
  trackShareComplete,
  trackFortuneReveal,
  trackRoomJoin,
  trackDropOff,
  trackReportPurchase,
  trackPersonSave,
  trackPartyToSave,
  trackSaveToReturn,
  trackHistoryView,
  trackCuriousOpen,
  trackCuriousResult,
  trackReportScrollDepth,
  trackSectionExpand,
  trackPeopleView,
  setSavedCountProperty,
  track,
} from './analytics.js';
// SituationCard(구 홈 카드 컴포넌트)는 P5 홈 리디자인(situationTile 인라인)으로 미사용 —
// 컴포넌트 파일은 보존(다른 진입/RN 전환 seam), app.js 에선 import 제거(dead import 방지).
import { Mascot, mascotForSituation } from './ui/mascot.js';
import { navIcon } from './ui/navIcon.js';
// F2: 구조 글리프(자물쇠·새싹) 인라인 SVG — 남은 UI 이모지 이식(표시 계층만·엔진 무관).
import { sectionIcon } from './ui/sectionIcon.js';
import { ChemistryCard } from './ui/ChemistryCard.js';
import { ReportView } from './ui/ReportView.js';
import { ShareCard } from './ui/ShareCard.js';
import { BirthInput, HourSelect } from './ui/BirthInput.js';
import { TodayCard } from './ui/TodayCard.js';
import { RoomCode } from './ui/RoomCode.js';
import { Roster } from './ui/Roster.js';
import { ConnectionBanner } from './ui/ConnectionBanner.js';
import { SavePersonRow } from './ui/SavePersonRow.js';
import { PersonCard } from './ui/PersonCard.js';
import { ScoreGauge } from './ui/ScoreGauge.js';
import { sortedBars, elementWheel, sparkline } from './ui/charts.js';
import { ActionMentCard } from './ui/ActionMentCard.js';
import { bandDot, axesToBarItems, directionCounts, axisDirection } from './signal.js';
import { loadPack, loadEnginePack, loadFortunePack, loadReportPack, loadDeltaPack, loadDailyPeoplePack, loadLegalPack, loadSajuPack, loadStarsignPack, loadZodiacPack, loadTarotPack, loadRelationAxesPack, loadNumerologyPack, loadScenarioPack, getPackVersion } from './contentClient.js';
import { memo } from './engineCache.js';
import { getSoloUser, getSelfPerson, getSelfBirth, getSelfBirthHour, setSelfBirthHour, setSelfName, getSelfName, getSelfGender, setSelfGender, clearSelfMemory, getAnonId } from './identity.js';
import { computeNumerology, computeSuri, nameSchemeOf } from './numerology.js';
import { pickActionMentCell } from './actionMent.js';
import { generateDaily } from '../engine/fortune.js';
import { sajuProfile } from '../engine/saju.js';
import { biorhythm, biorhythmBand } from '../engine/biorhythm.js';
import { starSign } from '../engine/starsign.js';
import { zodiacIndex } from '../engine/zodiac.js';
import { zodiacHarmony } from '../engine/zodiacHarmony.js';
import { drawTarot } from '../engine/tarot.js';
import { listPeople, savePerson, deletePerson, getPerson, setPersonLocalFields, PERSON_TAGS, requestInviteToken, pullMergeBirths } from './savedPeople.js';
import { resolutionOf, levelRank } from './resolution.js';
import { applyLocaleText, resolveSlots } from './localeText.js';
import { createRoom, getRoom, setRoomFlags, isError } from './roomClient.js';
import { startPolling } from './poller.js';
import { initPwa, markOnboardedThisSession } from './pwa.js';
import { renderTo as renderQrTo } from './qr.js';
import { joinUrlFor, completeUrlFor } from './urls.js';
import { renderShareCard, renderSeatingCard } from './capture.js';
import { computeBoard, BoardView, displayPeople } from './boardView.js';
import { buildShareData, buildSeatingShareData, buildSummonShareData, shareOrDownload, downloadCard } from './share.js';
import { generatePairwise, generateReport } from '../engine/relationship.js';
import { ENGINE_VERSION } from '../engine/version.js';
import { relationAxes, relationAxisKeys } from '../engine/relationAxes.js';
import { tier7, toBand } from '../engine/score.js';
import { personFromRaw, peopleFromRaw } from '../engine/person.js';
import { bestChemistryType } from '../engine/summon.js';
import { goodDirection, luckyPlace, personToMeet, mindsetHint, workTasks, bossForecast, coworkerIndex, workLuckIndex } from '../engine/scenario.js';
import { pairSeed, hashSeed } from '../engine/seed.js';
import {
  buildSnapshot,
  saveHistory,
  listHistory,
  getHistory,
  deltaCell,
  pickDeltaLine,
} from './history.js';
import {
  createReport,
  getReport,
  getPrice,
  completeMockPayment,
  isError as isReportError,
} from './reportClient.js';
import { saveReport, latestReport, clearReports } from './reportsStore.js';
import { exportLocalData } from './dataExport.js';

/** 2~3초 폴링 주기(lumi-plan-v2 §1.2 B). */
const POLL_INTERVAL_MS = 2500;
/** 보드 생성 최소 인원(엔진 안전 2~10). */
const MIN_BOARD_MEMBERS = 2;
/** 파티 폴링 연속 실패 N회 → "연결 불안정" 배너 노출(O5 · 오프라인 안내). */
const OFFLINE_FAIL_THRESHOLD = 3;

/** 라우트 이탈/재렌더 시 실행할 정리(폴링 stop 등) — 누수 0. */
let _activeCleanup = null;
function setCleanup(fn) {
  _activeCleanup = typeof fn === 'function' ? fn : null;
}
function runCleanup() {
  if (_activeCleanup) {
    try {
      _activeCleanup();
    } catch {
      /* 정리 실패는 무시(무음) */
    }
    _activeCleanup = null;
  }
}
/** 기존 정리(폴링 stop 등)를 덮지 않고 뒤에 이어붙인다(리스너 해제 누수 0). */
function chainCleanup(fn) {
  if (typeof fn !== 'function') return;
  const prev = _activeCleanup;
  _activeCleanup = () => {
    if (prev) {
      try { prev(); } catch { /* 무음 */ }
    }
    try { fn(); } catch { /* 무음 */ }
  };
}

/**
 * drop_off 계측(§8): 핵심 화면(today·party·couple)을 완료 없이 이탈할 때 1회.
 * 화면 진입 시 armDropOff(screen) → 완료 도달(운세 reveal·궁합 결과·보드 열기) 시
 * markCoreComplete() 로 해제. 이탈(mount 의 runCleanup) 시 미완료면 발화(오검출 최소).
 */
let _pendingDropOff = null;
function armDropOff(screen) {
  _pendingDropOff = screen;
}
function markCoreComplete() {
  _pendingDropOff = null;
}
function flushDropOff() {
  if (_pendingDropOff) {
    trackDropOff(_pendingDropOff);
    _pendingDropOff = null;
  }
}

/**
 * 화면 전환 간 공유 핸드오프(#/share 는 해시 라우팅이라 상태 유실 → 모듈 변수로 전달).
 * board 탭 시 채우고 #/share 로 이동, renderShare 가 소비 후 비운다.
 * @type {{board?:object, card?:object, room?:object}|null}
 */
let _shareContext = null;

/**
 * W7-1 ④ 호스트 활성 파티 방 핸들(단일 · party 전용). "암묵 재사용 금지" 규율의 단일 진실원.
 * ── 소멸(클리어) 규칙(명시) ──
 *   ① 새 방 생성: setActiveParty 가 이전 핸들을 덮어써 사실상 클리어(고아 방 참조 0).
 *   ② 명시 종료: "새 모임" 선택(clearActiveParty) — 사용자가 이전 방을 버림.
 *   ③ TTL 만료: 재진입 "이어하기" 시 getRoom 에러(room_expired/not_found) → clearActiveParty 후 새 폼.
 *   ④ 새로고침: 모듈 변수(비영속) → 소멸 = 재진입도 명시 재생성(localStorage 미사용 · 유출 표면 0).
 * 재진입(renderParty, seg 없는 호스트 진입) 시 핸들이 있으면 [이어하기]/[새 모임] 명시 분기.
 * pair(소프트잠금) 방은 여기에 저장하지 않는다(파티 재개 대상 아님 · couple 흐름 별개).
 * roomId·code 만(민감정보 아님 · 표시/폴링 재개용).
 * @type {{roomId:string, code:string}|null}
 */
let _activeParty = null;
function setActiveParty(roomId, code) {
  _activeParty = roomId && code ? { roomId, code } : null;
}
function clearActiveParty() {
  _activeParty = null;
}

/**
 * 상황 홈 카드 정의 — 라벨/힌트는 t() 키(텍스트 하드코딩 0). lumi-plan-v2 §5.
 * emphasis: #/today 진입 시 강조할 도메인 키(표시만·결정론 불변). 회사→work·소개팅→love·심심→전체(없음).
 * ⚠️ F2: emoji 필드는 vestigial — 현행 홈은 situationTile 이 Mascot(mascotForSituation)로 렌더하므로
 *   이 이모지는 어디에도 UI 렌더되지 않는다(SituationCard 구컴포넌트 미사용, line 41 참조). SSOT shape 보존 목적만 유지.
 */
const SITUATIONS = [
  { situation: 'bored', emoji: '😊', labelKey: 'situation.bored', hintKey: 'situation.boredHint', route: '#/today' },
  { situation: 'bond', emoji: '🤝', labelKey: 'situation.bond', hintKey: 'situation.bondHint', route: '#/couple' },
  { situation: 'party', emoji: '🍺', labelKey: 'situation.party', hintKey: 'situation.partyHint', route: '#/party' },
  { situation: 'date', emoji: '❤️', labelKey: 'situation.date', hintKey: 'situation.dateHint', route: '#/couple', emphasis: ['love'] },
  { situation: 'work', emoji: '💼', labelKey: 'situation.work', hintKey: 'situation.workHint', route: '#/today', emphasis: ['work'] },
];

/**
 * 상황 진입 → 오늘 화면 도메인 강조 핸드오프(#/today 는 해시 라우팅이라 상태 유실 → 모듈 변수).
 * renderHome 의 상황 onSelect 가 설정, renderToday 가 1회 소비(_shareContext 패턴).
 * @type {string[]|null}
 */
let _todayEmphasis = null;

/**
 * 상황(감정) 진입 렌즈 핸드오프(P1-1) — today·couple 이 상황별로 제목·인트로·포커스를
 * 바꾼다(표시만·엔진 출력/결정론 불변). 심심≠회사, 친목≠소개팅을 눈에 보이게.
 * @type {string|null}
 */
let _situation = null;

/**
 * P7 "그 사람, 궁금해" 진입 출처 핸드오프(curious_open origin 계측용 · _situation 패턴).
 * 서브 진입(심심 오늘·저장된 사람)이 설정, renderCurious 가 1회 소비. 없으면 'direct'.
 * @type {('today'|'people')|null}
 */
let _curiousOrigin = null;

/* ── DOM 헬퍼 (노출 텍스트는 호출부에서 t()로 주입) ─────────────── */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 로컬 자정 기준 오늘 'YYYY-MM-DD'(궁합 ctx·시드 입력, 불변 #3). */
function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** T6 마지막 방문일 저장 키(save_to_return 판정용). */
const LAST_VISIT_KEY = 'lumi:lastVisitDate';

/** 두 'YYYY-MM-DD' 간 경과일(>=0). save_to_return days_away 파라미터. */
function daysBetween(fromStr, toStr) {
  const a = new Date(`${fromStr}T00:00:00`);
  const b = new Date(`${toStr}T00:00:00`);
  const ms = b.getTime() - a.getTime();
  return Number.isFinite(ms) ? Math.max(0, Math.round(ms / 86400000)) : 0;
}

/**
 * T6 save_to_return: 저장 보유자(>=1)가 마지막 방문 '다음날 이후' 재방문 시 1회 발화.
 * 그 뒤 방문일을 오늘로 갱신(멱등). localStorage 차단 시 조용히 무시.
 * @param {number} savedCount 저장 인원 수
 * @param {string} today 오늘 'YYYY-MM-DD'
 */
function trackReturnIfDue(savedCount, today) {
  let store = null;
  try {
    store = typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    store = null;
  }
  if (!store) return;
  let last = '';
  try {
    last = store.getItem(LAST_VISIT_KEY) || '';
  } catch {
    last = '';
  }
  if (savedCount >= 1 && last && last < today) {
    trackSaveToReturn(daysBetween(last, today));
  }
  try {
    store.setItem(LAST_VISIT_KEY, today);
  } catch {
    /* noop */
  }
}

/** 화면 공통 헤더(타이틀은 t() 값). */
function screenHeader(titleText, situation) {
  const h = el('h1', 't-h1');
  h.textContent = titleText;
  // W5-1 결과 화면 헤더 무드(선택) — 유효 상황이면 언더라인 공간색(§9 공간 역할 · 데이터 아님).
  if (situation && VALID_SITUATIONS.has(situation)) {
    h.classList.add('screen-header--mood');
    h.setAttribute('data-situation', situation);
  }
  return h;
}

/** 상황 → t() 카테고리 라벨(SITUATIONS SSOT 재사용). 미지 상황 → 빈 문자열. */
function situationLabel(situation) {
  const entry = SITUATIONS.find((s) => s.situation === situation);
  return entry ? t(entry.labelKey) : '';
}

/**
 * P2 리디자인 — 결과 화면 무드 헤더 블록(콤프 1d/3a~3d).
 * 위→투명 상황 그라데이션 블록(§9 공간 역할 · 데이터 아님) 안에 카테고리 마스코트(64px) +
 * 리드 타이틀. 마스코트 채색=var(--mascot-*), 배경=var(--situation-*) — 인라인 hex 0.
 * 마스코트는 t() 카테고리 라벨을 aria-label 로 받아 role=img(장식이지만 의미 라벨 제공).
 * screen-header--mood(언더라인 변형)와 별개 클래스(.mood-header) → 기존 호출부 무영향.
 * @param {string} situation VALID_SITUATIONS 중 하나(무효 → 마스코트 moon 폴백·그라데이션 없음)
 * @param {{title:string, eyebrow?:string}} opts
 * @returns {HTMLElement}
 */
function moodHeader(situation, { title, eyebrow } = {}) {
  const sit = VALID_SITUATIONS.has(situation) ? situation : null;
  const header = el('header', 'mood-header');
  if (sit) header.setAttribute('data-situation', sit);

  const mascotWrap = el('div', 'mood-header__mascot');
  mascotWrap.appendChild(
    Mascot({ kind: mascotForSituation(sit || 'bored'), size: 64, label: situationLabel(sit) })
  );
  header.appendChild(mascotWrap);

  if (eyebrow) header.appendChild(el('p', 'mood-header__eyebrow t-caption t-faint', eyebrow));

  const h = el('h1', 't-h1 mood-header__title');
  h.textContent = title;
  header.appendChild(h);
  return header;
}

/** 화면 최상단으로 스크롤(뷰 스왑 직후 결과 첫 화면=리드 블록 보장). window 스크롤(#app=일반 흐름). */
function scrollToTop() {
  try {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  } catch (_) {
    /* jsdom/구형 환경 graceful */
  }
}

/**
 * V6-1 결과 무드 헤더(콤프 1d/3a/3b/3d) — 결과 뷰 상단에 얹는 그라데이션 무드 블록.
 * 상단 행([다시 보기 · 카테고리 · 공유]) + 64px 마스코트 + (옵션) eyebrow/타이틀. 표시 계층 전용.
 * ★ 그라데이션·마스코트·색은 전부 토큰(situation·mascot) — 인라인 hex 0. 마스코트는 mascot.js 재사용.
 * ★ reveal/back 로직과 독립(이 노드는 결과 뷰 안 장식·데이터 아님). 동적 값(상대 표시명 등)은
 *   setEyebrow/setTitle 로 reveal 시 주입.
 * @param {object} opts
 * @param {string} opts.situation VALID_SITUATIONS 중 하나(그라데이션·마스코트 매핑)
 * @param {HTMLElement} opts.backBtn 결과 뷰의 back 버튼(재사용 — 로직 불변)
 * @param {string} [opts.categoryLabel] 상단행 중앙 카테고리 라벨(t())
 * @param {string} [opts.mascotKind] 마스코트 종류(기본 mascotForSituation)
 * @param {string} [opts.mascotLabel] 마스코트 aria(t())
 * @param {'center'|'horizontal'} [opts.layout] center=마스코트 중앙(1d/3a) · horizontal=마스코트+타이틀 가로(3b)
 * @param {() => void} [opts.onShare] 있으면 상단행 우측 "공유" 버튼(t('result.share'))
 * @param {string} [opts.shareLabel] 공유 버튼 라벨(t('result.share'))
 * @returns {{ el: HTMLElement, setEyebrow:(s:string)=>void, setTitle:(s:string)=>void, setMascot:(k:string)=>void }}
 */
function buildResultMoodHead({ situation, backBtn, categoryLabel, mascotKind, mascotLabel, layout = 'center', onShare, shareLabel } = {}) {
  const sit = VALID_SITUATIONS.has(situation) ? situation : null;
  const head = el('div', 'result-mood-head' + (layout === 'horizontal' ? ' result-mood-head--horizontal' : ''));
  if (sit) head.setAttribute('data-situation', sit);

  // 상단행: 다시 보기(back) · 카테고리 · 공유.
  const top = el('div', 'result-mood-head__top');
  backBtn.classList.add('result-mood-head__back');
  top.appendChild(backBtn);
  const cat = el('span', 'result-mood-head__cat t-caption t-muted', categoryLabel || '');
  top.appendChild(cat);
  if (typeof onShare === 'function') {
    const shareBtn = el('button', 'result-mood-head__share tap', shareLabel || t('result.share'));
    shareBtn.type = 'button';
    shareBtn.addEventListener('click', onShare);
    top.appendChild(shareBtn);
  } else {
    top.appendChild(el('span', 'result-mood-head__spacer')); // 대칭 여백(카테고리 중앙 정렬)
  }
  head.appendChild(top);

  // 본문: 마스코트 + (옵션) eyebrow/타이틀. horizontal 이면 마스코트·타이틀 가로 묶음.
  const mascotWrap = el('div', 'result-mood-head__mascot');
  const setMascot = (k) => {
    mascotWrap.replaceChildren(Mascot({ kind: k || mascotKind || mascotForSituation(sit || 'bored'), size: 64, label: mascotLabel || '' }));
  };
  setMascot();
  const eyebrow = el('p', 'result-mood-head__eyebrow t-caption t-muted');
  eyebrow.hidden = true;
  const title = el('h1', 'result-mood-head__title t-h1');
  title.hidden = true;

  if (layout === 'horizontal') {
    const row = el('div', 'result-mood-head__row');
    row.append(mascotWrap, title);
    head.append(row, eyebrow);
  } else {
    head.append(mascotWrap, eyebrow, title);
  }

  return {
    el: head,
    setEyebrow: (s) => { eyebrow.textContent = s || ''; eyebrow.hidden = !s; },
    setTitle: (s) => { title.textContent = s || ''; title.hidden = !s; },
    setMascot,
  };
}

/**
 * v5 §B: 결과 뷰 스왑 — 입력 뷰(폼·CTA·픽커)를 결과 뷰로 전면 교체(라우트 유지). couple·today·curious
 * 공통. reveal(요약) 성공 시 wrap 의 기존 자식(입력 노드)을 일괄 hidden + 결과 뷰 노출 + scrollTo(0,0)
 * + 페이드 1회(reduced-motion 가드=CSS .fade-in). "← 다시 보기"로 입력 복귀(값 보존 — 폼 DOM 은 파기
 * 0, hidden 토글만) + 대상 요약 칩("나 × 민수 · 소개팅"). 결과는 rv.resultSlot 에 replaceChildren.
 * ★ 리로드 시 프리필 폼 복귀는 기존 캐시 동작 그대로(뷰 스왑은 표시 상태만 — 시드·캐시·엔진 무접촉).
 * @param {HTMLElement} wrap 화면 루트(결과 뷰를 여기에 append)
 * @param {object} [opts]
 * @param {string|null} [opts.situation] 결과 바 무드 틴트(§9 공간색 · 데이터 아님). 무효 → 틴트 없음.
 * @param {() => void} [opts.onBack] 폼 복귀 시 추가 훅(예: CTA 라벨 원복)
 * @param {object} [opts.head] V6-1 결과 무드 헤더 설정(buildResultMoodHead opts) — 있으면 바 대신 무드 헤더.
 * @returns {{ resultSlot: HTMLElement, reveal: (summary?:string)=>void, back: ()=>void, isRevealed: ()=>boolean, head: object|null }}
 */
function createResultView(wrap, { situation, onBack, head } = {}) {
  const view = el('div', 'result-view stack--loose stack');
  view.hidden = true;
  if (situation && VALID_SITUATIONS.has(situation)) view.setAttribute('data-situation', situation);

  const backBtn = el('button', 'btn btn--ghost tap result-view__back', t('common.backToForm'));
  backBtn.type = 'button';
  const chip = el('span', 'result-view__chip t-caption t-muted');
  chip.hidden = true;

  // V6-1: head 설정이 있으면 그라데이션 무드 헤더(마스코트·카테고리·공유), 없으면 기존 컴팩트 바.
  let headApi = null;
  const showChip = !head;
  if (head) {
    headApi = buildResultMoodHead({ situation, backBtn, ...head });
    view.appendChild(headApi.el);
    chip.hidden = true; // 무드 헤더 모드는 카테고리 라벨이 요약을 대신(칩 미표시)
  } else {
    const bar = el('div', 'result-view__bar');
    bar.append(backBtn, chip);
    view.appendChild(bar);
  }

  const resultSlot = el('div', 'stack--loose stack');
  view.appendChild(resultSlot);
  wrap.appendChild(view);

  let inputNodes = [];
  const revealed = () => !view.hidden;

  const reveal = (summary) => {
    // reveal 시점의 wrap 자식(결과 뷰 제외) = 입력 뷰 → 일괄 숨김(폼·CTA·note·픽커·서브진입 버튼).
    inputNodes = Array.from(wrap.children).filter((n) => n !== view);
    inputNodes.forEach((n) => {
      n.hidden = true;
    });
    if (summary && showChip) {
      chip.textContent = summary;
      chip.hidden = false;
    } else {
      chip.hidden = true;
    }
    view.hidden = false;
    // 페이드 1회(재적용 위해 리플로우). reduced-motion 은 CSS @media 가 애니메이션 제거.
    view.classList.remove('fade-in');
    void view.offsetWidth;
    view.classList.add('fade-in');
    scrollToTop();
  };

  const back = () => {
    view.hidden = true;
    inputNodes.forEach((n) => {
      n.hidden = false;
    });
    if (onBack) onBack();
    scrollToTop();
  };
  backBtn.addEventListener('click', back);

  return { resultSlot, reveal, back, isRevealed: revealed, head: headApi };
}

/**
 * W1-4 로딩 스켈레톤 — 결과 슬롯에 최종 레이아웃과 유사한 크기의 회색 박스(스피너 아님).
 * 레이아웃 시프트 방지 목적(정확 픽셀 일치 아님·근사). 애니메이션은 CSS에서
 * prefers-reduced-motion 가드. 순수 장식 → aria-hidden(스크린리더 무음).
 * @param {number} [rows=3] 히어로 아래 카드형 박스 개수
 * @returns {HTMLElement}
 */
function loadingSkeleton(rows = 3) {
  const wrap = el('div', 'stack');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.appendChild(el('div', 'skeleton skeleton--hero'));
  for (let i = 0; i < rows; i += 1) wrap.appendChild(el('div', 'skeleton skeleton--card'));
  return wrap;
}

/** 단순 placeholder 화면(B3/B4에서 본문 대체). */
function placeholderScreen(titleKey, bodyKey) {
  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t(titleKey)));
  const body = el('p', 't-body-relaxed t-muted', t(bodyKey));
  wrap.appendChild(body);
  return wrap;
}

/* ── 화면들 ─────────────────────────────────────────────────────── */

/**
 * S1 상황 홈(P5 리디자인 · comp 2a). 두 상태:
 *  - WARM(저장 2명+ & 본인 생일): 인사 헤더 + "오늘의 사람" 가로 스크롤 + 상황 그리드.
 *  - COLD/넛지: 기존 질문 헤딩 + (0명이면) 달·구름 일러스트 + 상황 그리드 + 넛지 seam.
 * ★ 불변 #4(상황 진입)·#5(사람은 결과의 부산물) 유지. 저장한 사람 로스터는 People 탭 담당 →
 *   홈 하단 PersonCard 목록 제거(오늘의 사람과 중복). 콜드/넛지 안내는 보존.
 */
function renderHome() {
  const wrap = el('section', 'stack--loose stack');

  // T5 홈 상태기계: 저장 2명+ & 본인 생일(오늘의 운세 플로우에서 입력됨)이 있으면 WARM.
  const people = listPeople();
  const self = getSelfPerson();
  const showDaily = people.length >= 2 && !!self;

  // V6-3a comp 2a 순서: 인사 → ★케미보드 히어로 → 카테고리 4타일 → (WARM)오늘의사람 → 지난 모임.
  // 1. 인사 헤더(WARM/COLD 공통 상시 노출 — 기존 COLD 질문 헤딩 제거, 카테고리 질문이 불변 #4 진입).
  wrap.appendChild(homeGreeting());

  // 2. ★케미 보드 대표 CTA(최상단·comp 2a §1) — party 진입 재사용([방 만들기]·[코드 입력]).
  wrap.appendChild(homeBoardHero());

  // W3-4 재열람 훅(구매자 한정) — 관계 리포트 구매 이력 있으면 홈 상단 관계 영역에 노출.
  const reviewSection = reportReviewSection();
  if (reviewSection) wrap.appendChild(reviewSection);

  // 3. 카테고리 4타일(comp 2a §2) — "오늘은 어떤 걸 볼까요?" + 4열 컴팩트 그리드(party 제외).
  wrap.appendChild(situationGridSection());

  // 4. 오늘의 사람(WARM 만·카테고리 아래로 이동 — comp 2a §3). COLD/0명은 콜드 스타트 안내(불변 #5 강요 0).
  if (showDaily) {
    wrap.appendChild(dailyPeopleSection(people, self));
  } else if (people.length === 0) {
    const empty = el('div', 'empty-state');
    empty.appendChild(emptyIllustration());
    empty.appendChild(el('p', 't-caption t-faint', t('home.emptySaved')));
    wrap.appendChild(empty);
  }

  // 5. 지난 모임(comp 2a §4): 로컬 히스토리 있으면 최근 1건 한 줄 요약. 없으면 빈 seam.
  wrap.appendChild(recentSummarySection());

  // 넛지 seam(WARM 아닐 때만) — 하단 PersonCard 목록은 제거(People 탭 담당).
  if (!showDaily) {
    if (people.length === 1) {
      // 저장 1명: 넛지(강요 아님·예고 — 불변 #5). 한 명 더 저장하면 매일 케미 순위가 열림.
      wrap.appendChild(el('p', 't-caption t-faint', t('dailyPeople.nudgeOne')));
    } else if (people.length >= 2) {
      // 저장 2명+인데 본인 생일 미보유 → 오늘의 운세 먼저 안내 + 기존 among-saved 폴백.
      wrap.appendChild(el('p', 't-caption t-faint', t('dailyPeople.needSelf')));
      wrap.appendChild(todayMatchSection());
    }
  }

  return wrap;
}

/**
 * WARM 홈 인사 헤더(comp 2a) — 왼쪽 인사말(이름+요일) + 오른쪽 yeona 워드마크.
 * 이름은 getSelfName()(로컬 전용 PII) — 실이름 있으면 "{이름}님, {요일}이에요", 없으면 이름 생략.
 * @returns {HTMLElement}
 */
function homeGreeting() {
  const row = el('div', 'home-greeting');
  const name = getSelfName(); // null(미질문) | 'skip' | 문자열(이름)
  const day = weekdayLabel();
  const real = name && name !== 'skip';
  const text = real ? t('home.greeting', { name, day }) : t('home.greetingAnon', { day });
  row.appendChild(el('span', 'home-greeting__hello t-body', text));
  row.appendChild(yeonaWordmark());
  return row;
}

/**
 * ★케미 보드 대표 CTA(comp 2a §1) — 홈 최상단 히어로. party 공간색 그라데이션 카드 +
 * 해(sun) 마스코트(64px) + eyebrow + 타이틀 + 설명 + 액션행 [방 만들기](primary)·[코드 입력](outline).
 *  - [방 만들기] = situationOnSelect(party) 재사용 → #/party 호스트 생성 폼(situation_select 계약 보존·신규 라우트 0).
 *  - [코드 입력] = join.html(무설치 합류 코드 입력 폼) — renderPartyCreate joinLink 와 동일 경로.
 * 목적지가 둘이라 카드 전체를 링크화하지 않고 독립 액션 버튼 2개(방 생성/조인 로직 신규 0).
 * @returns {HTMLElement}
 */
function homeBoardHero() {
  const card = el('div', 'home-board');
  card.setAttribute('data-situation', 'party'); // party 공간색(§9 공간 역할)

  const top = el('div', 'home-board__top');
  const ic = el('span', 'home-board__mascot');
  ic.setAttribute('aria-hidden', 'true'); // 장식(버튼 라벨이 의미 전달)
  ic.appendChild(Mascot({ kind: mascotForSituation('party'), size: 64 }));
  top.appendChild(ic);

  const body = el('div', 'home-board__body');
  body.appendChild(el('span', 'home-board__eyebrow t-caption', t('home.board.eyebrow')));
  body.appendChild(el('h2', 'home-board__title', t('party.title'))); // "케미 보드"(기존 키 재사용)
  body.appendChild(el('p', 'home-board__desc t-caption t-muted', t('party.intro')));
  top.appendChild(body);
  card.appendChild(top);

  const actions = el('div', 'home-board__actions');
  const partyEntry = SITUATIONS.find((s) => s.situation === 'party');
  const createBtn = el('button', 'btn btn--primary tap home-board__create', t('party.create'));
  createBtn.type = 'button';
  if (partyEntry) createBtn.addEventListener('click', situationOnSelect(partyEntry)); // #/party 재사용
  actions.appendChild(createBtn);

  const codeBtn = el('button', 'btn btn--ghost tap', t('home.board.enterCode'));
  codeBtn.type = 'button';
  codeBtn.addEventListener('click', () => {
    location.href = new URL('join.html', location.href).toString(); // 무설치 합류 코드 폼
  });
  actions.appendChild(codeBtn);
  card.appendChild(actions);

  return card;
}

/** 오늘 요일 라벨(t('home.weekdays') 배열, 일=0 기준). 웹 계층이라 new Date() 허용(엔진 아님). */
function weekdayLabel() {
  const days = t('home.weekdays');
  const idx = new Date().getDay();
  return Array.isArray(days) && days[idx] != null ? days[idx] : '';
}

/**
 * 카테고리 그리드(comp 2a §2) — "오늘은 어떤 걸 볼까요?" 캡션 + 4열 컴팩트 타일(오늘·친구·소개팅·회의).
 * party(모임)는 상단 케미보드 히어로로 승격 → 그리드에서 제외(표시만). SITUATIONS SSOT·라우팅·
 * situation_select 계약 불변(party 항목은 SSOT 에 유지·히어로가 onSelect 재사용).
 * @returns {HTMLElement}
 */
function situationGridSection() {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('p', 'situation-grid__eyebrow t-caption t-muted', t('home.categoryQuestion')));
  const grid = el('div', 'situation-grid');
  const compact = SITUATIONS.filter((s) => s.situation !== 'party'); // party = 히어로로 승격
  for (const s of compact) grid.appendChild(situationTile(s));
  section.appendChild(grid);
  return section;
}

/**
 * 카테고리 컴팩트 타일(comp 2a §2) — 상황 공간색 배경 + 마스코트(44px) + 단일 라벨(home.tile.<key>).
 * aria-label 은 기존 상황 라벨(t(s.labelKey))로 접근성 의미 보존(색 단독 금지).
 * @param {{situation:string,route:string,emphasis?:string[],labelKey:string}} s SITUATIONS 항목
 * @returns {HTMLButtonElement}
 */
function situationTile(s) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'situation-tile situation-tile--compact tap';
  card.setAttribute('data-situation', s.situation);
  card.setAttribute('aria-label', t(s.labelKey)); // 접근성: 라벨은 t() 값(색 단독 금지)

  const ic = el('span', 'situation-tile__mascot');
  ic.setAttribute('aria-hidden', 'true'); // 장식(버튼 aria-label 이 이름 전달)
  ic.appendChild(Mascot({ kind: mascotForSituation(s.situation), size: 44 }));
  card.appendChild(ic);

  card.appendChild(el('span', 'situation-tile__label t-label', t('home.tile.' + s.situation)));

  card.addEventListener('click', situationOnSelect(s));
  return card;
}

/**
 * 상황 선택 핸들러(기존 renderHome onSelect 로직 그대로 추출 · 계약 불변).
 * @param {{situation:string,route:string,emphasis?:string[]}} s
 * @returns {() => void}
 */
function situationOnSelect(s) {
  return () => {
    trackSituationSelect(s.situation); // situation_select 로깅 seam
    // #/today 진입 시 상황별 도메인 강조 핸드오프(표시만·결정론 불변). 없으면 기본순서.
    _todayEmphasis = s.route === '#/today' && Array.isArray(s.emphasis) ? s.emphasis : null;
    // W1-5: today/couple 은 ?s=<situation> 를 주소에 실어 리로드·공유 시 상황 복원.
    //   그 외(party 등)는 상황을 소비하지 않아 쿼리 미부착(누수 방지).
    const carries = s.route === '#/today' || s.route === '#/couple';
    // ★ W7-2 누수 수정: 상황을 소비하는 라우트(today/couple)에만 _situation 설정.
    _situation = carries ? s.situation : null; // 상황 렌즈(today·couple 이 소비)
    location.hash = carries ? `${s.route}?s=${s.situation}` : s.route;
  };
}

/**
 * 지난 모임 요약(comp 2a 단일 라인). 히스토리 있으면 최근 1건 한 줄, 없으면 빈 seam 문구.
 * (기존 전체 목록은 히스토리 탭/상세 담당 · 홈은 한 줄 재진입 훅.)
 * @returns {HTMLElement}
 */
function recentSummarySection() {
  const recent = el('section', 'stack--tight stack');
  recent.appendChild(el('h2', 't-h2', t('home.recentSection')));
  const history = listHistory();
  if (history.length === 0) {
    recent.appendChild(el('p', 't-caption t-faint', t('home.emptyRecent')));
  } else {
    recent.appendChild(historyRow(history[0])); // 최근 1건 재진입 훅
  }
  return recent;
}

/**
 * "오늘의 사람"(T5 ★핵심) — 저장 2명+ & 본인 생일 보유 시 홈 첫 블록.
 * 저장 인원 전원에 대해 generatePairwise(나, 상대, ctx=오늘) → 점수순 리스트(닉네임·밴드·A1 라인).
 * 카피 규칙: 부정 프레임 없음(A1 콘텐츠가 caution 도 시간 한정 중립). 결정론(memo · 하루 고정).
 * 비동기 슬롯(콘텐츠 팩 로드) — 렌더는 동기, 채움은 async.
 * @param {object[]} people listPeople()
 * @param {object} self getSelfPerson() 결과(Person)
 * @returns {HTMLElement}
 */
function dailyPeopleSection(people, self) {
  const section = el('section', 'stack--tight stack');
  // comp 2a §3: 헤더 행 "오늘의 사람" + "더보기 ›"(People 탭 재진입).
  const header = el('div', 'daily-people__head');
  header.appendChild(el('h2', 't-h2', t('dailyPeople.title')));
  const more = el('a', 'daily-people__more t-caption t-faint', t('dailyPeople.more'));
  more.setAttribute('href', '#/people');
  header.appendChild(more);
  section.appendChild(header);
  // 서브타이틀 = 랭킹 후 Finch식 응원 카피로 교체(최고 매치 이름). 로딩 중엔 기본 문구.
  const subtitle = el('p', 't-caption t-muted', t('dailyPeople.subtitle'));
  section.appendChild(subtitle);
  const slot = el('div', 'stack');
  slot.appendChild(el('p', 't-caption t-faint', t('common.loading')));
  section.appendChild(slot);
  fillDailyPeople(people, self, slot, subtitle);
  return section;
}

const DAILY_RELATIONS = ['friend', 'partner', 'work', 'group'];

/**
 * "오늘의 사람" 채움(async): self × 저장된 사람(생일 보유) 각각 오늘 궁합 → A1 라인.
 * @param {object[]} people 저장된 사람
 * @param {object} self Person(나)
 * @param {HTMLElement} slot 채울 슬롯
 */
async function fillDailyPeople(people, self, slot, subtitle) {
  const date = todayStr();
  const language = getLanguage();
  const saved = people.filter((p) => p && p.birth);
  if (saved.length === 0) {
    slot.replaceChildren(el('p', 't-caption t-faint', t('dailyPeople.needSelf')));
    return;
  }
  const pack = await loadDailyPeoplePack(language);
  const enginePack = { chemistry: [] };
  const sortedIds = saved.map((p) => personFromRaw(p).id).sort().join(',');
  const ranked = memo(`daily-people:${date}:${self.id}:${sortedIds}`, () => {
    const rows = saved.map((raw) => {
      const person = personFromRaw(raw);
      const pw = generatePairwise(self, person, date, enginePack);
      const relation = DAILY_RELATIONS.includes(raw.relation) ? raw.relation : 'friend';
      const cell = pack && pack[pw.band] && Array.isArray(pack[pw.band][relation]) ? pack[pw.band][relation] : [];
      const seed = hashSeed(`${self.id}-${person.id}:${date}`);
      const line = cell.length ? cell[((seed % cell.length) + cell.length) % cell.length] : '';
      return { nickname: raw.nickname || t('people.anonymous'), score: pw.score, band: pw.band, line };
    });
    rows.sort((a, b) => b.score - a.score);
    return rows;
  });
  if (ranked.length === 0) {
    slot.replaceChildren(el('p', 't-caption t-faint', t('dailyPeople.needSelf')));
    return;
  }
  // Finch식 응원 카피(최고 매치 이름) — 서브타이틀 교체. 이름 없으면 익명 라벨.
  if (subtitle && ranked.length) {
    subtitle.textContent = t('dailyPeople.cheer', { name: ranked[0].nickname });
  }
  // comp 2a: 가로 스크롤 카드 행. 카드마다 상단 6px band 컬러 바 + (아바타·점수) + 이름·라인.
  const list = el('div', 'daily-scroll');
  for (const r of ranked) list.appendChild(dailyPersonCard(r));
  slot.replaceChildren(list);
}

/**
 * "오늘의 사람" 가로 스크롤 카드(comp 2a). ~156px 고정폭. 상단 band 컬러 바 →
 * 아바타(P3 personAvatar · band 키) + 큰 얇은 점수(band 도트 병기) → 이름 + A1 라인.
 * ★ 색+숫자 병기(§7.4): 점수엔 밴드 라벨 aria-label, 도트는 aria-hidden(의미는 텍스트 전달).
 * @param {{nickname:string,score:number,band:string,line:string}} r fillDailyPeople 랭킹 행
 * @returns {HTMLElement}
 */
function dailyPersonCard(r) {
  const card = el('article', 'card daily-card');
  const bar = el('div', 'daily-card__bar daily-card__bar--' + r.band);
  bar.setAttribute('aria-hidden', 'true'); // 색 단독 아님 — 아래 점수/밴드 텍스트가 의미 전달
  card.appendChild(bar);

  const inner = el('div', 'daily-card__inner');
  const top = el('div', 'daily-card__top');
  top.appendChild(personAvatar(r.nickname, r.band)); // P3 아바타(band 배경·이니셜)
  const scoreBox = el('div', 'daily-card__score');
  const dot = el('span', 'band-dot-swatch band-dot-swatch--' + r.band);
  dot.setAttribute('aria-hidden', 'true');
  const num = el('span', 'daily-card__num num', String(r.score));
  num.setAttribute('aria-label', `${t('people.todayScore', { score: r.score })} · ${bandLabel(r.band)}`);
  scoreBox.append(dot, num);
  top.appendChild(scoreBox);
  inner.appendChild(top);

  const foot = el('div', 'daily-card__foot');
  foot.appendChild(el('div', 'daily-card__name t-label', r.nickname));
  if (r.line) foot.appendChild(el('div', 'daily-card__line t-caption t-muted', r.line));
  inner.appendChild(foot);

  card.appendChild(inner);
  return card;
}

/**
 * "오늘 잘 맞는 사람"(결정론·하루 고정) 섹션. 솔로 user(생일 있으면) + 저장된 사람 →
 * generateDaily 의 todayChemistry(엔진 재사용) 로 오늘 베스트매치 1명.
 * 생일은 저장된 첫 사람 중 하나… 가 아니라 "나"의 생일이 필요하다 — 익명 user 는 생일이 없을 수 있어,
 * 저장된 사람만으로는 "나와의" 궁합을 낼 수 없다. 따라서 solo 생일(getSoloUser 캐시)이 있을 때만 산출.
 *
 * 여기서는 solo 생일을 별도 저장하지 않으므로(오늘 화면에서만 입력), 저장된 사람이 2명 이상이면
 * 그들 사이의 오늘 최고 궁합 페어를 대신 보여준다(결정론 date ctx). 1명뿐이면 안내.
 * @returns {HTMLElement}
 */
function todayMatchSection() {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('people.todayTitle')));

  const people = listPeople().filter((p) => p && p.birth);
  const date = todayStr();
  const language = getLanguage();

  if (people.length < 2) {
    section.appendChild(el('p', 't-caption t-faint', t('people.todayNone')));
    return section;
  }

  // 결정론(하루 고정): 저장 사람들 사이의 오늘 최고 궁합 페어. memo 키 = 정렬 id + date.
  const enginePack = { chemistry: [] };
  const sortedIds = people.map((p) => personFromRaw(p).id).sort().join(',');
  const best = memo(`todaymatch:${sortedIds}:${date}`, () => {
    let top = null;
    for (let i = 0; i < people.length; i++) {
      for (let j = i + 1; j < people.length; j++) {
        const pw = generatePairwise(
          personFromRaw(people[i]),
          personFromRaw(people[j]),
          date,
          enginePack
        );
        if (!top || pw.score > top.score) {
          top = { a: people[i], b: people[j], score: pw.score, band: pw.band };
        }
      }
    }
    return top;
  });

  if (!best) {
    section.appendChild(el('p', 't-caption t-faint', t('people.todayNone')));
    return section;
  }

  const card = el('article', 'card daily-person-card');
  const names = el(
    'div',
    'person-card__name t-label',
    `${best.a.nickname || t('people.anonymous')} · ${best.b.nickname || t('people.anonymous')}`
  );
  const score = el('div', 'person-card__relation t-caption t-muted', t('people.todayScore', { score: best.score }));
  card.append(names, score);
  section.appendChild(card);
  return section;
}

/* ── 도메인 라벨/이모지(정적 매핑 — contract 정적 검증 가능·인라인 리터럴 회피) ──
 * 이모지는 구조 토큰(국가무관·번역 대상 아님) → t() 아님. 라벨은 domain.* 키. */
const DOMAIN_KEY = {
  overall: 'domain.overall',
  work: 'domain.work',
  money: 'domain.money',
  love: 'domain.love',
  health: 'domain.health',
};
/* F2: 도메인 아이콘 이모지(🌤💼💰❤🌿) → sectionIcon 도형 이름(컴프 톤 SVG). 구조 토큰·국가무관. */
const DOMAIN_ICON = {
  overall: 'domain-overall',
  work: 'domain-work',
  money: 'domain-money',
  love: 'domain-love',
  health: 'domain-health',
};
function domainLabel(domain) {
  return t(DOMAIN_KEY[domain] || 'domain.overall');
}
/* DomainCard 에 넘길 아이콘 노드(SVG). 이름 유지(호출부 안정) — 반환은 이제 이모지 문자열이 아니라 SVG 노드. */
function domainEmoji(domain) {
  return sectionIcon(DOMAIN_ICON[domain] || 'domain-overall', { size: 20 });
}

/* ── 사주 오행 프로필 섹션(M1) — 생일 전체 반영 오행 분포 + 강/약 해설 ────
 * 엔진 sajuProfile(순수·결정론) 소비만. 텍스트는 content/{locale}/saju.json,
 * 라벨은 i18n element·today 키(하드코딩 0). 결정론: 생일+오행 시드로 라인 픽. */
const SAJU_ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
/**
 * 12 시진 대표시각(값=엔진 시지 블록 대표 hour). 라벨은 t('saju.hourOptions')[i](12개 배열).
 * 엔진 시지 = ((hour+1)>>1)%12 이므로 0·2·4…22 가 자축인묘…해에 1:1로 귀결(결정론 근사).
 */
const HOUR_BRANCH_VALUES = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
/** t('saju.hourOptions') 배열 라벨 + 고정 대표시각 → HourSelect 옵션 shape. */
function buildHourOptions() {
  const labels = t('saju.hourOptions');
  const arr = Array.isArray(labels) ? labels : [];
  return HOUR_BRANCH_VALUES.map((value, i) => ({ value, label: arr[i] || '' }));
}
function pickSeededLine(pool, seed) {
  if (!Array.isArray(pool) || pool.length === 0) return '';
  return pool[((seed % pool.length) + pool.length) % pool.length];
}
/**
 * 솔로 사주 오행 카드(P5 · 3주/4주). 생시(로컬 getSelfBirthHour)를 sajuProfile 2번째 인자로 흘려
 * 숫자면 4주(칩 합 8·dominant 심화), 부재면 3주(freeze). 카드 하단에 생시 인라인 프롬프트/배지.
 * ★ 시드 문자열 무변경(`saju:d|l:${birth}:${dom/lack}`) — dominant/lacking 이 생시 반영을 흡수.
 * @param {object} pack loadSajuPack 결과
 * @param {string} birth 'YYYY-MM-DD'
 */
function sajuSection(pack, birth) {
  const rawHour = getSelfBirthHour(); // number|'unknown'|null
  const hour = typeof rawHour === 'number' ? rawHour : undefined;
  const profile = sajuProfile(birth, hour);

  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('today.saju')));

  // 오행 분포 칩(라벨 + 개수) — dominant 강조(data-emphasis, 색만 의미전달 금지). 4주면 합 8.
  const chips = el('div', 'today-card__lucky-values');
  for (const e of SAJU_ELEMENTS) {
    const chip = el('span', 'today-card__lucky-chip t-label', `${t('element.' + e)} ${profile.counts[e]}`);
    if (e === profile.dominant) chip.setAttribute('data-emphasis', 'true');
    chips.appendChild(chip);
  }
  section.appendChild(chips);

  // 강한 기운 / 채우면 좋은 기운 해설(팩 있을 때, 없으면 분포만). 시드 무변경(생시는 dom/lack 로 흡수).
  const domPool = pack && pack.dominant ? pack.dominant[profile.dominant] : null;
  const lackPool = pack && pack.lacking ? pack.lacking[profile.lacking] : null;
  const domLine = pickSeededLine(domPool, hashSeed(`saju:d:${birth}:${profile.dominant}`));
  const lackLine = pickSeededLine(lackPool, hashSeed(`saju:l:${birth}:${profile.lacking}`));
  if (domLine || lackLine) {
    const box = el('div', 'box-alt stack--tight');
    if (domLine) {
      box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('today.sajuStrong')));
      box.appendChild(el('p', 't-body', domLine));
    }
    if (lackLine) {
      box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('today.sajuWeak')));
      box.appendChild(el('p', 't-body t-muted', lackLine));
    }
    section.appendChild(box);
  }

  // ── 생시 인라인(불변 #5): 4주=배지+수정 · 모름=억제(아무것도 없음) · 부재=프롬프트+시진 select.
  const footer = sajuHourFooter(section, pack, birth, profile, rawHour);
  if (footer) section.appendChild(footer);
  return section;
}

/**
 * 사주 카드 생시 인라인 영역. 저장 시 setSelfBirthHour 후 카드 전체를 재렌더(칩·dominant 갱신).
 * @returns {HTMLElement|null} 'unknown'(모름) 상태면 null(프롬프트 억제 · 3주 유지)
 */
function sajuHourFooter(section, pack, birth, profile, rawHour) {
  // 시진 select + 저장(부재/수정 공용). onSaved 로 카드 재렌더.
  const editor = () => {
    const wrap = el('div', 'stack--tight stack');
    wrap.appendChild(el('p', 't-body t-muted', t('saju.hourPrompt')));
    const hs = HourSelect({
      label: t('birth.hourLabel'),
      unknownLabel: t('saju.hourUnknown'),
      options: buildHourOptions(),
      value: typeof rawHour === 'number' ? rawHour : null,
    });
    wrap.appendChild(hs.el);
    const save = el('button', 'btn btn--ghost tap', t('common.save'));
    save.type = 'button';
    save.addEventListener('click', () => {
      const v = hs.read(); // number|'unknown'|null
      if (v === null) return; // 미선택 → no-op(프롬프트 유지)
      setSelfBirthHour(v);
      section.replaceWith(sajuSection(pack, birth)); // 즉시 4주/억제 반영(다음 진입도 유지)
    });
    wrap.appendChild(save);
    return wrap;
  };

  if (profile.pillarCount === 4) {
    // 4주 완성 배지(색만 의미전달 아님 — 텍스트) + 수정 링크(시진 재선택·모름 전환 가능).
    const box = el('div', 'stack--tight stack');
    const badge = el('span', 'today-card__lucky-chip t-label', t('saju.fourPillars'));
    badge.setAttribute('data-emphasis', 'true');
    box.appendChild(badge);
    const edit = el('button', 'btn btn--ghost tap', t('saju.hourEdit'));
    edit.type = 'button';
    edit.addEventListener('click', () => box.replaceWith(editor()));
    box.appendChild(edit);
    return box;
  }
  if (rawHour === 'unknown') return null; // 모름 → 재프롬프트 억제(1급 시민 · 3주 유지)
  return editor(); // 미질문 → 프롬프트 + 시진 select
}

/* ── 수비학 섹션(P6 N1/L2) — 생명수(생일만·무마찰) 항상 + 이름수(영혼수·사명수)는 자발 이름 제공 시.
 * computeNumerology(순수 배선 · 이름→locale nameMap→digit 배열→엔진)만 소비. 텍스트는
 * content/{locale}/numerology.json, 라벨은 i18n numer.* (하드코딩 0). 결정론:
 * pickSeededLine(pool, hashSeed('numer:...:'+birth+':'+n)) — 같은 생일/숫자 = 같은 라인.
 * ★ 불변 #3(PII): 이름은 로컬 전용(getSelfName) · 서버 미전송 · 엔진 미진입(digit 배열만).
 * ★ 불변 #5: 이름 미제공/skip 이어도 생명수는 항상 노출(선입력 강요 0 · skip 1급 시민).
 * @param {object|null} pack loadNumerologyPack 결과(404 → null → 숫자만)
 * @param {string} birth 'YYYY-MM-DD'
 */
function numerologySection(pack, birth) {
  const language = getLanguage();
  const nameState = getSelfName(); // null(미질문) | 'skip' | 문자열(이름)
  const nameStr = typeof nameState === 'string' && nameState !== 'skip' ? nameState : null;
  const num = computeNumerology(birth, nameStr, language);

  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('today.numerology')));

  // 생명수 칩(강조) + 마스터넘버(11/22) 배지(색만 의미전달 금지 → 텍스트).
  const chips = el('div', 'today-card__lucky-values');
  const lpChip = el('span', 'today-card__lucky-chip t-label num', `${t('numer.lifePath')} ${num.lifePath}`);
  lpChip.setAttribute('data-emphasis', 'true');
  chips.appendChild(lpChip);
  if (num.lifePath === 11 || num.lifePath === 22) {
    const master = el('span', 'today-card__lucky-chip t-label', t('numer.masterBadge'));
    master.setAttribute('data-emphasis', 'true');
    chips.appendChild(master);
  }
  section.appendChild(chips);

  // 생명수 해설(결정론). 팩 부재/풀 없음 → 숫자만(graceful).
  const lpPool = pack && pack.lifePath ? pack.lifePath[String(num.lifePath)] : null;
  const lpLine = pickSeededLine(lpPool, hashSeed(`numer:lifepath:${birth}:${num.lifePath}`));
  if (lpLine) section.appendChild(el('p', 't-body', lpLine));

  // 이름 인라인 푸터: supportsName 로케일에서만. 스킴 분기 —
  //   strokes(ko): 성명 4격 수리(원·형·이·정) · pythagorean(vi): 영혼수·사명수.
  // 이름 미제공/skip → 생명수만(선입력 강요 0 · skip 1급, 각 푸터 내부에서 처리).
  if (num.supportsName) {
    const footer =
      nameSchemeOf(language) === 'strokes'
        ? numerologySuriFooter(section, pack, birth, nameState, language)
        : numerologyNameFooter(section, pack, birth, num, nameState);
    if (footer) section.appendChild(footer);
  }
  return section;
}

/**
 * 한글 성명 수리 인라인 영역(strokes 로케일=ko). numerologyNameFooter 와 같은 프롬프트/skip 패턴.
 * 이름 제공 → 4격(원·형·이·정) 카드: 각 격의 81수리 수 n + tier 배지(band 토큰) + suri[tier] 해설.
 *   해설 결정론 픽: suri[tier][n % pool.length](rng0 · 같은 이름=같은 해설). 정격(총운)=강조.
 * ★ PII: 이름은 computeSuri 의 locale 함수에만 전달 · 엔진엔 grids(숫자)만 · 서버·GA4 미전송.
 * @returns {HTMLElement|null} 'skip' 상태면 null(재프롬프트 억제 · 1급 시민)
 */
function numerologySuriFooter(section, pack, birth, nameState, language) {
  const editor = () => {
    const wrap = el('div', 'stack--tight stack');
    wrap.appendChild(el('p', 't-body t-muted', t('numer.suri.namePrompt')));
    const field = el('input', 'input');
    field.type = 'text';
    field.placeholder = t('numer.nameLabel');
    field.setAttribute('aria-label', t('numer.nameLabel'));
    if (typeof nameState === 'string' && nameState !== 'skip') field.value = nameState;
    wrap.appendChild(field);
    const row = el('div', 'stack--tight');
    const save = el('button', 'btn btn--primary tap', t('common.save'));
    save.type = 'button';
    save.addEventListener('click', () => {
      const v = field.value.trim();
      if (!v) return; // 빈 입력 → no-op(프롬프트 유지)
      setSelfName(v);
      section.replaceWith(numerologySection(pack, birth)); // 즉시 수리 반영
    });
    const skip = el('button', 'btn btn--ghost tap', t('numer.nameSkip'));
    skip.type = 'button';
    skip.addEventListener('click', () => {
      setSelfName('skip'); // 재프롬프트 억제(1급 시민)
      section.replaceWith(numerologySection(pack, birth));
    });
    row.appendChild(save);
    row.appendChild(skip);
    wrap.appendChild(row);
    return wrap;
  };

  if (typeof nameState === 'string' && nameState !== 'skip') {
    const suri = computeSuri(nameState, language); // 이름 문자열 → locale → 숫자 → engine
    if (!suri) return editor(); // 비한글 등 → 프롬프트 재노출(다시 입력 유도)
    const box = el('div', 'stack--tight stack');
    box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('numer.suri.title')));
    box.appendChild(el('p', 't-caption t-muted', t('numer.suri.hint')));
    // 4격(원·형·이·정) — 정격(총운)이 마지막·강조.
    const GRIDS = ['won', 'hyeong', 'i', 'jeong'];
    for (const key of GRIDS) {
      const g = suri[key];
      const gridBox = el('div', 'box-alt stack--tight');
      if (key === 'jeong') gridBox.setAttribute('data-emphasis', 'true'); // 총운 강조
      const head = el('div', 'today-card__lucky-row');
      head.appendChild(el('span', 'today-card__lucky-label t-caption t-muted', t('numer.grid.' + key)));
      const vals = el('span', 'today-card__lucky-values');
      vals.appendChild(el('span', 'today-card__lucky-chip t-label num', String(g.n)));
      vals.appendChild(el('span', `band band--${g.tier}`, t('band.' + g.tier)));
      head.appendChild(vals);
      gridBox.appendChild(head);
      // 해설: content suri[tier] 풀에서 격 수 n 을 index 로 결정론 픽(rng0).
      const pool = pack && pack.suri ? pack.suri[g.tier] : null;
      const line = Array.isArray(pool) && pool.length ? pool[g.n % pool.length] : null;
      if (line) gridBox.appendChild(el('p', 't-body', line));
      box.appendChild(gridBox);
    }
    const edit = el('button', 'btn btn--ghost tap', t('numer.nameEdit'));
    edit.type = 'button';
    edit.addEventListener('click', () => box.replaceWith(editor()));
    box.appendChild(edit);
    return box;
  }
  if (nameState === 'skip') return null; // 건너뜀 → 재프롬프트 억제(선입력 강요 0)
  return editor(); // 미질문 → 프롬프트 + 이름 입력
}

/**
 * 수비학 이름 인라인 영역(sajuHourFooter 패턴). 저장 시 setSelfName 후 카드 재렌더.
 * 미질문 → 프롬프트+입력+건너뜀 · 'skip' → null(재프롬프트 억제) · 이름 → 영혼수·사명수+수정.
 * @returns {HTMLElement|null} 'skip' 상태면 null(억제 · 1급 시민)
 */
function numerologyNameFooter(section, pack, birth, num, nameState) {
  const editor = () => {
    const wrap = el('div', 'stack--tight stack');
    wrap.appendChild(el('p', 't-body t-muted', t('numer.namePrompt')));
    const field = el('input', 'input');
    field.type = 'text';
    field.placeholder = t('numer.nameLabel');
    field.setAttribute('aria-label', t('numer.nameLabel'));
    if (typeof nameState === 'string' && nameState !== 'skip') field.value = nameState;
    wrap.appendChild(field);
    const row = el('div', 'stack--tight');
    const save = el('button', 'btn btn--primary tap', t('common.save'));
    save.type = 'button';
    save.addEventListener('click', () => {
      const v = field.value.trim();
      if (!v) return; // 빈 입력 → no-op(프롬프트 유지)
      setSelfName(v);
      section.replaceWith(numerologySection(pack, birth)); // 즉시 이름수 반영(다음 진입도 유지)
    });
    const skip = el('button', 'btn btn--ghost tap', t('numer.nameSkip'));
    skip.type = 'button';
    skip.addEventListener('click', () => {
      setSelfName('skip'); // 재프롬프트 억제(1급 시민)
      section.replaceWith(numerologySection(pack, birth));
    });
    row.appendChild(save);
    row.appendChild(skip);
    wrap.appendChild(row);
    return wrap;
  };

  if (typeof nameState === 'string' && nameState !== 'skip') {
    // 이름 제공 → 영혼수·사명수 섹션 + 수정 링크.
    const box = el('div', 'stack--tight stack');
    if (num.soulUrge != null) {
      const suBox = el('div', 'box-alt stack--tight');
      suBox.appendChild(el('div', 'today-card__section-label t-label t-muted', `${t('numer.soulUrge')} ${num.soulUrge}`));
      const suPool = pack && pack.soulUrge ? pack.soulUrge[String(num.soulUrge)] : null;
      const suLine = pickSeededLine(suPool, hashSeed(`numer:soul:${birth}:${num.soulUrge}`));
      if (suLine) suBox.appendChild(el('p', 't-body', suLine));
      box.appendChild(suBox);
    }
    if (num.expression != null) {
      const exBox = el('div', 'box-alt stack--tight');
      exBox.appendChild(el('div', 'today-card__section-label t-label t-muted', `${t('numer.expression')} ${num.expression}`));
      const exPool = pack && pack.expression ? pack.expression[String(num.expression)] : null;
      const exLine = pickSeededLine(exPool, hashSeed(`numer:expr:${birth}:${num.expression}`));
      if (exLine) exBox.appendChild(el('p', 't-body', exLine));
      box.appendChild(exBox);
    }
    const edit = el('button', 'btn btn--ghost tap', t('numer.nameEdit'));
    edit.type = 'button';
    edit.addEventListener('click', () => box.replaceWith(editor()));
    box.appendChild(edit);
    return box;
  }
  if (nameState === 'skip') return null; // 모름/건너뜀 → 재프롬프트 억제(선입력 강요 0)
  return editor(); // 미질문 → 프롬프트 + 이름 입력
}

/* ── 바이오리듬 섹션(M5) — 신체·감정·지성 리듬(순수 수학·결정론). 라벨/상태어 i18n. */
const BIO_KEYS = ['physical', 'emotional', 'intellectual'];
function biorhythmSection(birth, date) {
  const r = biorhythm(birth, date);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('today.biorhythm')));
  const rows = el('div', 'stack--tight stack');
  for (const key of BIO_KEYS) {
    const val = r[key];
    const band = biorhythmBand(val);
    const row = el('div', 'today-card__lucky-row');
    row.appendChild(el('span', 'today-card__lucky-label t-caption t-muted', t('biorhythm.' + key)));
    const vals = el('span', 'today-card__lucky-values');
    vals.appendChild(el('span', 'today-card__lucky-chip t-label num', (val > 0 ? '+' : '') + val));
    vals.appendChild(el('span', `band band--${band}`, t('band.' + band)));
    row.appendChild(vals);
    rows.appendChild(row);
  }
  section.appendChild(rows);
  return section;
}

/* ── 별자리 오늘의 문구 섹션(M3) — 서양 12궁(월/일). 라벨 i18n·문구 content 팩. */
function starsignSection(birth, date, pack) {
  const sign = starSign(birth);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', `${t('today.starsign')} · ${t('sign.' + sign)}`));
  const pool = pack && pack.signs ? pack.signs[sign] : null;
  const line = pickSeededLine(pool, hashSeed(`starsign:${sign}:${date}`));
  if (line) section.appendChild(el('p', 't-body', line));
  return section;
}

/* ── 띠별 오늘의 문구 섹션(M2) — 계산만 되던 띠(zodiacIndex)를 실활용. 라벨 i18n(KR토끼/VN고양이). */
function zodiacSection(birth, date, pack) {
  const idx = zodiacIndex(birth);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', `${t('today.zodiac')} · ${t('zodiac.' + idx)}`));
  const pool = pack && pack.animals ? pack.animals[String(idx)] : null;
  const line = pickSeededLine(pool, hashSeed(`zodiac:${idx}:${date}`));
  if (line) section.appendChild(el('p', 't-body', line));
  return section;
}

/* ── 타로 오늘의 카드 섹션(M4) — 결정론 draw(생일+날짜). 카드명·의미 content 팩. */
function tarotSection(birth, date, pack) {
  const { card, reversed } = drawTarot(birth, date);
  const info = pack && pack.cards ? pack.cards[card] : null;
  const section = el('section', 'stack--tight stack');
  const name = info && info.name ? info.name : '';
  const orient = t(reversed ? 'tarot.reversed' : 'tarot.upright');
  section.appendChild(el('h2', 't-h2', name ? `${t('today.tarot')} · ${name} (${orient})` : t('today.tarot')));
  const meaning = info ? (reversed ? info.reversed : info.upright) : '';
  if (meaning) section.appendChild(el('p', 't-body', meaning));
  return section;
}

/* ── 관계 다축 섹션(P1 R1~R5) — 궁합 결과 아래 5축 설명(띠·오행·사주·별자리·타로).
 * 엔진 relationAxes(순수·결정론·대칭) 소비만. 텍스트는 content/{locale}/relation-axes.json,
 * 라벨은 i18n relaxes 키(하드코딩 0). gradeLabel(7등급·상황별)은 콘텐츠 팩 소유.
 * text==='' 인 축(팩 부재/풀 없음)은 렌더 스킵(graceful). 조사 마커는 표시 직전 해소. */
const RELAXES_AXES = ['zodiac', 'element', 'saju', 'star', 'tarot'];
/* P2-B2 상황별 축 순서. 친목(bond)=띠·기질 중심, 소개팅(date)=별자리·타로 중심. 기본=현행. */
const RELAXES_ORDER = {
  bond: ['zodiac', 'saju', 'element', 'star', 'tarot'],
  date: ['star', 'tarot', 'element', 'zodiac', 'saju'],
};
function relationAxesSection(rax, gradeLabel, situation) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('relaxes.title')));

  // 7등급 라벨(상황별) — 강조 배지 한 줄(색만 의미전달 금지 → data-emphasis + 텍스트).
  if (gradeLabel) {
    const badge = el('div', 'stack--tight');
    badge.appendChild(el('span', 'today-card__lucky-chip t-label', gradeLabel));
    badge.firstChild.setAttribute('data-emphasis', 'true');
    section.appendChild(badge);
  }

  const byAxis = new Map((rax && Array.isArray(rax.axes) ? rax.axes : []).map((a) => [a.axis, a]));
  const order = RELAXES_ORDER[situation] || RELAXES_AXES;
  for (const axis of order) {
    const a = byAxis.get(axis);
    if (!a) continue;
    const text = applyLocaleText(a.text || '', getLanguage());
    if (!text) continue; // 팩 부재/풀 없음 → 스킵(graceful)
    const box = el('div', 'box-alt stack--tight');
    box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('relaxes.' + axis)));
    box.appendChild(el('p', 't-body', text));
    section.appendChild(box);
  }
  return section;
}

/* ── W2 시각화·CTA 재배선 헬퍼(가드레일 3칙) ────────────────────────
 * 순수 시각화(charts.js)·순수 매핑(signal.js) 소비만. 라벨은 전부 t()(하드코딩 0).
 * 시각화 전속(계약 3-②): 정렬막대=소개팅+친목 2곳 · 오행휠=심심 전속 · 좌석맵=모임 전속.
 * 히어로 1+1(계약 3-② 요약): 카테고리당 히어로 1개 + 배지 1개. 초과 축은 moreDetails 접기. */

/* 카테고리 리드 동사(계약 3-① · lumi-signal-map.md). 리드 블록은 카테고리 고유 동사 전속. */
const LEAD_KEY = {
  work: 'signal.lead.work',
  bond: 'signal.lead.bond',
  date: 'signal.lead.date',
  party: 'signal.lead.party',
  bored: 'signal.lead.bored',
};
function leadSection(cat) {
  const key = LEAD_KEY[cat];
  if (!key) return null;
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('p', 'signal-lead t-h2', t(key)));
  return section;
}

/* 초과 축 접기(계약 3-② "더 보기") — <details>/<summary> 네이티브 토글(reduced-motion 무관). */
function moreDetails(summaryLabel, children) {
  const kids = (Array.isArray(children) ? children : [children]).filter(Boolean);
  if (kids.length === 0) return null;
  const d = document.createElement('details');
  d.className = 'more-details';
  const s = document.createElement('summary');
  s.className = 'more-details__summary t-label t-muted tap';
  s.textContent = summaryLabel;
  d.appendChild(s);
  const body = el('div', 'stack');
  body.append(...kids);
  d.appendChild(body);
  return d;
}

/* 5축 정렬막대 히어로(소개팅·친목 2곳 전속). relationAxes → items(방향) → sortedBars SVG.
 * 방향 매핑은 signal.axesToBarItems(엔진 AXIS_DIRECTION 미러·읽기). ariaLabel=방향 수치 요약(계약 5).
 * @param {object} [opts]
 * @param {number} [opts.lockedCount] Task B2(comp 3c): >0 이면 하위 축을 시각적으로 블러(프로스트
 *   스크림)하고 잠금 배지("깊은 신호 {n}개") 오버레이. ★ 표시 전용 — 5축 전부 계산·렌더(데이터 동일),
 *   점수/티저잠금/리포트 게이트 무접촉. 상호작용 없음(pointer-events:none · 실제 퍼널은 하단 티저). */
function axesBarsSection(rax, titleKey, opts = {}) {
  const items = axesToBarItems(rax, (axis) => t('relaxes.' + axis));
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t(titleKey)));
  if (items.length === 0) return section;
  const counts = directionCounts(items);
  const aria = t('signal.bars.aria', { up: counts.up, flat: counts.flat, down: counts.down });
  const holder = el('div', 'chart-holder');
  holder.innerHTML = sortedBars({ items, ariaLabel: aria }); // charts.js 가 라벨/aria esc
  if (opts.lockedCount && opts.lockedCount > 0) {
    // 표시 전용 인라인 잠금: 상위 2축 선명 + 하위 축 프로스트 스크림 + 잠금 배지(comp 3c).
    const locked = el('div', 'axis-locked');
    locked.appendChild(holder);
    const scrim = el('div', 'axis-lock-scrim');
    scrim.setAttribute('aria-hidden', 'true'); // 의미(5축)는 SVG aria-label 이 이미 전달(중복 낭독 방지)
    const badge = el('span', 'axis-lock-badge');
    badge.appendChild(sectionIcon('lock', { size: 14, className: 'axis-lock-badge__icon' })); // F2: 자물쇠 SVG(currentColor=라일락)
    badge.appendChild(el('span', 'axis-lock-badge__text t-label', t('signal.bars.locked', { n: opts.lockedCount })));
    scrim.appendChild(badge);
    locked.appendChild(scrim);
    section.appendChild(locked);
  } else {
    section.appendChild(holder);
  }
  return section;
}

/* ── V6-2 소개팅(date) 무료 6블록 — 표시 계층·콘텐츠만(engine/시드/퍼널 무접촉) ──
 * 전부 기존 엔진 출력(relationAxes·generatePairwise band·daily-people)을 "읽기만" 한다.
 * 신규 엔진 0 · 격리 salt(date:temp: / :approach 재사용) · rng 미소비(웹 결정론 pickSeededLine). */

/* 블록②: 오늘의 온도 — 두 사람 오행 관계(relationAxes element 축 key)를 소개팅 렌즈 문장으로.
 * 엔진이 이미 산출한 element 방향 key(aFeedsB/…/neutral)를 읽어, 신규 콘텐츠 풀
 * relation-axes.json dateTemp[key] 에서 결정론 1픽(격리 salt date:temp: · rng 미소비 · 엔진 미변경). */
function dateTempSection(rax, sortedKey, ctx, axesPack) {
  const elAxis = rax && Array.isArray(rax.axes) ? rax.axes.find((a) => a.axis === 'element') : null;
  const key = (elAxis && elAxis.key) || 'neutral';
  const pool = axesPack && axesPack.dateTemp && Array.isArray(axesPack.dateTemp[key]) ? axesPack.dateTemp[key] : [];
  const line = applyLocaleText(pickSeededLine(pool, hashSeed('date:temp:' + sortedKey + ':' + ctx)), getLanguage());
  if (!line) return null; // 팩 부재 → graceful 스킵
  const section = el('section', 'date-temp card stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.dateTemp.title')));
  section.appendChild(el('p', 't-body', line));
  return section;
}

/* V6-2b D2 컴프 3c: 소개팅 케미 5축 카드(블러형·컴프 마스터 복원). 공개 2축(선명 진행바) +
 * 잠금 3축(블러 + 자물쇠 오버레이 + "남은 분석 N개"). ★ 퍼널 경계 불변: 공개/잠금 축·잠금 개수는
 * 기존 RELAXES_ORDER.date slice(0,2)/slice(2) 유지, 유료 언락 = onUnlock(리포트 CTA 스크롤·기존
 * track('teaser_unlock_tap')) 그대로. 표시만 블러. 5축 값·방향 = relationAxes(엔진) 읽기 →
 * 밴드(good/mid/caution)로 색·진행바. 신규 엔진/시드 0(axisDisplayScore=web 표시값·hashSeed). */
const DATE_CHEMI_LABEL_KEYS = ['talk', 'taste', 'energy', 'values', 'distance'];
/* 표시 전용 축 점수(엔진 미변경·시드 무접촉) — 방향(engine AXIS_DIRECTION 미러)을 밴드로,
 * 밴드 내 결정론 표시값을 web hashSeed 로 뽑는다. 의미는 밴드(방향)가 전달, 숫자는 장식.
 * up→good(72~90)·flat→mid(58~69)·down→caution(45~57). 같은 페어·날·축이면 동일값. */
function axisDisplayScore(direction, axis, sortedKey, ctx) {
  const ranges = { up: [72, 90], flat: [58, 69], down: [45, 57] };
  const [lo, hi] = ranges[direction] || ranges.flat;
  const span = hi - lo + 1;
  const h = hashSeed('dateaxis:' + axis + ':' + sortedKey + ':' + ctx);
  return lo + (((h % span) + span) % span);
}
function dateChemiAxesCard(rax, sortedKey, ctx, { onUnlock } = {}) {
  const order = RELAXES_ORDER.date || RELAXES_AXES;
  const byAxis = new Map((rax && Array.isArray(rax.axes) ? rax.axes : []).map((a) => [a.axis, a]));
  const rows = order.map((axis, i) => {
    const a = byAxis.get(axis);
    const dir = a ? axisDirection(axis, a.key) : 'flat';
    const band = dir === 'up' ? 'good' : dir === 'down' ? 'caution' : 'mid';
    const score = axisDisplayScore(dir, axis, sortedKey, ctx);
    return { label: t('signal.dateChemi.axis.' + DATE_CHEMI_LABEL_KEYS[i]), band, score };
  });
  const publicRows = rows.slice(0, 2); // 공개 2축(퍼널 경계: slice 유지)
  const lockedRows = rows.slice(2); // 잠금 3축

  const section = el('section', 'date-chemi card stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.dateChemi.title')));

  const buildRow = (r) => {
    const row = el('div', 'date-chemi__row');
    row.appendChild(el('span', 'date-chemi__label t-caption t-muted', r.label));
    const trackEl = el('div', 'date-chemi__track');
    trackEl.setAttribute('role', 'img');
    trackEl.setAttribute('aria-label', r.label + ' ' + r.score); // 값+라벨 병기(색 단독 금지)
    const fill = el('div', 'date-chemi__fill date-chemi__fill--' + r.band);
    fill.style.width = r.score + '%'; // 데이터값(hex 아님) — 인라인 hex 0 유지
    trackEl.appendChild(fill);
    row.appendChild(trackEl);
    row.appendChild(el('span', 'date-chemi__val t-body', String(r.score)));
    return row;
  };

  for (const r of publicRows) section.appendChild(buildRow(r));

  if (lockedRows.length > 0) {
    const lockWrap = el('div', 'date-chemi__locked');
    const blur = el('div', 'date-chemi__blur stack--tight stack');
    blur.setAttribute('aria-hidden', 'true'); // 블러 축은 스크린리더 무음(공개 2축 aria 로 의미 전달)
    for (const r of lockedRows) blur.appendChild(buildRow(r));
    lockWrap.appendChild(blur);
    // 오버레이: 자물쇠 + "남은 분석 N개". onUnlock 있으면 버튼(리포트 CTA 스크롤·퍼널 이벤트 유지).
    const overlay =
      typeof onUnlock === 'function'
        ? el('button', 'date-chemi__lock-overlay tap')
        : el('div', 'date-chemi__lock-overlay');
    if (typeof onUnlock === 'function') {
      overlay.type = 'button';
      overlay.addEventListener('click', () => {
        track('teaser_unlock_tap', { situation: 'date' });
        onUnlock();
      });
    }
    overlay.appendChild(sectionIcon('lock', { size: 16, className: 'date-chemi__lock-icon' }));
    overlay.appendChild(
      el('span', 'date-chemi__lock-badge t-label', t('signal.teaser.locked', { n: lockedRows.length }))
    );
    lockWrap.appendChild(overlay);
    section.appendChild(lockWrap);
  }
  return section;
}

/* 블록④: 오늘 다가가기 좋은 순간 — daily-people(partner 셀) 결정론 픽(:approach salt 재사용).
 * ★ curious 와 동일 salt·동일 pickDailyPeopleLine — 신규 salt/콘텐츠 0, curious 렌더 무접촉(순수 읽기). */
function dateApproachSection(dailyPack, band, aId, bId, ctx) {
  const line = pickDailyPeopleLine(dailyPack, band, 'partner', aId, bId, ctx, ':approach');
  if (!line) return null;
  const section = el('section', 'date-approach card stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.dateApproach.title')));
  section.appendChild(el('p', 't-caption t-muted', t('signal.dateApproach.sub')));
  section.appendChild(el('p', 't-body', line));
  return section;
}

/* ── 오늘 결과 시그니처 3요소(콤프 1d 632-691) — 표시 계층만·엔진/시드 무접촉 ──
 * 모두 기존 계산 출력을 "읽기만" 한다: sajuProfile.counts(도넛)·personToMeet/generatePairwise
 * (만나면 좋을 사람)·goodDirection/daily.timeline(방향·시간 칩). 신규 엔진/시드 0. */

/* #1 오행 밸런스 도넛(콤프 644-659) — elementWheel(심심 전속·재사용) + 5행 범례.
 * counts 는 sajuProfile(birth).counts(접힌 "사주 오행" 섹션과 동일 출처). 범례 도트=primary
 * 토큰 단색 + 보유 비율 opacity(휠과 동일 언어·§9 데이터=band/primary). 의미는 라벨+수치 텍스트가
 * 전달(도트 aria-hidden·색 단독 금지). 라벨은 element.*(t()). */
/* G1(V6-5): 오행 counts → 결정론 상태어 키(순수·엔진/시드 무접촉). 지배 원소 비율 + 공(0) 원소 수로
 * balanced(고르게)·leaning(한쪽 강함)·mixed(중간) 판정. 합 0이면 null(상태어 생략). */
function wheelStatusKey(counts) {
  const vals = SAJU_ELEMENTS.map((e) => Math.max(0, Number((counts || {})[e]) || 0));
  const total = vals.reduce((s, v) => s + v, 0);
  if (total <= 0) return null;
  const maxV = Math.max(...vals);
  const zeros = vals.filter((v) => v === 0).length;
  const ratio = maxV / total;
  if (ratio >= 0.45 || zeros >= 3) return 'leaning';
  if (ratio <= 0.3 && zeros <= 1) return 'balanced';
  return 'mixed';
}

function todayElementSection(birth) {
  const profile = sajuProfile(birth);
  const counts = profile && profile.counts ? profile.counts : {};
  const labels = {};
  for (const e of SAJU_ELEMENTS) labels[e] = t('element.' + e);
  const section = el('section', 'today-element card stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.wheel.title')));
  section.appendChild(el('p', 't-caption t-muted', t('today.elementBalanceSub')));

  // G1(V6-5): 컴프 1d 도넛 중앙 상태어 — counts 분산 기반 결정론 상태(순수·web 계층·엔진 무접촉).
  //   지배 원소 비율/공(0) 개수로 balanced/mixed/leaning 판정 → 상태 문구 t()(색 단독 아님·텍스트 전달).
  const statusKey = wheelStatusKey(counts);
  if (statusKey) {
    const st = el('p', 'today-element__status t-body', t('signal.wheel.status.' + statusKey));
    section.appendChild(st);
  }

  const body = el('div', 'today-element__body');
  const chartHolder = el('div', 'chart-holder today-element__chart');
  const aria = t('signal.wheel.aria', { element: t('element.' + (profile.dominant || 'wood')) });
  chartHolder.innerHTML = elementWheel({ counts, ariaLabel: aria, labels });
  body.appendChild(chartHolder);

  // 범례: 목/화/토/금/수 라벨 + 수치(휠과 동일 counts). 도트 opacity=보유 비율(휠 산식 echo).
  const vals = SAJU_ELEMENTS.map((e) => Math.max(0, Math.round(Number(counts[e]) || 0)));
  const maxV = Math.max(0, ...vals);
  const legend = el('ul', 'today-element__legend');
  SAJU_ELEMENTS.forEach((e, i) => {
    const v = vals[i];
    const li = el('li', 'today-element__legend-row');
    const dot = el('span', 'today-element__legend-dot');
    dot.setAttribute('aria-hidden', 'true'); // 의미는 아래 라벨+수치 텍스트가 전달(색 단독 금지)
    dot.style.opacity = String(maxV > 0 && v > 0 ? Math.max(0.22, Math.min(1, 0.22 + 0.78 * (v / maxV))) : 0.12);
    const name = el('span', 'today-element__legend-name t-body', labels[e]);
    const cnt = el('span', 'today-element__legend-count t-body num', String(v));
    li.append(dot, name, cnt);
    legend.appendChild(li);
  });
  body.appendChild(legend);
  section.appendChild(body);
  return section;
}

/* #2 오늘 만나면 좋을 사람(콤프 662-670) — 육합 배지(personToMeet=bestChemistryType 재사용) +
 * (있으면) 오늘 최고 케미 저장 사람 1행(아바타+이름+밴드 도트+점수). self=진입 생일 Person.
 * 저장 0명/궁합 불가면 배지만(강요 0·불변 #5). 신규 엔진 0(generatePairwise 재사용·score만). */
function todayMeetSection(self, date) {
  const meet = personToMeet(self, date); // { zodiac, element } — 육합 파트너 유형(정체성 0)
  const section = el('section', 'today-meet card stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('scenario.sec.person')));
  const badgeRow = el('div', 'stack--tight');
  const badge = el('span', 'today-card__lucky-chip t-label', t('zodiac.' + meet.zodiac));
  badge.setAttribute('data-emphasis', 'true'); // 색 단독 금지 → 띠명 텍스트 병기
  badgeRow.appendChild(badge);
  section.appendChild(badgeRow);
  section.appendChild(
    el('p', 't-body', t('summon.line', { zodiac: t('zodiac.' + meet.zodiac), element: t('element.' + meet.element) }))
  );
  const row = todayMeetTopPerson(self, date);
  if (row) {
    section.appendChild(row);
  } else {
    // G2(V6-5): 저장 0명 빈상태 — 부드러운 안내(강요 0·불변 #5). 육합 배지는 위에 유지.
    section.appendChild(el('p', 'today-meet__empty t-caption t-muted', t('today.meetEmpty')));
  }
  return section;
}

/* 오늘 최고 케미 저장 사람 1행 — daily-people 와 동일 경로(generatePairwise·score). memo(하루 고정).
 * self=진입 생일 Person. 저장 0명이면 null. 아바타(P3)+이름+밴드 도트+점수(색+숫자 병기). */
function todayMeetTopPerson(self, date) {
  const saved = listPeople().filter((p) => p && p.birth);
  if (saved.length === 0) return null;
  const enginePack = { chemistry: [] };
  const sortedIds = saved.map((p) => personFromRaw(p).id).sort().join(',');
  const top = memo(`today-meet:${date}:${self.id}:${sortedIds}`, () => {
    let best = null;
    for (const raw of saved) {
      const pw = generatePairwise(self, personFromRaw(raw), date, enginePack);
      if (!best || pw.score > best.score) {
        best = { nickname: raw.nickname || t('people.anonymous'), score: pw.score, band: pw.band };
      }
    }
    return best;
  });
  if (!top) return null;
  const row = el('div', 'today-meet__person');
  row.appendChild(personAvatar(top.nickname, top.band)); // P3 아바타(band 배경·이니셜)
  row.appendChild(el('span', 'today-meet__person-name t-body', top.nickname));
  const scoreBox = el('div', 'today-meet__person-score');
  const dot = el('span', 'band-dot-swatch band-dot-swatch--' + top.band);
  dot.setAttribute('aria-hidden', 'true');
  const num = el('span', 'today-meet__person-num num', String(top.score));
  num.setAttribute('aria-label', `${top.nickname} · ${t('people.todayScore', { score: top.score })} · ${bandLabel(top.band)}`);
  scoreBox.append(dot, num);
  row.appendChild(scoreBox);
  return row;
}

/* #3 방향·장소 칩(컴프 1d §6 727-736: "오늘 좋은 방향과 장소" + 4칩 = 방향1·장소2·시간1) —
 * 방향 = goodDirection(오행→방위·순수·재사용), 장소 2 = scenario bored.place 풀 재사용(dead content 부활)
 * · luckyPlace(결정론 픽·기존 순수 함수)로 첫 픽 + 격리 web salt 로 distinct 둘째 픽(신규 엔진 0·산식/시드 무변경),
 * 시간 1 = daily.timeline 최고 슬롯. place 엔트리는 {chip,detail} — 칩은 chip(짧은 pill·긴 detail 은 보존).
 * @param {object} [scenarioPack] loadScenarioPack 결과(bored.place 풀 소스) */
function todayDirectionSection(self, date, daily, scenarioPack) {
  const chips = [];
  // 방향 1
  const dirKey = goodDirection(self, date); // 'east'|'west'|'south'|'north'|'center'
  chips.push(t('scenario.dir.' + dirKey));
  // 장소 2 (bored.place 풀 재사용 · luckyPlace 결정론 + distinct 둘째 픽)
  const placePool = scenarioPack && scenarioPack.bored && Array.isArray(scenarioPack.bored.place)
    ? scenarioPack.bored.place : [];
  if (placePool.length) {
    const n = placePool.length;
    const chipOf = (e) => (e && typeof e === 'object' ? e.chip : e); // {chip,detail} 우선·레거시 string 관용
    const i1 = luckyPlace(self, date, n); // 기존 순수 픽(엔진 무변경)
    const c1 = chipOf(placePool[i1]);
    if (c1) chips.push(c1);
    if (n > 1) {
      // 둘째 픽은 i1 과 항상 distinct(격리 web salt·결정론·엔진 미변경): step ∈ [1..n-1]
      const step = 1 + (hashSeed('today:place2:' + self.id + ':' + date) % (n - 1));
      const c2 = chipOf(placePool[(i1 + step) % n]);
      if (c2) chips.push(c2);
    }
  }
  // 시간 1
  if (daily && Array.isArray(daily.timeline) && daily.timeline.length > 0) {
    let bestSlot = null;
    for (const s of daily.timeline) {
      if (!s || typeof s.score !== 'number') continue;
      if (!bestSlot || s.score > bestSlot.score) bestSlot = s;
    }
    if (bestSlot && typeof bestSlot.slot === 'string') chips.push(slotLabel(bestSlot.slot));
  }
  if (chips.length === 0) return null;
  const section = el('section', 'today-chips-section stack--tight stack');
  section.appendChild(el('p', 'today-chips-caption t-caption t-muted', t('today.directionPlace')));
  const wrap = el('div', 'today-chips');
  for (const c of chips) wrap.appendChild(el('span', 'today-chip t-body', c));
  section.appendChild(wrap);
  return section;
}

/* 사람 점수 행(W2-6): 밴드 도트(🟢🟡🔴·구조 토큰) + 표시명 + 숫자 병기(색 단독 금지·계약 5).
 * 도트는 aria-hidden(장식) — 의미는 숫자 + 밴드 라벨(aria-label)로 전달. */
function personScoreRow(name, score) {
  const band = toBand(score);
  const row = el('div', 'today-card__lucky-row');
  // 밴드 컬러 스와치(P3 홈과 동일 언어 · 색+숫자 병기 · §9 데이터=band). 이모지 도트 대신 정제된 원.
  const dot = el('span', 'band-dot-swatch band-dot-swatch--' + band);
  dot.setAttribute('aria-hidden', 'true');
  const nameEl = el('span', 'today-card__lucky-label t-body', name);
  const scoreEl = el('span', 'today-card__lucky-chip t-label num', String(score));
  scoreEl.setAttribute('aria-label', `${name} · ${score} · ${bandLabel(band)}`);
  row.append(dot, nameEl, scoreEl);
  return row;
}

/* G6(V6-5): 회사 3b 빈 로스터(work 저장 0명) 폴백 — 순위표 대신 부드러운 안내(강요 0·불변 #5). */
function workRankEmptySection() {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.coworker.rankTitle')));
  const card = el('div', 'card empty-state');
  card.appendChild(el('p', 't-body t-muted', t('signal.coworker.empty')));
  section.appendChild(card);
  return section;
}

/* W2-3 / Task A 회사 "오늘 동료 케미 랭킹" — 저장된 work relation 사람들의 오늘 케미(ctx=date).
 * comp 3b: 순위 + 이름 + 한줄(daily-people work 셀) + band 도트 + 점수 행 카드(.work-rank).
 * 결정론: memo(coworker:정렬id:date)=케미 · A1 한줄은 fillDailyPeople 와 동일 시드/셀 경로(같은 날 동일).
 * generatePairwise 는 내부 정렬 대칭 → 입력 순서 무관. 신규 엔진 0(전부 재사용).
 * 저장된 work 사람 0명이면 빈 로스터 폴백(G6·강요 아님·불변 #5). */
async function coworkerRankingSection(self, date) {
  const workPeople = listPeople().filter((p) => p && p.birth && p.relation === 'work');
  if (workPeople.length === 0) return workRankEmptySection(); // G6(V6-5): 빈 로스터 부드러운 안내
  const language = getLanguage();
  const dpPack = await loadDailyPeoplePack(language); // A1 한줄(band×work 셀) — fillDailyPeople 와 동일 출처
  const enginePack = { chemistry: [] };
  const rows = workPeople
    .map((p) => {
      const tp = personFromRaw({ id: `p:${p.birth}:${p.nickname || ''}`, birth: p.birth, nickname: p.nickname });
      const key = [self.id, tp.id].sort().join('|');
      const pw = memo(`coworker:${key}:${date}`, () => generatePairwise(self, tp, date, enginePack));
      // A1 한줄: daily-people 팩 work relation 셀 결정론 픽(fillDailyPeople 와 동일 시드).
      const cell = dpPack && dpPack[pw.band] && Array.isArray(dpPack[pw.band].work) ? dpPack[pw.band].work : [];
      const seed = hashSeed(`${self.id}-${tp.id}:${date}`);
      const line = cell.length ? cell[((seed % cell.length) + cell.length) % cell.length] : '';
      return { name: p.nickname || t('people.anonymous'), score: pw.score, band: pw.band, line };
    })
    .sort((a, b) => b.score - a.score); // 케미 내림차순
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.coworker.rankTitle')));
  const card = el('div', 'card work-rank');
  rows.forEach((r, i) => {
    const row = el('div', 'work-rank__row');
    row.appendChild(el('span', 'work-rank__rank t-caption t-faint num', String(i + 1)));
    row.appendChild(el('span', 'work-rank__name t-label', r.name));
    if (r.line) row.appendChild(el('span', 'work-rank__line t-caption t-muted', r.line));
    const dot = el('span', 'band-dot-swatch band-dot-swatch--' + r.band); // 색+숫자 병기(§7.4)
    dot.setAttribute('aria-hidden', 'true');
    const scoreEl = el('span', 'work-rank__score t-h2 num', String(r.score));
    scoreEl.setAttribute('aria-label', `${r.name} · ${r.score} · ${bandLabel(r.band)}`);
    row.append(dot, scoreEl);
    card.appendChild(row);
  });
  section.appendChild(card);
  return section;
}

/* W2-5 행동 카드(계약 3-③): scenario[cat].ment 셀 → ActionMentCard(카테고리 동사 톤 소유).
 * displayName: 친목=상대 표시명(실명) · 심심/회사=카테고리 일반 주어(t()·PII 아님).
 * 결정론: seed(=hashSeed) 로 ment 인덱스 고정(같은 페어/날 동일). ment 없으면 null(graceful).
 * @param {'bored'|'work'|'friend'} cat
 * @param {object} scenarioPack loadScenarioPack 결과
 * @param {string} displayName {A} 치환값
 * @param {number} seed ment 인덱스 시드
 * @param {object} [signals] (O6 파일럿) 교차 신호 키맵({zodiac,element,saju,star,tarot}+band).
 *   주어지고 scenarioPack[cat].mentWhen 이 있으면 격리 스트림으로 조건 셀 픽(pickActionMentCell),
 *   매치 없음/부재 → 기존 base ment 픽(바이트 동일·freeze). 미전달 → 항상 base(현행).
 */
function actionMentSection(cat, scenarioPack, displayName, seed, signals) {
  const cell = pickActionMentCell(cat, scenarioPack, seed, signals);
  if (!cell) return null;
  return ActionMentCard({
    displayName,
    mentText: cell.line || '',
    copyText: cell.copy || '',
    locale: getLanguage(),
    title: t('signal.action.title'),
    copyLabel: t('signal.action.copy'),
    copiedLabel: t('signal.action.copied'),
    copyAriaLabel: t('signal.action.copyAria'),
    category: cat,
    onCopy: () => track('action_ment_copy', { category: cat }),
  });
}

/* 솔로 카테고리 일반 주어(PII 아님 · t()). 심심="그 사람" · 회사="동료". */
const ACTION_SUBJECT_KEY = { bored: 'signal.action.subjectBored', work: 'signal.action.subjectWork' };

/* W2-5 솔로(심심·회사) 저장 CTA — 이 생일이 이 기기의 self 로 저장돼 있으면 "저장됨 · 수정" 힌트,
 * 아니면 아무것도(getSoloUser 가 reveal 시 이미 setSelfBirth 부산물 저장 · 불변 #5 강요 아님).
 * 사람(제3자) 저장이 아닌 "내 정보" 저장 상태 노출 — 솔로 화면의 부산물 저장 셀. */
function soloSaveCta() {
  return selfSavedHint(); // getSelfBirth 있으면 "내 정보 저장됨 · 수정"(#/settings), 없으면 null
}

/* ── P11 W4 친목(bond) 우정 프레이밍 헬퍼 ─────────────────────────────
 * 소개팅(date)=이성 궁합(기존 generatePairwise+relationAxes 5축 연애 렌즈 유지·회귀 0),
 * 친목(bond)=우정 프레이밍(연인 궁합·연애 문구 미사용). 두 상황 모두 같은 엔진(generatePairwise)
 * 을 **읽기만** 하고, 차이는 web 레시피(어떤 블록·어떤 콘텐츠 렌즈)로만 낸다(불변 #1).
 * ★ 성별(getSelfGender)은 로컬 전용·엔진 미진입 — 오직 동성/이성 친구 문구 선택에만 흐른다.
 *   상대 성별은 저장하지 않는다(진입 세션 임시 지역 변수만 · 제3자 미수집).
 * ★ 결정론(시드 계약 무접촉): 우정 콘텐츠 픽은 hashSeed('friend:...:'+정렬페어+':'+ctx) 격리
 *   인덱스(같은 페어/날 동일). generatePairwise/relationAxes 의 기존 시드는 그대로 재사용. */

/** self·상대(임시) 성별 → 프레이밍 풀 키. 둘 다 male/female 로 알 때만 동성/이성, 그 외 중립. */
function friendGenderKey(selfG, targetG) {
  const binary = (g) => g === 'male' || g === 'female';
  if (binary(selfG) && binary(targetG)) return selfG === targetG ? 'sameGender' : 'diffGender';
  return 'neutral';
}

/* O6 파일럿 — 친목 행동 카드 조건 신호(signals): relationAxisKeys(엔진·순수·대칭) 5축 키맵 + band.
 * composer.pickConditional 이 이 signals 로 scenario.friend.mentWhen 조건 셀을 필터한다.
 * rng 미소비(축 키 파생만)·PII/성별 무관 — 궁합 5축(띠합·오행·사주·별자리·타로) 구조 키만 흐른다. */
function friendMentSignals(selfP, partnerP, ctx, score) {
  const sig = {};
  for (const k of relationAxisKeys(selfP, partnerP, ctx)) sig[k.axis] = k.key;
  sig.band = toBand(score);
  return sig;
}

/* 우정 지수 — generatePairwise score 재사용, 라벨은 "우정 지수"(연애 아님) + band별 friend.index 한 줄. */
function friendIndexSection(score, friend) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('scenario.sec.friendIndex')));
  section.appendChild(ScoreGauge({ score, bandLabel, size: 'display', ariaLabel: t('scenario.sec.friendIndex') }));
  const line = bandLinePick(friend && friend.index, score); // toBand(score) → 밴드 풀 결정론 픽
  if (line) section.appendChild(el('p', 't-body', line));
  return section;
}

/* 동성/이성 친구 프레이밍 — self 성별(getSelfGender·로컬 전용) + 상대 성별(임시 세션·비저장).
 * self 미질문 → 인라인 프롬프트(강요0·skip 1급·설정 편집)·그동안 중립 문구로 graceful.
 * ★ targetGender 는 이 함수 지역 변수로만 존재 → localStorage/서버/엔진에 절대 저장·전송 0(제3자 미수집). */
function friendGenderSection(friend, sortedKey, ctx, { showSelfPrompt = true } = {}) {
  // V6-2b 컴프 3a: 자기 성별 입력이 헤더 칩(bondGenderChips)으로 이동한 경로(showSelfPrompt=false)에서
  //   self 미선택이면 이 섹션은 생략(헤더가 단일 진입 — 자기 성별 이중 프롬프트 방지). self 설정 후엔
  //   상대 성별 토글 + 동성/이성 문구만 렌더(P11 우정 렌즈 보존).
  if (!showSelfPrompt && getSelfGender() === null) return null;
  const section = el('section', 'stack--tight stack');
  let targetGender = null; // 진입 세션 임시 — 제3자 성별 저장 0(로컬/서버/엔진 미유입)
  const draw = () => {
    section.replaceChildren();
    section.appendChild(el('h2', 't-h2', t('scenario.sec.friendGender')));
    const selfG = getSelfGender(); // 'male'|'female'|'other'|'skip'|null — 로컬 전용
    if (selfG === null) {
      // self 성별 미질문 → 인라인 프롬프트(강요0). 답 전엔 중립 문구로 전 기능 동작.
      section.appendChild(el('p', 't-body t-muted', t('gender.prompt')));
      const row = el('div', 'stack--tight');
      for (const g of ['male', 'female', 'other', 'skip']) {
        const b = el('button', 'btn btn--ghost tap', t('gender.' + g));
        b.type = 'button';
        b.addEventListener('click', () => {
          setSelfGender(g); // 본인 성별만 로컬 저장(setSelfGender) · 서버/엔진 미전송
          draw();
        });
        row.appendChild(b);
      }
      section.appendChild(row);
      const neutralLine = pickSeededLine(friend && friend.neutral, hashSeed('friend:gender:' + sortedKey + ':' + ctx + ':neutral'));
      if (neutralLine) section.appendChild(el('p', 't-body', neutralLine));
      return;
    }
    // self 응답(값 또는 skip) → 상대 성별 임시 선택 + 동성/이성/중립 문구.
    section.appendChild(el('p', 't-caption t-faint', t('gender.targetPrompt')));
    const trow = el('div', 'stack--tight');
    for (const g of ['male', 'female', 'other']) {
      const b = el('button', 'btn btn--ghost tap', t('gender.' + g));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(targetGender === g));
      b.addEventListener('click', () => {
        targetGender = targetGender === g ? null : g; // 임시 토글 — 저장 없음
        draw();
      });
      trow.appendChild(b);
    }
    section.appendChild(trow);
    const key = friendGenderKey(selfG, targetGender);
    const line = pickSeededLine(friend && friend[key], hashSeed('friend:gender:' + sortedKey + ':' + ctx + ':' + key));
    if (line) section.appendChild(el('p', 't-body', line));
  };
  draw();
  return section;
}

/* V6-2b 컴프 3a: 친목 헤더 성별 칩 3개(남/여/미선택) + 힌트. 자기 성별 로컬 seam(setSelfGender·
 * 서버/엔진/GA4 미유입·불변 #1). 클릭 시 setSelfGender + 활성 상태만 갱신(로컬·재렌더 없음).
 * 색 단독 금지(텍스트 라벨) · 힌트 = "고르면 우정 케미 더 정확히"(정보성·강요 0). */
function bondGenderChips() {
  const wrap = el('div', 'bond-gender stack--tight');
  const row = el('div', 'bond-gender__chips');
  const opts = [
    { g: 'male', key: 'signal.bondGender.male' },
    { g: 'female', key: 'signal.bondGender.female' },
    { g: null, key: 'signal.bondGender.unset' }, // 미선택 → skip(opt-out)
  ];
  const chips = [];
  const sync = () => {
    const cur = getSelfGender();
    const activeG = cur === 'male' ? 'male' : cur === 'female' ? 'female' : null;
    for (const c of chips) {
      const on = c.g === activeG;
      c.btn.classList.toggle('bond-gender__chip--on', on);
      c.btn.setAttribute('aria-pressed', String(on));
    }
  };
  for (const o of opts) {
    const btn = el('button', 'bond-gender__chip tap', t(o.key));
    btn.type = 'button';
    btn.addEventListener('click', () => {
      setSelfGender(o.g === null ? 'skip' : o.g); // 로컬 전용 · 미선택=skip
      sync();
    });
    chips.push({ g: o.g, btn });
    row.appendChild(btn);
  }
  wrap.appendChild(row);
  wrap.appendChild(el('p', 'bond-gender__hint t-caption t-faint', t('signal.bondGender.hint')));
  sync();
  return wrap;
}

/**
 * v5 §C 친목 히어로 — 성향 케미 카드 2장(플레이풀·카드형). 5축 정렬막대(=소개팅 전속·가드레일)와
 * 시각화를 분리해 두 화면이 다른 공간으로 읽히게 한다. friend.trait 풀에서 결정론 2줄 픽(중복 회피).
 * 카드 텍스처(box-alt 그리드)로 소개팅 막대와 구분. 풀 1개면 1장(graceful). 하드코딩 0(scenario.sec.trait).
 * ★ 시드/결정론: 첫 카드 salt='friend:trait:'(기존 성향줄과 동일 — 문구 일관)·둘째 salt='friend:trait2:'.
 * @param {object|null} friend scenario.friend 팩
 * @param {string} sortedKey 정렬 페어 키
 * @param {string} ctx date
 * @returns {HTMLElement|null}
 */
function friendTraitCards(friend, sortedKey, ctx) {
  const pool = friend && Array.isArray(friend.trait) ? friend.trait : [];
  if (pool.length === 0) return null;
  const first = pickSeededLine(pool, hashSeed('friend:trait:' + sortedKey + ':' + ctx));
  const lines = [first];
  if (pool.length > 1) {
    let second = pickSeededLine(pool, hashSeed('friend:trait2:' + sortedKey + ':' + ctx));
    if (second === first) {
      // 충돌 시 첫 인덱스+1로 결정론 회피(다른 카드 보장).
      const idx = ((hashSeed('friend:trait:' + sortedKey + ':' + ctx) % pool.length) + pool.length) % pool.length;
      second = pool[(idx + 1) % pool.length];
    }
    lines.push(second);
  }
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.friend.traits')));
  const grid = el('div', 'trait-cards');
  const lang = getLanguage();
  for (const line of lines) {
    const card = el('div', 'trait-card');
    card.appendChild(el('p', 't-body', applyLocaleText(line, lang)));
    grid.appendChild(card);
  }
  section.appendChild(grid);
  return section;
}

/* ── 회사(work) 전용 "오늘의 한 마디" 한 줄 섹션(P2-B1).
 * 결정론: date 시드로 고정(같은 날 동일). i18n 은 단일 문자열(today.workTip) — 하드코딩 0. */
function workTipSection(date) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('today.workTipTitle')));
  section.appendChild(el('p', 't-body', t('today.workTip')));
  return section;
}

/* ── P11 W2 심심(bored) 전용 시나리오 렌더 — 고유 6블록(스펙 §3 심심).
 * 범용 5도메인 TodayCard 미노출. 엔진 scenario.js(순수·격리 시드)·summon·lucky 재사용.
 * 텍스트 전부 t()/content 팩(하드코딩 0). 결정론: 블록은 같은 person·date 동일(엔진 순수). */
function scenarioTextSection(titleKey, bodyText) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t(titleKey)));
  if (bodyText) section.appendChild(el('p', 't-body', bodyText));
  return section;
}

/* V6-2a 컴프 1d "오늘의 럭키" 3열 — 색·숫자·메뉴 파스텔 카드(각 배열 첫 값 1개). daily.lucky 소비.
 * 컴프 배경색 = 로즈/라벤더/피치 → situation 파스텔 토큰(§9 공간·배경 역할·인라인 hex 0)으로 매핑.
 * 셀 값 없으면 skip·전부 없으면 null. 신규 엔진 0(generateDaily lucky 읽기만). */
function todayLuckyGrid(daily) {
  const lucky = daily && daily.lucky ? daily.lucky : null;
  const first = (arr) => (Array.isArray(arr) && arr.length > 0 ? arr[0] : null);
  const cells = [
    ['color', t('today.luckyColors'), first(lucky && lucky.colors), false],
    ['number', t('today.luckyNumbers'), first(lucky && lucky.numbers), true],
    ['menu', t('today.luckyMenus'), first(lucky && lucky.menus), false],
  ].filter((c) => c[2] !== null && c[2] !== undefined && String(c[2]) !== '');
  if (cells.length === 0) return null;
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('scenario.sec.lucky')));
  const grid = el('div', 'lucky-grid');
  for (const [variant, label, value, numeric] of cells) {
    const cell = el('div', 'lucky-grid__cell lucky-grid__cell--' + variant);
    cell.appendChild(el('span', 'lucky-grid__label t-caption', label));
    cell.appendChild(el('span', 'lucky-grid__value t-body' + (numeric ? ' num' : ''), String(value)));
    grid.appendChild(cell);
  }
  section.appendChild(grid);
  return section;
}

/* ── P11 W3 회사(work) 전용 시나리오 렌더 — 업무 항목만(스펙 §3 회사).
 * ❌ 연애·건강·범용 5도메인 점수 카드 미노출(사용자 핵심 요구). 엔진 scenario.js(순수·격리 시드) 재사용.
 * bossForecast.rel = relation() 구조 키(generate|control|same|neutral) → 접두 라벨. */
const BOSS_REL_KEY = {
  generate: 'scenario.boss.rel.generate',
  control: 'scenario.boss.rel.control',
  same: 'scenario.boss.rel.same',
  neutral: 'scenario.boss.rel.neutral',
};

/* 지수(1..100) → band 풀 결정론 픽: band=toBand(지수), 밴드 내 픽=index%pool.length(rng0·같은 지수 동일). */
function bandLinePick(lineObj, index) {
  if (!lineObj || typeof index !== 'number') return '';
  const band = toBand(index);
  const pool = Array.isArray(lineObj[band]) ? lineObj[band] : [];
  if (pool.length === 0) return '';
  return pool[index % pool.length];
}

/* 지수 게이지 섹션 — ScoreGauge(band 파생·색+라벨 병행) + 밴드별 한 줄. 하드코딩 0(라벨 t() 주입). */
function workIndexSection(titleKey, ariaKey, score, bandLine) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t(titleKey)));
  section.appendChild(ScoreGauge({ score, bandLabel, size: 'display', ariaLabel: t(ariaKey) }));
  if (bandLine) section.appendChild(el('p', 't-body', bandLine));
  return section;
}

/* 상사와의 예측 — rel(오행 관계) 접두 라벨 칩 + 조언 한 줄. rel 은 톤 가이드(색만 의미전달 금지 → 라벨 텍스트). */
function bossSection(rel, line) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('scenario.sec.boss')));
  const relRow = el('div', 'stack--tight');
  relRow.appendChild(el('span', 'today-card__lucky-chip t-label', t(BOSS_REL_KEY[rel] || 'scenario.boss.rel.neutral')));
  section.appendChild(relRow);
  if (line) section.appendChild(el('p', 't-body', line));
  return section;
}

/* Task A · comp 3b: 오늘 할 일 / 아껴둘 것 2열 카드 — workTasks(격리 시드 2종) 재사용.
 * 색+라벨 병기(색 단독 의미전달 금지 · §7.4): 할 일=good(민트)·아껴둘 것=caution(라일락) bg/fg. */
function workTasksCard(person, date, work) {
  const doPool = work && Array.isArray(work.workDo) ? work.workDo : [];
  const avoidPool = work && Array.isArray(work.workAvoid) ? work.workAvoid : [];
  if (doPool.length === 0 && avoidPool.length === 0) return null;
  const tasks = workTasks(person, date, doPool.length, avoidPool.length);
  const card = el('div', 'work-2col');
  if (doPool.length > 0) {
    const col = el('div', 'work-2col__col work-2col__col--do');
    col.appendChild(el('div', 'work-2col__label t-caption', t('scenario.sec.workDo')));
    col.appendChild(el('p', 'work-2col__body t-body', doPool[tasks.doIndex]));
    card.appendChild(col);
  }
  if (avoidPool.length > 0) {
    const col = el('div', 'work-2col__col work-2col__col--avoid');
    col.appendChild(el('div', 'work-2col__label t-caption', t('scenario.sec.workAvoid')));
    col.appendChild(el('p', 'work-2col__body t-body', avoidPool[tasks.avoidIndex]));
    card.appendChild(col);
  }
  return card;
}

/* Task A · comp 3b: 상사 시그널 1줄 카드(--color-surface-alt) — bossForecast 조언 픽 재사용.
 * "상사 시그널 — {조언}" 형태(라벨 강조 + 뮤트 본문). 색 단독 아님(텍스트가 의미 전달). */
function bossSignalCard(person, date, work) {
  const bossPool = work && Array.isArray(work.boss) ? work.boss : [];
  if (bossPool.length === 0) return null;
  const bf = bossForecast(person, date, bossPool.length);
  const card = el('div', 'boss-signal');
  card.appendChild(el('span', 'boss-signal__label t-label', t('scenario.sec.boss')));
  card.appendChild(el('span', 'boss-signal__text t-body', bossPool[bf.index]));
  return card;
}

/* 회사 고유 블록(스펙 §3 회사 · comp 3b 정렬): 할 일/아껴둘 것 2열 → 상사 1줄 → (지수 게이지=더 보기).
 * person=today birth 파생. 팩 부재/풀 없음 → 해당 블록 graceful skip(크래시 0).
 * 동료 케미·업무운 지수는 comp 메인 밀도 유지 위해 "더 보기"로 접는다(P6 접기 언어 재사용). */
function workScenarioSections(person, date, scenarioPack) {
  const work = scenarioPack && scenarioPack.work ? scenarioPack.work : null;
  const sections = [];

  // 1) 오늘 할 일 / 아껴둘 것 2열 카드 — workTasks(격리 시드 2종).
  const tasks2col = workTasksCard(person, date, work);
  if (tasks2col) sections.push(tasks2col);

  // 2) 상사 시그널 1줄 카드 — bossForecast(self 오행 vs 일진 관계) 조언 픽.
  const boss = bossSignalCard(person, date, work);
  if (boss) sections.push(boss);

  return sections;
}

/* V6-2a 컴프 3b: 동료 케미 지수·업무운 지수 게이지(coworkerIndex/workLuckIndex 1..100) — 사주와 함께
 * 단일 "더 보기"로 접는다(컴프 3b 메인=랭킹표+2열+상사+행동, 지수·사주 업무기질=접힘). rng0·격리 시드. */
function workGaugeSections(person, date, scenarioPack) {
  const work = scenarioPack && scenarioPack.work ? scenarioPack.work : null;
  const coIdx = coworkerIndex(person, date);
  const wlIdx = workLuckIndex(person, date);
  return [
    workIndexSection('scenario.sec.coworker', 'scenario.coworkerAria', coIdx, bandLinePick(work && work.coworkerLine, coIdx)),
    workIndexSection('scenario.sec.workLuck', 'scenario.workLuckAria', wlIdx, bandLinePick(work && work.workLuckLine, wlIdx)),
  ];
}

/* ── 상황별 오늘 레시피(P2-B1) — "더 보기"(moreDetails)에 접히는 솔로 모듈 순서.
 * V6-2a(D3): 심심(bored)·직접진입 모두 컴프 1d 통일 레이아웃(else 브랜치)으로 도착 → recipe 는
 *   메인 1급 섹션이 아니라 "더 보기" 접힘 콘텐츠(풀 TodayCard+사주·수비학·별자리·타로·바이오) 순서만
 *   결정한다. 회사(work)=workScenarioSections 분기 → work 키는 미사용(회귀 방지 위해 보존). */
const TODAY_RECIPE = {
  bored: ['tarot', 'today', 'bio', 'zodiac', 'star', 'saju', 'numerology'],
  work: ['today', 'bio', 'saju', 'numerology', 'workTip', 'zodiac', 'star', 'tarot'],
};
const TODAY_RECIPE_DEFAULT = ['today', 'saju', 'numerology', 'zodiac', 'star', 'tarot', 'bio'];

/* ── 프리필 발견성 힌트(WAVE B ②) — "내 정보 저장됨 · 수정" 1줄 → #/settings.
 * 불변 #5: 저장을 건드리지 않는다(표시·링크만). self 생일이 이미 저장돼 있을 때만 노출(없으면 null).
 * 하드코딩 0 — 라벨은 t(home.selfSaved)·t(home.editSelf), 구분자는 구조 문장부호. */
function selfSavedHint() {
  if (!getSelfBirth()) return null;
  const p = el('p', 't-caption t-faint');
  p.appendChild(document.createTextNode(t('home.selfSaved') + ' · '));
  const link = el('a', 't-caption t-muted', t('home.editSelf'));
  link.href = '#/settings';
  p.appendChild(link);
  return p;
}

/**
 * "나"의 표시명(W6-2 ②) — 저장된 이름(로컬 전용) 있으면 그 이름, 없으면 t('me')("나").
 * ★ 표시/치환 전용 — 절대 페어 id·시드·pair_key·서버 페이로드에 흐르지 않는다(getSelfName PII).
 * @returns {string}
 */
function selfDisplayName() {
  const n = getSelfName();
  return n && n !== 'skip' ? n : t('me');
}

/**
 * "나" 칩(W6-2 ①) — self 프로필(생일 SSOT)이 있을 때 나 측 입력 폼을 대체한다.
 * 표시명(selfDisplayName)+생일 요약을 보여주고 탭하면 설정(#/settings)에서 편집.
 * ★ 순수 표시 — id/시드 무관. 생일은 getSelfBirth() SSOT, 재입력 요구 0(온보딩 1회가 유일 입력).
 * @param {object} [opts]
 * @param {string} [opts.label] 그룹 라벨(예: t('couple.personA')) — 칩 상단 캡션
 * @returns {HTMLElement|null} 생일 없으면 null(호출부가 폼으로 폴백)
 */
function selfChip({ label = '' } = {}) {
  const birth = getSelfBirth();
  if (!birth) return null;
  const display = selfDisplayName();
  const btn = el('button', 'card self-chip tap');
  btn.type = 'button';
  btn.setAttribute('aria-label', `${display} · ${birth} · ${t('signal.selfChipEdit')}`);
  if (label) btn.appendChild(el('span', 'self-chip__label t-caption t-muted', label));
  const row = el('div', 'self-chip__row');
  row.appendChild(el('span', 'self-chip__name t-h2', display));
  row.appendChild(el('span', 'self-chip__birth t-caption t-muted num', birth));
  btn.appendChild(row);
  btn.appendChild(el('span', 'self-chip__edit t-caption', t('signal.selfChipEdit')));
  btn.addEventListener('click', () => {
    location.hash = '#/settings';
  });
  return btn;
}

/**
 * V6-1 콤프 1d 간결 히어로 — 캡션(요일·오늘의 흐름) + h1(총운 fragment) + 점수행(밴드 닷·큰 점수·/100).
 * daily 출력 읽기만(엔진/시드 0). 기존 TodayCard(게이지·도메인·타임라인)는 "더 보기"로 접힘(정보 손실 0).
 * @param {object} daily generateDaily 결과
 * @returns {HTMLElement|null}
 */
function todayHeroConcise(daily) {
  if (!daily || !daily.scores) return null;
  const section = el('div', 'today-hero stack--tight stack');
  section.appendChild(el('p', 'today-hero__caption t-caption t-muted', `${weekdayLabel()} · ${t('situation.boredVerb')}`));
  const frag = daily.fragments && daily.fragments.overall ? daily.fragments.overall : '';
  if (frag) {
    const h = el('h1', 'today-hero__title t-h1');
    h.textContent = frag;
    section.appendChild(h);
  }
  const score = daily.scores.overall;
  const band = toBand(score);
  const row = el('div', 'today-hero__score-row');
  row.appendChild(el('span', 'band-dot-swatch band-dot-swatch--' + band));
  row.appendChild(el('span', 'today-hero__score num', String(score)));
  row.appendChild(el('span', 't-caption t-muted', `/100 · ${bandLabel(band)}`));
  section.appendChild(row);
  return section;
}

/**
 * S2 오늘(B4) — 생일 입력 → getSoloUser → loadFortunePack → generateDaily → TodayCard.
 * 결정론(불변 #3): memo('today:'+user.id+':'+date) — 같은 anon id·같은 날 = 동일 결과(리로드 후에도).
 * 불변 #5(선입력 강요 금지): 진입은 자유, 생일은 진입 후 요청(needBirth 안내).
 * 팩 404/빈 → graceful(TodayCard placeholder + 빈 상태, 크래시 0). 폴링 없음(특별 cleanup 불요).
 */
function renderToday() {
  armDropOff('today'); // 운세 reveal 도달 전 이탈 시 drop_off
  // 상황 진입 강조 1회 소비(핸드오프). 직접 진입(#/today 북마크)이면 null → 기본순서.
  const emphasis = _todayEmphasis;
  _todayEmphasis = null;
  const situation = _situation; // P1-1 상황 렌즈(회사=업무 톤)
  _situation = null;
  const wrap = el('section', 'stack--loose stack');
  // P2 리디자인: 무드 헤더 블록(달 마스코트). 직접 진입(situation null)이면 콤프 1d 처럼 bored(라벤더·달).
  wrap.appendChild(moodHeader(situation || 'bored', { title: t('today.title') }));
  // 상황 렌즈: 회사=업무 흐름 톤, 그 외=기본(work 도메인 강조는 아래 TodayCard emphasis).
  wrap.appendChild(el('p', 't-body t-muted', t(situation === 'work' ? 'today.introWork' : 'today.intro')));

  // W6-2 ①: self 프로필(생일)이 있으면 나 측 입력을 "나" 칩으로 대체(내 생일 재입력 요구 0).
  //   생일/생시는 SSOT(getSelfBirth/getSelfBirthHour)에서 읽고, 편집은 칩 탭→#/settings.
  //   프로필 없으면(데이터삭제·미마이그레이션) 기존 생일 입력 폼 폴백(회귀 0).
  const hasSelf = !!getSelfBirth();
  let input = null;
  if (hasSelf) {
    wrap.appendChild(selfChip());
  } else {
    input = BirthInput({
      groupLabel: '',
      birthLabel: t('birth.label'),
      birthHint: t('birth.hint'),
      showNickname: false,
      max: todayStr(), // 미래 생일 차단(P0-2)
      // P5: 생시(선택 · 모름 1급). birth 만 필수 — 생시 없어도 3주로 전 기능 동작(불변 #5).
      showHour: true,
      hourLabel: t('birth.hourLabel'),
      hourUnknownLabel: t('saju.hourUnknown'),
      hourOptions: buildHourOptions(),
    });
    wrap.appendChild(input.el);
  }

  const cta = el('button', 'btn btn--primary btn--block tap', t('today.reveal'));
  cta.type = 'button';
  wrap.appendChild(cta);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  // V6-1 콤프 1d/3b: 결과 무드 헤더(그라데이션+마스코트). 회사=슬레이트 블록·가로 배치+업무 타이틀,
  //   그 외(심심/직접)=라벤더 달·중앙. 오늘 결과 공유(콤프 상단행 "공유")는 self 최고 케미 유형 카드.
  let sharePerson = null; // reveal 시점의 self Person(공유 카드용 · birth/id 미유입)
  const isWork = situation === 'work';
  const rv = createResultView(wrap, {
    situation,
    onBack: () => {
      cta.textContent = t('today.reveal');
    },
    head: {
      categoryLabel: t(isWork ? 'result.catWork' : 'result.catToday'),
      mascotLabel: situationLabel(situation || 'bored') || t('result.catToday'),
      layout: isWork ? 'horizontal' : 'center',
      shareLabel: t('result.share'),
      onShare: () => { if (sharePerson) shareTodayCard(sharePerson); },
    },
  });
  if (rv.head && isWork) rv.head.setTitle(t('today.workHeadline'));
  const resultSlot = rv.resultSlot;

  const todayLabels = {
    title: t('today.title'),
    placeholder: t('today.empty'),
    bandLabel,
    domainLabel,
    domainEmoji,
    overallLabel: t('domain.overall'),
    actionLabel: t('today.action'),
    luckyColorsLabel: t('today.luckyColors'),
    luckyNumbersLabel: t('today.luckyNumbers'),
    luckyMenusLabel: t('today.luckyMenus'),
    chemistryLabel: t('today.chemistry'),
    timelineLabel: t('today.timeline'),
    slotLabel,
  };

  cta.addEventListener('click', async () => {
    // 칩 모드: 생일/생시는 SSOT(getSelfBirth/getSelfBirthHour) — 재입력 없음. 폼 모드: 폼 값.
    const birth = input ? input.read().birth : getSelfBirth();
    if (input) {
      // 생시(선택): 폼에서 시진/모름을 골랐으면 로컬 저장(사주 4주·리포트 전용 · 서버 미전송).
      const hourState = input.readHour(); // number|'unknown'|null
      if (hourState !== null) setSelfBirthHour(hourState);
    }
    if (!birth) {
      // 불변 #5: 선입력 강요 아님 — 진입 후 부드럽게 요청.
      note.hidden = false;
      note.textContent = t('today.needBirth');
      return;
    }
    if (input && !input.isValid()) {
      // P0-2: 미래·비정상 연도 차단(엔진에 무의미 입력 전달 방지). 칩 모드는 저장 시 검증됨.
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    note.hidden = true;

    const date = todayStr();
    const language = getLanguage();
    const user = getSoloUser(birth, { language, country: getCountry(), today: date });

    // W1-4: 결과 슬롯 스켈레톤(레이아웃 시프트 방지) — 팩 로드 동안 회색 박스.
    resultSlot.replaceChildren(loadingSkeleton());
    // v5 §B: 뷰 스왑 — 입력 폼을 결과 뷰로 전면 교체(같은 라우트). 요약 칩 = 나 · 카테고리.
    rv.reveal(`${selfDisplayName()} · ${situationLabel(situation) || t('today.title')}`);

    // W1-4: 콘텐츠 팩을 Promise.all 로 병렬 로드(기존 순차 await 워터폴 제거). 각 도메인
    // 독립 graceful — 404/빈이면 엔진이 빈 fragment/분포/섹션으로 폴백(회귀 0). scenario 는
    // bored/work 분기에서만 쓰지만 미리 병렬 로드(캐시 히트 시 무비용·워터폴 0).
    const [pack, sajuPack, starPack, zodiacPack, tarotPack, numerologyPack, scenarioPack] =
      await Promise.all([
        loadFortunePack(language),
        loadSajuPack(language),
        loadStarsignPack(language),
        loadZodiacPack(language),
        loadTarotPack(language),
        loadNumerologyPack(language),
        loadScenarioPack(language),
      ]);

    // 불변 #3(갱신): 데일리 시드 = hashSeed(birth:date) → memo 키도 birth 포함(생일 바뀌면 재계산).
    // WAVE B: 상황(situation)도 캐시 키·엔진 인자에 반영 → 같은 생일/날짜라도 상황별 완전 차등.
    const daily = memo(`today:${user.id}:${birth}:${date}:${situation || ''}`, () =>
      generateDaily(user, date, pack, undefined, situation)
    );

    // V6-1: 결과 무드 헤더 "공유"(콤프 상단행) + 하단 "오늘 결과 공유하기" 대상 = self 최고 케미 유형.
    //   ★ birth/raw id 미유입(summonType=zodiac/element 인덱스만 · buildSummonShareData 규율).
    sharePerson = personFromRaw({ id: user.id, birth });
    const todayShareBtn = () => {
      const b = el('button', 'btn btn--ghost btn--block tap', t('today.share'));
      b.type = 'button';
      b.addEventListener('click', () => { if (sharePerson) shareTodayCard(sharePerson); });
      return b;
    };

    // P2-B1 상황별 섹션 레시피: 키 → 팩토리. 존재하는 섹션만 순서대로 append(회귀 0).
    // 사주 profile 은 sajuSection 내부에서 생시(getSelfBirthHour) 반영해 3주/4주로 생성.
    const sectionFactory = {
      today: () => TodayCard({ daily, emphasis, ...todayLabels }),
      saju: () => sajuSection(sajuPack, birth),
      numerology: () => numerologySection(numerologyPack, birth),
      zodiac: () => zodiacSection(birth, date, zodiacPack),
      star: () => starsignSection(birth, date, starPack),
      tarot: () => tarotSection(birth, date, tarotPack),
      bio: () => biorhythmSection(birth, date),
      workTip: () => workTipSection(date),
    };
    if (situation === 'work') {
      // V6-2a 컴프 3b(회사·슬레이트) 충실 복제: 가로 무드헤더(블록 마스코트+업무 h1=today.workHeadline,
      //   createResultView head 에서 배선)→ ① 동료 케미 랭킹표 → ② 할일/아껴둘것 2열 → ③ 상사 시그널
      //   → ④ 행동 카드(복사) → (지수·사주 업무기질=단일 "더 보기"로 접힘). 컴프에 없는 리드(결정한다)는
      //   무드헤더 h1 이 카테고리 정체성을 이미 담당 → 제거. 연애·건강·범용 5도메인 점수 미노출(핵심 요구).
      const person = personFromRaw({ id: user.id, birth });
      const action = actionMentSection('work', scenarioPack, t(ACTION_SUBJECT_KEY.work), hashSeed(`ment:work:${birth}:${date}`));
      const ranking = await coworkerRankingSection(person, date); // work 저장 1명+에서 노출(그 외 null)
      const save = soloSaveCta();
      const moreKids = [...workGaugeSections(person, date, scenarioPack), sajuSection(sajuPack, birth)];
      resultSlot.replaceChildren(
        ...[ranking].filter(Boolean),                              // ① 동료 케미 랭킹표(전속 시각화)
        ...workScenarioSections(person, date, scenarioPack),        // ② 할일/아껴둘것 2열 · ③ 상사 시그널
        ...[action, moreDetails(t('today.more'), moreKids), save].filter(Boolean) // ④ 행동카드 → 접힘(지수·사주)
      );
    } else {
      // D3(Kenny 승인) + §B: 오늘 진입(홈 "오늘" 타일·탭바·직접 #/today)을 전부 컴프 1d(라벤더) 레이아웃으로
      //   통일한다. 심심(bored)도 이 경로로 도착 — 기존 bored 고유 분기(리드·오행휠 히어로·6블록)를 정리하고,
      //   컴프 1d 9섹션(무드헤더=createResultView head + 간결 히어로 → 오행 도넛 → 만나면 → 방향칩 →
      //   가지면 좋을 생각 → 오늘의 럭키 3열 → 행동 카드(복사) → 공유)으로 재구축. 커리어스 서브진입(하단)·
      //   저장 CTA(심심)·공유는 보존(불변 #6). 풀 TodayCard+솔로 모듈은 "더 보기"로 접어 정보 손실 0.
      const recipe = TODAY_RECIPE[situation] || TODAY_RECIPE_DEFAULT;
      const nodes = recipe.map((k) => sectionFactory[k]).filter(Boolean).map((f) => f());
      const [hero, ...rest] = nodes; // hero=풀 TodayCard(게이지+도메인+타임라인+lucky) · rest=솔로 모듈
      const self = personFromRaw({ id: user.id, birth });
      // §C-6 가지면 좋을 생각 — scenario bored mindset 풀(격리 시드 mindsetHint). 팩/풀 없으면 skip.
      const mindPool = scenarioPack && scenarioPack.bored && Array.isArray(scenarioPack.bored.mindset)
        ? scenarioPack.bored.mindset : [];
      const mindNode = mindPool.length
        ? scenarioTextSection('scenario.sec.mindset', mindPool[mindsetHint(self, date, mindPool.length)])
        : null;
      // §C-8 행동 카드(한 문장 복사) — actionMentSection 재사용(ActionMentCard 복사 경로·action_ment_copy GA4).
      const action = actionMentSection('bored', scenarioPack, t(ACTION_SUBJECT_KEY.bored), hashSeed(`ment:bored:${birth}:${date}`));
      // 심심 진입만 저장 CTA 보존(직접 #/today 는 컴프 1d 순수 유지 — selfSavedHint 자체가 self 없으면 null).
      const save = situation === 'bored' ? soloSaveCta() : null;
      resultSlot.replaceChildren(
        ...[
          todayHeroConcise(daily),                     // §2 간결 히어로(캡션+h1+점수행)
          todayElementSection(birth),                   // §3 오행 밸런스 도넛(전속 시각화)
          todayMeetSection(self, date),                 // §4 오늘 만나면 좋을 사람(육합 배지)
          todayDirectionSection(self, date, daily, scenarioPack), // §5 방향·장소 칩(방향1+장소2+시간1)
          mindNode,                                     // §6 가지면 좋을 생각(신규 1급)
          todayLuckyGrid(daily),                        // §7 오늘의 럭키 3열(신규 1급)
          action,                                       // §8 행동 카드(복사·신규 1급)
          moreDetails(t('today.more'), [hero, ...rest].filter(Boolean)), // 풀 TodayCard+솔로 모듈 보존
          save,
          todayShareBtn(),                              // §9 오늘 결과 공유하기
        ].filter(Boolean)
      );
    }
    trackFortuneReveal(); // fortune_reveal 계측
    markCoreComplete(); // 운세 도달 → drop_off 해제
    cta.textContent = t('today.retry');
  });

  // F5(a) P7 서브 진입: 심심(bored) 오늘 화면 하단 "그 사람, 오늘 어때?" 카드형 진입.
  //   §2.3 1차 권장 경로 — 6번째 상황 카드 신설 없이 서브 진입으로만 curious 도달.
  if (situation === 'bored') {
    const entry = el('button', 'btn btn--ghost btn--block tap', t('curious.todayEntry'));
    entry.type = 'button';
    entry.addEventListener('click', () => {
      _curiousOrigin = 'today';
      location.hash = '#/curious';
    });
    wrap.appendChild(entry);
  }

  return wrap;
}

/* ── 라벨 헬퍼(t() 값 주입 — ChemistryCard 자체 리터럴 0) ──────────
 * 정적 키 매핑(템플릿 리터럴 키 회피 → contract 정적 검증 가능). */
const BAND_KEY = { good: 'band.good', mid: 'band.mid', caution: 'band.caution' };
const RELATION_KEY = {
  generate: 'relation.generate',
  control: 'relation.control',
  same: 'relation.same',
  neutral: 'relation.neutral',
};
function bandLabel(band) {
  return t(BAND_KEY[band] || 'band.mid');
}

/* 타임라인 슬롯 키 → i18n 라벨(정적 매핑 — contract 정적 검증 가능). 순서는 엔진 SLOTS 고정. */
const SLOT_KEY = {
  morning: 'today.slot.morning',
  afternoon: 'today.slot.afternoon',
  evening: 'today.slot.evening',
  night: 'today.slot.night',
};
function slotLabel(slot) {
  return t(SLOT_KEY[slot] || 'today.slot.morning');
}
function relationLabel(rel) {
  return t(RELATION_KEY[rel] || 'relation.neutral');
}

/* ── 사람 저장(불변 #5) — relation enum(=saved_people.relation) ↔ i18n 라벨 ──
 * 저장 액션/사람 카드 공용. friend 기본. 정적 매핑(contract 정적 검증 가능). */
const PERSON_RELATIONS = ['friend', 'partner', 'work', 'group'];
const PERSON_RELATION_KEY = {
  friend: 'personRelation.friend',
  partner: 'personRelation.partner',
  work: 'personRelation.work',
  group: 'personRelation.group',
};
function personRelationLabel(rel) {
  return t(PERSON_RELATION_KEY[rel] || 'personRelation.friend');
}
function personRelationOptions() {
  return PERSON_RELATIONS.map((value) => ({ value, label: personRelationLabel(value) }));
}

/**
 * 결과(궁합·보드)에서 한 사람을 "저장" 하는 액션 행(부산물 저장 · 강요 아님).
 * 이미 결과가 쓴 birth·nickname 을 재사용 — 선입력 폼 아님(불변 #5).
 * @param {{nickname?:string, birth:string}} person 저장 대상
 * @param {'result'|'party'} [origin] 저장이 발생한 맥락(파티 유래면 북극성 퍼널 계측)
 * @param {string} [situation] W5-4 저장이 발생한 카테고리(귀속 계측 · 구조값만·PII 아님)
 * @returns {HTMLElement}
 */
function saveRowFor(person, origin = 'result', situation = '') {
  return SavePersonRow({
    person,
    saveLabel: t('save.person'),
    savedLabel: t('save.saved'),
    relationLabel: t('save.relationLabel'),
    relationOptions: personRelationOptions(),
    defaultRelation: 'friend',
    onSave: (relation) => {
      // 로컬 우선 저장(부산물). relation 은 서버 enum 화이트리스트와 동일.
      savePerson({ nickname: person.nickname, birth: person.birth, relation });
      trackPersonSave(relation, situation); // ★ 저장률 KPI + W5-4 카테고리 귀속
      if (origin === 'party') trackPartyToSave(relation); // ★ 북극성 퍼널: 파티→저장 (T6)
    },
  });
}

/**
 * S3 2인 궁합(B3-4) — 두 생년월일 입력 → engine.generatePairwise → ChemistryCard.
 * 결정론·대칭: 동일 두 생일 재입력 = 동일 결과, 입력 순서 무관(엔진 정렬 대칭).
 * 캐시(불변 #3): couple:${pairSeed} 키로 memo — 동일 페어 재계산 방지.
 * 팩 404 graceful: line '' → noLine 폴백(크래시 0).
 */
/* ── 소환(최고 케미 유형) helpers (P3 F1) — 엔진 bestChemistryType 소비.
 * 결정론이라 memo 캐시(재계산 0 · 같은 zodiac·element → 동일 유형). 라벨은 기존
 * zodiac/element i18n 재사용(신규 값 발명 0 · KR토끼/VN고양이 locale 경로 그대로). */
function summonTypeOf(person) {
  return memo(`summon:${person.zodiac}:${person.element}`, () => bestChemistryType(person));
}

/**
 * 소환 유형 → 공유카드 headline/sub 문자열(F1a). share.js 가 이 함수를 주입받아 호출 →
 * 라벨/t() 는 전부 여기(호출부) 소유(share.js 는 문자열 무보유 · 하드코딩 0).
 * @param {{zodiac:number, element:string}} type
 * @returns {{headline:string, sub:string}}
 */
function summonLabelFor(type) {
  const zodiac = t('zodiac.' + type.zodiac);
  const element = t('element.' + type.element);
  return {
    headline: t('summon.line', { zodiac, element }),
    sub: t('summon.tailParty'),
  };
}

/**
 * 소환 teaser 섹션(F1b 친목 · F2 반쪽) — 한 사람의 최고 케미 유형 1줄 + 선택 tail·CTA.
 * @param {object} person zodiac·element 보유
 * @param {{tailKey?:string, onCta?:()=>void}} [opts] tail 문구 키·CTA 콜백
 * @returns {HTMLElement}
 */
function summonTeaser(person, opts = {}) {
  const type = summonTypeOf(person);
  const zodiac = t('zodiac.' + type.zodiac);
  const element = t('element.' + type.element);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('summon.title')));
  section.appendChild(el('p', 't-body', t('summon.line', { zodiac, element })));
  if (opts.tailKey) section.appendChild(el('p', 't-body t-muted', t(opts.tailKey)));
  if (typeof opts.onCta === 'function') {
    const btn = el('button', 'btn btn--ghost btn--block tap', t('summon.cta'));
    btn.type = 'button';
    btn.addEventListener('click', opts.onCta);
    section.appendChild(btn);
  }
  return section;
}

/**
 * 소개팅(date) 케미 신호 공유 카드(W2-5 · 공유 어포던스). 점수 없이 "케미 신호" 프레이밍 —
 * self 의 최고 케미 유형(zodiac/element 인덱스만)으로 headline 조립.
 * ★ 프라이버시(기존 summon/좌석 공유 규율 그대로): 카드에 상대 생일·raw id·selfName·본인 생일
 *   유입 0(summonType=인덱스/키만 · 방/QR 없음 → 당사자 노출 0). 일방향 공유(상대 미통지).
 * @param {object} person self Person(zodiac·element 보유)
 * @returns {Promise<void>}
 */
async function shareDateSignalCard(person) {
  const data = buildSummonShareData({
    summonType: summonTypeOf(person),
    summonLabel: (ty) => ({
      headline: t('summon.line', { zodiac: t('zodiac.' + ty.zodiac), element: t('element.' + ty.element) }),
      sub: t('signal.dateShare.sub'),
    }),
    brand: t('share.brand'),
    title: t('signal.dateShare.title'),
    cta: t('share.cta'),
    situation: 'date', // W5-1 소개팅 공간색(카드 외곽 무드)
    // joinUrl 미전달 → QR 없음(소개팅=1:1, 방 없음).
  });
  track('date_share', { surface: 'couple' });
  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);
  const result = await shareOrDownload(canvas, {
    fileName: 'lumi-signal.png',
    shareTitle: t('share.brand'),
    shareText: t('signal.dateShare.sub'),
  });
  if (result === 'shared' || result === 'downloaded') track('date_share_done', { surface: 'couple' });
}

/**
 * V6-1 오늘 결과 공유 카드(콤프 1d) — self 의 최고 케미 유형(zodiac/element 인덱스만)으로
 * "오늘의 흐름" 카드 조립. situation='bored'(라벤더 공간색). 점수/생일/raw id 유입 0(summonType=키만).
 * 기존 shareDateSignalCard 대칭(공유 어포던스 오늘 칸). 일방향(방/QR 없음).
 * @param {object} person self Person(zodiac·element)
 * @returns {Promise<void>}
 */
async function shareTodayCard(person) {
  if (!person || typeof person.zodiac !== 'number' || !person.element) return;
  const data = buildSummonShareData({
    summonType: summonTypeOf(person),
    summonLabel: (ty) => ({
      headline: t('summon.line', { zodiac: t('zodiac.' + ty.zodiac), element: t('element.' + ty.element) }),
      sub: t('today.shareSub'),
    }),
    brand: t('share.brand'),
    title: t('today.shareTitle'),
    cta: t('share.cta'),
    situation: 'bored', // 오늘 공간색(라벤더)
  });
  track('today_share', { surface: 'today' });
  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);
  const result = await shareOrDownload(canvas, {
    fileName: 'lumi-today.png',
    shareTitle: t('share.brand'),
    shareText: t('today.shareSub'),
  });
  if (result === 'shared' || result === 'downloaded') track('today_share_done', { surface: 'today' });
}

/**
 * 소개팅 결과 공유 티저 섹션(W2-5) — "케미 신호" 1줄 + 공유 버튼 1개(점수 노출 0).
 * bond 의 summonTeaser 와 대칭(공유 어포던스 매트릭스 date 칸 채움).
 * @param {object} person self Person(zodiac·element)
 * @returns {HTMLElement}
 */
function dateSignalShareTeaser(person) {
  const type = summonTypeOf(person);
  const zodiac = t('zodiac.' + type.zodiac);
  const element = t('element.' + type.element);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.dateShare.title')));
  section.appendChild(el('p', 't-body', t('summon.line', { zodiac, element })));
  section.appendChild(el('p', 't-body t-muted', t('signal.dateShare.sub')));
  const btn = el('button', 'btn btn--ghost btn--block tap', t('signal.dateShare.button'));
  btn.type = 'button';
  btn.addEventListener('click', () => shareDateSignalCard(person));
  section.appendChild(btn);
  return section;
}

/**
 * 생시 스레딩(P5 · 불변 #3): raw.birth 가 이 기기의 저장된 self 생일과 같고 로컬 생시가 숫자면
 * birthHour 를 부착한다 → generateReport/relationAxes 의 R3 사주 축이 self 만 4주로 정밀화.
 * 상대(제3자)·다른 생일 → 미부착(3주 freeze). 서버로 birthHour 를 보내지 않는다(로컬 판별만).
 * @param {{birth?:string}} raw personFromRaw 입력 raw
 * @returns {object} birthHour 가 부착되었거나 원본 그대로
 */
function withSelfHour(raw) {
  const hour = getSelfBirthHour();
  if (typeof hour === 'number' && raw && raw.birth && raw.birth === getSelfBirth()) {
    return { ...raw, birthHour: hour };
  }
  return raw;
}

/**
 * F2 2인 소프트 상호 잠금 — 본인 생일만으로 방 생성 → 반쪽 결과 즉시 표시(잠금≠페이월),
 * 상대가 무설치 join.html 로 합류하면 폴링이 감지해 풀버전 해금(반쪽→전체 교체).
 * 익명·무로그인 유지 · 상대 데이터 최소(닉네임만) · api/ 무변경(기존 create/get/폴링 재사용).
 * @param {{birth:string, nickname:string}} self 검증된 본인 입력(nickname=id 파생용 원시값)
 * @param {HTMLElement} resultSlot 렌더 대상
 * @param {string|null} situation 상황 렌즈(bond/date/null)
 * @param {string} [selfDisplay] 표시명(W6-2 ②: getSelfName()||"나"). ★ id 미진입 — 표시 전용.
 */
async function startSoftLock(self, resultSlot, situation, selfDisplay) {
  const res = await createRoom({
    country: getCountry(),
    locale: getLanguage(),
    birth: self.birth,
    nickname: self.nickname,
    kind: 'pair', // W7-1 ②: 소프트잠금 방 = 2인 전용(상한 2·게스트가 pair UI로 착지 · 파티 로스터 미노출)
  }).catch(() => ({ error: 'network' }));

  if (isError(res) || !res || !res.roomId || !res.code) {
    const note = el('p', 'form-note');
    note.textContent =
      isError(res) && res.error === 'rate_limited' ? t('error.rateLimited') : t('party.createFailed');
    resultSlot.replaceChildren(note);
    return;
  }
  trackRoomJoin('app'); // 호스트 방 생성 1회(게스트 web join 은 join.js 가 'web')
  const roomId = res.roomId;

  // 본인 Person(반쪽 결과 소환 유형용) — 서버 로스터 도착 전 로컬 파생.
  // 생시가 이 기기의 self 생일과 일치하면 birthHour 부착(리포트 사주 축 4주 · 로컬 판별만).
  // ★ id 는 원시 nickname 에서만 파생(불변) — 표시명(selfDisplay)은 nickname 필드에만 얹어
  //   {A} 치환·헤더에 노출되되 id/시드/pair_key 에는 절대 흐르지 않는다(W6-2 규율).
  const selfPerson = personFromRaw(withSelfHour({
    id: `p:${self.birth}:${self.nickname}`,
    birth: self.birth,
    nickname: selfDisplay || self.nickname || t('couple.personA'),
  }));

  // 반쪽 결과(항상 보임 · 잠금≠페이월): 소환 유형 + 상대 자리 프롬프트("열려요" 톤).
  const half = el('section', 'stack--tight stack');
  half.appendChild(el('h2', 't-h2', t('couple.halfResult')));
  half.appendChild(summonTeaser(selfPerson));
  half.appendChild(el('p', 't-body t-muted', t('couple.locked')));

  // 상대 초대(기존 RoomCode QR/링크 · 신규 QR 생성 0) + 안내 문구.
  const codeEl = RoomCode({
    code: res.code,
    joinUrl: joinUrlFor(roomId),
    codeLabel: t('party.codeLabel'),
    hint: t('couple.inviteHint'),
    renderQr: (elm, text) => renderQrTo(elm, text),
    shareLabels: {
      share: t('party.shareLink'),
      copied: t('party.linkCopied'),
      title: t('couple.titleBond'),
      text: t('party.shareText'),
    },
  });
  const waiting = el('p', 't-caption t-faint', t('couple.waitingPartner'));
  // W3-3 티저 잠금(소프트잠금 반쪽 결과 포함) — 심층 분석 개수 잠금 프리뷰.
  //   소프트잠금의 "해금" = 상대 합류이므로 탭 → 초대 코드로 스크롤(리포트 CTA 부재 맥락).
  // O1: premiumEnabled=false(예: VN) 면 유료 심층 리포트 티저 미노출.
  const halfTeaser =
    flag('premiumEnabled') && situation !== 'bond'
      ? reportTeaserLock({ a: selfPerson, ctx: roomId, situation }, () => scrollToReportCta(codeEl))
      : null;
  resultSlot.replaceChildren(...[half, halfTeaser, codeEl, waiting].filter(Boolean));

  // 상대 합류 폴링(기존 poller). 2인+ 감지 시 풀버전 해금 후 stop(누수 0 · 기존 패턴).
  const handle = startPolling(() => getRoom(roomId), {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      if (!room || isError(room) || !Array.isArray(room.members)) return;
      if (room.members.length >= MIN_BOARD_MEMBERS) {
        handle.stop();
        softRevealFull(room, resultSlot, situation);
      }
    },
  });
  setCleanup(() => handle.stop()); // 라우트 이탈 시 폴링 확실히 중단
}

/**
 * P11 W4 친목(bond) 우정 프레이밍 섹션 조립 — renderCouple 직접입력·softRevealFull 소프트잠금 공유(DRY).
 * 케미(연애) 카드/5축 대신 우정 지수·동성/이성 친구·성향 궁합(우정)·오늘 할 것·소환 teaser.
 * ★ 결정론: salt(friend:trait: / friend:todo: + sortedKey + ':' + ctx) 고정 → 같은 페어·날이면
 *   두 진입(직접입력·소프트잠금 해금)이 동일 문구(엔진/시드 무접촉·generatePairwise score 순수 재사용).
 * ★ v5 §C 시각화 분리: 친목 히어로 = 우정 지수 게이지 + 성향 케미 카드 2장(friendTraitCards).
 *   5축 정렬막대는 소개팅(date) 전속으로 되돌림(가드레일 "같은 시각화 금지"). ⇒ rax 는 이 경로에서
 *   미사용(dead param — 호출부 시그니처 호환 위해 유지). 계산은 순수·결정론이라 부작용 0.
 * @param {{score:number, sortedKey:string, ctx:string, selfPersonForSummon:object, rax?:object, partnerName?:string}} args
 * @returns {Promise<HTMLElement[]>}
 */
async function bondFriendshipSections({ score, sortedKey, ctx, selfPersonForSummon, rax, partnerName, signals }) {
  const scenarioPack = await loadScenarioPack(getLanguage());
  const friend = scenarioPack && scenarioPack.friend ? scenarioPack.friend : null;
  const out = [];
  // 리드(계약 3-①): 친구=논다. 리드 블록 고유 동사.
  const lead = leadSection('bond');
  if (lead) out.push(lead);
  // v5 §C 시각화 분리: 친목 히어로 = 우정 지수 게이지(단일 수치) + 성향 케미 카드 2장(플레이풀·카드형).
  //   5축 정렬막대는 소개팅(date) 전속으로 되돌림 — 두 화면 시각화 상이(가드레일 "같은 시각화 금지").
  //   rax 는 이 경로에서 미사용(전속 회복) · 계산은 순수·결정론이라 부작용 0.
  out.push(friendIndexSection(score, friend)); // 우정 지수 게이지(단일 수치 예외 · 계약 3-②)
  // 동성/이성 친구(성별 로컬·상대 임시·비저장). 자기 성별 진입은 헤더 칩으로 이동 → showSelfPrompt:false
  //   (self 미선택 시 이 섹션 생략·null). null 은 push 하지 않음(softRevealFull replaceChildren 안전).
  const genderSection = friendGenderSection(friend, sortedKey, ctx, { showSelfPrompt: false });
  if (genderSection) out.push(genderSection);
  // 성향 케미 카드 2장(우정 렌즈·연애 프레이밍 0) — friend.trait 결정론 2픽. 소개팅 막대와 텍스처로 구분.
  const traitCards = friendTraitCards(friend, sortedKey, ctx);
  if (traitCards) out.push(traitCards);
  // 오늘 친구와 하면 좋을 것 — friend.todo 격리 인덱스 픽.
  const todoLine = pickSeededLine(friend && friend.todo, hashSeed('friend:todo:' + sortedKey + ':' + ctx));
  if (todoLine) out.push(scenarioTextSection('scenario.sec.friendTodo', todoLine));
  // 행동 카드(계약 3-③ · 친구=논다): friend.ment 셀 + 상대 표시명(실명은 화면·복사만 · 서버 미전송).
  //   O6 파일럿: signals 있으면 friend.mentWhen 교차 신호 조건 셀 픽(격리 스트림), 미매치·부재 → base(freeze).
  const action = actionMentSection('friend', scenarioPack, partnerName || t('people.anonymous'), hashSeed('ment:friend:' + sortedKey + ':' + ctx), signals);
  if (action) out.push(action);
  // F1b 친목 소환 teaser: 최고 케미 유형 1줄 + "데려와" → 모임으로 유도.
  out.push(
    summonTeaser(selfPersonForSummon, {
      tailKey: 'summon.tailBond',
      onCta: () => {
        location.hash = '#/party';
      },
    })
  );
  return out;
}

/**
 * F2 풀버전 해금 — 상대 합류 후 두 사람으로 궁합+관계 5축 계산해 반쪽→전체 교체.
 * 기존 궁합 엔진(generatePairwise·relationAxes)·시드·캐시 키 그대로 재사용(회귀 0).
 * @param {object} room getRoom 스냅샷(members·hostId)
 * @param {HTMLElement} resultSlot
 * @param {string|null} situation
 */
async function softRevealFull(room, resultSlot, situation) {
  const people = peopleFromRaw(room.members || []);
  let selfP = people.find((p) => p.id === room.hostId) || people[0];
  const partnerP = people.find((p) => selfP && p.id !== selfP.id) || people[1];
  if (!selfP || !partnerP) return;
  // 호스트가 이 기기 소유자면 생시 부착(리포트 사주 축 4주 정밀화 · 상대는 3주 freeze).
  selfP = personFromRaw(withSelfHour(selfP));

  const pack = await loadPack(getLanguage(), 'chemistry');
  const enginePack = { chemistry: Array.isArray(pack) ? pack : [] };
  const axesPack = await loadRelationAxesPack(getLanguage());
  const ctx = todayStr();
  const sortedKey = [selfP.id, partnerP.id].sort().join('|');
  // WAVE B: 소프트잠금 해금도 situation 반영(캐시 키·엔진 인자) — renderCouple 과 동일 차등.
  const pairwise = memo(`couple:${sortedKey}:${ctx}:${situation || ''}`, () =>
    generatePairwise(selfP, partnerP, ctx, enginePack, situation)
  );
  const rax = memo(`relaxes:${sortedKey}:${ctx}:${situation || ''}`, () =>
    relationAxes(selfP, partnerP, ctx, { 'relation-axes': axesPack || {} }, situation)
  );
  if (situation === 'bond') {
    // P11 W4 친목 소프트잠금 해금 = renderCouple 직접입력과 동일 우정 프레이밍(케미 카드/5축 연애 렌즈 미사용).
    //   동일 헬퍼·동일 salt(sortedKey·ctx) → 같은 페어·날이면 두 진입 문구 동일(결정론·시드 무접촉).
    //   소프트잠금은 리포트 CTA 없음(기존과 동일 — 우정 섹션만) + 상단 해금 안내 유지.
    const bondSections = await bondFriendshipSections({
      score: pairwise.score,
      sortedKey,
      ctx,
      selfPersonForSummon: selfP,
      rax, // v5 §C: dead param(친목 시각화=성향카드2장 · 5축막대는 소개팅 전속). 시그니처 호환 유지.
      partnerName: partnerP.nickname,
      signals: friendMentSignals(selfP, partnerP, ctx, pairwise.score), // O6: 행동 카드 조건 셀 신호
    });
    resultSlot.replaceChildren(el('p', 't-body', t('couple.unlocked')), ...bondSections);
  } else {
    // 소개팅(date)·직접진입(default) = 기존 케미 카드 + 5축 연애 렌즈 유지(회귀 0).
    const grades = axesPack && axesPack.grade ? axesPack.grade[situation] || axesPack.grade.default : null;
    const gradeLabel = grades ? grades[tier7(pairwise.score)] || '' : '';
    const displayPairwise = { ...pairwise, line: applyLocaleText(pairwise.line, getLanguage()) };

    const card = ChemistryCard({
      pairwise: displayPairwise,
      title: t('couple.title'),
      scoreLabel: t('couple.scoreLabel'),
      noLine: t('couple.noLine'),
      bandLabel,
      relationLabel,
    });

    const axesChild =
      situation === 'date'
        ? [
            axesBarsSection(rax, 'signal.bars.title'), // W2-2 히어로 정렬막대(소개팅)
            ...[moreDetails(t('signal.moreAxes'), [relationAxesSection(rax, applyLocaleText(gradeLabel, getLanguage()), situation)])].filter(Boolean),
          ]
        : [relationAxesSection(rax, applyLocaleText(gradeLabel, getLanguage()), situation)];
    resultSlot.replaceChildren(
      el('p', 't-body', t('couple.unlocked')),
      ...(situation === 'date' ? [leadSection('date')].filter(Boolean) : []),
      card,
      ...axesChild
    );
  }
  markCoreComplete(); // 풀버전 해금 = 궁합 결과 도달 → drop_off 해제
}

function renderCouple(query = {}) {
  armDropOff('couple'); // 궁합 결과 도달 전 이탈 시 drop_off
  // P1-1 상황 렌즈: 친목=친구 톤, 소개팅=설렘 톤(제목·인트로 차등). 직접 진입이면 기본.
  const situation = _situation;
  _situation = null;
  const titleKey =
    situation === 'date' ? 'couple.titleDate' : situation === 'bond' ? 'couple.titleBond' : 'couple.title';
  const introKey =
    situation === 'date' ? 'couple.introDate' : situation === 'bond' ? 'couple.introBond' : 'couple.intro';
  // v5 §C: "케미 보기" 통일 해체 — CTA·상대 라벨을 진입부터 어휘 분리(신호 어휘 규칙 signal.*).
  //   친목=우정 케미(논다)·상대="친구" / 소개팅=설렘 시그널(다가간다)·상대="그 사람".
  const revealKey =
    situation === 'bond' ? 'signal.bond.cta' : situation === 'date' ? 'signal.date.cta' : 'couple.reveal';
  const personBKey =
    situation === 'bond' ? 'couple.partnerBond' : situation === 'date' ? 'couple.partnerDate' : 'couple.personB';
  const wrap = el('section', 'stack--loose stack');
  // P2 리디자인: 무드 헤더 블록(상황별 마스코트 — bond=구름·date=하트·work=블록·party=해).
  //   직접 진입(situation null)이면 콤프 3c 처럼 date(로즈·하트) 기본.
  wrap.appendChild(moodHeader(situation || 'date', { title: t(titleKey) }));
  wrap.appendChild(el('p', 't-body t-muted', t(introKey)));
  if (situation === 'date') {
    // 소개팅 렌즈: 설렘·대화 팁 한 줄(결과 위 프레이밍).
    wrap.appendChild(el('p', 't-caption t-faint', t('couple.dateTip')));
    // P11 W4: self 성별(로컬 전용)을 알면 이성 프레이밍 라벨 한 줄(연애 렌즈 강화). 미상 → 생략(중립 graceful).
    const dg = getSelfGender();
    if (dg === 'male' || dg === 'female') {
      wrap.appendChild(el('p', 't-caption t-faint', t('couple.dateGenderNote')));
    }
  }

  const coupleMax = todayStr(); // 미래 생일 차단(P0-2)
  const inputA = BirthInput({
    groupLabel: t('couple.personA'),
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
    max: coupleMax,
  });
  const inputB = BirthInput({
    groupLabel: t(personBKey), // v5 §C: 친목="친구" · 소개팅="그 사람" · 직접="두 번째 사람"
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
    max: coupleMax,
  });

  // W6-2 ①④: self 프로필(생일)이 있으면 나(A) 측 입력을 "나" 칩으로 대체(내 생일 재입력 요구 0).
  //   "다른 두 사람 케미 보기" 스위치(기본 OFF)를 켜면 A 칩이 편집 폼으로 전환돼 타인 둘 궁합 가능
  //   (현행 편집 폼 기능 보존 — 칩 도입으로 소실 금지). self 없으면 항상 폼(회귀 0).
  const hasSelf = !!getSelfBirth();
  let thirdParty = false; // 제3자 페어 스위치(기본 OFF)
  const selfMode = () => hasSelf && !thirdParty; // A=나(칩) 모드 여부

  // A 영역 컨테이너(칩 ↔ 폼 토글). renderAArea 가 상태에 맞춰 다시 채운다.
  const aArea = el('div', 'stack');
  function renderAArea() {
    if (selfMode()) aArea.replaceChildren(selfChip({ label: t('couple.personA') }));
    else aArea.replaceChildren(inputA.el);
  }
  renderAArea();
  wrap.appendChild(aArea);

  // 제3자 스위치(self 있을 때만) — OFF=나 vs 상대, ON=타인 둘. renderAArea 로 A측 재구성.
  if (hasSelf) {
    const toggleRow = el('label', 'toggle-row');
    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.className = 'toggle-row__input';
    const tl = el('span', 'stack--tight stack');
    tl.append(
      el('span', 'toggle-row__label t-label', t('couple.thirdParty')),
      el('span', 'toggle-row__hint t-caption t-faint', t('couple.thirdPartyHint'))
    );
    toggleRow.append(toggle, tl);
    toggle.addEventListener('change', () => {
      thirdParty = toggle.checked;
      renderAArea();
      syncSoft(); // 소프트잠금 게이트 갱신(제3자 모드에선 "혼자 시작" 숨김)
    });
    wrap.appendChild(toggleRow);
  }

  wrap.appendChild(inputB.el);

  // W4-1: #/couple?p=<저장 id> 프리셀렉트 — 사람 상세에서 "이 사람과 궁합". 전체 생일 보유자만
  //   inputB 프리필(표시만 · 불변 #5 저장 미트리거 · reveal 시에만 결과·저장).
  if (query && query.p) {
    const preB = listPeople().find((p) => p && p.id === query.p);
    if (preB && /^\d{4}-\d{2}-\d{2}$/.test(String(preB.birth || ''))) {
      inputB.fill({ birth: preB.birth, nickname: preB.nickname || '' });
    }
  }

  // WAVE B ②: 저장 지인 빠른선택 칩(두 번째 사람) — 재입력 마찰 제거. 탭 시 inputB 폼 채움(표시만).
  //   불변 #5: 칩은 폼을 채울 뿐 저장/선택을 확정하지 않는다(reveal 시에만 결과·저장). 생일 있는 사람만.
  const pickable = listPeople().filter((p) => p && p.birth);
  if (pickable.length > 0) {
    const pickRow = el('div', 'stack--tight stack');
    pickRow.appendChild(el('div', 'today-card__section-label t-label t-muted', t('couple.pickSaved')));
    const chips = el('div', 'roster__list'); // flex-wrap 칩 행(기존 토큰 재사용 · 신규 CSS 0)
    for (const p of pickable) {
      const chip = el('button', 'btn btn--ghost tap', p.nickname || t('people.anonymous'));
      chip.type = 'button';
      chip.addEventListener('click', () => inputB.fill({ birth: p.birth, nickname: p.nickname || '' }));
      chips.appendChild(chip);
    }
    pickRow.appendChild(chips);
    wrap.appendChild(pickRow);
  }

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  const cta = el('button', 'btn btn--primary btn--block tap', t(revealKey)); // v5 §C CTA 분리
  cta.type = 'button';
  wrap.appendChild(cta);

  // F2 보조 CTA: 소프트잠금("혼자 시작") — A·B 강제 동시입력 대신 본인만으로 시작.
  //   기존 A·B 직접입력 경로(cta)는 그대로 유지(회귀 0) · 소프트잠금은 별도 진입.
  const softBtn = el('button', 'btn btn--ghost btn--block tap', t('couple.softStart'));
  softBtn.type = 'button';
  softBtn.disabled = true; // 본인 생일 입력 시 활성(선입력 강요 0)
  wrap.appendChild(softBtn);

  // 결과 슬롯(v5 §B 뷰 스왑) — reveal(직접입력·소프트잠금) 시 입력 폼 전면 교체. back 으로 복귀.
  // V6-1 콤프 3a: 결과 무드 헤더(세이지 구름·친목) — 상대 주인공(캡션 "오늘 제일 웃길 사람" + 표시명).
  //   date=로즈 하트·소개팅, default=둘의 궁합. 상대 표시명은 reveal 시 setTitle(표시명 규약·id/시드 무접촉).
  const coupleCat =
    situation === 'bond' ? 'result.catFriend' : situation === 'date' ? 'situation.date' : 'couple.title';
  const rv = createResultView(wrap, {
    situation,
    onBack: () => {
      cta.textContent = t(revealKey); // v5 §C: 폼 복귀 시 분리된 CTA 라벨 원복
    },
    head: {
      categoryLabel: t(coupleCat),
      mascotLabel: situationLabel(situation || 'date') || t('couple.title'),
      layout: 'center',
    },
  });
  // 친목(3a): 캡션 "오늘 제일 웃길 사람"(상대 주인공 프레이밍) + 성별 칩(컴프 헤더). 표시명은 reveal 시 주입.
  if (rv.head && situation === 'bond') {
    rv.head.setEyebrow(t('couple.bondHeadline'));
    rv.head.el.appendChild(bondGenderChips()); // 컴프 3a: 헤더 성별 칩 3개 + 힌트(로컬 seam)
  }
  const resultSlot = rv.resultSlot;

  // 소프트잠금 게이트: 첫 번째 사람(본인) 생일이 있으면 활성.
  // ★ 재진입 가드: 한 번 시작하면(방·poller 생성) softStarted 로 잠가 이후 syncSoft 재활성·
  //   재클릭을 원천 차단 → startSoftLock 재호출(새 방·고아 poller) 0. 라우트 이탈 시엔
  //   기존 setCleanup(handle.stop) 이 단일 poller 를 정리(재진입 없으면 handle 덮어쓰기도 없음).
  let softStarted = false;
  // W6-2 ②: 나(A) 측 값·표시명 해소. 칩 모드=SSOT 생일 + 표시명(getSelfName()||"나") + id용 원시닉=''
  //   (기존 self 페어 id `p:${birth}:` 바이트 동일). 폼 모드(제3자/self없음)=폼 값(회귀 0).
  //   ★ nickname(id 파생)과 display(표시)를 분리 — 표시명은 절대 id·시드·pair_key 에 안 흐른다.
  const readA = () => {
    if (selfMode()) {
      const birth = getSelfBirth();
      return { birth, nickname: '', display: selfDisplayName(), valid: !!birth };
    }
    const a = inputA.read();
    return { birth: a.birth, nickname: a.nickname, display: a.nickname || t('couple.personA'), valid: inputA.isValid() };
  };
  const syncSoft = () => {
    if (softStarted) return; // 시작 후 입력 수정으로 재활성 금지(고아 poller 방지)
    if (thirdParty) { softBtn.hidden = true; return; } // 타인 둘 케미엔 "혼자 시작" 무의미
    softBtn.hidden = false;
    softBtn.disabled = !readA().birth;
  };
  inputA.el.addEventListener('input', syncSoft);
  syncSoft();
  softBtn.addEventListener('click', async () => {
    if (softStarted) return; // 중복 시작 차단(멱등)
    const a = readA();
    if (!a.birth || !a.valid) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    note.hidden = true;
    softStarted = true; // 이후 syncSoft·재클릭 잠금(단일 방·단일 poller 보장)
    softBtn.disabled = true;
    inputB.el.hidden = true; // 소프트잠금은 본인만 — 상대는 무설치 합류로 완성
    // v5 §B: 뷰 스왑 — 소프트잠금도 입력 폼을 결과 뷰로 교체(반쪽 결과·대기실이 폼 위에 쌓이지 않게).
    //   route 이탈 시 setCleanup 가 poller 정지(back 후 재시작은 softStarted 가드로 방지 — 고아 방 0).
    rv.reveal(`${a.display} · ${situationLabel(situation) || t('couple.title')}`);
    // id 파생 = 원시 nickname(a.nickname)만 · 표시명(a.display)은 별도 전달(id 미진입).
    await startSoftLock({ birth: a.birth, nickname: a.nickname }, resultSlot, situation, a.display);
  });

  cta.addEventListener('click', async () => {
    const a = readA();
    const b = inputB.read();
    if (!a.birth || !b.birth) {
      note.hidden = false;
      note.textContent = t('couple.needBoth');
      return;
    }
    if (!a.valid || !inputB.isValid()) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    note.hidden = true;

    // 두 사람 구성. ★ id 는 슬롯(A/B) 무관하게 생년+원시닉네임에서만 파생 →
    // 입력 순서를 바꿔도 동일 결과(대칭은 엔진이 정렬로, 순서독립은 여기 id 로 보장).
    // ★ id 는 절대 표시명으로 바꾸지 않는다(결정론·캐시 키 불변).
    // 표시명(displayName) = 닉네임 || 슬롯 라벨(t()) — 카드 헤더와 엔진 {A}{B} 치환이
    // 동일 displayName 을 쓰도록 person.nickname 에 주입(내부 id 노출 방지, V1).
    const rawA = {
      id: `p:${a.birth}:${a.nickname}`,
      birth: a.birth,
      nickname: a.display, // W6-2 ②: 표시명(self=getSelfName()||"나", 폼=닉||personA) · id 미진입
    };
    const rawB = {
      id: `p:${b.birth}:${b.nickname}`,
      birth: b.birth,
      nickname: b.nickname || t(personBKey), // v5 §C: 표시명 폴백도 상대 라벨 분리(친구/그 사람)
    };
    // 생시 스레딩(P5): 입력 생일이 이 기기의 self 생일과 일치하는 쪽만 birthHour 부착(리포트 4주).
    const pa = personFromRaw(withSelfHour(rawA));
    const pb = personFromRaw(withSelfHour(rawB));

    // 콘텐츠 팩(로케일). 404 → null → 엔진 line '' → noLine 폴백.
    const pack = await loadPack(getLanguage(), 'chemistry');
    const enginePack = { chemistry: Array.isArray(pack) ? pack : [] };

    // P1 관계 다축 팩(404 → null → 엔진 text '' → 축 스킵 graceful).
    const axesPack = await loadRelationAxesPack(getLanguage());

    // ctx = 날짜(로컬 자정 기준 YYYY-MM-DD). 캐시 키에 정렬 페어+ctx 반영(불변 #3).
    const ctx = todayStr();
    const sortedKey = [pa.id, pb.id].sort().join('|');
    // WAVE B: 캐시 키·엔진 인자에 situation 반영 → 친목≠소개팅 등 상황별 완전 차등(오상황 캐시 방지).
    const pairwise = memo(`couple:${sortedKey}:${ctx}:${situation || ''}`, () =>
      generatePairwise(pa, pb, ctx, enginePack, situation)
    );

    // P1 관계 5축(결정론 캐시 — 같은 페어+ctx+situation 동일 결과). 팩 없으면 각 text=''.
    const rax = memo(`relaxes:${sortedKey}:${ctx}:${situation || ''}`, () =>
      relationAxes(pa, pb, ctx, { 'relation-axes': axesPack || {} }, situation)
    );
    // 7등급 라벨(상황별) — 콘텐츠 팩 소유, 엔진 tier7 인덱스만. situation: bond/date/party/work/null.
    const grades = axesPack && axesPack.grade ? axesPack.grade[situation] || axesPack.grade.default : null;
    const gradeLabel = grades ? grades[tier7(pairwise.score)] || '' : '';

    // ★ 조사 적용: 엔진 line(조사쌍 마커 포함)을 화면 직전 로케일 해소(엔진/콘텐츠 불변).
    const displayPairwise = { ...pairwise, line: applyLocaleText(pairwise.line, getLanguage()) };

    const card = ChemistryCard({
      pairwise: displayPairwise,
      title: t('couple.title'),
      scoreLabel: t('couple.scoreLabel'),
      noLine: t('couple.noLine'),
      bandLabel,
      relationLabel,
    });

    // ★ pair_key = 정렬 페어 해시(원시 생년 금지 — report.php 가 hex 8~64 만 허용).
    //   궁합 캐시 키와 동일한 정렬 페어+ctx 를 재사용 → 같은 두 사람 = 같은 pair_key(결정론).
    const pairKey = pairKeyHex(pa.id, pb.id, ctx);

    // ★ 저장(불변 #5): 결과의 부산물 — 두 사람 각각 저장 액션(선택적·강요 아님).
    //   이미 입력한 birth·표시명 재사용(재입력 금지). 내부 id·생년 미노출은 컴포넌트가 보장.
    const savePeopleSection = el('div', 'stack--tight stack');
    savePeopleSection.append(
      saveRowFor({ nickname: rawA.nickname, birth: rawA.birth }, 'result', situation || ''),
      saveRowFor({ nickname: rawB.nickname, birth: rawB.birth }, 'result', situation || '')
    );

    // 리포트 퍼널: paid 시 실본문 렌더 위해 두 Person·ctx 재사용(원시 생년 재전송 금지 — 이미 클라 보유).
    // O1: premiumEnabled(예: VN=false) — 리포트 CTA·티저·5축 인라인 잠금 노출 게이트(코드 수정 0·config만).
    const premium = flag('premiumEnabled');
    // ★ 유료 언락(퍼널 경계 불변): 리포트 CTA 를 먼저 만들어(스크롤 타깃) date 5축 블러 오버레이의
    //   onUnlock=scrollToReportCta(ctaBox) 로 연결(hoist — 컴프 3c 블러 카드가 티저 역할).
    const ctaBox = premium ? reportCta(pairKey, { a: pa, b: pb, ctx, situation }) : null;
    let resultChildren;
    if (situation === 'bond') {
      // P11 W4 친목 = 우정 프레이밍(연인 궁합·연애 문구 미사용). 케미 카드/5축 연애 렌즈 대신
      //   우정 지수·동성/이성 친구·성향 궁합(우정)·오늘 친구와 하면 좋을 것·소환 teaser로 재구성.
      //   score 는 이미 계산된 pairwise(generatePairwise) 재사용 → 시드/결정론 무접촉.
      //   softRevealFull(소프트잠금 해금)과 동일 헬퍼·동일 salt → 두 진입 문구 통일(DRY).
      resultChildren = await bondFriendshipSections({
        score: pairwise.score,
        sortedKey,
        ctx,
        selfPersonForSummon: pa,
        rax, // v5 §C: dead param(친목 시각화=성향카드2장 · 5축막대는 소개팅 전속). 시그니처 호환 유지.
        partnerName: rawB.nickname,
        signals: friendMentSignals(pa, pb, ctx, pairwise.score), // O6: 행동 카드 조건 셀 신호
      });
    } else if (situation === 'date') {
      // V6-2b 소개팅(컴프 3c 마스터 · 로즈) — 케미 점수 히어로 → 케미 5축(블러형·D2) → 첫 문장 복사 → 리포트 CTA.
      //   전부 기존 엔진 출력 읽기(신규 엔진 0·격리 salt·rng 미소비). 5축 카드 = dateChemiAxesCard
      //   (공개 2축 선명 + 잠금 3축 블러 + 자물쇠 오버레이). 온도·다가가기 타이밍은 무료 추가 블록으로 존치.
      const dailyPack = await loadDailyPeoplePack(getLanguage()); // :approach 픽(신규 salt 아님)
      // 첫 문장 추천 복사 카드(ActionMentCard 재사용 · 기존 복사 패턴 · 이벤트명 무변경).
      const dateAction = ActionMentCard({
        mentText: t('couple.dateFirstLine'),
        copyText: t('couple.dateFirstLine'),
        locale: getLanguage(),
        title: t('couple.dateFirstTitle'),
        copyLabel: t('signal.action.copy'),
        copiedLabel: t('signal.action.copied'),
        copyAriaLabel: t('signal.action.copyAria'),
        category: 'date',
        onCopy: () => track('action_ment_copy', { category: 'date' }),
      });
      resultChildren = [
        ...[leadSection('date')].filter(Boolean), // 리드(다가간다)
        card, // 케미 점수 히어로(ChemistryCard)
        // ★ D2 컴프 3c 블러 5축(공개 2축 + 잠금 3축 블러 + 자물쇠). onUnlock=리포트 CTA(퍼널 경계 불변).
        dateChemiAxesCard(rax, sortedKey, ctx, { onUnlock: premium ? () => scrollToReportCta(ctaBox) : undefined }),
        dateTempSection(rax, sortedKey, ctx, axesPack), // 오늘의 온도(무료 추가)
        dateApproachSection(dailyPack, pairwise.band, pa.id, pb.id, ctx), // 다가가기 타이밍(:approach)
        dateAction, // 첫 문장 추천 복사 카드
        dateSignalShareTeaser(pa), // 공유 어포던스(케미 신호 · 점수/상대정보 미유입)
      ];
    } else {
      // 직접진입(default·상황 없음) = 기존 케미 카드 + 5축 텍스트 렌즈 유지(회귀 0).
      resultChildren = [
        card,
        relationAxesSection(rax, applyLocaleText(gradeLabel, getLanguage()), situation),
      ];
    }
    // W3-3 티저 잠금(무료 결과 → 유료 퍼널). ctaBox 는 위에서 hoist(date 5축 블러 오버레이가 참조).
    //   bond(친목)=우정 프레이밍 → 연애/관계 심층 리포트 티저 미노출(프레이밍 일관).
    //   date = 컴프 3c 블러 5축 카드 자체가 티저(별도 잠금 요약 카드 없음 — dateLockSummary 제거).
    //   default(상황 없음) = 기존 reportTeaserLock 유지.
    if (premium && situation !== 'date' && situation !== 'bond') {
      resultChildren.push(
        reportTeaserLock({ a: pa, b: pb, ctx, situation }, () => scrollToReportCta(ctaBox)),
      );
    }
    resultChildren.push(savePeopleSection, ctaBox);
    resultSlot.replaceChildren(...resultChildren.filter(Boolean));
    // V6-1 콤프 3a: 친목 헤더에 상대 표시명 주입(주인공 프레이밍 · 표시명 규약 · id/시드 무접촉).
    if (rv.head && situation === 'bond') rv.head.setTitle(rawB.nickname);
    // v5 §B: 뷰 스왑 — 입력 폼 전면 교체. 요약 칩 = A × B · 카테고리.
    rv.reveal(`${rawA.nickname} × ${rawB.nickname} · ${situationLabel(situation) || t('couple.title')}`);
    markCoreComplete(); // 궁합 결과 도달 → drop_off 해제
    cta.textContent = t('couple.again');
  });

  return wrap;
}

/**
 * 💭 P7 "그 사람, 궁금해"(일방향 관계 카드) — #/curious·#/curious?p=<저장 id>.
 *
 * 일방향 = 상대는 이 조회를 절대 알 수 없다. 전 계산은 클라 엔진(generatePairwise·relationAxes).
 * ★ 프라이버시(엄수): 이 화면은 api/room.php·api/report.php·roomClient·report·신규 POST 를
 *   절대 호출하지 않는다(방 생성 0·폴링 0·서버 흔적 0 → 상대 통지 불가). 공유 버튼 없음(당사자
 *   노출 금지). 내부 id·원시 생년 미표시. daily-people good/mid/caution 만(매운맛·민감 0).
 * ★ 신규 엔진 0 — 전부 기존 재사용(generatePairwise·relationAxes·tier7·daily-people 픽 로직).
 * ★ 승격 여지(§2.3): 반응 검증 후 홈 6번째 상황 카드로 승격 가능. 지금은 서브 진입으로만 도달.
 * 불변 #5(선입력 강요 0): self·타깃 모두 저장 없이 즉석 입력으로 결과 도달 가능.
 * @param {{p:string|null}} query #/curious?p=<저장 id> 파라미터(타깃 프리셀렉트)
 * @returns {HTMLElement}
 */
function renderCurious(query = {}) {
  // 진입 계측 1회(origin=today|people|direct). 서브 진입 핸드오프 우선, 없으면 p 유무로 추정.
  const origin = _curiousOrigin || (query && query.p ? 'people' : 'direct');
  _curiousOrigin = null;
  trackCuriousOpen(origin);

  const wrap = el('section', 'stack--loose stack');

  // 결과 도달 계측 마운트당 1회 가드.
  let resultTracked = false;

  // 화면 전체를 상태에 따라 다시 그린다(self 게이트 통과 후 재호출).
  const draw = () => {
    wrap.replaceChildren();
    wrap.appendChild(screenHeader(t('curious.title')));
    wrap.appendChild(el('p', 't-body t-muted', t('curious.intro')));
    // 프라이버시 한 줄 고지(상대 무통지) — 항상 노출.
    wrap.appendChild(el('p', 't-caption t-faint', t('curious.privacyNote')));

    const self = getSelfPerson();
    if (!self) {
      // F3 self 게이트: 내 생일 미보유 → 안내 + 인라인 입력(강요 0). 입력 후 재렌더.
      wrap.appendChild(curiousSelfGate(() => draw()));
      return;
    }

    // F2 타깃 선택 + F4 결과. v5 §B: 뷰 스왑(입력 픽커 → 결과 뷰 전면 교체).
    const rv = createResultView(wrap, {});
    const resultSlot = rv.resultSlot;
    const markResult = () => {
      if (resultTracked) return;
      resultTracked = true;
      trackCuriousResult();
    };
    wrap.appendChild(curiousTargetPicker(self, query, resultSlot, markResult, rv.reveal));
  };
  draw();
  return wrap;
}

/**
 * F3 self 게이트 — 내 생년월일 인라인 입력(선입력 강요 0). 저장 시 getSoloUser 로 로컬 저장
 * (부산물 · 서버 미전송), onDone 콜백으로 화면 재렌더. today 화면 유도가 아니라 인라인 seam.
 * @param {() => void} onDone 저장 성공 후 재렌더
 * @returns {HTMLElement}
 */
function curiousSelfGate(onDone) {
  const box = el('section', 'stack--tight stack');
  box.appendChild(el('p', 't-body-relaxed t-muted', t('curious.needSelf')));
  const input = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    showNickname: false,
    max: todayStr(), // 미래 생일 차단(P0-2)
    // WAVE B ②: 저장된 내 생일 프리필(표시만 · CTA 확정 시에만 getSoloUser→저장 · 불변 #5).
    value: getSelfBirth() || '',
  });
  box.appendChild(input.el);
  const note = el('p', 'form-note');
  note.hidden = true;
  box.appendChild(note);
  const cta = el('button', 'btn btn--primary btn--block tap', t('curious.selfGateCta'));
  cta.type = 'button';
  cta.addEventListener('click', () => {
    const { birth } = input.read();
    if (!birth || !input.isValid()) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    // 내 생일 로컬 저장(부산물 · getSoloUser 가 setSelfBirth 수행). 서버 전송 0.
    getSoloUser(birth, { language: getLanguage(), country: getCountry(), today: todayStr() });
    onDone();
  });
  box.appendChild(cta);
  return box;
}

/**
 * F2 타깃 선택 — (a)저장된 사람 목록(내부 id·생년 미노출) 또는 (b)즉석 생일 입력.
 * ?p=<저장 id> 프리셀렉트 시 즉시 결과. 저장 0명이어도 즉석 입력으로 결과 도달(불변 #5).
 * @param {object} self getSelfPerson() Person
 * @param {{p:string|null}} query
 * @param {HTMLElement} resultSlot 결과 렌더 슬롯
 * @param {() => void} markResult 결과 도달 계측(마운트당 1회)
 * @returns {HTMLElement}
 */
function curiousTargetPicker(self, query, resultSlot, markResult, reveal) {
  const section = el('section', 'stack--tight stack');

  // W6-2 ①: 나 측은 이미 self 게이트를 통과한 상태 — 재입력 대신 "나" 칩으로 누구 관점인지 표시.
  const chip = selfChip({ label: t('me') });
  if (chip) section.appendChild(chip);

  section.appendChild(el('h2', 't-h2', t('curious.pickTitle')));

  const people = listPeople().filter((p) => p && p.birth);

  // 프리셀렉트: ?p=<저장 id> 가 존재하는 사람이면 즉시 결과(저장된 사람 타깃 → 넛지 생략).
  const pre = query && query.p ? people.find((p) => p.id === query.p) : null;
  if (pre) {
    showCuriousResult(self, pre, true, resultSlot, markResult, reveal);
  }

  // (a) 저장된 사람 목록(있을 때만) — 선택형 카드. 닉네임·relation 라벨만(내부 id·생년 미표시).
  if (people.length > 0) {
    section.appendChild(el('div', 'today-card__section-label t-label t-muted', t('curious.pickSaved')));
    const list = el('div', 'stack');
    for (const p of people) {
      list.appendChild(
        PersonCard({
          person: p,
          anonymousLabel: t('people.anonymous'),
          relationLabel: personRelationLabel,
          actionLabel: t('curious.peopleEntry'),
          onAction: () => showCuriousResult(self, p, true, resultSlot, markResult, reveal),
        })
      );
    }
    section.appendChild(list);
  }

  // (b) 즉석 입력(항상 노출 — 불변 #5: 저장 없어도 진행). 생일+선택 닉네임, 미래 차단.
  section.appendChild(el('div', 'today-card__section-label t-label t-muted', t('curious.pickNew')));
  const input = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
    max: todayStr(),
  });
  section.appendChild(input.el);
  const note = el('p', 'form-note');
  note.hidden = true;
  section.appendChild(note);
  const cta = el('button', 'btn btn--primary btn--block tap', t('curious.reveal'));
  cta.type = 'button';
  cta.addEventListener('click', () => {
    const { birth, nickname } = input.read();
    if (!birth || !input.isValid()) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    note.hidden = true;
    // 즉석 입력 타깃(저장 안 됨) → 결과 하단 저장 넛지 노출(불변 #5 부산물).
    showCuriousResult(self, { nickname, birth }, false, resultSlot, markResult, reveal);
  });
  section.appendChild(cta);

  return section;
}

/** F4 흐름 픽 — daily-people 셀에서 결정론 라인 1개(fillDailyPeople 로직 재사용). @returns {string} */
function pickDailyPeopleLine(pack, band, relation, selfId, targetId, date, salt = '') {
  const cell = pack && pack[band] && Array.isArray(pack[band][relation]) ? pack[band][relation] : [];
  if (cell.length === 0) return '';
  const seed = hashSeed(`${selfId}-${targetId}:${date}${salt}`);
  return cell[((seed % cell.length) + cell.length) % cell.length];
}

/**
 * F4 결과 조립(couple 렌더의 축소·일방향판) — 흐름 라인 + 다가가는 법 + 관계 5축 + 등급 라벨.
 * 결정론·memo(같은 self·target·오늘 = 항상 동일). daily-people·relation-axes 만 사용(신규 콘텐츠 0).
 * ★ 프라이버시: room/report/신규 POST 호출 0. 저장은 즉석 타깃일 때만 saveRowFor(사용자 클릭).
 * @param {object} self Person(나)
 * @param {{id?:string, nickname?:string, birth:string, relation?:string}} targetRaw 타깃
 * @param {boolean} fromSaved 저장된 사람 타깃 여부(true 면 저장 넛지 생략)
 * @param {HTMLElement} resultSlot
 * @param {() => void} markResult 결과 도달 계측
 */
async function showCuriousResult(self, targetRaw, fromSaved, resultSlot, markResult, reveal) {
  const date = todayStr();
  const language = getLanguage();

  // 타깃 Person. 즉석 입력은 couple 규약대로 생년+닉네임에서 id 파생(제3자 · 생시 미부착=3주).
  const raw = fromSaved
    ? targetRaw
    : { id: `p:${targetRaw.birth}:${targetRaw.nickname || ''}`, birth: targetRaw.birth, nickname: targetRaw.nickname || '' };
  const target = personFromRaw(raw);
  const displayName = raw.nickname || t('people.anonymous');
  // relation: 저장된 사람의 relation(friend/partner/work/group), 즉석은 friend 폴백(dailyPeople 규약).
  const relation = DAILY_RELATIONS.includes(targetRaw.relation) ? targetRaw.relation : 'friend';

  // ★ 표시명 폴백(boardView.withDisplayNames 규약) — 관계 5축 텍스트 {A}{B} 치환 시 닉네임 없는
  //   self(=self-gate 입력 · 닉네임 0)가 raw 내부 anon id 로 노출되는 결함 차단(불변·PersonCard 규약).
  //   ★ person.id 는 불변(memo키·hashSeed·pairSeed 계약) — nickname(표시명)만 로케일 라벨로 교체.
  //   fillTemplate 은 nickname||id 폴백이라, 닉네임을 채워두면 내부 id 가 절대 표시명에 새지 않는다.
  const selfDisplay = self.nickname ? self : { ...self, nickname: t('curious.selfLabel') };
  const targetDisplay = target.nickname ? target : { ...target, nickname: t('people.anonymous') };

  const dailyPack = await loadDailyPeoplePack(language);
  const enginePack = { chemistry: [] };

  const sortedKey = [self.id, target.id].sort().join('|');
  // ★ 궁합 memo — couple 과 동일 키 스킴 재사용(같은 페어+ctx 동일 결과 · 회귀 0). id 불변이라 표시명
  //   폴백은 score/band/시드에 무영향(닉네임은 line 치환 전용 · 여기 enginePack.chemistry 빈 풀).
  //   ★ v5 §D: 시각화 없음(카드 텍스처로 오늘과 구분) → 5축 relationAxes 렌더 제거. 점수/밴드만 사용
  //     (generatePairwise 재사용 · P7 엔진 경로 무변경). relaxes memo·axesPack 미필요(제거).
  const pw = memo(`curious:${sortedKey}:${date}`, () => generatePairwise(selfDisplay, targetDisplay, date, enginePack));

  // 흐름·다가가는 법·한 마디 = daily-people 풀에서 결정론 3픽(신규 콘텐츠 0). salt 로 서로 다른 라인.
  const flowLine = pickDailyPeopleLine(dailyPack, pw.band, relation, self.id, target.id, date);
  const approachLine = pickDailyPeopleLine(dailyPack, pw.band, relation, self.id, target.id, date, ':approach');
  const wordLine = pickDailyPeopleLine(dailyPack, pw.band, relation, self.id, target.id, date, ':word');

  // v5 §D: 시점 분리 — 그 사람(2인칭)이 주인공. 도메인 세로 나열 금지 → 카드 3장 고정 + 시각화 없음.
  const result = el('section', 'stack--tight stack');

  // 헤더: 상대 아바타+이름이 주인공(P3 personAvatar 재사용) · 점수는 보조(밴드 도트+수치·게이지 아님).
  const header = el('header', 'curious-header');
  header.appendChild(personAvatar(displayName, pw.band, 'person-avatar--lg'));
  const htext = el('div', 'curious-header__text stack--tight');
  htext.appendChild(el('h2', 't-h2', displayName));
  htext.appendChild(
    el('p', 't-caption t-muted', `${t('curious.chemLabel')} · ${bandLabel(pw.band)} ${pw.score}`)
  );
  header.appendChild(htext);
  result.appendChild(header);

  // 프라이버시 고지 유지(§D "나만 봐요") — B 뷰 스왑으로 상단 고지가 숨겨지므로 결과 안에 재노출.
  result.appendChild(el('p', 't-caption t-faint', t('curious.privacyNote')));

  // 카드 3장 고정(추가 섹션 금지). 카피 시점 = 2인칭 관찰. graceful: 라인 부재 시 폴백(카드 유지).
  const cards = el('div', 'curious-cards stack');
  // ① 그 사람의 오늘 온도 — 흐름 라인(관찰) + 밴드(헤더 점수와 병기).
  {
    const c = el('div', 'curious-card box-alt stack--tight');
    c.appendChild(el('div', 'today-card__section-label t-label t-muted', t('curious.tempTitle', { name: displayName })));
    if (flowLine) c.appendChild(el('p', 't-body', applyLocaleText(flowLine, language)));
    cards.appendChild(c);
  }
  // ② 다가가기 좋은 타이밍 — 다가가는 법 라인(흐름과 다른 salt · 충돌 시 흐름 폴백).
  {
    const c = el('div', 'curious-card box-alt stack--tight');
    c.appendChild(el('div', 'today-card__section-label t-label t-muted', t('curious.timingTitle')));
    c.appendChild(el('p', 't-body', applyLocaleText(approachLine || flowLine, language)));
    cards.appendChild(c);
  }
  // ③ 오늘의 한 마디 — 행동 카드(복사). 복사=로컬 클립보드(상대 무통지·공유 아님 · 프라이버시 유지).
  //   onCopy 생략 → 일방향 조회는 분석 미귀속(GA4 무접촉).
  {
    const wordText = wordLine || approachLine || flowLine || '';
    cards.appendChild(
      ActionMentCard({
        mentText: wordText,
        copyText: wordText,
        locale: language,
        title: t('curious.wordTitle'),
        copyLabel: t('signal.action.copy'),
        copiedLabel: t('signal.action.copied'),
        copyAriaLabel: t('signal.action.copyAria'),
        category: 'curious',
      })
    );
  }
  result.appendChild(cards);

  // 푸터: 궁합으로 이어보기(couple 프리필 연결 · 기존 #/couple?p=<id> 규약). 미저장 id 면 프리필 생략(graceful).
  //   ★ 프라이버시: couple 진입도 reveal 전까지 방/알림 0(직접입력 경로) → 상대 무통지 유지.
  const toCouple = el('button', 'btn btn--ghost btn--block tap', t('curious.toCouple'));
  toCouple.type = 'button';
  toCouple.addEventListener('click', () => {
    location.hash = `#/couple?p=${encodeURIComponent(target.id)}`;
  });
  result.appendChild(toCouple);

  // 저장 넛지(불변 #5): 즉석 입력 타깃일 때만 — 강요 아님. 저장된 사람은 생략.
  if (!fromSaved) {
    const nudge = el('div', 'stack--tight stack');
    nudge.appendChild(el('p', 't-caption t-faint', t('curious.saveNudge')));
    nudge.appendChild(saveRowFor({ nickname: raw.nickname, birth: raw.birth }));
    result.appendChild(nudge);
  }

  resultSlot.replaceChildren(result);
  // v5 §B: 뷰 스왑 — 입력 픽커 전면 교체(상대가 주인공 · §D). 요약 칩 = 대상 표시명.
  if (typeof reveal === 'function') reveal(displayName);
  markResult();
}

/**
 * pair_key(hex) = pairSeed(정렬 페어, ctx) → 8자리 hex(원시 생년월일 노출 방지).
 * 대칭·결정론: (a,b)/(b,a) 동일, 같은 ctx 면 같은 키. report.php 정규식 ^[0-9a-f]{8,64}$ 충족.
 */
function pairKeyHex(aId, bId, ctx) {
  return pairSeed(aId, bId, ctx).toString(16).padStart(8, '0');
}

/**
 * 관계 리포트 CTA(B5 골격) — 서버 정본가 표시 → 결제 퍼널.
 * 퍼널: intent → createReport → initiated → (결제 완료 시도) →
 *   dev mock 승격 성공 → getReport(paid) → completed
 *   프로덕션(mock_disabled) → 실 PG seam → pending(정상 미완료, failed 아님)
 *   기타 오류/네트워크 → failed.
 * paid 확인 후에만 실본문 렌더(결제 게이트): report.php get→paid 이면
 *   generateReport(a, b, ctx, {report: pack}) → 각 섹션 text 조사 해소 → ReportView.
 *   (엔진 계산은 로컬이나 UI 노출은 서버 paid 게이트 통과 후에만.)
 * 상태/에러는 모두 t() 처리(하드코딩 0).
 * ★ createReport 응답의 claimToken 은 클로저 변수에만 보관 — 로그·DOM 노출 금지.
 * @param {string} pairKey 해시 hex(원시 생년 금지)
 * @param {{a: object, b: object, ctx: string}} pair 궁합 화면의 두 Person·ctx 재사용(결정론 seam)
 * @returns {HTMLElement}
 */
/* 리포트 심층 분석 미리보기 축(제목만·본문 미노출) — 2개만 노출, 나머지는 잠금(N개). */
const TEASER_PREVIEW_KEYS = ['report.section.phaseLove', 'report.section.dialog'];
/* P5 잠금 티저 blur 프리뷰용 실제 섹션 제목(노출 2축과 겹치지 않는 다른 섹션 · 장식·blur). */
const TEASER_BLUR_KEYS = ['report.section.strengths', 'report.reasons.title', 'report.section.forecastWeek'];
/** 유료 리포트 심층 섹션 총수(reportPreview 15항목 기준) → 잠금 개수 = TOTAL - 노출 2. */
const REPORT_DEEP_TOTAL = 15;

/**
 * W3-3 N2 무료→유료 티저 잠금 — 무료 궁합 결과에 심층 분석 축 2개(제목만) + "남은 분석 N개 🔒"
 * 잠금 프리뷰. ★ 유료 본문(reasons 5축 전체·15섹션)을 무료로 렌더하지 않는다 — 제목·개수만(흐릿).
 * 탭 시 onUnlock(리포트 CTA 로 스크롤·포커스) → 결제 퍼널 유도. teaser_unlock_tap 계측.
 * @param {{a:object, b?:object, ctx:string, situation?:string}} pair 궁합 컨텍스트(계측용 pairKey 파생)
 * @param {() => void} onUnlock 잠금 탭 콜백(리포트 CTA/초대로 유도)
 * @returns {HTMLElement}
 */
function reportTeaserLock(pair, onUnlock) {
  const box = el('section', 'report-teaser card stack--tight stack');
  box.appendChild(el('div', 'report-teaser__title t-h2', t('signal.teaser.title')));

  // 노출 프리뷰 2축(제목만). 색 단독 아님 — 텍스트 제목.
  const preview = el('ul', 'report-teaser__preview');
  for (const key of TEASER_PREVIEW_KEYS) {
    preview.appendChild(el('li', 'report-teaser__item t-body', t(key)));
  }
  box.appendChild(preview);

  // 잠금 티저(P5): 흐릿한 남은 섹션 제목(blur·장식) 위 자물쇠 배지 + 따뜻한 카운트 + CTA.
  // F2: 자물쇠 = sectionIcon('lock') SVG(배지 원 안). 탭 → 퍼널.
  const n = Math.max(1, REPORT_DEEP_TOTAL - TEASER_PREVIEW_KEYS.length);
  const locked = el('button', 'report-teaser__locked tap');
  locked.type = 'button';
  // 흐릿 프리뷰 = 실제 남은 섹션 제목 3개(blur 로 읽히지 않게 · aria-hidden).
  const blur = el('div', 'report-teaser__locked-blur');
  blur.setAttribute('aria-hidden', 'true');
  for (const key of TEASER_BLUR_KEYS) blur.appendChild(el('span', 't-body', t(key)));
  const fore = el('div', 'report-teaser__locked-fore');
  const lockBadge = el('span', 'report-teaser__lock-badge'); // 40px 원 배지 + 내부 자물쇠 SVG(F2)
  lockBadge.appendChild(sectionIcon('lock', { size: 18 }));
  fore.appendChild(lockBadge);
  fore.appendChild(el('span', 'report-teaser__locked-count t-body', t('signal.teaser.locked', { n })));
  fore.appendChild(el('span', 'report-teaser__locked-cta t-label', t('signal.teaser.cta')));
  locked.append(blur, fore);
  locked.addEventListener('click', () => {
    track('teaser_unlock_tap', { situation: (pair && pair.situation) || '' });
    if (typeof onUnlock === 'function') onUnlock();
  });
  box.appendChild(locked);
  return box;
}

/** W3-3 티저 탭 → 리포트 CTA(또는 초대) 박스로 스크롤·포커스(퍼널 유도). */
function scrollToReportCta(box) {
  if (!box) return;
  try {
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch {
    /* 스크롤 미지원 환경 무음 */
  }
  const btn = box.querySelector && box.querySelector('button.btn--primary, button');
  if (btn && typeof btn.focus === 'function') btn.focus();
}

function reportCta(pairKey, pair) {
  const box = el('section', 'stack--tight stack');
  box.appendChild(el('h2', 't-h2', t('report.title')));
  box.appendChild(el('p', 't-body t-muted', t('report.subtitle')));

  // F3 결제 전 목차 미리보기(값어치 사전 전달) — 실제 본문은 기존 paid 게이트 후에만.
  box.appendChild(reportPreview(pair));

  const btn = el('button', 'btn btn--primary btn--block tap', t('report.cta'));
  btn.type = 'button';
  box.appendChild(btn);

  // A2(정책·비경고 톤): 구매물이 이 기기 로컬에 저장됨 — 기기 변경 시 이전 불가 고지(작게).
  box.appendChild(el('p', 't-caption t-faint', t('report.deviceNoticeBinding')));

  const status = el('p', 'form-note');
  status.hidden = true;
  box.appendChild(status);

  const resultSlot = el('div', 'stack');
  box.appendChild(resultSlot);

  // 서버 정본가 표시(비동기 — 실패해도 CTA 는 기본 라벨 유지).
  getPrice()
    .then((res) => {
      if (res && !isReportError(res) && res.amount != null) {
        const price = `${res.amount} ${res.currency || ''}`.trim();
        btn.textContent = t('report.price', { price });
      }
    })
    .catch(() => {
      /* 가격 조회 실패 → 기본 report.cta 라벨 유지(무음) */
    });

  const showStatus = (key) => {
    status.hidden = false;
    status.textContent = t(key);
  };

  // ★ claimToken 은 이 클로저 변수에만 보관(로그·DOM 노출 금지). create 응답이 유일한 출처.
  let claimToken = null;

  btn.addEventListener('click', async () => {
    btn.disabled = true;
    trackReportPurchase('intent', { pair_key: pairKey });
    showStatus('report.pending');

    // 1) 주문 생성 — 재시도 멱등 위해 보관된 claimToken 동반(있으면 기존 pending 재사용).
    const order = await createReport({ pairKey, claimToken }).catch(() => ({ error: 'network' }));
    // 429 rate-limit → 재시도 안내(failed 로 계측하지 않음 · 성공 진행 금지 · 재시도 가능).
    if (isReportError(order) && order.error === 'rate_limited') {
      showStatus('error.rateLimited');
      btn.disabled = false;
      return;
    }
    if (!order || isReportError(order) || !order.orderId || !order.claimToken) {
      showStatus('report.error');
      trackReportPurchase('failed', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }
    claimToken = order.claimToken; // 1회성 토큰 보관(get·재시도 필수).
    trackReportPurchase('initiated', { pair_key: pairKey });

    // 2) 결제 완료 시도 — dev mock 승격(프로덕션은 서버가 mock_disabled 로 거부).
    const cb = await completeMockPayment(order.orderId, claimToken).catch(() => ({ error: 'network' }));

    // 2a) 프로덕션 seam: mock 비활성 → 실 PG 결제 대기(정상 미완료 = pending, failed 아님).
    if (isReportError(cb) && cb.error === 'mock_disabled') {
      // TODO(PG): redirectUrl 로 실 결제창 이동·복귀(order.redirectUrl 로 PG 창 오픈 후 서버 서명 콜백).
      showStatus('report.pending');
      trackReportPurchase('pending', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }

    // 2b) 그 외 콜백 실패(claim_invalid·네트워크 등) → 진짜 오류.
    if (!cb || isReportError(cb)) {
      showStatus('report.error');
      trackReportPurchase('failed', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }

    // 3) 승격됐으면 소유 토큰으로 조회 → paid 확인.
    const report = await getReport(order.orderId, claimToken).catch(() => ({ error: 'network' }));
    if (!report || isReportError(report) || report.status !== 'paid') {
      showStatus('report.locked');
      trackReportPurchase('failed', { pair_key: pairKey });
      btn.disabled = false;
      return;
    }

    // 4) paid — 실본문 렌더(결제 게이트 통과 후). 팩 로드 실패 시 graceful(섹션 없이 안내).
    status.hidden = true;
    const view = await reportResult(pair);
    resultSlot.replaceChildren(view);
    // W5-4 구매 카테고리 귀속: lens(진입 상황) 파라미터 부착(구조값 · PII 아님). 부재면 미부착.
    const lens = (pair && pair.situation) || '';
    trackReportPurchase('completed', lens ? { pair_key: pairKey, lens } : { pair_key: pairKey });
    // W3-4 로컬 구매 이력 저장(재열람 훅) — claimToken 로컬 전용(서버·GA4·공유 미유입).
    //   pair 최소 정보만 보관 → 홈 재열람 시 generateReport 로컬 재계산(본문=클라 계산).
    //   O7 meta(생성 당시 엔진/팩 버전)도 함께 저장 → 재열람 시 그 버전을 그대로 표시.
    saveReport({ pairKey, orderId: order.orderId, claimToken, pair: pairRecordOf(pair), meta: view.__reportMeta });
    // F5(선택·기존 seam): 긴 리포트 열람 완료(마지막 섹션 진입) 1회 계측. 미지원 환경은 무음 skip.
    observeReportRead(view, pairKey);
    // W5-4 완독률(25/50/75/100%)·섹션 그룹 펼침 계측(리스너는 라우트 이탈 시 해제).
    instrumentReportView(view, { pair_key: pairKey });
    btn.hidden = true;
  });

  return box;
}

/**
 * 결제 완료 실본문. 궁합의 두 Person·ctx 재사용(원시 생년 재전송 금지) →
 * loadReportPack(로케일) → generateReport(a, b, ctx, {report: pack}) →
 * 각 섹션 text 조사 해소(applyLocaleText) → ReportView. 팩/입력 부재 시 graceful 안내.
 * @param {{a: object, b: object, ctx: string}} [pair]
 * @returns {Promise<HTMLElement>}
 */
async function reportResult(pair, metaOverride) {
  const language = getLanguage();
  // pack.report 풀 로드(404/빈 → null → 엔진 sections:[] → ReportView empty 안내).
  const pack = await loadReportPack(language);
  // O7 결과 버전 스탬프(경량·web 가산 — 엔진 generateReport 출력은 미변경/freeze).
  //   metaOverride === undefined → 신규 생성(현재 버전 스탬프) · 객체 → 재열람(생성 당시 버전) ·
  //   null → 재열람인데 저장 meta 없음(구레코드) → 스탬프 생략(graceful).
  const meta = metaOverride === undefined ? currentReportMeta(language) : metaOverride;
  const a = pair && pair.a;
  const b = pair && pair.b;
  // 입력 부재(비정상 진입) → 빈 리포트로 graceful(크래시 0).
  //   situation(6번째·optional) = 궁합 진입 상황(bond/date/work/party). 부재(직접진입·북마크)면
  //   undefined → 엔진 렌즈 미세팅(result.lens 없음) → 기존 15섹션 렌더 그대로(회귀 0).
  const situation = pair && pair.situation;
  const report =
    a && b
      ? generateReport(a, b, pair.ctx, { report: pack }, undefined, situation)
      : { score: 0, band: 'mid', sections: [] };

  // ★ 조사 해소: 엔진 섹션 text(조사쌍 마커 포함)를 화면 직전 로케일 처리(엔진/콘텐츠 불변).
  //   레거시 4섹션·reasons 는 슬롯 미포함(동결 풀) → 기존 처리(applyLocaleText) 유지.
  const sections = Array.isArray(report.sections)
    ? report.sections.map((s) => ({ ...s, text: applyLocaleText(s.text, language) }))
    : [];
  // R근거(P4): reasons text 도 sections 와 동일 규약(조사쌍 마커) → 표시 직전 로케일 해소.
  const reasons = Array.isArray(report.reasons)
    ? report.reasons.map((r) => ({ ...r, text: applyLocaleText(r.text, language) }))
    : [];

  // ★ P9 신규 섹션: 개인화 슬롯({ZODIAC_A} 등) 해소 → 조사 해소 순(F1). facts 로 라벨 삽입.
  const facts = report.facts;
  const localize = (txt) => applyLocaleText(resolveSlots(txt, facts, t), language);
  const localizeMap = (obj) => {
    if (!obj) return obj;
    const out = {};
    for (const k of Object.keys(obj)) out[k] = localize(obj[k]);
    return out;
  };

  // 카테고리 렌즈(2b): 엔진이 세팅한 report.lens(situation·focus·text) → text 도 sections 와
  //   동일 규약(슬롯+조사) 해소. 부재(situation 미전달·팩 lens 없음) → report.lens undefined →
  //   ReportView 렌즈 콜아웃 미렌더(회귀 0).
  //   ★ text 가 빈 문자열(예 vi 렌즈 스텁)이면 렌즈 전체를 부재로 간주 → 콜아웃·focus 배지 둘 다
  //     미표시(콜아웃 없이 배지만 남는 불일치 방지). 렌즈는 text 가 실재할 때만 일관 표시.
  const lensText = report.lens && report.lens.text ? localize(report.lens.text) : '';
  const lens = report.lens && lensText ? { ...report.lens, text: lensText } : undefined;

  const displayReport = {
    ...report,
    sections,
    reasons,
    lens,
    header: report.header ? localize(report.header) : report.header,
    hero: report.hero ? localize(report.hero) : report.hero,
    phases: localizeMap(report.phases),
    dialog: localizeMap(report.dialog),
    forecast: localizeMap(report.forecast),
    hourHabit: report.hourHabit ? localize(report.hourHabit) : report.hourHabit,
    numPair: report.numPair ? localize(report.numPair) : report.numPair,
    // breakdown/facts 는 데이터(라벨은 ReportView 가 t() 로) → 그대로 통과.
  };

  // 렌즈 프레이밍 라벨(있을 때만) — 상황 카테고리 라벨을 t() 로 주입(하드코딩 0).
  //   정적 키 맵(REPORT_LENS_CATEGORY_KEY)으로 조회 → 계약 정적 검증 가능(동적 키 회피).
  //   렌즈 부재 시 '' → ReportView 가 콜아웃 자체를 생략.
  const lensTitle = lens
    ? t('report.lens.title', {
        category: t(REPORT_LENS_CATEGORY_KEY[lens.situation] || REPORT_LENS_CATEGORY_KEY.date),
      })
    : '';

  // W3-2 오행 관계 다이어그램 라벨(facts 있을 때만) — 노드=원소명·화살표=관계 라벨(t 주입).
  const elementLabels = reportElementLabels(report);
  // W3-2 forecast 스파크라인 포인트 — 다가오는 7일 궁합 점수 재계산(무저장·결정론·엔진 순수).
  const forecastPoints = a && b ? forecastPointsFor(a, b) : [];

  // 콤프 1e eyebrow/캡션 상대 표시명 — 온디바이스 자기 데이터(닉네임)만 화면 표시(서버/GA4 미유입).
  //   부재(비정상 진입) → 익명 라벨 폴백. PII: 표시명은 소유자에게만 노출(People 목록 규약과 동일).
  const reportTargetName = (b && b.nickname) || t('people.anonymous');

  const view = ReportView({
    report: displayReport,
    title: t('report.paid'),
    scoreLabel: t('couple.scoreLabel'),
    bandLabel,
    sectionLabel: reportSectionLabel,
    reasonsTitle: t('report.reasons.title'),
    reasonLabel: (axis) => t('relaxes.' + axis),
    empty: t('report.placeholder'),
    labels: reportSectionLabels(),
    dialogLabels: { recommend: t('report.dialog.recommend'), avoid: t('report.dialog.avoid') },
    breakdownDirLabel: (dir) => t(REPORT_BREAKDOWN_DIR_KEY[dir] || REPORT_BREAKDOWN_DIR_KEY.flat),
    hourBadge: t('report.hourHabit.badge'),
    lensTitle,
    focusBadge: t('report.lens.focusBadge'),
    // 코치/그룹 라벨(콤프 1e). eyebrow = "이번 주 코치 · {상대}님"(상대 표시명은 온디바이스 자기 데이터 ·
    //   서버/GA4 미유입). 상대 닉네임 부재 → 익명 라벨 폴백.
    coachLabels: {
      eyebrow: t('report.coach.eyebrow', { target: reportTargetName }),
      weekLabel: t('report.coach.weekLabel'), // 콜아웃 라벨("이번 주 행동")
      progressAria: t('report.coach.progressAria'), // 1e TL;DR progress bar aria(색만 의미전달 금지)
      // 콜아웃 [복사] — 무료 플로우와 동일 복사 라벨(signal.action.*) 재사용(category:'report_coach_send').
      copyLabel: t('signal.action.copy'),
      copiedLabel: t('signal.action.copied'),
      copyAriaLabel: t('signal.action.copyAria'),
    },
    groupLabels: {
      overview: t('report.group.overview'),
      strengths: t('report.group.strengths'),
      phases: t('report.group.phases'),
      advice: t('report.group.advice'),
      forecast: t('report.group.forecast'),
    },
    // W3-2 차트 라벨. aria 는 {up}/{a}/{hi} 등 플레이스홀더를 ReportView 가 실수치로 치환하므로
    //   여기서는 params 없이 원본 템플릿을 넘긴다(t() 가 미리 소진하지 않도록).
    chartLabels: {
      breakdownAria: t('report.chart.breakdownAria'),
      elementTitle: t('report.chart.elementTitle'),
      elementAria: t('report.chart.elementAria'),
      elementLabels,
      forecastTitle: t('report.chart.forecastTitle'),
      forecastAria: t('report.chart.forecastAria'),
    },
    forecastPoints,
    // P4a 코치 히어로 페어 마스코트(콤프 1e) — self='moon'(나/오늘 브랜드), target=상황 마스코트
    //   (bond→cloud·date→heart·work→block·party→sun · 부재→bond 폴백). kind 문자열만 전달 →
    //   ReportView 는 신원/PII 미인지, 마스코트만 렌더. 라벨/캡션은 t()(비PII·하드코딩 0).
    heroMascots: {
      self: 'moon',
      target: mascotForSituation(situation || 'bond'),
      selfLabel: t('me'),
      targetLabel: reportTargetName,
      caption: t('report.coach.pairCaption', { target: reportTargetName }),
    },
    // E-2 발신 CTA ActionMentCard 조사 해소 분기(본문은 이미 해소됨 → 사실상 no-op·안전).
    locale: language,
    // O7 아카이브 하단 각주(작게) — 생성 당시 엔진/팩 버전. meta 부재(구레코드 재열람) → '' → 미표시.
    versionStamp: reportVersionStamp(meta),
  });
  // 신규 생성 caller(구매 완료)가 saveReport 에 meta 를 그대로 실어 저장 → 재열람 시 재현.
  view.__reportMeta = meta || null;
  return view;
}

/**
 * O7 현재 스택 기준 결과 버전 meta(신규 생성 시). engineVersion=상수 SSOT,
 * packVersions.report=contentClient 가 캐시한 report 팩 매니페스트 버전(미확인 → 'unknown').
 * @param {string} language 콘텐츠 로케일
 * @returns {{engineVersion:string, packVersions:{report:(number|string)}}}
 */
function currentReportMeta(language) {
  const rv = getPackVersion(language, 'report');
  return { engineVersion: ENGINE_VERSION, packVersions: { report: rv == null ? 'unknown' : rv } };
}

/**
 * O7 버전 스탬프 문자열(t() 경유·하드코딩 0). meta 부재 → ''(ReportView 각주 미표시).
 * @param {{engineVersion?:string, packVersions?:{report?:(number|string)}}|null} meta
 * @returns {string}
 */
function reportVersionStamp(meta) {
  if (!meta) return '';
  const engine = meta.engineVersion || 'unknown';
  const report = meta.packVersions && meta.packVersions.report != null ? meta.packVersions.report : 'unknown';
  return t('report.version.stamp', { engine, report });
}

/**
 * W3-4 재열람용 pair 최소 레코드 — 재계산에 필요한 필드만(id·생일·표시명·생시). 서버 미전송·로컬 전용.
 * @param {{a:object,b:object,ctx:string,situation?:string}} pair
 * @returns {{a:object,b:object,ctx:string,situation?:string}}
 */
function pairRecordOf(pair) {
  const min = (p) =>
    p ? { id: p.id, birth: p.birth, nickname: p.nickname, ...(p.birthHour != null ? { birthHour: p.birthHour } : {}) } : null;
  return { a: min(pair && pair.a), b: min(pair && pair.b), ctx: pair && pair.ctx, situation: pair && pair.situation };
}

/**
 * W3-4 저장 pair 레코드 → 재계산용 pair(Person 재구성). 필드 부재(구 레코드) → null(graceful).
 * @param {{a:object,b:object,ctx:string,situation?:string}} rawPair
 * @returns {{a:object,b:object,ctx:string,situation?:string}|null}
 */
function rebuildReportPair(rawPair) {
  if (!rawPair || !rawPair.a || !rawPair.b || !rawPair.a.birth || !rawPair.b.birth) return null;
  return {
    a: personFromRaw(rawPair.a),
    b: personFromRaw(rawPair.b),
    ctx: rawPair.ctx,
    situation: rawPair.situation,
  };
}

/**
 * W3-4 재열람 훅(구매자 한정) — 홈 관계 영역에 "이번 주 흐름 다시 보기". 로컬 구매 이력 있으면 노출.
 * 탭 → 저장 pair 로컬 재계산(generateReport) → ReportView 재오픈(인라인 슬롯). 서버 라운드트립·claimToken 미노출.
 * @returns {HTMLElement|null} 이력 없으면 null(미노출)
 */
function reportReviewSection() {
  const latest = latestReport();
  if (!latest) return null;
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('report.review.title')));
  const btn = el('button', 'btn btn--ghost btn--block tap', t('report.review.cta'));
  btn.type = 'button';
  const slot = el('div', 'stack');
  btn.addEventListener('click', async () => {
    track('report_reopen', {});
    const pair = rebuildReportPair(latest.pair);
    if (!pair) {
      slot.replaceChildren(el('p', 'form-note', t('report.error')));
      return;
    }
    btn.disabled = true;
    slot.replaceChildren(el('p', 't-caption t-faint', t('common.loading')));
    // O7 재열람 = 생성 당시 버전 표시(현재 버전 재계산 아님). 저장 meta 없으면(구레코드) null →
    //   reportResult 가 스탬프 생략(graceful).
    const view = await reportResult(pair, latest.meta || null);
    slot.replaceChildren(view);
    // W5-4 재열람 뷰도 완독률·섹션 펼침 계측(pair_key 해시만 · PII 아님).
    instrumentReportView(view, { pair_key: latest.pairKey || '' });
    btn.disabled = false;
  });
  section.append(btn, slot);
  return section;
}

/**
 * W3-2 오행 관계 다이어그램 라벨(리포트 전속). report.facts(원소 인덱스)·report.element(관계)를
 * 로케일 해소 — 노드=원소명(element.*)·화살표=관계 라벨(report.elementRel.*). facts 부재(팩 404) → undefined.
 * @param {object} report generateReport 결과
 * @returns {{a:string,b:string,aToB:string,bToA:string}|undefined}
 */
function reportElementLabels(report) {
  const f = report && report.facts;
  const eRel = report && report.element;
  if (!f || !eRel) return undefined;
  const relLabel = (rel) => t(REPORT_ELEMENT_REL_KEY[rel] || REPORT_ELEMENT_REL_KEY.neutral);
  return {
    a: t('element.' + f.elementA),
    b: t('element.' + f.elementB),
    aToB: relLabel(eRel.aToB),
    bToA: relLabel(eRel.bToA),
  };
}

/* 오행 관계(relation) → i18n 키(정적 매핑 · 계약 정적 검증 가능 · 동적 키 회피). */
const REPORT_ELEMENT_REL_KEY = {
  generate: 'report.elementRel.generate',
  control: 'report.elementRel.control',
  same: 'report.elementRel.same',
  neutral: 'report.elementRel.neutral',
};

/**
 * W3-2 forecast 스파크라인 포인트 — 다가오는 7일 각 날짜를 ctx 로 generatePairwise 재계산(무저장).
 * ★ 순수 재계산(엔진 소비만·저장 0·상황 미전달 = date 기반 추이). score 결정론 → 같은 페어·주간 동일.
 * @param {object} a self Person
 * @param {object} b partner Person
 * @returns {Array<{value:number}>} 7포인트(오늘→+6일)
 */
function forecastPointsFor(a, b) {
  const enginePack = { chemistry: [] };
  const base = new Date(`${todayStr()}T00:00:00`);
  const pts = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const p = (nn) => String(nn).padStart(2, '0');
    const ctx = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const pw = generatePairwise(a, b, ctx, enginePack);
    pts.push({ value: pw.score });
  }
  return pts;
}

/**
 * F5(선택) 리포트 열람 완료 계측 — 마지막 섹션이 뷰포트에 들면 report_read_complete 1회.
 * IntersectionObserver 미지원/뷰 부재는 무음 skip(오버엔지니어링 금지·기존 track seam 재사용).
 * @param {HTMLElement} view ReportView 노드
 * @param {string} pairKey 해시(원시 생년 금지)
 */
function observeReportRead(view, pairKey) {
  if (typeof IntersectionObserver !== 'function' || !view || !view.lastElementChild) return;
  const last = view.lastElementChild;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        track('report_read_complete', { pair_key: pairKey });
        io.disconnect();
        return;
      }
    }
  });
  io.observe(last);
}

/**
 * W5-4 리포트 참여 계측 — 완독률(스크롤 25/50/75/100%) + 섹션 그룹 펼침(section_expand).
 * ★ PII 금지: params 는 pair_key(해시)만 — 원시 생년·이름·토큰 미유입. 구조값(depth·group)만 발화.
 * 스크롤 리스너/토글 리스너는 chainCleanup 으로 라우트 이탈 시 해제(기존 폴링 cleanup 보존).
 * @param {HTMLElement} view ReportView 노드
 * @param {{pair_key?:string}} params 귀속 파라미터(pair_key 해시)
 */
function instrumentReportView(view, params) {
  if (!view || typeof window === 'undefined') return;

  // ① 완독률: 뷰가 뷰포트를 지나간 비율(뷰 상단이 위로 올라간 만큼 / 뷰 높이). 임계마다 1회.
  const thresholds = [25, 50, 75, 100];
  let idx = 0;
  const onScroll = () => {
    if (idx >= thresholds.length) return;
    const rect = view.getBoundingClientRect();
    const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
    const total = rect.height || 1;
    const seen = Math.min(total, Math.max(0, vh - rect.top)); // 화면 하단이 뷰 안으로 들어온 픽셀
    const pct = Math.round((seen / total) * 100);
    while (idx < thresholds.length && pct >= thresholds[idx]) {
      trackReportScrollDepth(thresholds[idx], params);
      idx += 1;
    }
    if (idx >= thresholds.length) detach();
  };
  const detach = () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  // ② 섹션 그룹 펼침: <details.report-group> 열림 1회(그룹별). data-group 은 구조 키(PII 아님).
  const seen = new Set();
  const groups = view.querySelectorAll('details.report-group');
  const toggleHandlers = [];
  groups.forEach((d) => {
    const group = d.dataset.group || '';
    const onToggle = () => {
      if (d.open && group && !seen.has(group)) {
        seen.add(group);
        trackSectionExpand(group, params);
      }
    };
    d.addEventListener('toggle', onToggle);
    toggleHandlers.push([d, onToggle]);
  });

  // 라우트 이탈 시 리스너 해제(누수 0) — 기존 정리(폴링 등) 위에 이어붙임.
  chainCleanup(() => {
    detach();
    for (const [d, h] of toggleHandlers) d.removeEventListener('toggle', h);
  });

  onScroll(); // 초기 1회(짧은 리포트는 즉시 상위 임계 도달 가능).
}

/* 신규 섹션 제목 맵 — 정적 리터럴 t() 키(계약 정적 검증 가능). */
function reportSectionLabels() {
  return {
    breakdown: t('report.section.breakdown'),
    phaseLove: t('report.section.phaseLove'),
    phaseFriend: t('report.section.phaseFriend'),
    phaseWork: t('report.section.phaseWork'),
    dialog: t('report.section.dialog'),
    forecastWeek: t('report.section.forecastWeek'),
    forecastMonth: t('report.section.forecastMonth'),
    hourHabit: t('report.section.hourHabit'),
    numPair: t('report.section.numPair'),
  };
}

/* breakdown 기여 방향 → i18n 키(정적 매핑). up/flat/down. */
const REPORT_BREAKDOWN_DIR_KEY = {
  up: 'report.breakdown.up',
  flat: 'report.breakdown.flat',
  down: 'report.breakdown.down',
};

/* 렌즈 상황(카테고리) → 라벨 i18n 키(정적 매핑 · 계약 정적 검증 가능). */
const REPORT_LENS_CATEGORY_KEY = {
  bored: 'situation.bored',
  bond: 'situation.bond',
  party: 'situation.party',
  date: 'situation.date',
  work: 'situation.work',
};

/**
 * F3 결제 전 리포트 목차 미리보기(값어치 사전 전달) — 렌더 순서와 동일한 15섹션 제목 나열.
 * 생시 有(self birthHour) 면 "시주 정밀 분석 포함" 강조, 미제공이면 안내 문구.
 * 실제 본문은 기존 paid 게이트(reportResult) 후에만 — 여기선 목차·분량 힌트만(구조 무변경).
 * @param {{a?:object, b?:object}} [pair]
 * @returns {HTMLElement}
 */
function reportPreview(pair) {
  const box = el('section', 'report-preview stack--tight stack');
  box.appendChild(el('div', 'report-preview__title t-label t-muted', t('report.preview.title')));

  const hasHour =
    (pair && pair.a && typeof pair.a.birthHour === 'number') ||
    (pair && pair.b && typeof pair.b.birthHour === 'number');

  // 렌더 순서와 동일. reasons 는 report.reasons.title, 나머지는 report.section.*.
  const items = [
    t('report.section.hero'),
    t('report.section.breakdown'),
    t('report.section.summary'),
    t('report.section.strengths'),
    t('report.section.frictions'),
    t('report.section.advice'),
    t('report.section.phaseLove'),
    t('report.section.phaseFriend'),
    t('report.section.phaseWork'),
    t('report.section.dialog'),
    t('report.reasons.title'),
    t('report.section.numPair'),
    t('report.section.forecastWeek'),
    t('report.section.forecastMonth'),
  ];

  const list = el('ul', 'report-preview__list');
  for (const label of items) {
    const li = el('li', 'report-preview__item t-body', label);
    list.appendChild(li);
  }
  // hourHabit — 생시 정밀 섹션(조건 강조). 색만 의미전달 금지 → 배지 텍스트 병기.
  const hourLi = el('li', 'report-preview__item report-preview__item--hour t-body', t('report.section.hourHabit'));
  if (hasHour) {
    hourLi.appendChild(el('span', 'report-preview__badge t-label', t('report.hourHabit.badge')));
  } else {
    hourLi.appendChild(el('span', 'report-preview__note t-label t-muted', t('report.preview.hourNote')));
  }
  list.appendChild(hourLi);
  box.appendChild(list);

  box.appendChild(el('p', 'report-preview__hint t-body t-muted', t('report.preview.hint')));
  box.appendChild(el('p', 'report-preview__teaser t-label t-muted', t('report.preview.lockedTeaser')));
  return box;
}

/* 리포트 섹션 id → i18n 제목(정적 매핑 — contract 정적 검증 가능). 순서는 엔진 REPORT_SECTIONS 고정. */
const REPORT_SECTION_KEY = {
  summary: 'report.section.summary',
  strengths: 'report.section.strengths',
  frictions: 'report.section.frictions',
  advice: 'report.section.advice',
};
function reportSectionLabel(id) {
  return t(REPORT_SECTION_KEY[id] || 'report.section.summary');
}

/** 보드 카드 kind → i18n 라벨(정적 매핑 — contract 정적 검증 가능). */
const CARD_KIND_KEY = {
  bestMatch: 'card.bestMatch',
  villain: 'card.villain',
  whoPays: 'card.whoPays',
  seating: 'card.seating',
  mvp: 'card.mvp',
  leader: 'card.leader',
  game: 'card.game',
  moodMaker: 'card.moodMaker',
  breaker: 'card.breaker',
  missionPair: 'card.missionPair',
  missionRole: 'card.missionRole',
};
function cardKindLabel(kind) {
  return t(CARD_KIND_KEY[kind] || 'card.bestMatch');
}

/**
 * 공유 진입: 보드/카드 컨텍스트를 핸드오프에 담고 #/share 로 이동.
 * card_share_tap 계측(공유율 KPI). renderShare 가 9:16 카드로 렌더.
 * @param {object} board ChemistryBoard
 * @param {object} [card] 특정 카드(미지정=전체)
 * @param {object} room Room(재초대 QR·roomId)
 */
function goShare(board, card, room) {
  _shareContext = { board, card, room };
  trackCardShareTap(card ? card.kind : 'all', 'web');
  location.hash = '#/share';
}

/**
 * 보드의 카드 line(조사쌍 마커 포함)을 화면/공유 직전 로케일 해소한 사본을 만든다.
 * 엔진 결과(memo 캐시)는 불변으로 두고, 표시 레이어에서만 line 을 교체(불변 #1·#2).
 * pairScores·roomId 등 나머지 필드는 그대로 보존(공유 점수 조회 계약 유지).
 * @param {object} board ChemistryBoard
 * @param {string} locale getLanguage()
 * @returns {object} line 이 해소된 표시용 보드 사본
 */
function localizeBoard(board, locale) {
  if (!board || !Array.isArray(board.cards)) return board;
  const cards = board.cards.map((c) => ({ ...c, line: applyLocaleText(c.line, locale) }));
  return { ...board, cards };
}

/**
 * FP-V1 좌석맵 9:16 카드 공유 — 궁합 기반 원형 좌석 링을 스크린샷용으로 산출.
 * 표시명(nameOf 결과)만 캡처(내부 id·생일 유입 0 · 제3자 최소). plan 2 미만이면 무동작.
 * @param {string[]} plan board.seatingPlan
 * @param {(id:string)=>string} nameOf id → 표시명(익명 폴백)
 * @param {string} roomId 재초대 딥링크 ctx
 * @param {'app'|'web'} surface 계측 표면(호스트=app)
 * @returns {Promise<void>}
 */
async function shareSeatingCard(plan, nameOf, roomId, surface) {
  const data = buildSeatingShareData({
    plan,
    nameOf,
    brand: t('share.brand'),
    title: t('seat.title'),
    headline: t('seat.shareHeadline'),
    cta: t('share.cta'),
    joinUrl: roomId ? joinUrlFor(roomId) : '',
    situation: 'party', // W5-1 모임 공간색(좌석맵=모임 전속)
  });
  if (!data) return;
  trackCardShareTap('seating', surface);
  const canvas = document.createElement('canvas');
  renderSeatingCard(canvas, data);
  const result = await shareOrDownload(canvas, {
    fileName: 'lumi-seating.png',
    shareTitle: t('share.brand'),
    shareText: t('seat.shareHeadline'),
  });
  if (result === 'shared' || result === 'downloaded') trackShareComplete('seating', surface);
}

/**
 * FP-V2 미합류 소환 카드 공유 — 대기실에서 방 QR + 소환 라인으로 친구 충원.
 * @param {object} hostPerson zodiac·element 보유(peopleFromRaw 파생)
 * @param {string} roomId 방 재초대 딥링크 ctx
 * @param {string} surface 계측 표면(대기실='wait')
 * @returns {Promise<void>}
 */
async function shareSummonCard(hostPerson, roomId, surface) {
  const data = buildSummonShareData({
    summonType: summonTypeOf(hostPerson),
    summonLabel: summonLabelFor,
    brand: t('share.brand'),
    title: t('summon.title'),
    cta: t('summon.cta'),
    joinUrl: roomId ? joinUrlFor(roomId) : '',
    situation: 'party', // W5-1 모임 공간색(대기실 소환=모임)
  });
  track('summon_share', { surface });
  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);
  const result = await shareOrDownload(canvas, {
    fileName: 'lumi-summon.png',
    shareTitle: t('share.brand'),
    shareText: t('summon.cta'),
  });
  if (result === 'shared' || result === 'downloaded') track('summon_share_done', { surface });
}

/**
 * FP-V3 재소집 훅 공유 — 소환 카드 재사용(방 QR + 재소집 문구). 익명이라 멤버 자동복원 불가 →
 * 재입장 벡터(방 링크)만 제공(정직). 호스트 전용 액션.
 * @param {object} hostPerson zodiac·element 보유(peopleFromRaw 파생)
 * @param {string} roomId 방 재초대 딥링크 ctx
 * @returns {Promise<void>}
 */
async function shareReconveneCard(hostPerson, roomId) {
  const data = buildSummonShareData({
    summonType: summonTypeOf(hostPerson),
    summonLabel: () => ({ headline: t('party.reconveneHeadline'), sub: t('party.reconveneSub') }),
    brand: t('share.brand'),
    title: t('party.title'),
    cta: t('share.cta'),
    joinUrl: roomId ? joinUrlFor(roomId) : '',
    situation: 'party', // W5-1 모임 공간색(재소집=모임)
  });
  track('reconvene_share', { surface: 'board' });
  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);
  const result = await shareOrDownload(canvas, {
    fileName: 'lumi-reconvene.png',
    shareTitle: t('share.brand'),
    shareText: t('party.reconveneHeadline'),
  });
  if (result === 'shared' || result === 'downloaded') track('reconvene_share_done', { surface: 'board' });
}

/** Roster 컴포넌트 재구성(폴링 tick 마다 교체). */
function rosterFor(members) {
  return Roster({
    members,
    title: t('party.rosterTitle'),
    countLabel: (n) => t('party.rosterCount', { count: n }),
    anonymous: t('party.title'),
    waiting: t('party.waitingMembers'),
  });
}

/**
 * S4 파티/케미 보드(B3-7 호스트) — "방 만들기" → createRoom → 코드+QR+로스터.
 * 2~3초 폴링(startPolling→getRoom)으로 로스터 실시간 갱신. 2인+에서 "보드 열기" 활성.
 * 열면 computeBoard(결정론·memo) → BoardView(가로 스와이프) + 공유. 폴링은 이탈/reveal 시 stop.
 * closeFriends 토글: villain(매운맛)은 on 일 때만(기본 off·정책 격리).
 * :id 딥경로는 무설치 join.html 로 유도(합류 착지).
 */
function renderParty(roomId) {
  // W1-2: 게스트 딥링크(#/party/:id · 공유 링크 착지)는 무설치 합류 폼으로 리다이렉트한다.
  //   room 코드 사전주입(join.html?room=<id>). 호스트 방 생성 흐름은 seg[1] 없이 진입하므로
  //   여기 걸리지 않는다(회귀 0). armDropOff 를 호출하지 않아 SPA 이탈 시 drop_off 오발화 없음.
  if (roomId) {
    const wrap = el('section', 'stack');
    wrap.appendChild(el('p', 't-body t-muted', t('party.redirecting')));
    location.replace(joinUrlFor(roomId)); // 히스토리 오염 없이 합류 폼으로 이동
    return wrap;
  }

  armDropOff('party'); // 호스트 방 생성 흐름만: 보드 열기 도달 전 이탈 시 drop_off
  // W7-1 ④: 진행 중 활성 파티가 있으면 암묵 재사용 대신 [이어하기]/[새 모임] 명시 분기.
  if (_activeParty) return renderPartyResume();
  return renderPartyCreate();
}

/**
 * W7-1 ④ 파티 재진입 명시 분기 — 활성 파티 핸들이 있을 때 [이어하기]/[새 모임] 선택.
 * 이어하기: getRoom 으로 TTL 유효성 확인(만료면 clearActiveParty 후 새 폼) → 유효하면 같은
 *   roomId·code 로 mountHostRoom(폴링 재개). 새 모임: clearActiveParty 후 생성 폼으로 교체.
 * @returns {HTMLElement}
 */
function renderPartyResume() {
  const active = _activeParty;
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('party.title'), 'party'));
  wrap.appendChild(el('p', 't-body t-muted', t('party.resumePrompt')));

  const resumeBtn = el('button', 'btn btn--primary btn--block tap', t('party.resume'));
  resumeBtn.type = 'button';
  const newBtn = el('button', 'btn btn--ghost btn--block tap', t('party.newRoom'));
  newBtn.type = 'button';
  const note = el('p', 'form-note');
  note.hidden = true;
  const slot = el('div', 'stack--loose stack');
  wrap.append(resumeBtn, newBtn, note, slot);

  resumeBtn.addEventListener('click', async () => {
    resumeBtn.disabled = true;
    newBtn.disabled = true;
    note.hidden = true;
    // TTL 만료·삭제 확인: getRoom 에러 → 명시 클리어 후 새 폼(암묵 재사용 금지 규율).
    const room = await getRoom(active.roomId).catch(() => ({ error: 'network' }));
    if (isError(room) || !room || !Array.isArray(room.members)) {
      clearActiveParty();
      note.hidden = false;
      note.textContent = t('party.resumeExpired');
      resumeBtn.hidden = true;
      newBtn.hidden = true;
      // 만료 → 곧바로 생성 폼으로 교체(막다른 길 방지).
      wrap.replaceWith(renderPartyCreate());
      return;
    }
    // 유효 → 선택 UI 감추고 같은 방으로 호스트 UI 재마운트(폴링 재개).
    resumeBtn.hidden = true;
    newBtn.hidden = true;
    mountHostRoom(slot, active.roomId, active.code);
  });

  newBtn.addEventListener('click', () => {
    clearActiveParty(); // ② 명시 종료: 이전 방을 버리고 새로 시작
    wrap.replaceWith(renderPartyCreate());
  });

  return wrap;
}

/**
 * S4 파티 방 생성 폼(호스트 · seg 없는 진입 · [새 모임] 선택). 기존 renderParty 본문.
 * @returns {HTMLElement}
 */
function renderPartyCreate() {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('party.title'), 'party')); // W5-1 헤더 무드(모임)

  wrap.appendChild(el('p', 't-body t-muted', t('party.intro')));

  // 호스트 본인도 참가자다(실모임). 방 만들기 전에 호스트 생일을 받아 member #1 로 등록 →
  // 로스터·보드에 호스트 포함(couple/join 과 동일하게 정당한 본인 입력, 저마찰 유지).
  // W6-2 ①: self 프로필 있으면 생일 입력을 "나" 칩으로 대체(내 생일 재입력 요구 0). 로스터
  //   표시명(선택)은 별도 닉네임 필드 유지 — ★ getSelfName(PII·로컬)은 서버로 안 가므로
  //   자동채움하지 않는다(직접 타이핑한 닉만 createRoom 전송). self 없으면 기존 폼 폴백(회귀 0).
  const hostArea = el('div', 'stack');
  const hostHasSelf = !!getSelfBirth();
  let hostInput = null;
  let hostNick = null;
  if (hostHasSelf) {
    hostArea.appendChild(selfChip({ label: t('party.hostLabel') }));
    const nickField = el('label', 'field');
    nickField.appendChild(el('span', 'field__label', t('birth.nickname')));
    hostNick = document.createElement('input');
    hostNick.type = 'text';
    hostNick.className = 'input';
    hostNick.autocomplete = 'off';
    hostNick.setAttribute('aria-label', t('birth.nickname'));
    hostNick.setAttribute('placeholder', t('birth.nicknameHint'));
    nickField.appendChild(hostNick);
    hostArea.appendChild(nickField);
  } else {
    hostInput = BirthInput({
      groupLabel: t('party.hostLabel'),
      birthLabel: t('party.hostBirthLabel'),
      birthHint: t('birth.hint'),
      nicknameLabel: t('birth.nickname'),
      nicknameHint: t('birth.nicknameHint'),
      max: todayStr(), // 미래 생일 차단(P0-2)
    });
    hostArea.appendChild(hostInput.el);
  }
  wrap.appendChild(hostArea);
  // 호스트 값 해소: 칩 모드=SSOT 생일 + 로스터 닉(선택), 폼 모드=폼 값.
  const readHost = () =>
    hostInput
      ? { birth: hostInput.read().birth, nickname: hostInput.read().nickname, valid: hostInput.isValid() }
      : { birth: getSelfBirth() || '', nickname: hostNick ? hostNick.value.trim() : '', valid: !!getSelfBirth() };

  const hostHint = el('p', 't-caption t-faint', t('party.hostBirthHint'));
  wrap.appendChild(hostHint);

  const cta = el('button', 'btn btn--primary btn--block tap', t('party.create'));
  cta.type = 'button';
  cta.disabled = true; // soft gate: 유효 호스트 생일 있어야 활성.
  wrap.appendChild(cta);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  // 이미 코드를 받은 게스트 진입점(보조 액션 · primary "방 만들기"와 위계 구분).
  // ?room 없이 무설치 합류 페이지로 → 코드 입력 폼(renderForm) 노출.
  const joinPrompt = el('p', 't-caption t-faint', t('party.haveCode'));
  wrap.appendChild(joinPrompt);
  const joinLink = el('button', 'btn btn--ghost btn--block tap', t('party.join'));
  joinLink.type = 'button';
  joinLink.addEventListener('click', () => {
    location.href = new URL('join.html', location.href).toString();
  });
  wrap.appendChild(joinLink);

  const slot = el('div', 'stack--loose stack');
  wrap.appendChild(slot);

  // 생일 입력 여부로 "방 만들기" soft gate 갱신(저인풋: 닉네임은 선택). 칩 모드는 SSOT 생일로 항상 활성.
  const syncGate = () => {
    cta.disabled = !readHost().birth;
  };
  if (hostInput) hostInput.el.addEventListener('input', syncGate);
  syncGate();

  cta.addEventListener('click', async () => {
    const host = readHost();
    if (!host.birth) {
      syncGate();
      return;
    }
    if (!host.valid) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    note.hidden = true;
    cta.disabled = true;
    const res = await createRoom({
      country: getCountry(),
      locale: getLanguage(),
      birth: host.birth,
      nickname: host.nickname,
      kind: 'party', // W7-1 ②: 모임 방(상한 12 · 게스트가 파티 로스터/보드 UI 로 착지)
    }).catch(() => ({ error: 'network' }));
    cta.disabled = false;

    if (isError(res) || !res || !res.code || !res.roomId) {
      note.hidden = false;
      // 429 rate-limit → 재시도 안내(성공 진행 금지). 그 외는 일반 실패 문구.
      note.textContent =
        isError(res) && res.error === 'rate_limited'
          ? t('error.rateLimited')
          : t('party.createFailed');
      return;
    }

    // W7-1 ④: 활성 파티 핸들 세팅(이전 핸들 덮어씀 = ① 새 방 생성 시 클리어). 재진입 시 [이어하기].
    setActiveParty(res.roomId, res.code);

    // 호스트가 인앱에서 방 생성 → room_join('app') 1회(게스트 web join 은 join.js 가 'web').
    trackRoomJoin('app');

    // 방 생성 후 입력·CTA·합류 진입점 숨김(중복 생성 방지 · 호스트는 이미 member #1 로 등록됨).
    hostArea.hidden = true;
    hostHint.hidden = true;
    cta.hidden = true;
    joinPrompt.hidden = true;
    joinLink.hidden = true;
    mountHostRoom(slot, res.roomId, res.code);
  });

  return wrap;
}

/**
 * 호스트 방 UI: 코드+QR, 폴링 로스터, closeFriends 토글, 보드 열기/공유.
 * @param {HTMLElement} slot 렌더 대상
 * @param {string} roomId
 * @param {string} code 6자리 참여 코드
 */
function mountHostRoom(slot, roomId, code) {
  const codeEl = RoomCode({
    code,
    joinUrl: joinUrlFor(roomId),
    codeLabel: t('party.codeLabel'),
    hint: t('party.qrHint'),
    renderQr: (elm, text) => renderQrTo(elm, text),
    // 공유/복사 UI 라벨 주입(RoomCode 는 표시·navigator 처리 · t() 는 여기서 해소).
    shareLabels: {
      share: t('party.shareLink'),
      copied: t('party.linkCopied'),
      title: t('party.title'),
      text: t('party.shareText'),
    },
  });

  const rosterSlot = el('div', 'stack');
  rosterSlot.replaceChildren(rosterFor([]));

  // closeFriends 토글(친한친구 모드 · 기본 off · villain 격리).
  // ★ T3 매운맛 전역 옵트아웃: 옵트아웃 시 이 토글 UI 자체를 숨겨 villain 진입 차단.
  //   숨겨도 toggle.checked 는 false 로 유지 → computeBoard(closeFriends:false)가 villain 제외.
  const spicyOptedOut = isSpicyOptedOut();
  const toggleRow = el('label', 'toggle-row');
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.className = 'toggle-row__input';
  const toggleLabel = el('span', 'toggle-row__label t-label', t('party.closeFriends'));
  const toggleHint = el('span', 'toggle-row__hint t-caption t-faint', t('party.closeFriendsHint'));
  const toggleText = el('span', 'stack--tight stack');
  toggleText.append(toggleLabel, toggleHint);
  toggleRow.append(toggle, toggleText);
  if (spicyOptedOut) toggleRow.hidden = true;

  // 토글 변경 즉시 서버 동기화 → 게스트 폴링(get)이 closeFriends 를 읽어 villain 표시.
  // 실패는 무음(호스트 로컬 toggle.checked 가 여전히 진실원 · openBoard 가 재동기화).
  toggle.addEventListener('change', () => {
    setRoomFlags({ roomId, closeFriends: toggle.checked }).catch(() => {});
  });

  // 보드 열기(2인+ 게이트).
  const openBtn = el('button', 'btn btn--primary btn--block tap', t('party.openBoard'));
  openBtn.type = 'button';
  openBtn.disabled = true;

  const openNote = el('p', 'form-note');
  openNote.textContent = t('party.needTwo');

  // FP-V2 미합류 소환 CTA(대기실): 아직 안 온 친구를 방 QR 재공유로 소환. host birth 파생 전 숨김.
  const summonBtn = el('button', 'btn btn--ghost btn--block tap', t('summon.waitCta'));
  summonBtn.type = 'button';
  summonBtn.hidden = true;

  const boardSlot = el('div', 'stack');

  // O5: 연결 불안정 배너(파티=네트워크 필수). 폴링 N회 연속 실패 시 노출·재시도(poke)·복구 시 자동 재개.
  const connBanner = ConnectionBanner({
    message: t('offline.partyUnstable'),
    retryLabel: t('offline.retry'),
    onRetry: () => handle.poke(),
  });

  // A3(정책·프라이버시 강점): 방은 6시간 뒤 자동 파기됨을 코드/QR 근처에 1줄 안내(경고 아님).
  const ttlNote = el('p', 't-caption t-faint', t('party.ttlNotice'));

  slot.replaceChildren(codeEl, ttlNote, connBanner.el, rosterSlot, toggleRow, openBtn, openNote, summonBtn, boardSlot);

  // 최신 방 스냅샷(보드 열기 시 사용).
  let latestRoom = { id: roomId, members: [] };
  let boardOpen = false;

  // 폴링: 로스터 실시간 갱신. 이탈/reveal 시 stop(누수 0).
  const handle = startPolling(() => getRoom(roomId), {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      // 폴링 성공 = 네트워크 도달 → 불안정 배너 해제(자동 재개).
      connBanner.hide();
      if (!room || isError(room) || !Array.isArray(room.members)) return;
      latestRoom = room;
      rosterSlot.replaceChildren(rosterFor(room.members));
      const enough = room.members.length >= MIN_BOARD_MEMBERS;
      // FP-V2: host(첫 멤버) birth 파생 가능할 때만 소환 버튼 노출(방어 · 파생 불가 시 숨김).
      const host = room.members[0];
      summonBtn.hidden = !(host && host.birth);
      // 보드가 아직 안 열렸을 때만 게이트 상태 반영.
      if (!boardOpen) {
        openBtn.disabled = !enough;
        openNote.hidden = enough;
      }
    },
    // 폴링 throw(오프라인/불안정망) N회 연속 → 안내 배너(폴러는 백오프하며 계속 재시도).
    onError: (_err, failCount) => {
      if (failCount >= OFFLINE_FAIL_THRESHOLD) connBanner.show();
    },
  });
  // 라우트 이탈 시 폴링 확실히 중단.
  setCleanup(() => handle.stop());

  // FP-V2 소환 버튼 핸들러: 첫 멤버(host)를 Person 파생해 최고 케미 유형 소환 카드 공유.
  summonBtn.addEventListener('click', () => {
    const first = latestRoom.members && latestRoom.members[0];
    if (!first || !first.birth) return;
    shareSummonCard(peopleFromRaw([first])[0], roomId, 'wait');
  });

  const openBoard = async () => {
    if (latestRoom.members.length < MIN_BOARD_MEMBERS) return;
    boardOpen = true;
    handle.stop(); // reveal 시 폴링 정지(로스터 확정).
    openBtn.disabled = true;
    openNote.hidden = true;
    trackBoardGenerate(latestRoom.members.length);
    markCoreComplete(); // 보드 열기 도달 → drop_off 해제

    // 보드 열기 직전 closeFriends 최종 동기화(토글 change 를 놓친 경우 대비) →
    // 게스트가 다음 폴링 tick 에서 동일 카드 구성으로 보드를 연다(호스트↔게스트 일치).
    await setRoomFlags({ roomId, closeFriends: toggle.checked }).catch(() => {});

    const pack = await loadEnginePack(getLanguage());
    const board = computeBoard(latestRoom, pack, {
      closeFriends: toggle.checked,
      anonymousLabel: t('party.anonymousMember'),
    });

    // T4: 지난 모임 히스토리 스냅샷(닉네임·점수만 — 생일·원시 id 미저장, villain 미포함).
    saveHistory(
      buildSnapshot(latestRoom, board, {
        date: todayStr(),
        closeFriends: toggle.checked,
        anonymousLabel: t('party.anonymousMember'),
      })
    );

    // ★ 조사 적용: 카드 line 을 화면/공유 직전 로케일 해소(엔진 memo 는 불변).
    const displayBoard = localizeBoard(board, getLanguage());

    // ★ 저장(불변 #5): 보드 멤버별 저장 액션(부산물·선택적). 멤버 birth·nickname 재사용.
    //   birth 있는 멤버만(호스트/게스트 입력 있음). 제3자 최소·비공개(닉네임만 표시).
    const savePeopleSection = el('section', 'stack--tight stack');
    savePeopleSection.appendChild(el('h2', 't-h2', t('home.savedSection')));
    let sawSavable = false;
    for (const m of latestRoom.members || []) {
      if (m && m.birth) {
        sawSavable = true;
        savePeopleSection.appendChild(saveRowFor({ nickname: m.nickname, birth: m.birth }, 'party', 'party'));
      }
    }

    // F3 페어 랭킹(모임 레시피): 표시명은 computeBoard 와 동일 규칙(displayPeople)으로 파생 →
    //   랭킹 표시명과 카드 표시명 일치. 랭킹은 board.ranking(폴링 파생) 스냅샷 → 별도 폴링 0.
    const rankNames = new Map(
      displayPeople(latestRoom, t('party.anonymousMember')).map((p) => [p.id, p.nickname])
    );
    const rankingLabels = {
      title: t('board.ranking.title'),
      rankLabel: (n) => t('board.ranking.rank', { n }),
      empty: t('board.ranking.empty'),
      nameOf: (id) => rankNames.get(id) || t('party.anonymousMember'),
    };
    // FP1 좌석맵(모임 한정): 표시명은 랭킹과 동일 rankNames 파생 → 카드/랭킹/좌석 표시명 일치.
    const seatNameOf = (id) => rankNames.get(id) || t('party.anonymousMember');
    const seatingLabels = {
      title: t('seat.title'),
      hint: t('seat.hint'),
      // V6-4c 콤프 3d 동적 캡션(강조 이웃 페어 표시명 주입 · 표시명만 · id/생일 유입 0).
      caption: (a, b) => t('seat.caption', { a, b }),
      ariaLabel: t('signal.seating.aria'), // W2-2 in-app 원형 좌석 맵 aria(계약 5)
      nameOf: seatNameOf,
      // FP-V1 좌석맵 9:16 공유(host=app 표면). 표시명만 캡처(제3자 최소 · id/생일 유입 0).
      shareLabel: t('seat.share'),
      onShareSeating: (plan) => shareSeatingCard(plan, seatNameOf, latestRoom.id, 'app'),
    };

    const children = [
      // 리드(계약 3-①): 모임=함께한다. 히어로=좌석맵(모임 전속·boardView.seatingSection in-app 렌더).
      ...[leadSection('party')].filter(Boolean),
      BoardView(
        displayBoard,
        {
          t,
          title: t('board.title'),
          shareAll: t('board.shareAll'),
          empty: t('board.empty'),
          // V6-1 콤프 3d 무드 헤더(피치+해 마스코트+방이름/인원). 방 이름 부재 → board.title,
          //   부제=인원(N명이 함께 보는 중). 상단행 공유=전체 공유(onShare(board)).
          head: {
            situation: 'party',
            categoryLabel: t('result.catParty'),
            mascotLabel: t('result.catParty'),
            title: t('board.title'),
            subtitle: t('board.viewingCount', { count: latestRoom.members.length }),
            shareLabel: t('result.share'),
          },
          // V6-4c 콤프 3d "오늘의 케미 1위" 카드(하트+페어+큰 점수). 표시명은 랭킹과 동일 rankNames 파생.
          topChemi: { label: t('board.topChemi'), nameOf: seatNameOf },
          ranking: rankingLabels,
          seating: seatingLabels,
        },
        (b, card) => goShare(b, card, latestRoom)
      ),
    ];
    // FP-V3 재소집 훅(호스트 전용 · 공유 섹션 인접): 방 QR + 재소집 문구로 "다음에 또".
    // 익명이라 멤버 자동복원 불가 → 재입장 벡터(방 링크)만 제공(정직). host birth 없으면 숨김.
    const hostFirst = latestRoom.members && latestRoom.members[0];
    if (hostFirst && hostFirst.birth) {
      const reconveneBtn = el('button', 'btn btn--ghost btn--block tap', t('party.reconvene'));
      reconveneBtn.type = 'button';
      reconveneBtn.addEventListener('click', () =>
        shareReconveneCard(peopleFromRaw([hostFirst])[0], latestRoom.id)
      );
      children.push(reconveneBtn);
    }
    if (sawSavable) children.push(savePeopleSection);
    boardSlot.replaceChildren(...children);
    // 보드 열었으니 CTA 를 "다시 열기"로(closeFriends 토글 변경 후 재생성).
    openBtn.disabled = false;
    openBtn.textContent = t('party.reopen');
  };
  openBtn.addEventListener('click', openBoard);
}

/**
 * S5 공유 카드(B3-8) — 보드/카드 컨텍스트(_shareContext)로 9:16 카드 렌더(변형 금지).
 * 재초대 QR(join.html?room=…) 포함 → 바이럴 루프. 공유=navigator.share/다운로드, share_complete 계측.
 * 핸드오프 없으면(직접 진입) placeholder.
 */
function renderShare() {
  const ctx = _shareContext;
  _shareContext = null; // 1회 소비.

  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t('share.title')));

  if (!ctx || !ctx.board) {
    // W1-3: 핸드오프 없이 #/share 직접 진입(북마크·리로드) → 막다른 길 방지. 홈 링크 폴백.
    wrap.appendChild(
      ShareCard({ title: t('share.title'), cta: t('share.cta'), placeholder: t('share.placeholder') })
    );
    const home = el('a', 'btn btn--ghost btn--block tap', t('share.backHome'));
    home.setAttribute('href', '#/');
    wrap.appendChild(home);
    return wrap;
  }

  const room = ctx.room || { id: ctx.board.roomId };
  const joinUrl = room && room.id ? joinUrlFor(room.id) : '';

  // F1a 소환 카드: 로스터가 있으면 대표 페어 첫 멤버의 최고 케미 유형을 headline/sub 로 주입.
  //   summonLabel(t()) 은 여기서 소유(share.js 는 문자열 무보유). joinUrl 있으면 방 QR 동반(상시).
  const people = Array.isArray(room.members) ? peopleFromRaw(room.members) : undefined;

  const data = buildShareData({
    board: ctx.board,
    card: ctx.card,
    brand: t('share.brand'),
    title: t('share.title'),
    cta: t('share.cta'),
    joinUrl,
    kindLabel: cardKindLabel,
    people,
    summonLabel: summonLabelFor,
    situation: 'party', // W5-1 보드 공유=모임 공간색
  });

  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);

  const shareKind = ctx.card ? ctx.card.kind : 'all';
  const onShare = async () => {
    const result = await shareOrDownload(canvas, {
      fileName: 'lumi-card.png',
      shareTitle: t('share.brand'),
      shareText: t('share.cta'),
    });
    if (result === 'shared' || result === 'downloaded') {
      trackShareComplete(shareKind, 'web');
    }
  };
  const onDownload = () => {
    downloadCard(canvas, 'lumi-card.png');
    trackShareComplete(shareKind, 'web');
  };

  wrap.appendChild(
    ShareCard({
      canvas,
      title: t('share.title'),
      cta: t('share.cta'),
      download: t('share.download'),
      onShare,
      onDownload,
    })
  );
  return wrap;
}

/**
 * S6 사람 — 결과로 누적(선입력 폼 금지·불변 #5). 저장된 사람 목록 + 삭제 + 오늘 잘 맞는 사람.
 * 제3자 데이터 최소·결과 비공개: 표시는 닉네임/관계 라벨뿐(당사자 노출 경로 0).
 * 삭제는 로컬 진실원(deletePerson) → 즉시 재렌더(간단·안전, 라우트 재진입 없이).
 */
function renderPeople() {
  trackPeopleView(); // W5-4 people 방문율(관계 대시보드 진입 1회)
  const wrap = el('section', 'stack--loose stack');

  // W6-4 헤더 행: 타이틀 + 수동 추가(+). ★ 불변 #5 재해석(원칙 1): People 수동 추가는
  //   자발적이라 허용 — 홈(renderHome)에는 폼/추가 버튼을 두지 않는다(강요 금지).
  const header = el('div', 'people-header');
  header.appendChild(screenHeader(t('people.title')));
  const addBtn = el('button', 'btn btn--ghost tap people-add-btn', '+');
  addBtn.type = 'button';
  addBtn.setAttribute('aria-label', t('people.addLabel'));
  addBtn.setAttribute('aria-expanded', 'false');
  header.appendChild(addBtn);
  wrap.appendChild(header);

  // 추가 폼 슬롯(토글). W4-2 입력 사다리 폼(BirthInput + 성향 태그) 재사용.
  const addSlot = el('div', 'stack');
  addSlot.hidden = true;
  wrap.appendChild(addSlot);
  addBtn.addEventListener('click', () => {
    if (!addSlot.hidden) {
      addSlot.hidden = true;
      addSlot.replaceChildren();
      addBtn.setAttribute('aria-expanded', 'false');
      return;
    }
    addSlot.replaceChildren(
      peopleAddForm(() => {
        addSlot.hidden = true;
        addSlot.replaceChildren();
        addBtn.setAttribute('aria-expanded', 'false');
      })
    );
    addSlot.hidden = false;
    addBtn.setAttribute('aria-expanded', 'true');
  });

  // P3 comp 4c: 검색 + 관계 필터 컨트롤(사람 있을 때만). 상태는 화면 세션 한정(저장 0·프라이버시).
  //   컨트롤은 1회 구성 → 재렌더 시 목록만 교체(검색 입력 포커스 유지).
  const state = { q: '', filter: 'all' };
  const controlsSlot = el('div', 'stack--tight stack');
  wrap.appendChild(controlsSlot);

  const listSection = el('section', 'stack--tight stack');
  wrap.appendChild(listSection);

  // 목록만 재렌더(컨트롤 유지). P3: 행 = 상세로 가는 탭 카드(아바타·이름·관계 칩·오늘 케미).
  //   ★ 삭제는 행에서 제거 → 상세 화면 하단으로 이동(행 클린·오탭 삭제 방지). 아래 personDeleteSection.
  const drawList = () => {
    const all = listPeople();
    listSection.replaceChildren();
    if (all.length === 0) {
      controlsSlot.replaceChildren();
      controlsSlot.hidden = true;
      listSection.appendChild(el('p', 't-body-relaxed t-muted', t('people.empty')));
      return;
    }
    // 오늘 케미(self × 저장된 사람) = dailyPeople 와 동일 경로(generatePairwise·memo) 재사용 — 신규 엔진 0.
    //   self 생일 없으면 빈 맵(관계 칩만 표시). 렌더당 1회 계산·캐시(dailyPeople 규약).
    const self = getSelfPerson();
    const date = todayStr();
    const scores = peopleTodayScores(self, all, date);
    const filtered = filterPeopleList(all, state);
    const list = el('div', 'stack--tight stack');
    if (filtered.length === 0) {
      list.appendChild(el('p', 't-caption t-faint', t('people.filterEmpty')));
    } else {
      for (const p of filtered) list.appendChild(personListRow(p, scores));
    }
    listSection.appendChild(list);
  };

  // 컨트롤 최초 구성(사람 있을 때만 — 강요 아님·콜드 스타트는 빈 안내만).
  if (listPeople().length > 0) {
    controlsSlot.appendChild(peopleControls(state, drawList));
  } else {
    controlsSlot.hidden = true;
  }
  drawList();

  // W4-3 pull-merge(best-effort·throw 0): 초대 완성분이 있으면 로컬 birth 갱신 후 목록 재렌더.
  pullMergeBirths().then((n) => { if (n > 0) drawList(); }, () => {});

  return wrap;
}

/* P3 People 목록 컨트롤(comp 4c) — 이름 검색 + 관계 필터 칩(전체 + friend/partner/work/group).
 * 상태(state)는 화면 세션 한정(저장·서버·GA4 미유입). onChange 로 목록만 재렌더(컨트롤 포커스 유지).
 * 색 단독 금지(계약 5): 활성 칩은 aria-pressed + 클래스 병기. */
function peopleControls(state, onChange) {
  const box = el('div', 'stack--tight stack');

  const search = el('input', 'people-search');
  search.type = 'search';
  search.placeholder = t('people.searchPlaceholder');
  search.setAttribute('aria-label', t('people.searchPlaceholder'));
  search.value = state.q;
  search.addEventListener('input', () => {
    state.q = search.value;
    onChange();
  });
  box.appendChild(search);

  const chips = el('div', 'people-filters');
  const options = [{ value: 'all', label: t('people.filterAll') }, ...personRelationOptions()];
  for (const opt of options) {
    const on = state.filter === opt.value;
    const chip = el('button', 'people-filter-chip tap' + (on ? ' is-selected' : ''), opt.label);
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(on));
    chip.addEventListener('click', () => {
      state.filter = opt.value;
      for (const c of chips.children) {
        const sel = c.dataset.value === opt.value;
        c.classList.toggle('is-selected', sel);
        c.setAttribute('aria-pressed', String(sel));
      }
      onChange();
    });
    chip.dataset.value = opt.value;
    chips.appendChild(chip);
  }
  box.appendChild(chips);
  return box;
}

/* 검색어(이름 부분일치·대소문자무시) + 관계 필터 적용. 원본 불변.
 * relation 없는 사람은 특정 관계 필터에서 제외(전체에서만 노출 — friend 로 오분류 방지). */
function filterPeopleList(people, state) {
  const q = (state.q || '').trim().toLowerCase();
  return people.filter((p) => {
    if (state.filter !== 'all' && p.relation !== state.filter) return false;
    if (q && !(p.nickname || '').toLowerCase().includes(q)) return false;
    return true;
  });
}

/* 오늘 케미(self × 저장된 사람) — dailyPeople 와 동일 경로(generatePairwise·memo). 신규 엔진 0·시드 무접촉.
 * self 생일 없으면 빈 객체(점수 미표시). 반환: { [personId]: {score, band} }. */
function peopleTodayScores(self, people, date) {
  if (!self) return {};
  const saved = people.filter((p) => p && p.birth);
  if (saved.length === 0) return {};
  const sortedIds = saved.map((p) => personFromRaw(p).id).sort().join(',');
  return memo(`people-list:${date}:${self.id}:${sortedIds}`, () => {
    const rows = {};
    for (const raw of saved) {
      const person = personFromRaw(raw);
      const pw = generatePairwise(self, person, date, { chemistry: [] });
      rows[person.id] = { score: pw.score, band: pw.band };
    }
    return rows;
  });
}

/* P3 People 목록 행(comp 4c) — 전체가 상세로 가는 탭 카드(a[href=#/people/:id]).
 *   왼쪽 아바타(이름 이니셜·오늘 밴드색 배경) · 가운데 이름 + 관계 칩 · 오른쪽 오늘 케미(밴드 도트+숫자).
 * ★ 제3자 최소·비공개: 표시는 닉네임·관계·오늘 점수(로컬 계산)뿐 · 내부 id 는 href 라우팅만(미표시).
 * ★ 삭제는 행에 없음 → 상세 화면 하단(personDeleteSection). */
function personListRow(p, scores) {
  const name = p.nickname || t('people.anonymous');
  const pid = p.birth ? personFromRaw(p).id : null;
  const sc = pid && scores ? scores[pid] : null;
  const band = sc ? sc.band : null;

  const link = el('a', 'card person-row tap');
  link.href = `#/people/${encodeURIComponent(p.id)}`;
  link.setAttribute('aria-label', `${t('personDetail.openLabel')}: ${name}`);

  link.appendChild(personAvatar(name, band));

  const body = el('div', 'person-row__body');
  body.appendChild(el('span', 'person-row__name t-label', name));
  if (p.relation) {
    body.appendChild(el('span', 'person-row__chip t-caption', personRelationLabel(p.relation)));
  }
  link.appendChild(body);

  if (sc) {
    const scoreBox = el('div', 'person-row__score');
    const dot = el('span', 'band-dot-swatch band-dot-swatch--' + band);
    dot.setAttribute('aria-hidden', 'true');
    const num = el('span', 'person-row__num num', String(sc.score));
    num.setAttribute('aria-label', `${t('people.todayScore', { score: sc.score })} · ${bandLabel(band)}`);
    scoreBox.append(dot, num);
    link.appendChild(scoreBox);
  }
  return link;
}

/* 아바타 원(이름 이니셜) — 오늘 밴드 점수 색 배경(good/mid/caution) · 무점수면 중립(surface-alt).
 * 장식(aria-hidden): 의미는 인접 이름·점수 텍스트로 전달(색 단독 금지·계약 5). */
function personAvatar(name, band, extraClass) {
  const cls =
    'person-avatar' +
    (band ? ' person-avatar--' + band : '') +
    (extraClass ? ' ' + extraClass : '');
  const av = el('span', cls, personInitial(name));
  av.setAttribute('aria-hidden', 'true');
  return av;
}
function personInitial(name) {
  const s = (name || '').trim();
  return s ? [...s][0] : '·';
}

/**
 * W6-4 People 수동 추가 폼 — W4-2 입력 사다리 폼 재사용(BirthInput + 성향 태그).
 * 이름(선택)+생년월일(선택)+생시(선택 L4)+성향 태그(L1)+relation. 이름·생일 중 최소 1개면 저장.
 * ★ 불변 #5 재해석: 자발적 추가라 허용(강요 아님). 홈에는 이 폼을 두지 않는다.
 * ★ family 미추가(이번 스코프) — relation ENUM 은 기존 friend/partner/work/group 만(save.php 무변경).
 * ★ 프라이버시: 태그·생시는 setPersonLocalFields(로컬 전용 · 서버/공유/GA4 미유입). 저장 후 상세 진입.
 * @param {() => void} onDone 취소/저장으로 폼을 닫을 때 호출
 * @returns {HTMLElement}
 */
function peopleAddForm(onDone) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('people.addTitle')));
  section.appendChild(el('p', 't-caption t-muted', t('people.addHint')));

  // 사다리 폼: 이름 + (선택)생년월일 + (선택)생시. birth 없어도 이름만으로 저장(L1).
  const input = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
    showNickname: true,
    max: todayStr(), // 미래 생일 차단
    showHour: true,
    hourLabel: t('birth.hourLabel'),
    hourUnknownLabel: t('saju.hourUnknown'),
    hourOptions: buildHourOptions(),
  });
  section.appendChild(input.el);
  // 생시 입력 유도(L4 문법 · 설정과 동일 카피).
  section.appendChild(el('p', 't-caption t-faint', t('saju.hourPrompt')));

  // relation 셀렉트 — ★ family 없음(기존 ENUM 만). 기본 friend.
  const relField = el('label', 'field');
  relField.appendChild(el('span', 'field__label', t('save.relationLabel')));
  const relSelect = el('select', 'input');
  for (const opt of personRelationOptions()) {
    const o = el('option', undefined, opt.label);
    o.value = opt.value;
    if (opt.value === 'friend') o.selected = true;
    relSelect.appendChild(o);
  }
  relField.appendChild(relSelect);
  section.appendChild(relField);

  // L1 성향 태그(로컬 전용) — 신규 사람이라 로컬 Set 수집 후 저장 시 setPersonLocalFields.
  const selectedTags = new Set();
  const tagsWrap = el('section', 'stack--tight stack');
  tagsWrap.appendChild(el('span', 'field__label', t('signal.tags.title')));
  tagsWrap.appendChild(el('p', 't-caption t-faint', t('signal.tags.note')));
  const chips = el('div', 'roster__list');
  for (const tag of PERSON_TAGS) {
    const chip = el('button', 'btn btn--ghost tap', t('signal.tag.' + tag));
    chip.type = 'button';
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', () => {
      if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
        chip.classList.remove('is-selected');
        chip.setAttribute('aria-pressed', 'false');
      } else {
        selectedTags.add(tag);
        chip.classList.add('is-selected');
        chip.setAttribute('aria-pressed', 'true');
      }
    });
    chips.appendChild(chip);
  }
  tagsWrap.appendChild(chips);
  section.appendChild(tagsWrap);

  const note = el('p', 'form-note');
  note.hidden = true;
  section.appendChild(note);

  const saveBtn = el('button', 'btn btn--primary btn--block tap', t('people.addSave'));
  saveBtn.type = 'button';
  section.appendChild(saveBtn);

  const cancelBtn = el('button', 'btn btn--ghost tap', t('common.cancel'));
  cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', () => { if (typeof onDone === 'function') onDone(); });
  section.appendChild(cancelBtn);

  saveBtn.addEventListener('click', () => {
    const { birth, nickname } = input.read();
    const nm = (nickname || '').trim();
    // 이름·생일 중 최소 1개(빈 저장 방지).
    if (!nm && !birth) {
      note.hidden = false;
      note.textContent = t('people.addNeedInput');
      return;
    }
    // 생일 입력했으면 유효성 검사(미래·비정상 연도 차단).
    if (birth && !input.isValid()) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    note.hidden = true;
    // 저장(로컬 진실원 + best-effort 서버). relation 은 ENUM 화이트리스트만(family 없음).
    const saved = savePerson({ nickname: nm, birth: birth || '', relation: relSelect.value });
    // L1 태그 · L4 생시 = 로컬 전용(setPersonLocalFields · 서버/공유/GA4 미유입).
    const hourState = input.readHour();
    const patch = {};
    if (selectedTags.size > 0) patch.tags = [...selectedTags];
    if (typeof hourState === 'number') patch.birthHour = hourState;
    if (Object.keys(patch).length > 0) setPersonLocalFields(saved.id, patch);
    trackPersonSave(saved.relation || 'friend', ''); // 저장률 KPI(situation 귀속 없음)
    // 추가 → 관계 대시보드(#/people/:id) 진입.
    location.hash = `#/people/${encodeURIComponent(saved.id)}`;
  });

  return section;
}

/* ── W4-1 사람 상세 대시보드 (#/people/:id) + W4-2 입력 해상도 사다리 ─────────
 * 4블록: ①오늘 신호(점수+행동 카드) ②7일 스파크라인 ③함께한 모임 ④궁합·리포트 바로가기.
 * + 해상도 사다리(L1~L4·잠긴 축 🔒)·성향 태그(L1 로컬 전용).
 * ★ 불변 #1: engine/api 미변경 — generatePairwise·zodiacHarmony·charts.js 재사용(읽기만).
 * ★ 프라이버시: tags·birthHour 는 setPersonLocalFields(로컬 전용) 경로로만 갱신 →
 *   bestEffortSync·공유 표면·GA4·URL 미유입(제3자 데이터 최소화·PDPL). */
/* P7 정원 헤더 — 아바타(이름 이니셜·오늘 밴드색) + 표시명(h1) + 관계 칩(pill). CRM 라벨 대신 관계 일기의 표지.
 * P3(comp 4d): 아바타 = 목록 행과 동일 언어(밴드색). band 없으면 중립. 색 단독 금지 → 이름·점수 텍스트 병기. */
/* V6-3b 상세 상단 뒤로 내비(comp 4d "‹ 사람") — 목록(#/people)으로 복귀. 라우팅 무변경. */
function detailBackNav() {
  const nav = el('a', 'detail-nav tap');
  nav.href = '#/people';
  const chev = el('span', 'detail-nav__chevron', '‹');
  chev.setAttribute('aria-hidden', 'true');
  nav.append(chev, el('span', 't-body', t('personDetail.back')));
  return nav;
}

function personDetailHeader(name, relation, band, birth) {
  const head = el('div', 'person-detail-head');
  head.appendChild(personAvatar(name, band, 'person-avatar--lg'));
  const col = el('div', 'stack--tight stack');
  col.appendChild(el('h1', 't-h1', name));
  // 부제(comp 4d "친구 · 말띠") = 관계 칩 + (생년 있으면) 띠 칩. 생년 없으면 관계만.
  //   띠는 zodiacIndex(birth)→t('zodiac.') 표시만(신규 엔진 0 · 기존 헬퍼 재사용).
  if (relation || birth) {
    const sub = el('div', 'person-detail-head__sub');
    if (relation) sub.appendChild(el('span', 'relation-chip t-label', personRelationLabel(relation)));
    if (birth) sub.appendChild(el('span', 'relation-chip t-label', t('zodiac.' + zodiacIndex(birth))));
    col.appendChild(sub);
  }
  head.appendChild(col);
  return head;
}

/* P3 사람 삭제(상세 하단) — 2단계 확인 패턴(설정 데이터 삭제와 동일). 되돌릴 수 없음 안내.
 * 목록 행이 전부 탭 가능해지며 삭제를 여기로 이동(오탭 삭제 방지·행 클린). 확정 시 목록으로 복귀. */
function personDeleteSection(id) {
  const section = el('section', 'stack--tight stack');
  const btn = el('button', 'btn btn--ghost tap person-delete-btn', t('people.delete'));
  btn.type = 'button';
  section.appendChild(btn);

  const confirmBox = el('div', 'stack--tight stack');
  confirmBox.hidden = true;
  confirmBox.appendChild(el('p', 'form-note', t('personDetail.deleteConfirm')));
  const confirmBtn = el('button', 'btn btn--primary btn--block tap', t('personDetail.deleteConfirmYes'));
  confirmBtn.type = 'button';
  const cancelBtn = el('button', 'btn btn--ghost tap', t('common.cancel'));
  cancelBtn.type = 'button';
  confirmBox.append(confirmBtn, cancelBtn);
  section.appendChild(confirmBox);

  btn.addEventListener('click', () => { confirmBox.hidden = false; btn.hidden = true; });
  cancelBtn.addEventListener('click', () => { confirmBox.hidden = true; btn.hidden = false; });
  confirmBtn.addEventListener('click', () => {
    deletePerson(id); // 로컬 진실원 삭제(서버 전파 포함) → 목록 복귀.
    location.hash = '#/people';
  });
  return section;
}

function renderPersonDetail(id) {
  const decodedId = id ? decodeURIComponent(id) : '';
  const wrap = el('section', 'stack--loose stack');

  const person0 = getPerson(decodedId);
  if (!person0) {
    // graceful: 없는 id → 안내 + 목록 복귀(크래시 0).
    wrap.appendChild(screenHeader(t('personDetail.title')));
    wrap.appendChild(el('p', 't-body-relaxed t-muted', t('personDetail.notFound')));
    const back = el('a', 'btn btn--ghost tap', t('personDetail.back'));
    back.href = '#/people';
    wrap.appendChild(back);
    return wrap;
  }

  const displayName = person0.nickname || t('people.anonymous');
  // GA4: 카테고리(relation)만 — 닉네임·생일·태그 미유입(PII 0).
  track('person_detail_view', { relation: person0.relation || 'none' });

  // 화면 전체 재렌더(태그 토글·생시 추가·self 게이트 통과 시 재호출).
  const draw = () => {
    const fresh = getPerson(decodedId) || person0; // 로컬 변경(태그·생시) 반영
    const level = resolutionOf(fresh);
    const rank = levelRank(level);
    wrap.replaceChildren();

    // V6-3b comp 4d: 상단 뒤로 내비(‹ 사람). 상세=스택 푸시 언어(목록으로 복귀).
    wrap.appendChild(detailBackNav());

    const self = getSelfPerson();
    // 아바타 밴드색 = 오늘 케미 밴드(self × 사람). fillPersonTodaySignal 과 동일 memo 키로 중복계산 0.
    //   생일 없으면 중립(무점수). 신규 엔진 0·시드 무접촉.
    let headBand = null;
    if (self && fresh.birth) {
      const tp0 = personFromRaw(fresh);
      const key0 = [self.id, tp0.id].sort().join('|');
      const pw0 = memo(`persondetail:${key0}:${todayStr()}`, () =>
        generatePairwise(self, tp0, todayStr(), { chemistry: [] })
      );
      headBand = pw0.band;
    }
    // P7 정원 헤더: 아바타 + 표시명 + 관계·띠 부제(CRM 라벨이 아니라 관계 일기의 표지).
    wrap.appendChild(personDetailHeader(displayName, fresh.relation, headBand, fresh.birth));

    // ① 오늘 신호 — 최상단(관계 일기의 "오늘": 밴드 도트+숫자+행동 카드). self 있을 때만.
    if (self) {
      const signalSlot = el('div', 'stack');
      wrap.appendChild(signalSlot);
      fillPersonTodaySignal(self, fresh, level, signalSlot);
    }

    if (!self) {
      // self 없음(신호·스파크·CTA 는 self 필요): 사다리 → 초대 → 태그 → 게이트 → 모임 → 삭제.
      wrap.appendChild(resolutionLadderSection(fresh, level, () => draw()));
      if (rank < 3) wrap.appendChild(personCompleteInviteSection(fresh, displayName));
      wrap.appendChild(personTagsSection(fresh, () => draw()));
      // 신호 블록은 self 필요 → 인라인 게이트(강요 0 · getSoloUser 부산물 저장). 통과 시 재렌더.
      wrap.appendChild(curiousSelfGate(() => draw()));
      // self 없어도 ③모임 블록은 노출(닉네임 매칭 · self 불필요).
      const meet0 = personMeetupsSection(fresh);
      if (meet0) wrap.appendChild(meet0);
      // P3: 삭제는 여기(상세 하단·2단계 확인) — 목록 행에서 이동(행 클린·오탭 삭제 방지).
      wrap.appendChild(personDeleteSection(decodedId));
      return;
    }

    // ★ V6-3: self 있을 때 섹션 순서를 comp 4d 에 맞춤 —
    //   ① 신호(위) → ② 스파크 → ③ 모임 → ④ 사다리/초대/태그 → ⑤ CTA → 삭제.
    //   (섹션 내용·CTA·삭제 2단계 로직은 무변경 · 재배치만.)

    // ② 7일 스파크라인(L3+ · 전체 생일 필요).
    if (rank >= 3) wrap.appendChild(personSparkSection(self, personFromRaw(fresh)));

    // ③ 함께한 모임(닉네임 매칭 · 없으면 생략).
    const meet = personMeetupsSection(fresh);
    if (meet) wrap.appendChild(meet);

    // ④ 해상도 사다리(항상) + 완성 초대(L1·L2) + 성향 태그(항상).
    wrap.appendChild(resolutionLadderSection(fresh, level, () => draw()));
    if (rank < 3) wrap.appendChild(personCompleteInviteSection(fresh, displayName));
    wrap.appendChild(personTagsSection(fresh, () => draw()));

    // ⑤ 궁합·리포트 바로가기(L3+).
    if (rank >= 3) wrap.appendChild(personLinksSection(self, fresh, decodedId));

    // P3: 삭제(상세 하단·2단계 확인) — 목록 행이 전부 탭 가능해지며 삭제를 여기로 이동.
    wrap.appendChild(personDeleteSection(decodedId));
  };
  draw();

  // W4-3 pull-merge(best-effort·throw 0): 초대 완성으로 서버 birth 가 로컬보다 완전해졌으면
  // 로컬 birth 만 갱신(태그·birthHour 불변) → 해상도 상승 시 재렌더로 축 해금.
  pullMergeBirths().then((n) => { if (n > 0) draw(); }, () => {});

  return wrap;
}

/* W4-2 해상도 사다리 섹션 — 현재 해상도 배지 + 4단계(✓/🔒) + L3→L4 생시 추가.
 * 색 단독 금지(계약 5): 상태는 아이콘(장식)+텍스트(sr-only)로 병기. 라벨 전부 t()(하드코딩 0). */
const LADDER_STEPS = [
  { labelKey: 'signal.ladder.l1' },
  { labelKey: 'signal.ladder.l2' },
  { labelKey: 'signal.ladder.l3' },
  { labelKey: 'signal.ladder.l4' },
];
function resolutionLadderSection(person, level, onUpgrade) {
  const rank = levelRank(level);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.ladder.title')));

  const badge = el('span', 'today-card__lucky-chip t-label num', t('signal.ladder.badge', { n: rank }));
  badge.setAttribute('data-emphasis', 'true');
  section.appendChild(badge);
  section.appendChild(el('p', 't-caption t-muted', t('signal.ladder.hint')));

  const list = el('ul', 'ladder-steps stack--tight stack');
  for (let i = 0; i < LADDER_STEPS.length; i++) {
    const done = rank >= i + 1;
    const li = el('li', 'ladder-step' + (done ? ' is-done' : ''));
    // P7 정원 은유: 완료=개화(피었다) · 잠금=새싹(결핍이 아니라 성장 여지). 상태는 sr-only 로 병기.
    // F2: 이모지(🌸🌱) → sectionIcon('sprout') SVG · bloomed 로 성장 단계 표현 유지.
    const icon = sectionIcon('sprout', { size: 18, bloomed: done, className: 'ladder-step__icon' });
    icon.setAttribute('aria-hidden', 'true');
    const label = el('span', 'ladder-step__label t-body', t(LADDER_STEPS[i].labelKey));
    const state = el('span', 'sr-only', done ? t('signal.ladder.unlocked') : t('signal.ladder.locked'));
    li.append(icon, label, state);
    list.appendChild(li);
  }
  section.appendChild(list);

  // 전체 생일 보유(L3)면 생시 추가로 사주 정밀화(L4). 로컬 전용(setPersonLocalFields).
  if (rank === 3) section.appendChild(personHourUpgrade(person, onUpgrade));
  return section;
}

/* L3→L4 생시 추가(로컬 전용). setPersonLocalFields(birthHour) — 서버·공유·GA4 미유입. */
function personHourUpgrade(person, onDone) {
  const box = el('div', 'stack--tight stack');
  box.appendChild(el('p', 't-caption t-faint', t('signal.ladder.addHour')));
  const hourCtl = HourSelect({
    label: t('settings.selfHour'),
    unknownLabel: t('saju.hourUnknown'),
    options: buildHourOptions(),
    value: typeof person.birthHour === 'number' ? person.birthHour : null,
  });
  box.appendChild(hourCtl.el);
  const btn = el('button', 'btn btn--ghost tap', t('signal.ladder.hourSave'));
  btn.type = 'button';
  btn.addEventListener('click', () => {
    const h = hourCtl.read();
    // 숫자면 저장, 모름/미선택이면 제거(3주 폴백). ★ 로컬 전용 — bestEffortSync 미호출.
    setPersonLocalFields(person.id, { birthHour: typeof h === 'number' ? h : null });
    onDone();
  });
  box.appendChild(btn);
  return box;
}

/* W4-3 완성 초대 딥링크 — 생일 부재/부분(L1·L2) 사람에게 링크를 보내 당사자가 직접 생일 입력.
 * ★ 프라이버시(§7.7·HIGH 수정): 초대 페이로드 = personId·token 2요소만(completeUrlFor) —
 *   태그·닉네임·birth·**ownerId 미포함**(ownerId 유출 시 수신자가 action=list 로 소유자 로스터
 *   열람 가능 → 제거). GA4 에는 relation 만(토큰·birth·태그 미유입). displayName 은 화면 표시만. */
function personCompleteInviteSection(person, displayName) {
  void displayName; // 소유자 화면 문맥용(초대 페이로드·공유 텍스트엔 미주입 — PII 격리)
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.invite.title')));
  section.appendChild(el('p', 't-caption t-muted', t('signal.invite.desc')));

  const note = el('p', 'form-note');
  note.hidden = true;
  const linkSlot = el('div', 'stack--tight stack');

  const btn = el('button', 'btn btn--primary btn--block tap', t('signal.invite.button'));
  btn.type = 'button';
  btn.addEventListener('click', async () => {
    note.hidden = true;
    btn.disabled = true;
    const res = await requestInviteToken(person.id);
    btn.disabled = false;
    if (!res || res.error || !res.token) {
      note.hidden = false;
      note.textContent = t('signal.invite.failed');
      return;
    }
    // GA4: relation 만 — token·birth·태그 미유입(프라이버시).
    track('person_invite_create', { relation: person.relation || 'none' });
    const link = completeUrlFor(person.id, res.token);
    mountInviteLink(linkSlot, link);
    btn.hidden = true; // 발급 후 버튼 숨김(링크·QR 노출)
  });

  section.append(btn, linkSlot, note);
  return section;
}

/* 발급된 완성 링크 표시: 읽을 수 있는 텍스트 + QR(다른 기기 스캔) + 공유/복사(navigator.share→clipboard).
 * ★ 공유 title/text 는 소유자·상대 PII 무포함 일반 문구(t) — 링크 URL 도 id·token 만(프라이버시). */
function mountInviteLink(container, link) {
  const box = el('div', 'room-code');
  const qrBox = el('div', 'room-code__qr');
  qrBox.setAttribute('role', 'img');
  qrBox.setAttribute('aria-label', t('signal.invite.qrHint'));
  renderQrTo(qrBox, link);

  const linkText = el('div', 'room-code__link', link);
  linkText.setAttribute('aria-label', link);

  const shareBtn = el('button', 'btn btn--ghost btn--block tap', t('signal.invite.shareLabel'));
  shareBtn.type = 'button';
  shareBtn.addEventListener('click', async () => {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: t('signal.invite.shareTitle'),
          text: t('signal.invite.shareText'),
          url: link,
        });
        return;
      }
    } catch {
      /* 취소·미지원 → 복사 폴백 */
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(link);
        shareBtn.textContent = t('signal.invite.copied');
        setTimeout(() => { shareBtn.textContent = t('signal.invite.shareLabel'); }, 2000);
      }
    } catch {
      /* 무음 — 링크 텍스트로 수동 복사 가능 */
    }
  });

  const hint = el('p', 'room-code__hint', t('signal.invite.qrHint'));
  box.append(qrBox, linkText, shareBtn, hint);
  container.replaceChildren(box);
}

/* W4-2 L1 성향 태그 — 중립 어휘 화이트리스트 칩(PERSON_TAGS→signal.tag.*). 자유입력 금지.
 * ★ 콘텐츠 팁만·엔진 신호 미생성·로컬 전용(setPersonLocalFields·서버/공유/GA4 미유입). */
function personTagsSection(person, onChange) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.tags.title')));
  section.appendChild(el('p', 't-caption t-faint', t('signal.tags.note')));
  const current = new Set(Array.isArray(person.tags) ? person.tags : []);
  const chips = el('div', 'roster__list');
  for (const tag of PERSON_TAGS) {
    const on = current.has(tag);
    const chip = el('button', 'btn btn--ghost tap' + (on ? ' is-selected' : ''), t('signal.tag.' + tag));
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(on));
    chip.addEventListener('click', () => {
      const set = new Set(current);
      if (set.has(tag)) set.delete(tag);
      else set.add(tag);
      // ★ 로컬 전용 저장 — 서버/공유/GA4/URL 미유입(제3자 주관 평가 격리).
      setPersonLocalFields(person.id, { tags: [...set] });
      onChange();
    });
    chips.appendChild(chip);
  }
  section.appendChild(chips);
  return section;
}

/* ① 오늘 신호(레벨별) — L1 안내(엔진 0) · L2 띠 케미(zodiacHarmony) · L3+ 궁합 점수+행동 카드.
 * async: L3+ 행동 카드가 scenario 팩 로드. 결정론: memo(persondetail:정렬페어:date). */
async function fillPersonTodaySignal(self, person, level, slot) {
  const rank = levelRank(level);
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('personDetail.todaySignal')));
  const displayName = person.nickname || t('people.anonymous');

  if (rank <= 1) {
    // L1: 생일 없음 → 엔진 신호 0(생일 추가 안내만).
    section.appendChild(el('p', 't-body t-muted', t('personDetail.needBirthForSignal')));
    slot.replaceChildren(section);
    return;
  }

  const date = todayStr();
  const tp = personFromRaw(person);

  if (rank === 2) {
    // L2: 연도만 → 띠 케미(zodiacHarmony)만. 월일 필요 축(별자리·오행·사주·타로) 잠금.
    const zh = zodiacHarmony(self.zodiac, tp.zodiac);
    const box = el('div', 'box-alt stack--tight');
    box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('signal.zodiacHarmony.title')));
    box.appendChild(el('p', 't-body', t('signal.zodiacHarmony.' + zh.key)));
    section.appendChild(box);
    section.appendChild(el('p', 't-caption t-faint', t('personDetail.lockedMoreSignals')));
    slot.replaceChildren(section);
    return;
  }

  // L3+: 전체 궁합 점수(밴드 도트+숫자) + 행동 카드(relation 톤).
  const sortedKey = [self.id, tp.id].sort().join('|');
  const pw = memo(`persondetail:${sortedKey}:${date}`, () =>
    generatePairwise(self, tp, date, { chemistry: [] })
  );
  section.appendChild(personScoreRow(displayName, pw.score));

  // 행동 카드: work→work, 그 외→friend 시나리오 멘트(카테고리 동사 톤). 결정론 seed.
  const cat = person.relation === 'work' ? 'work' : 'friend';
  const scenarioPack = await loadScenarioPack(getLanguage());
  const seed = hashSeed(`persondetail:${sortedKey}:${date}`);
  const ment = actionMentSection(cat, scenarioPack, displayName, seed);
  if (ment) section.appendChild(ment);

  slot.replaceChildren(section);
}

/* ② 7일 스파크라인 — 과거 7일 각 날짜 generatePairwise(무저장·결정론) → charts.sparkline.
 * 최고/최저 수치 병기(계약 5 · charts 가 hi/lo 만 텍스트). */
function personSparkSection(self, tp) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('personDetail.sparkTitle')));
  const points = historyPointsFor(self, tp);
  const values = points.map((p) => p.value);
  const hi = values.length ? Math.max(...values) : 0;
  const lo = values.length ? Math.min(...values) : 0;
  const aria = t('personDetail.sparkAria', { hi, lo });
  const holder = el('div', 'chart-holder');
  holder.innerHTML = sparkline({ points, ariaLabel: aria, highlightLast: true });
  section.appendChild(holder);
  // P7 서사 캡션 1줄(부정 프레임 금지): 오르는 흐름=성장 · 그 외=숨 고르기(둘 다 긍정).
  if (values.length >= 2) {
    const rising = values[values.length - 1] >= values[0];
    section.appendChild(
      el('p', 't-caption t-muted', t(rising ? 'personDetail.sparkGrowing' : 'personDetail.sparkResting')),
    );
  }
  return section;
}

/* 과거 7일(오늘-6 → 오늘) 각 날짜를 ctx 로 generatePairwise 재계산(무저장).
 * ★ 순수 재계산(엔진 소비만·저장 0). score 결정론 → 같은 페어·주간 동일(forecastPointsFor 역방향). */
function historyPointsFor(a, b) {
  const enginePack = { chemistry: [] };
  const base = new Date(`${todayStr()}T00:00:00`);
  const pts = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base.getTime() - i * 86400000);
    const p = (nn) => String(nn).padStart(2, '0');
    const ctx = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const pw = generatePairwise(a, b, ctx, enginePack);
    pts.push({ value: pw.score });
  }
  return pts;
}

/* ③ 함께한 모임 — listHistory 에서 이 사람(닉네임) 이 참여한 스냅샷 매칭 → #/history/:roomId 링크.
 * 스냅샷은 표시명만 저장(생일·id 없음) → 닉네임으로만 매칭. 없으면 null(섹션 생략). */
function personMeetupsSection(person) {
  const nick = person.nickname;
  if (!nick) return null; // 닉네임 없으면 스냅샷 매칭 불가(의도)
  const matches = listHistory().filter(
    (h) => h && Array.isArray(h.memberNicknames) && h.memberNicknames.includes(nick)
  );
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('personDetail.meetupsTitle')));
  if (matches.length === 0) {
    // G5(V6-5): 함께한 모임 기록 0건 빈상태(부드러운 안내·발명 금지). per-person 케미점수는 스냅샷 미보존(부채 유지).
    const card = el('div', 'card empty-state');
    card.appendChild(el('p', 't-body t-muted', t('personDetail.meetupsEmpty')));
    section.appendChild(card);
    return section;
  }
  const list = el('div', 'stack--tight stack');
  for (const h of matches) {
    const link = el('a', 'card person-card tap');
    link.href = `#/history/${encodeURIComponent(h.roomId)}`;
    link.appendChild(el('div', 'person-card__name t-label', h.date || t('history.detailTitle')));
    const others = (h.memberNicknames || []).filter((nm) => nm !== nick);
    if (others.length) {
      link.appendChild(el('div', 'person-card__relation t-caption t-muted', others.join(', ')));
    }
    list.appendChild(link);
  }
  section.appendChild(list);
  return section;
}

/* ④ 궁합·리포트 바로가기 — #/couple?p=<id>(프리셀렉트) + 리포트 CTA 인라인(퍼널 재사용).
 * pairKey=hex(원시 생년 미노출). self·상대 full birth 보유(L3+ 게이트) 전제. */
function personLinksSection(self, personRaw, id) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('personDetail.linksTitle')));

  const coupleLink = el('a', 'btn btn--primary btn--block tap', t('personDetail.coupleLink'));
  coupleLink.href = `#/couple?p=${encodeURIComponent(id)}`;
  section.appendChild(coupleLink);

  // O1: premiumEnabled=false(예: VN) 면 리포트 CTA 미노출(결제 퍼널 부재 국가).
  if (flag('premiumEnabled')) {
    const tp = personFromRaw(personRaw);
    const ctx = todayStr();
    const pairKey = pairKeyHex(self.id, tp.id, ctx);
    section.appendChild(reportCta(pairKey, { a: self, b: tp, ctx, situation: null }));
  }
  return section;
}

/**
 * S7 설정(T3 실화면·V6-3b comp 4e 충실 복제) — iOS 스타일 그룹 카드 4개.
 *   ① 내 정보(생일·이름·성별·생시 행 → 인라인 드릴다운 편집) ② 앱(언어·매운맛 토글)
 *   ③ 데이터(내보내기·모든 데이터 삭제) ④ 정보(이용약관·개인정보처리방침) + 버전 푸터.
 * ★ 표시 계층만: 저장 경로·핸들러는 기존 그대로 재사용(getSoloUser·setSelfName·setSelfGender·
 *   setSelfBirthHour·setLanguage·setSpicyOptOut·exportLocalData·deletePerson·clearAllLocal).
 * 불변 #2: 모든 문자열 t(). #5: 생일은 "선입력"이 아니라 기존값 편집(홈 폼 아님).
 * ★ PII 로컬 전용(불변 #1/#3): 생일·이름·성별·생시 전부 서버/엔진/GA4 미유입.
 */
function renderSettings() {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('settings.title')));
  wrap.appendChild(settingsInfoGroup());
  wrap.appendChild(settingsAppGroup());
  wrap.appendChild(settingsDataGroup());
  wrap.appendChild(settingsInfoLinksGroup());
  // 버전 푸터 — "yeona {ENGINE_VERSION}" 중앙 캡션(최하단).
  wrap.appendChild(settingsVersionFooter());
  return wrap;
}

/* 그룹 컨테이너(comp 4e) — 소제목(회색 캡션) + 흰 카드(행 사이 hairline divider). */
function settingsGroup(titleKey) {
  const group = el('div', 'settings-group');
  group.appendChild(el('div', 'settings-group__title t-caption', t(titleKey)));
  const card = el('div', 'settings-card');
  group.appendChild(card);
  return { group, card };
}

/* 드릴다운 행(comp 4e) — 라벨 + 현재 값 + chevron. 탭 → 인라인 편집 슬롯 토글.
 * getValue()→{text,unset}: 값 표시(미설정이면 faint). buildEditor(refresh): 편집 UI(저장 시 refresh 로 값 갱신). */
function settingsDrilldownRow(card, { labelKey, getValue, buildEditor }) {
  const row = el('button', 'settings-row settings-row--tap tap');
  row.type = 'button';
  row.setAttribute('aria-expanded', 'false');
  row.appendChild(el('span', 'settings-row__label t-body', t(labelKey)));
  const val = el('span', 'settings-row__value t-body');
  row.appendChild(val);
  const chev = el('span', 'settings-row__chevron', '›');
  chev.setAttribute('aria-hidden', 'true');
  row.appendChild(chev);

  const editor = el('div', 'settings-editor');
  editor.hidden = true;

  const applyValue = () => {
    const v = getValue() || { text: '', unset: false };
    val.textContent = v.text;
    val.classList.toggle('settings-row__value--unset', !!v.unset);
  };
  applyValue();

  row.addEventListener('click', () => {
    const open = editor.hidden;
    if (open && !editor.dataset.built) {
      editor.appendChild(buildEditor(applyValue));
      editor.dataset.built = '1';
    }
    editor.hidden = !open;
    row.setAttribute('aria-expanded', String(open));
  });
  card.append(row, editor);
}

/* 링크 행(comp 4e 정보 그룹) — a[href] + chevron. danger 옵션(위험 라벨색). */
function settingsLinkRow(card, { labelKey, href, danger }) {
  const row = el('a', 'settings-row settings-row--tap tap' + (danger ? ' settings-row--danger' : ''));
  row.href = href;
  row.appendChild(el('span', 'settings-row__label t-body', t(labelKey)));
  const chev = el('span', 'settings-row__chevron', '›');
  chev.setAttribute('aria-hidden', 'true');
  row.appendChild(chev);
  card.appendChild(row);
}

/* 토글 행(comp 4e 앱 그룹) — 라벨(+힌트) 좌 · iOS 스타일 스위치 우. 색 단독 아님(체크박스 role). */
function settingsToggleRow(card, { labelKey, hintKey, checked, onChange }) {
  const row = el('label', 'settings-row settings-row--toggle');
  const text = el('span', 'settings-row__text');
  text.appendChild(el('span', 'settings-row__label t-body', t(labelKey)));
  if (hintKey) text.appendChild(el('span', 'settings-row__hint t-caption t-faint', t(hintKey)));
  row.appendChild(text);
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.className = 'settings-switch';
  input.checked = !!checked;
  input.setAttribute('aria-label', t(labelKey));
  input.addEventListener('change', () => onChange(input.checked));
  row.appendChild(input);
  card.appendChild(row);
}

/* 태어난 시(0..23) → 시진 라벨(간지 시지 블록). 숫자 아니면 "몰라요". 표시 전용(엔진 무접촉). */
function settingsHourLabel(h) {
  if (typeof h === 'number') {
    const labels = t('saju.hourOptions');
    const idx = ((h + 1) >> 1) % 12;
    if (Array.isArray(labels) && labels[idx]) return labels[idx];
  }
  return t('saju.hourUnknown');
}
/* 'YYYY-MM-DD' → 'YYYY. MM. DD'(comp 4e). 없으면 null. */
function settingsBirthLabel(b) {
  if (!b) return null;
  const [y, m, d] = String(b).split('-');
  return y && m && d ? `${y}. ${m}. ${d}` : b;
}

/* ① 내 정보 그룹 — 생일·이름·성별·생시(각 행 드릴다운 편집). 전부 로컬 전용. */
function settingsInfoGroup() {
  const { group, card } = settingsGroup('settings.myInfo');

  // 생일 — date input + 저장(getSoloUser 가 setSelfBirth 부산물 저장).
  settingsDrilldownRow(card, {
    labelKey: 'settings.rowBirth',
    getValue: () => {
      const label = settingsBirthLabel(getSelfBirth());
      return label ? { text: label } : { text: t('settings.notSet'), unset: true };
    },
    buildEditor: (refresh) => {
      const box = el('div', 'stack--tight stack');
      box.appendChild(el('p', 't-caption t-muted', t('settings.selfBirthHint')));
      const input = el('input', 'input');
      input.type = 'date';
      const cur = getSelfBirth();
      if (cur) input.value = cur;
      box.appendChild(input);
      const note = el('p', 'form-note');
      note.hidden = true;
      const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', () => {
        const birth = input.value;
        if (!birth) { note.hidden = false; note.textContent = t('today.needBirth'); return; }
        getSoloUser(birth, { language: getLanguage(), country: getCountry(), today: todayStr() });
        note.hidden = false; note.textContent = t('settings.selfBirthSaved');
        refresh();
      });
      box.append(saveBtn, note);
      return box;
    },
  });

  // 부르는 이름 — text input + 저장(setSelfName · 폴백 "나").
  settingsDrilldownRow(card, {
    labelKey: 'settings.rowName',
    getValue: () => {
      const nm = getSelfName();
      return nm && nm !== 'skip' ? { text: nm } : { text: t('me'), unset: true };
    },
    buildEditor: (refresh) => {
      const box = el('div', 'stack--tight stack');
      box.appendChild(el('p', 't-caption t-muted', t('settings.selfNameHint')));
      const input = el('input', 'input');
      input.type = 'text';
      input.autocomplete = 'off';
      input.setAttribute('aria-label', t('settings.rowName'));
      input.placeholder = t('me');
      const cur = getSelfName();
      if (cur && cur !== 'skip') input.value = cur;
      box.appendChild(input);
      const note = el('p', 'form-note');
      note.hidden = true;
      const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', () => {
        const v = input.value.trim();
        setSelfName(v && v !== t('me') ? v : null);
        note.hidden = false; note.textContent = t('settings.selfNameSaved');
        refresh();
      });
      box.append(saveBtn, note);
      return box;
    },
  });

  // 성별 — select(선택 즉시 로컬 저장 · 서버/엔진 미전송).
  settingsDrilldownRow(card, {
    labelKey: 'settings.rowGender',
    getValue: () => {
      const g = getSelfGender();
      const map = { male: 'gender.male', female: 'gender.female', other: 'gender.other', skip: 'gender.skip' };
      return g && map[g] ? { text: t(map[g]) } : { text: t('gender.unset'), unset: true };
    },
    buildEditor: (refresh) => {
      const box = el('div', 'stack--tight stack');
      box.appendChild(el('p', 't-caption t-muted', t('settings.genderHint')));
      const field = el('label', 'field');
      field.appendChild(el('span', 'field__label', t('settings.rowGender')));
      const select = el('select', 'input');
      const current = getSelfGender();
      const options = [
        { value: '', labelKey: 'gender.unset' },
        { value: 'male', labelKey: 'gender.male' },
        { value: 'female', labelKey: 'gender.female' },
        { value: 'other', labelKey: 'gender.other' },
        { value: 'skip', labelKey: 'gender.skip' },
      ];
      for (const o of options) {
        const opt = el('option', undefined, t(o.labelKey));
        opt.value = o.value;
        if ((current || '') === o.value) opt.selected = true;
        select.appendChild(opt);
      }
      const note = el('p', 'form-note');
      note.hidden = true;
      select.addEventListener('change', () => {
        setSelfGender(select.value === '' ? null : select.value);
        note.hidden = false; note.textContent = t('settings.genderSaved');
        refresh();
      });
      field.appendChild(select);
      box.append(field, note);
      return box;
    },
  });

  // 태어난 시간 — HourSelect + 저장(setSelfBirthHour · 로컬 전용).
  settingsDrilldownRow(card, {
    labelKey: 'settings.rowHour',
    getValue: () => {
      const h = getSelfBirthHour();
      return typeof h === 'number' ? { text: settingsHourLabel(h) } : { text: t('saju.hourUnknown'), unset: true };
    },
    buildEditor: (refresh) => {
      const box = el('div', 'stack--tight stack');
      box.appendChild(el('p', 't-caption t-muted', t('saju.hourPrompt')));
      const hourCtl = HourSelect({
        label: t('settings.selfHour'),
        unknownLabel: t('saju.hourUnknown'),
        options: buildHourOptions(),
        value: getSelfBirthHour(),
      });
      box.appendChild(hourCtl.el);
      const note = el('p', 'form-note');
      note.hidden = true;
      const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', () => {
        setSelfBirthHour(hourCtl.read());
        note.hidden = false; note.textContent = t('settings.selfBirthSaved');
        refresh();
      });
      box.append(saveBtn, note);
      return box;
    },
  });

  return group;
}

/* ② 앱 그룹 — 언어(드릴다운 select · 변경 시 재부팅) + 매운맛 카드 끄기(토글). */
function settingsAppGroup() {
  const { group, card } = settingsGroup('settings.groupApp');

  settingsDrilldownRow(card, {
    labelKey: 'settings.language',
    getValue: () => ({ text: t(getLanguage() === 'vi' ? 'settings.langVi' : 'settings.langKo') }),
    buildEditor: () => {
      const field = el('label', 'field');
      field.appendChild(el('span', 'field__label', t('settings.language')));
      const select = el('select', 'input');
      const current = getLanguage();
      for (const lang of [
        { value: 'ko', labelKey: 'settings.langKo' },
        { value: 'vi', labelKey: 'settings.langVi' },
      ]) {
        const opt = el('option', undefined, t(lang.labelKey));
        opt.value = lang.value;
        if (lang.value === current) opt.selected = true;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        if (select.value === getLanguage()) return;
        setLanguage(select.value);
        if (typeof location !== 'undefined' && typeof location.reload === 'function') {
          location.hash = '#/settings';
          location.reload();
        }
      });
      field.appendChild(select);
      return field;
    },
  });

  settingsToggleRow(card, {
    labelKey: 'settings.spicyOptOut',
    hintKey: 'settings.spicyOptOutHint',
    checked: isSpicyOptedOut(),
    onChange: (v) => setSpicyOptOut(v),
  });

  return group;
}

/* ③ 데이터 그룹 — 내보내기(로컬 JSON · 서버 미전송) + 모든 데이터 삭제(2단계 확인). */
function settingsDataGroup() {
  const { group, card } = settingsGroup('settings.groupData');

  // 내보내기 — 탭 즉시 다운로드 + 결과 문구(값 슬롯 재사용).
  const exportRow = el('button', 'settings-row settings-row--tap tap');
  exportRow.type = 'button';
  exportRow.appendChild(el('span', 'settings-row__label t-body', t('settings.exportData')));
  const exportNote = el('span', 'settings-row__value t-body settings-row__value--unset', '');
  exportRow.appendChild(exportNote);
  const exportChev = el('span', 'settings-row__chevron', '›');
  exportChev.setAttribute('aria-hidden', 'true');
  exportRow.appendChild(exportChev);
  exportRow.addEventListener('click', () => {
    const ok = exportLocalData();
    exportNote.textContent = ok ? t('settings.exportDone') : t('settings.exportFailed');
  });
  card.appendChild(exportRow);

  // 모든 데이터 삭제 — danger 행 → 인라인 2단계 확인(deletePerson 전파 + clearAllLocal).
  const delRow = el('button', 'settings-row settings-row--tap settings-row--danger tap');
  delRow.type = 'button';
  delRow.setAttribute('aria-expanded', 'false');
  delRow.appendChild(el('span', 'settings-row__label t-body', t('settings.deleteData')));
  const delChev = el('span', 'settings-row__chevron', '›');
  delChev.setAttribute('aria-hidden', 'true');
  delRow.appendChild(delChev);

  const confirmBox = el('div', 'settings-editor');
  confirmBox.hidden = true;
  const inner = el('div', 'stack--tight stack');
  inner.appendChild(el('p', 'form-note', t('settings.deleteConfirm')));
  const confirmBtn = el('button', 'btn btn--primary btn--block tap', t('settings.deleteConfirmYes'));
  confirmBtn.type = 'button';
  const cancelBtn = el('button', 'btn btn--ghost tap', t('common.cancel'));
  cancelBtn.type = 'button';
  inner.append(confirmBtn, cancelBtn);
  confirmBox.appendChild(inner);

  delRow.addEventListener('click', () => {
    const open = confirmBox.hidden;
    confirmBox.hidden = !open;
    delRow.setAttribute('aria-expanded', String(open));
  });
  cancelBtn.addEventListener('click', () => {
    confirmBox.hidden = true;
    delRow.setAttribute('aria-expanded', 'false');
  });
  confirmBtn.addEventListener('click', () => {
    for (const p of listPeople()) {
      if (p && p.id) deletePerson(p.id);
    }
    clearAllLocal();
    location.hash = '#/';
  });
  card.append(delRow, confirmBox);

  return group;
}

/* ④ 정보 그룹 — 이용약관 · 개인정보 처리방침(라우트 링크 행). */
function settingsInfoLinksGroup() {
  const { group, card } = settingsGroup('settings.groupInfo');
  settingsLinkRow(card, { labelKey: 'settings.terms', href: '#/legal/terms' });
  settingsLinkRow(card, { labelKey: 'settings.privacy', href: '#/legal/privacy' });
  return group;
}

/** (C) 버전 푸터 — "yeona {ENGINE_VERSION}" 중앙 캡션. engine/version.js 재사용(신규 엔진 0). */
function settingsVersionFooter() {
  return el('p', 't-caption t-faint settings-version', t('settings.version', { version: ENGINE_VERSION }));
}

/** 로컬 'lumi:*' 키 전체 삭제(throw 0). 데이터 삭제 확정 시 호출. */
function clearAllLocal() {
  // 로컬 PII 메모리 폴백(생일·생시·이름·성별)도 함께 초기화 — localStorage 차단 환경에서
  // 삭제 후 세션 잔존 0(민감속성 성별 포함). resetAnonId 와 유사한 메모리 정리.
  clearSelfMemory();
  // 구매 이력(claimToken·제3자 생일 포함)도 초기화 — in-memory 폴백까지(사생활 모드 잔존 0).
  // ★ store 부재(차단) 시 아래 early return 전에 호출해야 _memory 가 확실히 정리된다.
  clearReports();
  let store = null;
  try {
    store = typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    store = null;
  }
  if (!store) return;
  try {
    const keys = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.indexOf('lumi:') === 0) keys.push(k);
    }
    for (const k of keys) store.removeItem(k);
  } catch {
    /* 삭제 실패는 무음(부분 삭제라도 진행) */
  }
}

// (W6-1) 구 연령 동의 게이트 renderAgeGate 는 온보딩(renderOnboardingProfile)의 생년 기반
//   13+ 차단으로 대체돼 제거됨. ageGate.* i18n 키는 잔존(무해·향후 재사용 여지).

/* ── W6-1 첫 실행 온보딩: 스플래시 → 내 정보 → 홈 ──────────────────── */

/**
 * 생년월일('YYYY-MM-DD')에서 기준일('YYYY-MM-DD', 기본=오늘) 만 나이 계산(연령 게이트 통합용).
 * 로케일 무관 순수 산술. asOf 주입으로 단위 테스트에서 경계값 결정론 검증 가능(export).
 * @param {string} birth 'YYYY-MM-DD'
 * @param {string} [asOf] 기준일 'YYYY-MM-DD'(미지정=todayStr())
 * @returns {number} 만 나이(음수 방어 없음 — 호출부가 미래 차단 후 호출)
 */
export function ageFromBirth(birth, asOf) {
  const [by, bm, bd] = String(birth).split('-').map(Number);
  const [ty, tm, td] = String(asOf || todayStr()).split('-').map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

/**
 * yeona 워드마크 엘리먼트(P1 브랜드 코어). 소문자 "yeona", 'o' 자리에 보름달 disc(primary).
 * 색·크기는 CSS 토큰(.yeona-logo). 스크린리더에는 app.name 로 읽히게 role=img+aria-label.
 * @param {string} [extraClass] 추가 클래스(크기/문맥 modifier)
 * @returns {HTMLElement}
 */
function yeonaWordmark(extraClass) {
  const logo = el('span', 'yeona-logo' + (extraClass ? ' ' + extraClass : ''));
  logo.setAttribute('role', 'img');
  logo.setAttribute('aria-label', t('app.name'));
  // 'ye' + 보름달('o') + 'na'. 텍스트 노드는 aria-label 이 이름을 대체하므로 시각 전용.
  logo.appendChild(document.createTextNode('ye'));
  logo.appendChild(el('span', 'yeona-logo__moon'));
  logo.appendChild(document.createTextNode('na'));
  return logo;
}

/**
 * 콜드 스타트 빈 상태용 부드러운 달·구름 일러스트(P3). 인라인 SVG라 CSS 토큰(var)을 그대로
 * 상속 — 인라인 hex 0. 장식이므로 aria-hidden(의미는 옆의 텍스트가 전달). 2D 플랫·둥근 마감(design §3).
 * @returns {HTMLElement}
 */
function emptyIllustration() {
  const wrap = el('div', 'empty-state__illus');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML =
    '<svg viewBox="0 0 120 96" xmlns="http://www.w3.org/2000/svg">' +
    // 초승달(primary 저채도) — 원반에서 배경색 원반을 빼 크레센트.
    '<circle cx="50" cy="38" r="22" fill="var(--color-primary)" fill-opacity="0.5"/>' +
    '<circle cx="60" cy="32" r="19" fill="var(--color-bg)"/>' +
    // 작은 별.
    '<path d="M84 20c1.6 6 3.4 7.8 9.4 9.4-6 1.6-7.8 3.4-9.4 9.4-1.6-6-3.4-7.8-9.4-9.4 6-1.6 7.8-3.4 9.4-9.4z" fill="var(--color-text-faint)"/>' +
    // 부드러운 구름(border 톤 · 겹친 원 + 둥근 바닥).
    '<g fill="var(--color-border)">' +
    '<circle cx="44" cy="72" r="13"/><circle cx="62" cy="67" r="17"/><circle cx="79" cy="73" r="12"/>' +
    '<rect x="42" y="72" width="40" height="15" rx="7.5"/>' +
    '</g>' +
    '</svg>';
  return wrap;
}

/**
 * 스플래시 — 로고+태그라인 1.2초(prefers-reduced-motion 시 즉시 전환). 로고는 yeona 워드마크
 * (에셋 교체 가능하게 .onboarding-splash__logo 로 분리). Promise 로 다음 단계와 순차 연결.
 * @param {HTMLElement} root #app
 * @returns {Promise<void>}
 */
function showSplash(root) {
  return new Promise((resolve) => {
    const wrap = el('section', 'onboarding-splash stack');
    // 배경 장식 별 3개(마름모 · 컴프 4a :39-41). 색=band/token 토큰(gold/mauve/green), 인라인 hex 0.
    // 장식이므로 aria-hidden. 절대 위치는 CSS(--star-* modifier)로.
    for (let i = 1; i <= 3; i += 1) {
      const star = el('span', 'onboarding-splash__star onboarding-splash__star--' + i);
      star.setAttribute('aria-hidden', 'true');
      wrap.appendChild(star);
    }
    // Phase 1: 달 마스코트(96px)가 워드마크 위에서 브랜드 모티프를 이룬다(4a 스플래시). 장식(aria-hidden).
    wrap.appendChild(Mascot({ kind: 'moon', size: 96 }));
    // P1 브랜드 코어: 텍스트 대신 yeona 워드마크(소문자·'o'=보름달·토큰색). 앱명은 aria 로 읽힘.
    wrap.appendChild(yeonaWordmark('yeona-logo--xl onboarding-splash__logo'));
    wrap.appendChild(el('p', 'onboarding-splash__tagline t-body t-muted', t('app.splashTagline')));
    root.replaceChildren(wrap);
    let reduce = false;
    try {
      reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      reduce = false;
    }
    if (reduce) {
      resolve();
      return;
    }
    setTimeout(resolve, 1200);
  });
}

/**
 * 내 정보(1화면·필수 최소) — 생년월일(필수)·이름(기본 "나")·성별(선택)·태어난 시(선택).
 * 연령 게이트 통합: 생년 기반 만 나이 < minAge → 차단 안내(별도 동의 화면 없음). 완료 시
 * 로컬 저장(생일 부산물·생시·이름·성별 전부 로컬 전용·서버 0) + confirmAge() 후 onDone(홈).
 * ★ 불변 #5: 이 폼은 첫 실행 온보딩 전용 — 홈에는 폼을 두지 않는다(계약 #5).
 * @param {HTMLElement} root #app
 * @param {number} minAge 이 country 최소연령
 * @param {() => void} onDone 완료 콜백(라우팅 활성화·홈 mount)
 */
function renderOnboardingProfile(root, minAge, onDone) {
  // P8: 1화면 완결·생년월일이 주인공(hero). fade-in 은 reduced-motion 가드(CSS).
  const wrap = el('section', 'onboarding-profile fade-in stack--loose stack');
  // 컴프 4b: 타이틀 단독(인라인 서브카피 없음) → 생년월일 hero 로 바로 이어짐.
  wrap.appendChild(screenHeader(t('onboarding.title')));

  // 생년월일(필수·hero). 이름·성별·생시는 아래 그룹 카드 행으로(컴프 4b · 표시 재배치).
  const input = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    showNickname: false, // 이름은 그룹 카드 행으로 이동(아래)
    max: todayStr(), // 미래 생일 차단(P0-2)
    showHour: false,
  });
  wrap.appendChild(input.el);

  // 그룹 카드 3행(이름·성별·생시) — 각 행 값 노출 + › 탭 시 편집 컨트롤(기존 재사용·강요 0·불변 #5).
  const rows = el('div', 'profile-rows card');

  /** 노출 행 헬퍼: 라벨 + 현재 값 + › · 탭 시 controlEl 편집(접힘). readValue()=값 텍스트 리졸버. */
  function profileRow(labelText, controlEl, readValue) {
    const row = el('details', 'profile-row');
    const summary = el('summary', 'profile-row__summary tap');
    const lab = el('span', 'profile-row__label', labelText);
    const val = el('span', 'profile-row__value t-muted', readValue());
    const chev = el('span', 'profile-row__chevron', '›'); // ›
    chev.setAttribute('aria-hidden', 'true');
    summary.append(lab, val, chev);
    const body = el('div', 'profile-row__body');
    body.appendChild(controlEl);
    row.append(summary, body);
    // 값 라이브 갱신(input·change 모두 — 버블링 대상 컨트롤 포함).
    const update = () => { val.textContent = readValue(); };
    controlEl.addEventListener('input', update);
    controlEl.addEventListener('change', update);
    return row;
  }

  // ① 부르는 이름(기본 "나"·수정 가능) — 저장 로직 동일(바꿨을 때만 setSelfName).
  const nameInput = el('input', 'input');
  nameInput.type = 'text';
  nameInput.autocomplete = 'off';
  nameInput.value = t('me');
  nameInput.setAttribute('aria-label', t('onboarding.nameRow'));
  nameInput.setAttribute('placeholder', t('onboarding.nameHint'));
  rows.appendChild(profileRow(
    t('onboarding.nameRow'),
    nameInput,
    () => (nameInput.value.trim() || t('me')),
  ));

  // ② 성별(선택) — settings 와 동일 옵션(gender.*). 미선택 기본 "선택 안 함". 로컬 전용(setSelfGender).
  const gsel = el('select', 'input');
  gsel.setAttribute('aria-label', t('onboarding.genderRow'));
  const genderLabelOf = {};
  for (const o of [
    { value: '', labelKey: 'gender.unset' },
    { value: 'male', labelKey: 'gender.male' },
    { value: 'female', labelKey: 'gender.female' },
    { value: 'other', labelKey: 'gender.other' },
  ]) {
    const opt = el('option', undefined, t(o.labelKey));
    opt.value = o.value;
    gsel.appendChild(opt);
    genderLabelOf[o.value] = t(o.labelKey);
  }
  rows.appendChild(profileRow(
    t('onboarding.genderRow'),
    gsel,
    () => genderLabelOf[gsel.value] || t('gender.unset'),
  ));

  // ③ 태어난 시(선택 · 4주 사주) — 기존 HourSelect 재사용. 기본 표시 "몰라요".
  const hourCtl = HourSelect({
    label: t('birth.hourLabel'),
    unknownLabel: t('saju.hourUnknown'),
    options: buildHourOptions(),
  });
  const hourOpts = buildHourOptions();
  const hourValueText = () => {
    const v = hourCtl.read();
    if (v === null) return t('onboarding.hourUnknownValue');
    if (v === 'unknown') return t('saju.hourUnknown');
    const o = hourOpts.find((x) => x.value === v);
    return o ? o.label : t('onboarding.hourUnknownValue');
  };
  rows.appendChild(profileRow(
    t('onboarding.hourRow'),
    hourCtl.el,
    hourValueText,
  ));
  // 성별 용도 안내(접힘 밖 캡션 — 기존 문구 보존).
  rows.appendChild(el('p', 'profile-rows__hint t-caption t-faint', t('onboarding.genderHint')));

  wrap.appendChild(rows);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  const cta = el('button', 'btn btn--primary btn--block tap', t('onboarding.cta'));
  cta.type = 'button';
  wrap.appendChild(cta);

  // 신뢰 카피("기기에만 저장") + 개인정보처리방침 링크(하단).
  wrap.appendChild(el('p', 't-caption t-faint', t('onboarding.trust')));
  const privacy = el('a', 't-caption t-muted', t('settings.privacy'));
  privacy.href = '#/legal/privacy';
  wrap.appendChild(privacy);

  cta.addEventListener('click', () => {
    const { birth } = input.read();
    const nickname = nameInput.value;
    if (!birth) {
      note.hidden = false;
      note.textContent = t('onboarding.birthRequired');
      return;
    }
    if (!input.isValid()) {
      note.hidden = false;
      note.textContent = t('birth.invalid');
      return;
    }
    // 연령 게이트 통합: 만 나이 < minAge → 차단(홈 진입 금지). VN 16세는 config seam(이번 스코프 KR).
    if (ageFromBirth(birth) < minAge) {
      note.hidden = false;
      note.textContent = t('onboarding.tooYoung', { age: minAge });
      return;
    }
    note.hidden = true;
    // 로컬 저장(서버 0): 생일(getSoloUser 부산물)·생시·이름·성별. 전부 로컬 전용(불변 #3 PII).
    getSoloUser(birth, { language: getLanguage(), country: getCountry(), today: todayStr() });
    const hourState = hourCtl.read(); // 접힌 선택의 생시(모름/시진/미선택 3상태)
    if (hourState !== null) setSelfBirthHour(hourState);
    // 이름: 기본값 "나"거나 비면 미저장(getSelfName()||"나" 폴백 유지) — 바꿨을 때만 저장.
    const nm = (nickname || '').trim();
    if (nm && nm !== t('me')) setSelfName(nm);
    if (gsel.value) setSelfGender(gsel.value);
    confirmAge(); // 연령 게이트 통합 완료 표식(재방문 시 온보딩 재노출 방지 · 회귀 0)
    // P8 완료: Finch식 환영 마이크로 카피 1줄(부드러운 페이드) → 홈. reduced-motion 시 즉시.
    showWelcome(root, onDone);
  });

  root.replaceChildren(wrap);
}

/**
 * P8 온보딩 완료 환영 — 부드러운 달·구름 일러스트 + 환영 한 줄(Finch 톤) 후 홈으로.
 * prefers-reduced-motion 시 지연 없이 즉시 onDone(진행감은 유지·강제 대기 0).
 * @param {HTMLElement} root #app
 * @param {() => void} onDone 완료 콜백(홈 mount)
 */
function showWelcome(root, onDone) {
  const wrap = el('section', 'onboarding-splash fade-in stack');
  wrap.appendChild(emptyIllustration());
  wrap.appendChild(el('p', 'onboarding-splash__tagline t-h2', t('onboarding.welcome')));
  root.replaceChildren(wrap);
  let reduce = false;
  try {
    reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    reduce = false;
  }
  if (reduce) {
    onDone();
    return;
  }
  setTimeout(onDone, 1300);
}

/**
 * 첫 실행 온보딩 실행(스플래시 → 내 정보). minAge 는 locale config(하드코딩 금지 · 실패 폴백).
 * @param {HTMLElement} root #app
 * @returns {Promise<void>} 내 정보 저장 완료 시 resolve
 */
async function runOnboarding(root) {
  const minAge = await getMinAge(getCountry());
  await showSplash(root);
  await new Promise((resolve) => renderOnboardingProfile(root, minAge, resolve));
}

/** 미정의 라우트. */
function renderNotFound() {
  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t('error.notFound')));
  // W7-3: 미상 라우트(직접 URL 편집·오래된 링크) → 막다른 길 방지. 홈 링크 1개(다음 행동).
  const home = el('a', 'btn btn--ghost btn--block tap', t('common.goHome'));
  home.setAttribute('href', '#/');
  wrap.appendChild(home);
  return wrap;
}

/* ── 개인정보처리방침(T4) ─────────────────────────────────────────
 * 스코프: 개인정보처리방침만. 화면 크롬은 t('legal.*') 키, 본문은 content legal 팩 경유
 * (하드코딩 0). renderHistory 처럼 동기 골격 + 비동기 슬롯 채움. 팩 부재 시 graceful 안내.
 */
function renderPrivacyPolicy() {
  const wrap = el('section', 'stack--loose stack');

  const back = el('a', 't-caption t-muted', t('common.back'));
  back.href = '#/settings';
  wrap.appendChild(back);

  wrap.appendChild(screenHeader(t('legal.privacyTitle')));

  // 본문 슬롯(비동기 채움).
  const slot = el('div', 'stack');
  slot.appendChild(el('p', 't-caption t-faint', t('common.loading')));
  wrap.appendChild(slot);

  renderPrivacyBody(slot);
  return wrap;
}

/**
 * 개인정보처리방침 본문 비동기 채움: loadLegalPack → intro/최종수정/검토고지/섹션 렌더.
 * 팩 부재(404·빈)면 graceful 안내 1줄. 본문 문자열은 전부 팩에서(하드코딩 0),
 * 라벨(최종수정 등)만 t() 키.
 * @param {HTMLElement} slot 채울 슬롯
 */
async function renderPrivacyBody(slot) {
  const language = getLanguage();
  const pack = await loadLegalPack(language);
  const privacy = pack && pack.privacy && typeof pack.privacy === 'object' ? pack.privacy : null;

  if (!privacy) {
    slot.replaceChildren(el('p', 't-body-relaxed t-muted', t('legal.unavailable')));
    return;
  }

  const nodes = [];

  if (privacy.updatedAt) {
    nodes.push(el('p', 't-caption t-muted', `${t('legal.updatedAt')} ${privacy.updatedAt}`));
  }
  if (privacy.reviewNotice) {
    nodes.push(el('p', 't-caption t-faint', privacy.reviewNotice));
  }
  if (privacy.intro) {
    nodes.push(el('p', 't-body-relaxed', privacy.intro));
  }

  for (const s of Array.isArray(privacy.sections) ? privacy.sections : []) {
    if (!s || typeof s !== 'object') continue;
    const sec = el('section', 'stack--tight stack');
    if (s.heading) sec.appendChild(el('h2', 't-h2', s.heading));
    if (s.body) sec.appendChild(el('p', 't-body-relaxed', s.body));
    nodes.push(sec);
  }

  slot.replaceChildren(...nodes);
}

/**
 * 이용약관(V6-3) — renderPrivacyPolicy 패턴 재사용. 뒤로가기 + 제목 + 비동기 본문.
 * 본문 = legal.json terms(집필 시) 또는 LEGAL-REVIEW 플레이스홀더(부정확 단정 금지 · B7 게이트).
 * @returns {HTMLElement}
 */
function renderTerms() {
  const wrap = el('section', 'stack--loose stack');

  const back = el('a', 't-caption t-muted', t('common.back'));
  back.href = '#/settings';
  wrap.appendChild(back);

  wrap.appendChild(screenHeader(t('legal.termsTitle')));

  const slot = el('div', 'stack');
  slot.appendChild(el('p', 't-caption t-faint', t('common.loading')));
  wrap.appendChild(slot);

  renderTermsBody(slot);
  return wrap;
}

/**
 * 이용약관 본문 비동기 채움(renderPrivacyBody 패턴): loadLegalPack → terms(intro/검토고지/섹션).
 * ★ B7 게이트: terms 는 법률 검토 전 초안 — 콘텐츠 팩의 reviewNotice(LEGAL-REVIEW)를 상단에
 *   노출해 부정확 단정을 방지한다. 팩 부재면 graceful 안내 1줄(하드코딩 0 · 라벨만 t()).
 * @param {HTMLElement} slot 채울 슬롯
 */
async function renderTermsBody(slot) {
  const language = getLanguage();
  const pack = await loadLegalPack(language);
  const terms = pack && pack.terms && typeof pack.terms === 'object' ? pack.terms : null;

  if (!terms) {
    slot.replaceChildren(el('p', 't-body-relaxed t-muted', t('legal.unavailable')));
    return;
  }

  const nodes = [];
  if (terms.updatedAt) {
    nodes.push(el('p', 't-caption t-muted', `${t('legal.updatedAt')} ${terms.updatedAt}`));
  }
  if (terms.reviewNotice) {
    nodes.push(el('p', 't-caption t-faint', terms.reviewNotice));
  }
  if (terms.intro) {
    nodes.push(el('p', 't-body-relaxed', terms.intro));
  }
  for (const s of Array.isArray(terms.sections) ? terms.sections : []) {
    if (!s || typeof s !== 'object') continue;
    const sec = el('section', 'stack--tight stack');
    if (s.heading) sec.appendChild(el('h2', 't-h2', s.heading));
    if (s.body) sec.appendChild(el('p', 't-body-relaxed', s.body));
    nodes.push(sec);
  }
  slot.replaceChildren(...nodes);
}

/* ── 지난 모임(T4) ──────────────────────────────────────────────── */

/** 홈 지난 모임 목록 행(탭 → 상세). 표시는 닉네임·날짜뿐(당사자 노출 0). */
function historyRow(h) {
  const card = el('button', 'card person-card tap');
  card.type = 'button';
  const names = Array.isArray(h.memberNicknames) ? h.memberNicknames.join(', ') : '';
  card.appendChild(el('div', 'person-card__name t-label', names || t('party.rosterTitle')));
  card.appendChild(el('div', 'person-card__relation t-caption t-muted', h.date || ''));
  card.addEventListener('click', () => {
    location.hash = `#/history/${encodeURIComponent(h.roomId)}`;
  });
  return card;
}

/**
 * 지난 모임 상세 — 저장된 스냅샷 렌더(서버 호출 0, 방은 TTL 소멸).
 * "오늘 다시 보면"(익일 훅)은 저장된 사람으로 재계산 가능한 페어만 비동기로 채운다.
 */
function renderHistory(roomId) {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(screenHeader(t('history.detailTitle')));

  const snap = getHistory(roomId ? decodeURIComponent(roomId) : '');
  if (!snap) {
    // W7-3: 직접 진입·리로드·TTL 소멸로 스냅샷 부재 → 막다른 길 방지. 홈 링크 1개(다음 행동).
    wrap.appendChild(el('p', 't-body-relaxed t-muted', t('home.emptyRecent')));
    const home = el('a', 'btn btn--ghost btn--block tap', t('common.goHome'));
    home.setAttribute('href', '#/');
    wrap.appendChild(home);
    return wrap;
  }
  trackHistoryView(); // T6: 지난 모임 상세(유효 스냅샷) 조회 1회

  wrap.appendChild(el('p', 't-caption t-muted', snap.date || ''));

  const membersSec = el('section', 'stack--tight stack');
  membersSec.appendChild(el('h2', 't-h2', t('history.membersLabel')));
  membersSec.appendChild(
    el('p', 't-body', (Array.isArray(snap.memberNicknames) ? snap.memberNicknames : []).join(', '))
  );
  wrap.appendChild(membersSec);

  const pairsSec = el('section', 'stack--tight stack');
  pairsSec.appendChild(el('h2', 't-h2', t('history.topPairsLabel')));
  const pairsList = el('div', 'stack');
  for (const p of Array.isArray(snap.topPairs) ? snap.topPairs : []) {
    const row = el('article', 'card person-card');
    row.appendChild(el('div', 'person-card__name t-label', `${p.a} · ${p.b}`));
    row.appendChild(
      el(
        'div',
        'person-card__relation t-caption t-muted',
        `${t('history.snapshotOnly')} ${p.score} · ${t('band.' + p.band)}`
      )
    );
    pairsList.appendChild(row);
  }
  pairsSec.appendChild(pairsList);
  wrap.appendChild(pairsSec);

  // 익일 훅: "오늘 다시 보면?" — 비동기 슬롯(저장된 사람 페어만 재계산).
  const replaySec = el('section', 'stack--tight stack');
  replaySec.appendChild(el('h2', 't-h2', t('history.replayCta')));
  const replaySlot = el('div', 'stack');
  replaySlot.appendChild(el('p', 't-caption t-faint', t('common.loading')));
  replaySec.appendChild(replaySlot);
  wrap.appendChild(replaySec);
  renderHistoryReplay(snap, replaySlot);

  return wrap;
}

/**
 * "오늘 다시 보면" 채움: 스냅샷 topPair 중 **양쪽 모두 저장된 사람(닉네임 매칭·생일 보유)** 인
 * 페어만 generatePairwise(ctx=오늘) 로 오늘 점수 재계산 → 그날 점수와 비교해 delta 라인 표시.
 * 결정론(memo key=date). 한쪽이라도 저장 안 됨 → 재계산 불가(생일 없음 · 의도), 안내만.
 * @param {object} snap 스냅샷
 * @param {HTMLElement} slot 채울 슬롯
 */
async function renderHistoryReplay(snap, slot) {
  const date = todayStr();
  const language = getLanguage();
  const byNick = new Map();
  for (const p of listPeople()) {
    if (p && p.birth && p.nickname) byNick.set(p.nickname, p);
  }
  const recomputable = (Array.isArray(snap.topPairs) ? snap.topPairs : []).filter(
    (p) => byNick.has(p.a) && byNick.has(p.b)
  );
  if (recomputable.length === 0) {
    slot.replaceChildren(el('p', 't-caption t-faint', t('history.replayEmpty')));
    return;
  }

  const deltaPack = await loadDeltaPack(language);
  const enginePack = { chemistry: [] };
  const rows = [];
  for (const p of recomputable) {
    const pa = personFromRaw(byNick.get(p.a));
    const pb = personFromRaw(byNick.get(p.b));
    const key = `history-delta:${snap.roomId}:${date}:${pa.id}:${pb.id}`;
    const res = memo(key, () => {
      const pw = generatePairwise(pa, pb, date, enginePack);
      const cell = deltaCell(p.score, pw.score, pw.band);
      const seed = hashSeed(`${pa.id}-${pb.id}:${date}`);
      return { score: pw.score, band: pw.band, line: pickDeltaLine(deltaPack, cell, seed) };
    });
    const row = el('article', 'card person-card');
    row.appendChild(el('div', 'person-card__name t-label', `${p.a} · ${p.b}`));
    row.appendChild(
      el(
        'div',
        'person-card__relation t-caption t-muted',
        `${t('history.todayLabel')} ${res.score} · ${t('band.' + res.band)}`
      )
    );
    if (res.line) row.appendChild(el('p', 't-body', res.line));
    rows.push(row);
  }
  slot.replaceChildren(...rows);
}

/* ── 하단 탭바(W1-1) — 상시 크롬(전 화면 탈출구) ──────────────────
 * 홈·사람·설정 3탭. 라벨은 t() 키(nav.*)만(하드코딩 0). 각 탭은 <a href="#/…"> —
 * 클릭 = 해시 변경 → hashchange → mount → updateTabBar 로 활성 표시(별도 핸들러 불필요).
 * 접근성: nav[aria-label], 활성 탭 aria-current="page", 터치 타깃 ≥48pt(base.css .tabbar__item).
 * 연령 게이트 통과(proceed) 후 1회 마운트 → 게이트 화면엔 미노출. */
const TABS = [
  { key: 'home', route: '#/', labelKey: 'nav.home', match: (p) => p === '/' || p === '' },
  { key: 'people', route: '#/people', labelKey: 'nav.people', match: (p) => p === '/people' || p.startsWith('/people/') },
  { key: 'settings', route: '#/settings', labelKey: 'nav.settings', match: (p) => p === '/settings' || p.startsWith('/settings/') },
];

let _tabbarEl = null;
function mountTabBar() {
  if (_tabbarEl || typeof document === 'undefined' || !document.body) return;
  const nav = el('nav', 'tabbar');
  nav.setAttribute('aria-label', t('nav.label'));
  for (const tab of TABS) {
    const a = document.createElement('a');
    a.className = 'tabbar__item tap';
    a.href = tab.route;
    a.dataset.tab = tab.key;
    // 라인아트 SVG 아이콘(컴프 4c/4e). 장식(라벨이 접근성 이름) → navIcon 내부 aria-hidden.
    const icon = el('span', 'tabbar__icon');
    icon.setAttribute('aria-hidden', 'true');
    icon.appendChild(navIcon(tab.key));
    a.appendChild(icon);
    a.appendChild(el('span', 'tabbar__label', t(tab.labelKey)));
    nav.appendChild(a);
  }
  document.body.appendChild(nav);
  document.body.classList.add('has-tabbar');
  _tabbarEl = nav;
  updateTabBar();
}

/** 현재 해시로 활성 탭 표시(aria-current + is-active). path 만 매칭(쿼리 무시). */
function updateTabBar() {
  if (!_tabbarEl) return;
  const path = ((location.hash || '#/').replace(/^#/, '') || '/').split('?')[0];
  for (const child of _tabbarEl.children) {
    const tab = TABS.find((x) => x.key === child.dataset.tab);
    const active = !!(tab && tab.match(path));
    if (active) child.setAttribute('aria-current', 'page');
    else child.removeAttribute('aria-current');
    child.classList.toggle('is-active', active);
  }
}

/* ── 라우터 ─────────────────────────────────────────────────────── */

/** 상황 쿼리스트링(?s=)로 복원 가능한 유효 상황 값(불변 #4 진입 축). */
const VALID_SITUATIONS = new Set(['bored', 'bond', 'party', 'date', 'work']);

/** 상황 → #/today 도메인 강조(SITUATIONS 정의 재사용). today 라우트 항목만 emphasis 보유. */
function situationEmphasis(situation) {
  const entry = SITUATIONS.find((s) => s.situation === situation && s.route === '#/today');
  return entry && Array.isArray(entry.emphasis) ? entry.emphasis : null;
}

/** hash → {render}. /party/:id 파라미터 분해. */
/**
 * 해시 쿼리 문자열 → { p, s } (curious 타깃 프리셀렉트 · W1-5 상황 복원).
 * URLSearchParams 실패는 안전 폴백. s 는 유효 상황 값만(그 외 null).
 * @param {string} queryStr 'p=xxx&s=work' 형태(선행 '?' 제거된 상태)
 * @returns {{p:string|null, s:string|null}}
 */
function parseQuery(queryStr) {
  try {
    const params = new URLSearchParams(queryStr || '');
    const s = params.get('s');
    return { p: params.get('p') || null, s: VALID_SITUATIONS.has(s) ? s : null };
  } catch {
    return { p: null, s: null };
  }
}

function resolve(hash) {
  const full = (hash || '#/').replace(/^#/, '') || '/';
  // 쿼리 분리(#/curious?p=<id>) — 다른 라우트는 '?' 없어 회귀 0. path 만 세그먼트 분해.
  const qIdx = full.indexOf('?');
  const path = qIdx >= 0 ? full.slice(0, qIdx) : full;
  const queryStr = qIdx >= 0 ? full.slice(qIdx + 1) : '';
  const seg = path.split('/').filter(Boolean); // ['party','abc'] 등

  const q = parseQuery(queryStr);
  if (seg.length === 0) return () => renderHome();
  switch (seg[0]) {
    case 'today':
      // W1-5: ?s=<situation> 있으면 상황 복원(리로드·공유). 없으면 홈에서 설정한 모듈 var 유지.
      return () => {
        if (q.s) {
          _situation = q.s;
          _todayEmphasis = situationEmphasis(q.s);
        }
        return renderToday();
      };
    case 'couple':
      // W1-5: ?s=<situation> 있으면 상황 복원(친목/소개팅 렌즈). couple 은 emphasis 미사용.
      return () => {
        if (q.s) _situation = q.s;
        return renderCouple(q); // W4-1: ?p=<저장 id> → 상대(B) 프리셀렉트
      };
    case 'curious':
      // 💭 P7 일방향 관계 카드. 홈 상황 그리드 미노출(서브 진입으로만) · ?p=<id> 타깃 프리셀렉트.
      return () => renderCurious(q);
    case 'party':
      return () => renderParty(seg[1]); // :id (옵션)
    case 'share':
      return () => renderShare();
    case 'people':
      // W4-1: #/people/:id → 사람 상세 대시보드. seg[1] 없으면 목록.
      return seg[1] ? () => renderPersonDetail(seg[1]) : () => renderPeople();
    case 'history':
      return () => renderHistory(seg[1]); // 지난 모임 상세(:roomId)
    case 'settings':
      return () => renderSettings();
    case 'legal':
      // 스코프: 개인정보처리방침(privacy) · 이용약관(terms). 그 외 legal 경로는 미정의.
      if (seg[1] === 'privacy') return () => renderPrivacyPolicy();
      if (seg[1] === 'terms') return () => renderTerms();
      return () => renderNotFound();
    default:
      return () => renderNotFound();
  }
}

function mount() {
  const root = document.getElementById('app');
  if (!root) return;
  runCleanup(); // 직전 화면 정리(폴링 stop 등 — 누수 0)
  flushDropOff(); // 직전 핵심 화면을 완료 없이 이탈했으면 drop_off 발화
  const render = resolve(location.hash);
  root.replaceChildren(render());
  updateTabBar(); // W1-1: 현재 화면으로 활성 탭 갱신
}

/* ── 부팅 ───────────────────────────────────────────────────────── */

/**
 * W8-1 뷰포트 가드 안내: "모바일에 최적화된 서비스예요" 1줄.
 * DOM 은 항상 존재하되 표시 여부는 CSS 미디어쿼리(넓은 뷰포트에서만 display:block).
 * → 모바일에선 미노출(회귀 0). 문자열 t()(하드코딩 0) · tokens 클래스만.
 */
function mountViewportNotice() {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.querySelector('.viewport-notice')) return; // 1회만
  const note = el('p', 'viewport-notice t-caption', t('viewport.notice'));
  note.setAttribute('role', 'note');
  document.body.appendChild(note);
}

export async function boot() {
  await initI18n(); // navigator.language 자동 감지
  await loadFlags(getCountry()); // O1: country 기능 플래그 1회 로드·캐시(실패=안전 기본값)
  document.documentElement.lang = getLanguage();
  mountViewportNotice(); // W8-1: 넓은 뷰포트 안내(모바일 미노출)
  const savedCount = listPeople().length;
  setSavedCountProperty(savedCount); // T6: 북극성 KPI 사용자 속성(이벤트보다 먼저)
  trackSessionStart({ language: getLanguage() }); // §8: 부팅 시 1회만
  trackReturnIfDue(savedCount, todayStr()); // T6: 저장 보유자 익일+ 재방문
  initPwa(); // T7: SW 등록 + 방문 카운트 + 조건부 설치 배너(3회+·14일 스누즈)

  // ★ 라우팅 활성화는 온보딩/게이트 통과 후에만. hashchange 리스너를 앞에서 걸면
  //   해시 변경(딥링크·URL 편집)이 mount 를 호출해 온보딩을 우회한다 → 통과 후 등록.
  const proceed = () => {
    window.addEventListener('hashchange', mount);
    mountTabBar(); // W1-1: 온보딩 통과 후 상시 탭바 1회 마운트(온보딩 화면엔 미노출)
    mount();
  };

  // W6-1 게스트 딥링크 면제(원칙 4): #/party/:id 착지는 온보딩 강제 없이 join 리다이렉트
  //   (무설치 합류 = 러버블 코어 보호). 게스트 온보딩 강제 금지.
  const hash0 = (location.hash || '').replace(/^#/, '');
  const seg0 = hash0.split('?')[0].split('/').filter(Boolean);
  const isGuestDeepLink = seg0[0] === 'party' && !!seg0[1];

  // W6-1 첫 실행 온보딩(연령 게이트 통합): 스플래시 → 내 정보 → 홈.
  //   ★ 마이그레이션 회귀 0 — self 프로필(생일 저장) 있거나 이미 연령 동의한 기존 사용자는
  //     온보딩·게이트를 건너뛰고 바로 홈으로(getSelfBirth || isAgeConfirmed). 신규(생일 없음·
  //     미동의)이고 게스트 딥링크도 아니면 온보딩 실행. 최소연령은 locale config(하드코딩 금지).
  const needsOnboarding = !getSelfBirth() && !isAgeConfirmed() && !isGuestDeepLink;
  if (needsOnboarding) {
    const root = document.getElementById('app');
    if (root) {
      await runOnboarding(root); // 스플래시→내정보(13+ 게이트 통합)→setSelfBirth/confirmAge
      markOnboardedThisSession(); // W8-2: 이 세션 설치 유도 억제(첫 경험 보호)
      proceed(); // 완료 후 라우팅 활성화 + 첫 mount(홈)
      return;
    }
  }
  proceed();
}

// 정적 진입(index.html <script type="module">). 테스트 import 시엔 자동 부팅 방지.
if (typeof document !== 'undefined' && document.getElementById('app')) {
  boot();
}
