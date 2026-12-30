/**
 * LUMI — 웹 클라이언트 진입 + 해시 라우터 (빌드리스 ESM)
 *
 * 화면(lumi-plan-v2 §4): #/(상황 홈 S1)·#/today·#/couple·#/party/:id·#/share·#/people·#/settings.
 * 불변 #2: 모든 노출 문자열은 t() 경유(하드코딩 0). #4: 홈은 상황 카드로 진입.
 * #5: 사람 저장은 결과의 부산물 — 홈은 선입력 폼이 아니라 seam("저장한 사람" 섹션)만.
 *
 * 본문은 대부분 t() placeholder + // B3/B4 — 실제 엔진 배선은 후속 트랙.
 */
import { backTo } from './backTo.js';
import { firstChar } from './firstChar.js';
import { initI18n, isI18nReady, t, getLanguage, getCountry, setLanguage, pickableLanguages, LOCALE_NAME, LOCALE_TAG } from './i18nClient.js';
import {
  isAgeConfirmed,
  confirmAge,
  getMinAge,
  fallbackMinAge,
  isSpicyOptedOut,
  setSpicyOptOut,
  isSoundOn,
  setSoundOn,
  isMusicOn,
  setMusicOn,
  clearSettings,
  readTalkTone,
  saveTalkTone,
  clearTalkTodo,
} from './settingsStore.js';
import { loadFlags, flag, applyFlagOverrides } from './flags.js';
import { installMusic, leaveIntro, syncMusic } from './music.js';
import { friendJoinSound, installTapSound, playSound } from './sound.js';
import {
  trackSessionStart,
  // (아래 installErrorReporting 은 별도 모듈 — 계측 사전 이벤트 하나만 쓴다)
  trackSituationSelect,
  trackBoardGenerate,
  trackCardShareTap,
  trackShareComplete,
  trackFortuneReveal,
  trackRoomJoin,
  trackDropOff,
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
import { installErrorReporting } from './errorReport.js';
// SituationCard(구 홈 카드 컴포넌트)는 P5 홈 리디자인(situationTile 인라인)으로 미사용 —
// 컴포넌트 파일은 보존(다른 진입/RN 전환 seam), app.js 에선 import 제거(dead import 방지).
import { Mascot, mascotForSituation } from './ui/mascot.js';
import { forecastDays } from './dateUtil.js';
import { enableDeferredFonts, takeStaticIntro, splashRemainingMs, introVisibleMs } from './bootIntro.js';
import { navIcon } from './ui/navIcon.js';
// F2: 구조 글리프(자물쇠·새싹) 인라인 SVG — 남은 UI 이모지 이식(표시 계층만·엔진 무관).
import { sectionIcon } from './ui/sectionIcon.js';
import { ReportView } from './ui/ReportView.js';
import { ShareCard } from './ui/ShareCard.js';
import { BirthInput, HourSelect } from './ui/BirthInput.js';
import { isEligibleBirth, digitsToISO, isoToDisplay, selfBirthVerdict, birthReason, birthErrorKey, birthErrorLabels } from './ui/birthField.js';
import { TodayCard } from './ui/TodayCard.js';
// (RoomCode 컴포넌트는 6c/6d 컴프 모듈이 코드·QR·공유를 소유하면서 소비처 0 — import 제거. 파일은 잔존.)
import { ConnectionBanner } from './ui/ConnectionBanner.js';
import { SavePersonRow } from './ui/SavePersonRow.js';
import { SaveRowCard } from './ui/SaveRowCard.js';
import { backGuard } from './ui/feedback/_overlay.js';
import { PersonCard } from './ui/PersonCard.js';
import { ScoreGauge } from './ui/ScoreGauge.js';
import { sortedBars, elementWheel, sparkline } from './ui/charts.js';
import { personSparkTrendKey } from './personSparkTrend.js';
import { bottomSheet } from './ui/feedback/bottomSheet.js';
import { toast, clearToasts } from './ui/feedback/toast.js';
import { fieldError, revealFieldError } from './ui/feedback/fieldError.js';
// ★2026-08-26(지시 0098 조건 2ⓐ) — 파괴적 액션 확인. `design.md §10` 이 요구하는데
//   `0097` 도달 축이 **호출부 0**(`9c`)으로 잡았다. 이 수입이 그 자리를 잇는다.
import { confirmDialog } from './ui/feedback/confirmDialog.js';
import { ActionMentCard, copyToClipboard } from './ui/ActionMentCard.js';
// R3 개정3 step4 — 결과 4종 바인드 모듈(컴프 1d/3a/3b/3c verbatim·픽셀 0-diff 검증됨).
import { mountToday } from './screens/today.js';
import { mountFriend } from './screens/friend.js';
import { mountWork } from './screens/work.js';
import { mountDating } from './screens/dating.js';
// R3 개정3 묶음2 step3 — 홈/사람목록/사람상세/설정 바인드 모듈(컴프 2a·7a/4c/4d/4e).
import { mountHome, wordmark as homeWordmark } from './screens/home.js';
import { mountPeopleList, updatePeopleRows } from './screens/people-list.js';
import { mountPeopleEmpty } from './screens/people-empty.js';
import { mountPeopleDetail } from './screens/people-detail.js';
import { mountSettings, genderEditorHtml, languageEditorHtml } from './screens/settings.js';
/* ★v2 면 입구 셋 + 「나」 성별 칸(판정 0394 EN · 판 RC30-T 21a~21d) — 주소 · 갈래는 이 모듈이 든다(주소 글자 0). */
import { reportEntryAction, personCuriousHold, curiousEntryLabel, CURIOUS_ENTRY_HASH, genderForJudge } from './v2Entries.js';
import { mountHistory } from './screens/history-detail.js';
import { mountCurious } from './screens/curious-result.js';
// R3 step4 — 온보딩(컴프 4b) 바인드 모듈. host(renderOnboardingProfile)가 컨트롤·값·13+ 게이트를
//   소유하고, 모듈은 마크업+data-act(display 행 + › 편집) 배선만.
import { mountOnboarding } from './screens/onboarding.js';
import { mountAgeOne, mountAgeNo } from './screens/ageOne.js';
import { mountBirthYoung } from './screens/birthYoung.js';
import { showIntro, introSeen } from './screens/intro.js';
// R3 step4 — 진입 폼(컴프 8c/8c2/8d/room-create) 바인드 모듈. 라우터가 mount + 핸들러 주입.
import { mountDatingEntry } from './screens/dating-entry.js';
import { mountFriendEntry, mountFriendEntryPair } from './screens/friend-entry.js';
import { mountRoomCreate } from './screens/room-create.js';
import { mountRoomWaiting } from './screens/room-waiting.js';
import { toPartyRosterMembers } from './ui/partyRoster.js';
// R3 step4 — 소프트잠금(컴프 6c 반쪽 결과 · 6d 해금 결과) 바인드 모듈. startSoftLock/softRevealFull 이 mount.
import { mountRoomSolo } from './screens/room-solo.js';
import { mountRoomUnlock } from './screens/room-unlock.js';
import { mountWorkEntry } from './screens/work-entry.js';
import { mountPresentTalk } from './screens/v2-present-talk.js';
import { mountExamTalk } from './screens/v2-exam-talk.js';
import { mountDecideTalk } from './screens/v2-decide-talk.js';
import { mountFocusTalk } from './screens/v2-focus-talk.js';
import { mountClassTalk } from './screens/v2-class-talk.js';
import { mountProjectTalk } from './screens/v2-project-talk.js';
import { mountSchoolmateTalk } from './screens/v2-schoolmate-talk.js';
import { mountCollabTalk } from './screens/v2-collab-talk.js';
import { loadPresentTalkPack, loadExamTalkPack, loadDecideTalkPack, loadFocusTalkPack, loadFrameTalkPack, loadClassTalkPack, loadProjectTalkPack, loadSchoolmateTalkPack, loadCollabTalkPack, loadSchoolResultPack, loadTalkPack, loadKeepPack, loadWordingsPack } from './v2Pack.js';
import { WORDING_GROUPS, rowsOf, withDayWordings } from './dayWordings.js';
import { mountTodayEntry } from './screens/today-entry.js';
/* ⛔`report-preview`(결제 전 목차·가격 프리뷰) 미사용 — 모듈은 남긴다(위와 같은 이유). */
import { mountReportArchive } from './screens/report-archive.js';
import { bandDot, axesToBarItems, directionCounts, axisDirection } from './signal.js';
import { loadPack, loadEnginePack, loadFortunePack, loadReportPack, loadDeltaPack, loadDailyPeoplePack, loadLegalPack, loadSajuPack, loadStarsignPack, loadZodiacPack, loadTarotPack, loadRelationAxesPack, loadNumerologyPack, loadScenarioPack, loadDiscoveryPack, loadLeadPack, loadRitualPack, getPackVersion } from './contentClient.js';
import { memo, invalidate as invalidateEngineCache } from './engineCache.js';
import { getSoloUser, getSelfPerson, getSelfBirth, getSelfBirthHour, setSelfBirthHour, setSelfName, getSelfName, clearSelfMemory, getAnonId, resetAnonId, getSelfBirthCal, setSelfBirthCal, getSelfGender, setSelfGender, isSelfBirthUnsaved, isStorageBlocked } from './identity.js';
import { maskSelf, unmaskSelf, nameAnswers, reportSentencePair, reportSentenceAnswers } from './reportNames.js';
/* ★「나」 생일의 달력 갈래(판정 0360 O1) — 읽기 · 표시 · v2 입력을 이 모듈 하나로(호출부가 각자 조립하지 않는다). */
import { readBirthEntry, lunarTableFor, lunarMonthView, calendarChoice, birthLabelOf, entryFromMeta, v2PersonOf, LUNAR_YEARS } from './lunarCalendar.js';
import { todayLineBand, todayLineFromScore } from './homeTodayLine.js';
import { computeNumerology, computeSuri, nameSchemeOf, personalDayNumber } from './numerology.js';
import { pickActionMentCell } from './actionMent.js';
import { generateDaily } from '../engine/fortune.js';
import { sajuProfile } from '../engine/saju.js';
import { biorhythm, biorhythmBand } from '../engine/biorhythm.js';
import { starSign } from '../engine/starsign.js';
import { zodiacIndex } from '../engine/zodiac.js';
import { zodiacHarmony } from '../engine/zodiacHarmony.js';
import { drawTarot } from '../engine/tarot.js';
import { MOVE_DELETE_HOLD, preserveMoveDeleteHolds, installMoveDeleteRetry } from './moveDeleteHold.js';
import { listPeople, savePerson, deletePerson, getPerson, setPersonLocalFields, PERSON_TAGS, requestInviteToken, pullMergeBirths, flushDeleteSync, retryDeleteSync, deleteSyncNotice, clearPeople, updatePerson, historyNames, savedRelationOf, isPeopleUnsaved, installBirthClearRetry } from './savedPeople.js';
import { resolutionOf, levelRank } from './resolution.js';
import { applyLocaleText, resolveSlots } from './localeText.js';
import { pushForRoom, pushForPerson, pushForget } from './push.js';
import { createRoom, getRoom, setRoomFlags, isError, rememberFriendChoice, recallFriendChoice } from './roomClient.js';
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
import { goodDirection, luckyPlace, personToMeet, mindsetHint, bossForecast, coworkerIndex, workLuckIndex } from '../engine/scenario.js';
// 8e: 진입 focus 칩 소비(순수·엔진 0수정) — 픽 분기(workTasks 레거시 폴백 포함)·섹션 hoist.
import { workFocusKey, workSectionOrder, pickWorkFocusContent } from './workFocus.js';
import { workDetailContext } from './workResult.js';
// CW-C W-A: 상황 축의 두 역할 분리(화면 선택 vs 엔진 인자) · 소개팅 챕터 salt. 엔진 0수정.
import {
  CONTEXT_CHIPS,
  contextToSituation,
  screenSituation,
  resolveDailySituation,
  situationCacheKeyPart,
} from './context.js';
import { DATING_CHAPTERS, resolveChapterSituation, reportSituation } from './chapter.js';
// CW-C W-B: 발견 경험 3블록(C-2 왜? 접기 · C-6 내일 예고 · C-6 앵커). 표시 계층 전용 · 엔진 0수정.
//   ★ 유료 리포트(ui/ReportView.js)·아카이브·history·people 상세·soft-lock 은 호출 대상이 아니다
//     (계획 §2-2 R5 — 15섹션 freeze + "아카이브에 내일" 의미 붕괴).
import { whyFoldFor, tomorrowNoteFor, recentNoteFor, anchorIn } from './discoveryBlocks.js';
// CW-C W-C: C-4 재계산 기억 — 과거 7일 generateDaily **재호출**(저장 0 · 순수).
import { recentTrend } from './recentMemory.js';
import {
  buildCellReasonIndex,
  soloReasonSource,
  pairReasonSource,
  BOARD_REASON_SOURCE,
} from './reasonSource.js';
// DW-2R R1 W3 C3: L1 리드 블록(컴프 13d) — **오늘 1d 전속**. 회사 3b 는 배지가 없어 리드 근거로
//   설명하면 13d 충돌 ①(배지 ↔ 이유 어긋남)의 재발이다(워크오더 2026-08-10 정정) → else 분기에서만.
import { buildLead, leadHeroCells } from './leadBlock.js';
import { dayElement } from '../engine/element.js';
import { buildChipGroup, buildContextSwitch } from './ui/discovery.js';
import { pairSeed, hashSeed } from '../engine/seed.js';
import {
  buildSnapshot,
  saveHistory,
  listHistory,
  getHistory,
  deltaCell,
  pickDeltaLine,
  clearHistory,
  markReplayDismissed,
  keepHistory,
  keepState,
  markSealed,
  unseal,
  releaseSeals,
} from './history.js';
/* ★R6c(플래그 boardReplay) — 다음날 Replay 홈 카드 + 히스토리 목록 + 사람 탭 머리 「지난 모임 ›」. 꺼짐 = 아래 호출부가 아무 일도 안 한다. */
import {
  replayCandidate,
  createReplayCard,
  createReplayList,
  createHistoryEntry,
  saveReplayMembers,
  placeReplayRow,
  placeHistoryEntry,
} from './boardReplay.js';
/* ★v2 리포트 핀(키 = 사람 생일) — 데이터 삭제가 인메모리 폴백까지 지운다(0334 mem-clear). */
import { clearPins } from './v2ReportPin.js';
/* ⛔`reportClient` 를 **안 부른다**(지시 `0202` · 리포트 = 최종).
 *   모듈 자체는 남긴다 — 결제가 돌아올 때 되살릴 수 있어야 한다(발주 §1 「해제 ≠ 삭제」). */
import { pinReportOnce, latestReport, clearReports, storedAnswers } from './reportsStore.js';
import { clearRitual, getRitual, setRitual } from './ritualStore.js';
/* ★v2 궁합 상대의 태어난 시 · 부르는 이름 — 데이터 삭제가 인메모리 폴백까지 지운다(0332 D5 qa 틈 4). */
import { clearPartnerHours } from './partnerHour.js';
import { clearCallNames } from './callName.js';
/* ★v2 액션 장면(궁합 키 = 상대 생일) · 그날 plan — 같은 이유로 인메모리 폴백까지 지운다(0334 B1/B2 qa). */
import { clearActions, readAction } from './actionStore.js';
import { clearKeep, clearKeepWeek, pruneKeepWeek, keepOn } from './keepStore.js';
import { clearStarJoin } from './starJoin.js';
import { renderKeepCards, renderKeepSend, renderKeepWeek } from './screens/v2-keep.js';
import { todayContinueState } from './todayTalk.js';
import { clearPlans } from './planStore.js';
/* ★v2 궁합 면 상대 보기 왕복의 연 자리(상대 칸 값 = 제3자 생일 · 메모리) — 삭제가 같이 놓는다(0334 B4). */
import { dropCoupleScene, holdCoupleScene } from './v2CoupleHold.js';
import { drawDeck, drawLine } from './ritualDeck.js';
import { mountRitualPick } from './screens/ritual-pick.js';
import { mountRitualCard } from './screens/ritual-card.js';
import { mountRitualDone } from './screens/ritual-done.js';
import { mountContextStage } from './screens/context-stage.js';
import { mountRitualWait } from './screens/room-ritual-wait.js';
import { exportLocalData } from './dataExport.js';
import {
  createShare,
  isError as isShareError,
  shareLinkFor,
  shareLinkDisplay,
} from './shareClient.js';
import { mountShareSheet, tierLabel } from './screens/share-sheet.js';
/* ★걸음 B(`0275` ■2) — 문 뒤의 `#/v2/today`. ⛔v1 화면 어디서도 안 부른다.
 *   ★단 `#/today` 가 `todayShell` 로 부른다(판정 `0321` §4 · 생일 없는 폼 제출 뒤 착지 `0323` §6-A 1). */
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
/* ★뼈대(`0282` §3) — 문 뒤의 `#/v2/couple`·`#/v2/curious`. ⛔v1 라우트 무접촉. */
import { renderV2CoupleSteps, coupleDoorHash, v2CoupleQueryOf, partnerFromSaved, COUPLE_DOOR_FLAG } from './screens/v2-couple-steps.js';
import { renderMeetCalendarRoute, takeMeetCalendarResult, syncMeetCalendarRoute, dropMeetCalendar } from './screens/v2-couple-steps.js';
import { renderV2CuriousSteps } from './screens/v2-curious-steps.js';
import { renderV2ReportSections } from './screens/v2-report-sections.js';
import { backButton } from './screens/v2-skeleton-bits.js';
import { renderV2BoardLenses } from './screens/v2-board-lenses.js';
/* ★문 하나(`0284` §3) — `#/v2`. ⛔v1 에서 링크 0(주소를 아는 사람만 온다). */
import { renderV2Door, DOOR_HASH } from './screens/v2-door.js';
/* ★두 사람 방 v2(판정 0364 §3 DR · 09장 §2-f · 판 RC26-P) — 플래그 v2CoupleDoor 아래(꺼짐 = 라우트 notFound · 문 행 0 · HEAD 바이트). */
import { pairBodyOf, rememberRoomPointer, latestRoomPointer, hasRoomPointer, roomHashOf, ROOM_HASH } from './screens/v2-room.js';
import { mountPairHostRoom, resumeRowView, deviceToday, roomGoneView } from './screens/v2-room-view.js';
/* ★오늘 면 교체(`0321` §4) — `#/today` 껍질 갈래(순수). */
import { todayShell } from './todayShell.js';
import { activeTabKey, nextOrigin } from './tabOrigin.js';

/** 2~3초 폴링 주기(lumi-plan-v2 §1.2 B). */
const POLL_INTERVAL_MS = 2500;
/** 보드 생성 최소 인원(엔진 안전 2~10). */
const MIN_BOARD_MEMBERS = 2;
const HOST_BOARD_PACK_WAIT_MS = 8000;
/**
 * ★보드 생성 계측을 **방마다 한 번**으로 묶는 문서 세션 가드(2026-09-02 · 지시 0154 조건 1).
 * 보드가 라우트(`#/board`)가 되면서 새로고침·뒤로가기로 렌더가 반복될 수 있다 —
 * 그때마다 `board_generate` 를 쏘면 **수가 부풀어** 판단을 흐린다. 렌더는 반복해도 계측은 한 번.
 * ⚠️문서 세션 범위다(탭을 새로 열면 초기화된다 · 저장 0).
 */
const _boardGenerated = new Set();
/**
 * ★이 문서 세션에서 **지금 들어가 있는 방**(2026-09-02 · 지시 0154 조건 1ⓑ).
 *
 * 보드가 라우트가 되면서 **뒤로 가기**가 `#/party` 로 돌아온다. 그런데 `#/party` 는 활성 핸들이
 * 있으면 [이어하기]/[새 모임] 을 먼저 묻는다(W7-1 ④ · 「암묵 재사용 금지」) — ★**방금 있던 방에서
 * 뒤로 왔는데 다시 「이어할래?」를 묻는 것은 돌아온 게 아니다.**
 *
 * ⚠️★**그 규율을 끄지 않는다** — 이 표식은 **문서 세션에만** 산다(저장 0 · 리로드하면 사라진다).
 *   즉 **새로고침·새 탭으로 들어오면 여전히 물어본다**(W7-1 이 막으려던 「암묵 재사용」은 그 자리다).
 *   ★뒤로 가기만 곧장 대기실로 돌아온다.
 */
let _partyLiveRoom = null;
/**
 * 친한친구(매운맛) 모드 **초기값** — 기본 off(안전).
 *
 * ★**게이트가 코드의 한 자리에 없으면 정책을 붙일 자리도 없다**(지시 0070 §1).
 *   앞 판은 `let spicyOn = false` 로 **리터럴이 대기실 함수 안에 박혀** 있었고,
 *   그래서 `flags.js` 의 `spicyDefault`(소비처 0 인 죽은 플래그)가 **붙을 자리가 없었다.**
 *   ⇒ 자리를 하나 만든다. **값은 그대로 `false`** 다 — 배선은 감독 판정 뒤다(`0071 §2-d`).
 * ⚠️ **여기를 `flag('spicyDefault')` 로 바꿔도 거부는 못 뚫는다** — 호출부가 `spicyOptedOut` 아래 있다.
 */
const SPICY_INITIAL = false;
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
 *   ④ 탭 종료: `sessionStorage` 수명 = 탭 — 닫으면 사라진다(기기에 이력이 안 쌓인다).
 *   ⑤ 만료: 핸들에 `expiresAt`(방 TTL 6h)을 동봉 — 지나면 **읽는 쪽에서 버린다.**
 * 재진입(renderParty, seg 없는 호스트 진입) 시 핸들이 있으면 [이어하기]/[새 모임] 명시 분기.
 * pair(소프트잠금) 방은 여기에 저장하지 않는다(파티 재개 대상 아님 · couple 흐름 별개).
 * roomId·code 만(민감정보 아님 · 표시/폴링 재개용).
 *
 * ★★**2026-08-27(지시 `0106` 조건 3) — 리로드를 견딘다.**
 *   실측(`0105` §C 3-2): 호스트가 앱을 껐다 켜면 **자기 방에 못 돌아갔다.** 방은 서버에 살아 있는데
 *   화면에 호스트로 들어갈 길이 없었다. 모임 자리에서 앱을 껐다 켜는 것은 **흔한 일**이다.
 *
 *   ⚠️★**프라이버시 결정은 그대로다** — 감독 판정(조건 3ⓐ): 그 결정이 금지한 것은
 *   **기기에 이력이 쌓이는 것**이지 **한 판이 리로드를 견디는 것**이 아니다.
 *   ⇒ `sessionStorage` 만 쓴다(**`localStorage` 금지**). 게스트 재입장 dedup(`web/roomClient.js`)이
 *     이미 같은 이유로 같은 것을 쓴다 — **대칭**이다.
 * @type {{roomId:string, code:string, expiresAt:number}|null}
 */
let _activeParty = null;
/** 방 TTL 과 같은 수명(`api/room.php` `ROOM_TTL_SECONDS` = 6h) — 핸들이 방보다 오래 살지 않게. */
const ACTIVE_PARTY_TTL_MS = 6 * 60 * 60 * 1000;
const ACTIVE_PARTY_KEY = 'lumi:activeParty';

function setActiveParty(roomId, code) {
  _activeParty = roomId && code
    ? { roomId, code, expiresAt: Date.now() + ACTIVE_PARTY_TTL_MS }
    : null;
  try {
    if (_activeParty) sessionStorage.setItem(ACTIVE_PARTY_KEY, JSON.stringify(_activeParty));
    else sessionStorage.removeItem(ACTIVE_PARTY_KEY);
  } catch { /* sessionStorage 미가용(private mode 등) → 모듈 변수만 — 옛 동작 그대로(회귀 0) */ }
}
function clearActiveParty() {
  _activeParty = null;
  // ★0154: 방을 버리면 「지금 그 방에 있다」는 표식도 같이 버린다 —
  //   안 버리면 새 모임을 고른 뒤에도 뒤로 가기가 **죽은 방의 대기실**로 돌아간다.
  _partyLiveRoom = null;
  try { sessionStorage.removeItem(ACTIVE_PARTY_KEY); } catch { /* 위와 같다 */ }
}

/**
 * ★활성 파티 핸들을 **읽는 유일한 자리** — 없으면 세션에서 되살린다.
 *
 * ⚠️★**만료는 읽는 쪽에서 버린다** — 쓰는 쪽만 믿으면 탭이 6시간 넘게 열려 있을 때
 *   죽은 방으로 [이어하기]를 권하게 된다(그건 막다른 길이다).
 * ⚠️모양이 깨진 값도 버린다 — 세션에 아무 글자나 들어 있어도 화면이 안 깨지게.
 * @returns {{roomId:string, code:string, expiresAt:number}|null}
 */
function activeParty() {
  if (_activeParty && _activeParty.expiresAt > Date.now()) return _activeParty;
  if (_activeParty) { clearActiveParty(); return null; }   // 만료된 인메모리 핸들
  let raw = null;
  try { raw = sessionStorage.getItem(ACTIVE_PARTY_KEY); } catch { return null; }
  if (!raw) return null;
  let saved = null;
  try { saved = JSON.parse(raw); } catch { saved = null; }
  const ok = saved && typeof saved.roomId === 'string' && typeof saved.code === 'string'
    && typeof saved.expiresAt === 'number' && saved.expiresAt > Date.now();
  if (!ok) { clearActiveParty(); return null; }
  _activeParty = saved;
  return _activeParty;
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
 * ★QA-011(0156 조건 5ⓑ · 0158 조건 1ⓒ) — 주소에 `r=1` 이 있으면 **결과가 열려 있던 화면**이다.
 * 라우터가 세팅하고 **결과 화면들이** 1회 소비한다(`_situation`·`_todayEmphasis` 와 같은 형태).
 * ★이름을 `_todayAutoReveal` 에서 바꿨다 — `today`·`couple`·`curious` 가 **같은 표식**을 쓴다.
 * ⚠️저장 0 · 개인정보 0 — 표식 하나뿐이고 값은 전부 로컬 프로필에서 다시 나온다.
 */
let _resultOpen = false;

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
 * + 페이드 1회. "← 다시 보기"로 입력 복귀(값 보존 — 폼 DOM 은 파기
 * 0, hidden 토글만) + 대상 요약 칩("나 × 민수 · 소개팅"). 결과는 rv.resultSlot 에 replaceChildren.
 * ★ 리로드 시 프리필 폼 복귀는 기존 캐시 동작 그대로(뷰 스왑은 표시 상태만 — 시드·캐시·엔진 무접촉).
 * @param {HTMLElement} wrap 화면 루트(결과 뷰를 여기에 append)
 * @param {object} [opts]
 * @param {string|null} [opts.situation] 결과 바 무드 틴트(§9 공간색 · 데이터 아님). 무효 → 틴트 없음.
 * @param {() => void} [opts.onBack] 폼 복귀 시 추가 훅(예: CTA 라벨 원복)
 * @param {object} [opts.head] V6-1 결과 무드 헤더 설정(buildResultMoodHead opts) — 있으면 바 대신 무드 헤더.
 * @returns {{ resultSlot: HTMLElement, reveal: (summary?:string)=>void, back: ()=>void, isRevealed: ()=>boolean, head: object|null }}
 */
/**
 * R3 6g 뷰 스왑 — 결과 뷰 안에서 "결제 전 목차 미리보기"를 **전면 교체**로 띄운다(§B).
 *
 * 왜 스왑인가: 6g 는 컴프상 자기 헤더(‹ 관계 리포트)를 가진 독립 퍼널 단계인데,
 *   기존처럼 결과 페이지 하단에 인라인으로 펼치면 헤더가 둘(결과 크롬 + 프리뷰 크롬)이 되고
 *   본문성 블록이 결과 화면에 눌러앉는다(V1·3b·D1 과 같은 유형).
 *   같은 라우트·같은 resultSlot 안에서 형제 노드만 hidden 토글 → **캐시키·시드·라우팅 무접촉**.
 *
 * 결제 성공 시엔 스왑을 빠져나온다(exit) — 실본문이 기존과 동일하게 결과 흐름 안에 남아
 * 막다른 길이 생기지 않는다(post-payment 동작 회귀 0).
 *
 * @param {HTMLElement} resultSlot 결과 노드들이 담긴 슬롯(createResultView 의 resultSlot)
 * @param {HTMLElement} ctaBox reportCta() 가 만든 박스(본문 슬롯 + 되돌아가기)
 * @returns {{show:Function, exit:Function, isOpen:Function}}
 */
function showScenarioMissing(resultSlot, onRetry) {
  const note = el('p', 'form-note', t('v2steps.packMissing'));
  note.setAttribute('role', 'alert');
  const retry = el('button', 'btn btn--primary tap', t('common.retry'));
  retry.type = 'button';
  retry.addEventListener('click', () => {
    retry.disabled = true;
    onRetry();
  });
  // A result view's slot carries its own back: the error state must not be a dead end.
  let back = null;
  if (typeof resultSlot.__back === 'function') {
    back = el('button', 'btn btn--ghost tap', t('common.backToForm'));
    back.type = 'button';
    back.addEventListener('click', () => resultSlot.__back());
  }
  resultSlot.replaceChildren(...[note, retry, back].filter(Boolean));
  retry.focus();
}

function reportPreviewSwap(resultSlot, ctaBox) {
  let stashed = [];
  const isOpen = () => stashed.length > 0;
  const show = () => {
    if (!ctaBox || isOpen()) return;
    /* ~~결제 완료 후 스왑 금지~~ ⛔**사라졌다**(지시 `0202`) — `dataset.paid` 를 세우던 자리가 없다.
     *   ★그 가드가 지키던 것은 「복귀 수단 0」이었는데, 지금은 박스가 **자기 back 버튼을 늘 갖는다**
     *   (`reportCta` 안 · 소진되지 않는다) ⇒ 가드 없이도 막다른 길이 안 생긴다. */
    stashed = Array.from(resultSlot.children).filter((n) => n !== ctaBox);
    stashed.forEach((n) => {
      n.hidden = true;
    });
    ctaBox.hidden = false;
    // ★0326 §3-① 표시 신호 — 리포트 본문이 처음 보이는 자리(핀은 여기서 한 번 · 계산 전이면 계산 끝에).
    if (typeof ctaBox.__reportShown === 'function') ctaBox.__reportShown();
    scrollToTop();
    // The opener is hidden now: keep keyboard focus on the report (after the opener was recorded above).
    ctaBox.setAttribute?.('tabindex', '-1');
    if (ctaBox.style) ctaBox.style.outline = 'none';
    ctaBox.focus?.({ preventScroll: true });
  };
  const exit = ({ keepBox = false } = {}) => {
    if (!isOpen()) return;
    stashed.forEach((n) => {
      n.hidden = false;
    });
    stashed = [];
    if (!keepBox && ctaBox) ctaBox.hidden = true;
    scrollToTop();
  };
  return { show, exit, isOpen };
}

function createResultView(wrap, { situation, onBack, head, bareResult } = {}) {
  const view = el('div', 'result-view stack--loose stack');
  view.hidden = true;
  if (situation && VALID_SITUATIONS.has(situation)) view.setAttribute('data-situation', situation);

  const backBtn = el('button', 'btn btn--ghost tap result-view__back', t('common.backToForm'));
  backBtn.type = 'button';
  const chip = el('span', 'result-view__chip t-caption t-muted');
  chip.hidden = true;

  // V6-1: head 설정이 있으면 그라데이션 무드 헤더(마스코트·카테고리·공유), 없으면 기존 컴팩트 바.
  // R3: bareResult=true → 외부 head/bar 렌더 0(결과 4종 바인드 모듈이 뒤로·카테고리·마스코트·공유를
  //   컴프 verbatim 마크업 안에 전부 소유 · data-act="back" 이 rv.back 을 직접 호출).
  //   backBtn 은 생성만 되고 미부착 상태(무해) — rv.back()/rv.head 는 그대로 노출.
  let headApi = null;
  const showChip = !head && !bareResult;
  if (bareResult) {
    // no-op: 모듈이 자체 크롬을 렌더.
  } else if (head) {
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
  let opener = null; // the form control that opened the result; back() returns focus to it

  const reveal = (summary) => {
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (view.hidden && active && active !== document.body) opener = active;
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
    // 페이드 1회(재적용 위해 리플로우).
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
    if (opener?.isConnected && !opener.disabled) {
      opener.focus({ preventScroll: true });
      // Keyboard users must see where they landed; pointer users stay at the top.
      if (opener.matches?.(':focus-visible')) opener.scrollIntoView({ block: 'nearest' });
    }
  };
  backBtn.addEventListener('click', back);
  resultSlot.__back = back;

  return { resultSlot, reveal, back, isRevealed: revealed, head: headApi };
}

/**
 * W1-4 로딩 스켈레톤 — 결과 슬롯에 최종 레이아웃과 유사한 크기의 회색 박스(스피너 아님).
 * 레이아웃 시프트 방지 목적(정확 픽셀 일치 아님·근사). 애니메이션은 CSS에서
 * 순수 장식 → aria-hidden(스크린리더 무음).
 * @param {number} [rows=3] 히어로 아래 카드형 박스 개수
 * @returns {HTMLElement}
 */
function loadingSkeleton(rows = 3) {
  const wrap = el('div', 'stack');
  wrap.setAttribute('aria-hidden', 'true');
  wrap.appendChild(el('div', 'skeleton skeleton--hero'));
  for (let i = 0; i < rows; i += 1) wrap.appendChild(el('div', 'skeleton skeleton--card'));
  // V6-R3 7e 컴프: 스피너가 아님을 문구로 보강("불러오는 중…" — 레이아웃은 이미 유지되고 있음).
  wrap.appendChild(el('p', 't-caption t-faint skeleton__caption', t('common.loading')));
  return wrap;
}

/* ── 화면들 ─────────────────────────────────────────────────────── */

/**
 * 판 RC38-UX 25b(0442 §2 C-7) — 홈 「오늘」 타일 봤음 표시의 조건: 그날 오늘 면 걸음 ④ 에 닿았나.
 * ★새 저장 0 — 오늘 면이 걸음마다 이미 남기는 그날 장면 진행값(`lumi:action:today:<date>` · progress.step)을 읽기만 한다.
 *   도장은 기본(selfStamp) — 오늘 면 setScene 과 같은 도장이다. 날이 바뀌면 키가 달라 저절로 사라진다(시계 판단 0).
 * 막히면 false(표시 0 = 2a 그대로).
 */
function homeTodayDone() {
  try {
    const progress = readAction('today', todayStr()).progress;
    return Number(progress && progress.step) === 4;
  } catch {
    return false;
  }
}

/**
 * 새 홈 「이어서 하기」 — 그날 오늘의 운을 하다가 멈춘 상태의 키(home.cont.*). 시작 전이거나 결과를 봤으면 null. 읽기만.
 */
function homeTodayContinue() {
  try {
    return todayContinueState(readAction('today', todayStr()));
  } catch {
    return null;
  }
}

/** RC42 시안 — 홈 「오늘 내 운」 한 줄의 밴드. 입력은 오늘 면(renderV2TodayStepsRoute)과 같다. 생일이 없거나 못 읽으면 null(줄 없음). */
function homeTodayLine(fortunePack) {
  try {
    const birth = getSelfBirth();
    if (!birth) return null;
    const rawHour = getSelfBirthHour();
    const hour = typeof rawHour === 'number' ? rawHour : undefined;
    const person = v2PersonOf({ birth, hour, cal: getSelfBirthCal() });
    // The today conversation answers from the saju verdict, so this line does too: one verdict per day.
    const talk = flag('v2TodayTalk') === true && ['ko', 'vi'].includes(getLanguage());
    return flag('v2Category4') === true && !talk
      ? todayLineFromScore(person, todayStr(), fortunePack)
      : todayLineBand(person, todayStr());
  } catch {
    return null;
  }
}

/** 0366 RO — 홈 19f 다시 열기 행 노드(없으면 null). 꺼짐 · 포인터 0 · 만료 = null → 홈 바이트 그대로. 매 그리기마다 새 노드(마운트가 innerHTML 을 갈아 끼운다). */
function homeResumeRow() {
  if (flag(COUPLE_DOOR_FLAG) !== true) return null;
  const ptr = latestRoomPointer();
  return ptr ? resumeRowView(roomHashOf(ptr.roomId)) : null;
}

/**
 * S1 상황 홈(P5 리디자인 · comp 2a). 두 상태:
 *  - WARM(저장 2명+ & 본인 생일): 인사 헤더 + "오늘의 사람" 가로 스크롤 + 상황 그리드.
 *  - COLD/넛지: 기존 질문 헤딩 + (0명이면) 달·구름 일러스트 + 상황 그리드 + 넛지 seam.
 * ★ 불변 #4(상황 진입)·#5(사람은 결과의 부산물) 유지. 저장한 사람 로스터는 People 탭 담당 →
 *   홈 하단 PersonCard 목록 제거(오늘의 사람과 중복). 콜드/넛지 안내는 보존.
 */
/**
 * R3 개정3 묶음2 step3 — home.js(컴프 2a 웜·7a 콜드) 바인드 모듈이 헤더·케미보드 히어로·
 * 카테고리 그리드·"오늘의 사람"·"지난 모임"을 전부 소유(ctx.warm 내부 분기 — 두 DOM 빌더로
 * 쪼개지 않음). ★ 불변 #4(상황 진입)·#5(사람은 결과의 부산물) 유지.
 */
function renderHome() {
  _homeRenderedDate = todayStr();
  const wrap = el('section', 'stack--loose stack');

  const moduleEl = el('div');
  wrap.appendChild(moduleEl);

  // 콜드 상태 "내 생일 넣기" 탭 → curiousSelfGate(기존 폼) 슬롯 토글(모듈 아래·신규 로직 0).
  const birthSlot = el('div', 'stack');
  birthSlot.hidden = true;
  wrap.appendChild(birthSlot);

  // W3-4 재열람 훅(구매자 한정) — 모듈 아래에 유지(comp에 없는 부가 카드라 모듈 밖).
  const reviewSection = reportReviewSection();
  if (reviewSection) wrap.appendChild(reviewSection);

  const people = listPeople();
  const self = getSelfPerson();
  const warm = people.length >= 2 && !!self;
  // 플래그 v2Category4 — 새 홈: 모임 궁합 큰 칸 + 작은 칸 셋(오늘의 운 · 회사와 학교 · 한 사람 궁합). 꺼지면 앞 판 그대로.
  const fourCategories = flag('v2Category4') === true;
  const categoryTiles = fourCategories
    ? ['bored', 'work', 'date']
    : SITUATIONS.filter((s) => s.situation !== 'party').map((s) => s.situation);

  const greetingText = () => {
    const name = getSelfName(); // null(미질문) | 'skip' | 문자열(이름)
    const day = weekdayLabel();
    const real = name && name !== 'skip';
    return real ? t('home.greeting', { name, day }) : t('home.greetingAnon', { day });
  };

  const recentMeetupCtx = () => {
    const history = listHistory();
    if (history.length === 0) return null;
    const h = history[0];
    const names = Array.isArray(h.memberNicknames) ? h.memberNicknames.join(', ') : '';
    const top = Array.isArray(h.topPairs) && h.topPairs.length ? h.topPairs[0] : null;
    return {
      title: names || t('party.rosterTitle'),
      dateLabel: h.date || '',
      scoreLabel: top ? t('people.todayScore', { score: top.score }) : '',
    };
  };

  /** R6c — 어제 연 모임이 있으면 Replay 카드 노드(없으면 null). 「이 멤버 저장」 = 이름만 로컬 · 「지금은 괜찮아요」 = 그 방 카드 다시 안 세움. */
  const buildReplayRow = () => {
    const snap = replayCandidate(listHistory(), todayStr());
    if (!snap) return null;
    return createReplayCard(t, snap, {
      onSave: () => {
        saveReplayMembers(snap, { anonLabel: t('party.anonymousMember'), selfName: getSelfName() });
        markReplayDismissed(snap.roomId);
        /* ★FX-F ② D1 (0433 §4-1) — 저장 뒤 홈을 **다시 그린다**(= 새로고침한 홈). 앞 판은 `people`·`warm` 이 렌더 시작에 한 번만 계산돼
         *   「아직 저장한 사람이 없어요」 가 `lumi:people` 와 모순인 채 남았다. 새 글자 · 새 토스트 0. */
        wrap.replaceWith(renderHome());
      },
      onLater: (node) => {
        markReplayDismissed(snap.roomId);
        node.hidden = true;
      },
    });
  };

  let fortunePack = null;
  let shownPeople = null;
  const draw = (dailyPeople) => {
    shownPeople = dailyPeople;
    mountHome(
      moduleEl,
      {
        warm,
        greeting: greetingText(),
        categoryTiles,
        fourCategories,
        dailyPeople,
        // v7 E-1(§C-1·C-2): 콜드 CTA 분기 — self 생일이 있으면(온보딩 완료 = 기본) "첫 사람 저장하기",
        //   없을 때만(레거시 온보딩 우회·데이터 삭제 직후) 생일 게이트. 이미 준 생일 재요구 0.
        coldNeedsSelf: !self,
        // F1(v7 QA): 저장 1명은 WARM 조건(2명+)에 미달해 콜드 카드로 떨어지는데, 콜드 문구는
        //   "아직 저장한 사람이 없어요"라 실제 상태와 모순이었다(그 아래 "한 명 더" 넛지와 자기충돌).
        //   개수를 넘겨 모듈이 1명 전용 문구·CTA 를 고르게 한다(0명 문구는 0명일 때만).
        coldSavedCount: people.length,
        recentMeetup: recentMeetupCtx(),
        // 0366 RO(판 2a-2): 문 배선(renderV2DoorRoute)과 같은 조건 — 플래그 켜짐 ∧ 살아 있는 방 포인터일 때만 19f 행 노드(읽기만 · 새 글자 0).
        resumeRow: homeResumeRow(),
        // RC38-UX 25b: 「오늘」 타일 봤음 표시 — 그날 장면 진행값 step 4(새 저장 0).
        todayDone: homeTodayDone(),
        // 하던 오늘의 운이 있으면 그 칸 안에 상태와 「이어서 하기」(새 홈).
        todayContinue: homeTodayContinue(),
        // RC42 시안: 인사 아래 「오늘 내 운」 한 줄(누르는 자리 아님).
        todayLine: homeTodayLine(fortunePack),
      },
      {
        onCreateRoom: () => {
          const partyEntry = SITUATIONS.find((s) => s.situation === 'party');
          if (partyEntry) situationOnSelect(partyEntry)(); // #/party 재사용
        },
        onEnterCode: () => {
          location.href = new URL('join.html', location.href).toString(); // 무설치 합류 코드 폼
        },
        onSelectCategory: (situation) => {
          // 「한 사람 궁합」은 친구·연인을 미리 정하지 않는다 — 궁합 문을 면 없이 연다.
          if (fourCategories && situation === 'date' && flag(COUPLE_DOOR_FLAG) === true) {
            trackSituationSelect(situation);
            _situation = null;
            location.hash = coupleDoorHash();
            return;
          }
          const s = SITUATIONS.find((x) => x.situation === situation);
          if (s) situationOnSelect(s)();
        },
        onAddBirth: () => {
          if (flag('ageOneTap') === true) { location.hash = '#/birth'; return; }
          birthSlot.replaceChildren(
            curiousSelfGate(() => {
              birthSlot.hidden = true;
              birthSlot.replaceChildren();
              draw(dailyPeople); // self 생일 갱신(저장 인원 수는 그대로 — 재계산은 다음 방문)
            })
          );
          birthSlot.hidden = false;
        },
        // v7 E-1(§C-3·§D): 홈에서의 사람 추가 = 바텀시트(홈 문맥 유지). 인라인 폼·화면 이동 없음.
        onAddPerson: () => { openAddPersonSheet(); },
        onMorePeople: () => { location.hash = '#/people'; },
        onOpenPerson: (index) => {
          const p = Array.isArray(dailyPeople) ? dailyPeople[index] : null;
          if (p && p.id) location.hash = `#/people/${encodeURIComponent(p.id)}`;
        },
        onOpenMeetup: () => {
          const history = listHistory();
          if (history[0]) location.hash = `#/history/${encodeURIComponent(history[0].roomId)}`;
        },
      }
    );
    // R6c(플래그 boardReplay · 기본 꺼짐) — 다음날이면 케미 보드 바로 아래에 Replay 카드 1장(마운트 뒤 끼움 — 홈 마크업 바이트 불변).
    if (flag('boardReplay')) placeReplayRow(moduleEl, buildReplayRow());
  };

  draw(null);
  if (flag('v2Category4') === true) {
    loadFortunePack(getLanguage()).then((pack) => { fortunePack = pack; draw(shownPeople); }).catch(() => {});
  }
  if (warm) {
    buildHomeDailyPeople(people, self).then((ranked) => draw(ranked));
  } else if (people.length >= 2 && !self) {
    // 저장 2명+인데 본인 생일 미보유: 모듈 콜드 카드의 [내 생일 넣기] CTA 가 이 상태에도 정확히
    //   맞는 다음 행동이라 그대로 유효 — 다만 "저장 0명" 문구는 부정확하므로 안내 + 기존 폴백 보강.
    // v7 E-3(§A 주어 격자) 위반 V2 처분: 저장인 **둘 사이**(제3자 A×B) 페어 궁합 카드
    //   `todayMatchSection()` 삭제. 홈의 규정 주어는 "전체 요약"이고, 관계 분석 본문은 couple 전속.
    //   ★ 막다른 길 없음: 이 분기는 coldNeedsSelf=true → home.js coldCta 가 [내 생일 넣기](addBirth)
    //     1급 CTA 를 이미 렌더하고, 위 안내 문구가 그 이유를 설명한다(다음 행동 명확).
    wrap.appendChild(el('p', 't-caption t-faint', t('dailyPeople.needSelf')));
  }

  return wrap;
}

/** 오늘 요일 라벨(t('home.weekdays') 배열, 일=0 기준). 웹 계층이라 new Date() 허용(엔진 아님). */
function weekdayLabel() {
  const days = t('home.weekdays');
  const idx = new Date().getDay();
  return Array.isArray(days) && days[idx] != null ? days[idx] : '';
}

/* ── 로케일 안전 날짜 포맷(컴프 1d eyebrow "6월 30일 수요일") ─────────────
 * 날짜 문자열은 **Intl 로케일 데이터**로 생성(하드코딩 0 · 불변 #2). 언어(콘텐츠 로케일)→BCP47 태그.
 * 국가(country)는 달력/규제 축이라 여기선 언어만 사용(분리 원칙). Intl 미지원/실패 → 요일 라벨 폴백.
 * LOCALE_TAG 표는 i18nClient.js 로 옮겼다(v2 공유 카드 날짜와 같은 표 · 0352 §10 D4-3 · 값 무변경). */
/**
 * ★0324 "9월 30일"(ko) / "30 tháng 9"(vi) — 저장된 `YYYY-MM-DD` 의 월·일(요일 없이 · `fullDateLabel` 꼴).
 * 리포트 재열람 아이브로 `{date}` 용. 빈값/형식 밖 → ''(크래시 0).
 * @param {string|null} iso
 * @returns {string}
 */
function monthDayLabel(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  const lang = getLanguage();
  try {
    return new Intl.DateTimeFormat(LOCALE_TAG[lang] || lang, { month: 'long', day: 'numeric' }).format(d);
  } catch {
    return '';
  }
}

/**
 * "6월 30일 수요일"(ko) / "Thứ Tư, 30 tháng 6"(vi) — month long · day numeric · weekday long.
 * @param {Date} [d=new Date()]
 * @returns {string}
 */
function fullDateLabel(d = new Date()) {
  const lang = getLanguage();
  try {
    return new Intl.DateTimeFormat(LOCALE_TAG[lang] || lang, {
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    }).format(d);
  } catch {
    return weekdayLabel(); // Intl 미지원 환경 폴백(크래시 0)
  }
}

/**
 * 상황 선택 핸들러(기존 renderHome onSelect 로직 그대로 · 계약 불변).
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
    /* ★v2 궁합 문(판정 `0362 §9-4` D-b · `0364 §3 DD` · 플래그 꺼짐이면 아래 줄 그대로) — bond → 친구 · date → 연인 면.
     *   v2 면은 _situation 을 안 소비한다 ⇒ 비운다(W7-2 누수 꼴 · 다음 라우트로 새지 않게). */
    if (s.route === '#/couple' && flag(COUPLE_DOOR_FLAG) === true) {
      _situation = null;
      location.hash = coupleDoorHash({ s: s.situation });
      return;
    }
    const carries = s.route === '#/today' || s.route === '#/couple';
    // ★ W7-2 누수 수정: 상황을 소비하는 라우트(today/couple)에만 _situation 설정.
    _situation = carries ? s.situation : null; // 상황 렌즈(today·couple 이 소비)
    location.hash = carries ? `${s.route}?s=${s.situation}` : s.route;
  };
}

/**
 * ★v1 「이 사람과 궁합」 링크 둘(그 사람 「나와의 케미 보기」 · 사람 상세 coupleHref) 의 주소 하나(판정 `0362 §9-4` D-c).
 *   문 켜짐 = `#/v2/couple?p=<id>`(면 없음) · 꺼짐 = 앞 판 글자 그대로 `#/couple?p=<id>`(바이트 동일).
 * @param {string} id 저장된 사람 id
 * @returns {string}
 */
function coupleLinkFor(id) {
  if (flag(COUPLE_DOOR_FLAG) === true) return coupleDoorHash({ p: id });
  return `#/couple?p=${encodeURIComponent(id)}`;
}

const DAILY_RELATIONS = ['friend', 'partner', 'work', 'group'];

/**
 * G3(중복 노출 차단) — "오늘의 사람"/"오늘 만나면 좋을 사람" 랭킹에서 **self 중복 인물 제외**.
 *
 * 배경: self 는 identity SSOT(getSelfBirth)가 소유하므로 People 로스터의 "나" 행은 폐기됐다.
 * 하지만 과거에 저장됐거나 수동 추가된, self 와 **생일이 같은** 인물이 남아 있으면 랭킹에
 * 사실상 자기 자신인 "분신" 행이 함께 뜬다 — 정보량 0인 행이 실제 지인 자리를 잠식.
 *
 * ★ 정정(qa 실측): 이 행은 "만점급 1위"가 아니다. self 의 Person id 는 `p:birth:nick` 이 아니라
 *   anonId(identity.js)이므로 self×dup 페어는 자기페어가 아니라 **임의 시드 페어**다
 *   (500 샘플 중앙값 55점 · 1위 빈도는 우연 수준). 따라서 제거의 근거는 "점수 오염"이 아니라
 *   **"같은 사람이 두 번 세어지는 무의미 행 제거 + 타 랭킹 표면과의 일관성"** 이다.
 *
 * ★ 로스터(People 목록)에서는 지우지 않는다 — 저장 데이터 보존, 랭킹 노출만 차단.
 * @param {object[]} people listPeople()
 * @returns {object[]} self 생일과 다른 인물만
 */
function excludeSelfDuplicates(people) {
  const selfBirth = getSelfBirth();
  if (!selfBirth) return people;
  return people.filter((p) => p && p.birth !== selfBirth);
}

/**
 * "오늘의 사람"(T5 ★핵심) 랭킹 데이터(원본 fillDailyPeople 산식 그대로 · DOM 대신 배열 반환).
 * self × 저장된 사람(생일 보유) 각각 오늘 궁합 → 점수순 리스트(id·닉네임·밴드·A1 라인).
 * 결정론(memo · 하루 고정). 저장 인원 0(생일 보유 기준)이면 null.
 * @param {object[]} people listPeople()
 * @param {object} self getSelfPerson() 결과(Person)
 * @returns {Promise<null|{id,nickname,score,band,line}[]>}
 */
async function buildHomeDailyPeople(people, self) {
  const date = todayStr();
  const language = getLanguage();
  const saved = excludeSelfDuplicates(people.filter((p) => p && p.birth)); // G3: self 중복 제외
  if (saved.length === 0) return null;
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
      return { id: raw.id, nickname: raw.nickname || t('people.anonymous'), score: pw.score, band: pw.band, line };
    });
    rows.sort((a, b) => b.score - a.score);
    return rows;
  });
  return ranked.length ? ranked : null;
}

/* v7 E-3(§A) 위반 V2 처분 — `todayMatchSection()` 삭제(2026-07-20).
 *   저장인 **둘 사이**(제3자 A×B)의 오늘 최고 궁합 페어 카드였다. 홈(2a)의 규정 주어는 "전체 요약"이고
 *   관계 분석 본문은 couple(3a/3c) 전속이라 주어 격자 위반. 도달 조건도 `people>=2 && !self` 라
 *   온보딩 생일 필수화 이후 사실상 죽은 경로였다.
 *   폐기 캐시 키: `todaymatch:${sortedIds}:${date}`(memo · 세션 한정 · 영속 저장 없음).
 *   고아 i18n: `people.todayNone`(ko/vi 동시 제거).
 *
 * ⚠️★**2026-08-26 정정 → 처분 완료**(지시 `0098` 조건 2ⓑ → `0100` 조건 2).
 *   옛 문장은 「`people.todayTitle`·`people.todayScore` 는 **daily-people-empty.js**·renderHome
 *   recentMeetup 이 계속 사용 → 존치」였다. 실측: 그 모듈은 **어느 진입에서도 수입되지 않았고**
 *   (`git log -S "daily-people-empty" -- web/app.js` = `17b0933` 한 건이고 그것도 **이 주석**이다 —
 *   ★**끊긴 적이 없다. 안 이어졌다.**) 2026-08-26 에 **삭제**했다.
 *   · `people.todayScore` — **살아 있다**(`scoreLabel` · `home.js` 가 받는다).
 *   · `people.todayTitle` — 이제 **`home.js` 콜드 분기의 제목**이다(컴프 `7c` 것).
 *   ★**「그 키를 쓰는 파일이 있다」와 「그 키가 화면에 뜬다」는 다른 축이다.** */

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
/**
 * 생년월일 선택 패널 라벨 묶음(BirthPicker/BirthInput 주입 · 불변 #2).
 * BirthPicker 는 노출 문자열 리터럴 0 이므로 라벨을 전부 t() 로 주입받는다.
 * yearValue/monthValue/dayAria 는 '{y}년' 류 **템플릿 원문**을 넘긴다(치환은 BirthPicker 소관).
 * C199 — 오류 라벨 셋(invalid · future · underMin) = birthErrorLabels · 「나」 칸(설정)은 opts.selfMinAge 로 하한 미달 = 기존 나이 문장.
 * @param {{selfMinAge?: () => number}} [opts]
 * @returns {object} BirthPicker labels
 */
function buildBirthPickerLabels(opts = {}) {
  return {
    year: t('birth.yearLabel'),
    month: t('birth.monthLabel'),
    day: t('birth.dayLabel'),
    yearValue: t('birth.yearValue'),
    monthValue: t('birth.monthValue'),
    dayAria: t('birth.dayAria'),
    weekdays: [0, 1, 2, 3, 4, 5, 6].map((i) => t(`birth.weekday.${i}`)),
    openCta: t('birth.pickerOpen'),
    closeCta: t('birth.pickerClose'),
    panelAria: t('birth.pickerAria'),
    pickYearMonthFirst: t('birth.pickYearMonthFirst'),
    ...birthErrorLabels(t, opts),
  };
}
/**
 * ★「나」의 생일 칸 달력 옵션 — 온보딩 4b · 설정 4e(판정 `0360` §3 O1 · §9 Q-1 · 03장 §1 「나」)
 *   + ★v2 궁합 상대 칸(판정 `0362 §9-4` D-h · `0364 §3 DD` 덧 ② — 「음력 생일을 양력 칸에 넣으면 다른 사람의 결과」를 상대에 대는 일).
 *   v1 상대 · 방 · join · 수동추가엔 여전히 부르지 않는다 — 음력 칸 0(두 사람 방 게스트 칸 = DR 몫 · D-h).
 *   칸 보임 = 그 나라 음력 표가 있다(표 없으면 null = 칸 없음 · 양력) · 플래그 `lunarCalendar` = 처음 골라진 칸만.
 * @param {{cal:'solar'|'lunar', leap:boolean|null}|null} [restore] 설정 다시 열기(메타 → 칸 · C9)
 * @returns {object|null} BirthPicker `calendar` 옵션
 */
function selfBirthCalendar(restore = null) {
  const country = getCountry();
  const choice = calendarChoice({ country, lunarFlag: flag('lunarCalendar') === true });
  if (!choice.lunarAvailable) return null;
  const lunarRestore = !!restore && restore.cal === 'lunar';
  return {
    table: lunarTableFor(country),
    lunar: { readBirthEntry, lunarMonthView, LUNAR_YEARS },
    cal: restore ? restore.cal : choice.defaultCal,
    ...(lunarRestore ? { leap: restore.leap } : {}),
    labels: {
      group: t('onboarding.calendarGroup'),
      solar: t('onboarding.calendarSolar'),
      lunar: t('onboarding.calendarLunar'),
      leapQuestion: t('onboarding.leapQuestion'),
      leapCaption: t('onboarding.leapCaption'),
      leapNo: t('onboarding.leapNo'),
      leapYes: t('onboarding.leapYes'),
      leapUnknown: t('onboarding.leapUnknown'),
      lunarInvalid: t('onboarding.lunarInvalid'),
      lunarOutOfRange: t('onboarding.lunarOutOfRange'),
    },
  };
}
/** 「나」 생일 칸 → 양력 하나 + 메타(§10-5 · 달력 갈래를 아는 읽기 하나). 표 없는 나라 = 양력 읽기. */
function readSelfBirthEntry(entry) {
  const tbl = entry && entry.cal === 'lunar' ? lunarTableFor(getCountry()) : null;
  return readBirthEntry(entry, tbl);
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

/* ── REQ-7(1d) 오늘의 다른 흐름 fold ─────────────────────────────────
 * 컴프 1d "오늘의 다른 흐름 더 보기"(_comp-import/segments/1d-fold-live-2026-07-18.html):
 * 4카드(상세 사주 오행 → 수비학·별자리 2열 → 타로 → 하단 주석). 범용 운세(사주·수비학·별자리·
 * 타로)는 카테고리 고유가 아니라 오늘(1d) 전속 — 회사/친구 결과엔 미노출(footer 주석·불변 #4).
 * ★ 기본 접힘(native <details>·reduced-motion 무관) · data-comp-pending 무시각 추적(3c 규약).
 * ★ 결정론: sajuProfile 2회(순수·시드 무) + 기존 시드 재사용(saju:d|l:/numer:lifepath:/starsign:)
 *   → 신규 시드 0(오늘 캐시 바이트 안정). 엔진 미변경(호출만). */

/* 오행 강약 라벨 키(정적 맵 · 동적 키 회피 → 계약 정적 검증). dominant=가장강·lacking=약·count≥2=강·그외=보통. */
const SAJU_STRENGTH_KEY = {
  dominant: 'signal.saju.strength.dominant',
  strong: 'signal.saju.strength.strong',
  normal: 'signal.saju.strength.normal',
  weak: 'signal.saju.strength.weak',
};
function sajuStrengthOf(e, profile) {
  if (e === profile.dominant) return 'dominant';
  if (e === profile.lacking) return 'weak';
  return profile.counts[e] >= 2 ? 'strong' : 'normal';
}

/**
 * fold ① 상세 사주 오행 카드. sajuProfile 2회(3주=sajuProfile(birth) · 효과=sajuProfile(birth,hour)).
 * 생시 인라인 select(HourSelect 재사용·커서 바 없음·톤 테두리) 변경 시 즉시 3주↔4주 재렌더(칩 합 6↔8).
 * 강약 해설은 sajuSection 과 동일 시드(saju:d:/saju:l:) 픽 — 표시 문구 일치·결정론 무드리프트.
 * @returns {HTMLElement}
 */
function sajuDetailCard(birth, pack) {
  const card = el('section', 'today-fold__card stack');
  const rawHour = getSelfBirthHour(); // number|'unknown'|null
  const hour = typeof rawHour === 'number' ? rawHour : undefined;
  // 효과 프로필: 생시 있으면 4주(칩 합 8·dominant 심화) · 없으면 3주(합 6). 범례가 두 상태를 설명.
  const profile = sajuProfile(birth, hour);

  // 헤더: 상세 사주 오행 + 일주 기준
  const head = el('div', 'today-fold__card-head');
  head.appendChild(el('div', 'today-fold__card-title t-body', t('saju.detailTitle')));
  head.appendChild(el('span', 't-caption t-faint', t('saju.dayPillarBasis')));
  card.appendChild(head);

  // 생시 인라인(톤 테두리 · 커서 없음) — HourSelect 재사용. 변경 시 setSelfBirthHour → 카드 즉시 재렌더.
  const hourWrap = el('div', 'saju-hour-select--tone stack--tight');
  // 값을 고르면 select 의 안내 글자(「…(선택)」)가 사라지므로 그때만 라벨을 세운다(고르기 전엔 안내 글자 1번 — 겹침 0).
  if (typeof rawHour === 'number' || rawHour === 'unknown') {
    const hourLabel = el('div', 't-label', `${t('onboarding.hourRow')} `);
    hourLabel.setAttribute('data-role', 'saju-hour-label');
    hourLabel.appendChild(el('span', 't-muted', t('common.optional')));
    hourWrap.appendChild(hourLabel);
  }
  hourWrap.appendChild(el('div', 't-caption t-muted', t('saju.hourPromptInstant')));
  const hs = HourSelect({
    label: t('birth.hourLabel'),
    unknownLabel: t('saju.hourUnknown'),
    options: buildHourOptions(),
    value: typeof rawHour === 'number' ? rawHour : rawHour === 'unknown' ? 'unknown' : null,
  });
  hourWrap.appendChild(hs.el);
  hs.el.addEventListener('change', () => {
    const v = hs.read(); // number|'unknown'|null
    if (v === null) return; // placeholder(미선택) → no-op
    setSelfBirthHour(v);
    card.replaceWith(sajuDetailCard(birth, pack)); // 3주↔4주 live flip(합 6↔8)
  });
  card.appendChild(hourWrap);

  // 3주↔4주 범례 + 5 오행 분포 칩(개수 + 강약 라벨 · dominant 강조).
  const dist = el('div', 'saju-compare stack--tight');
  const legend = el('div', 'saju-compare__legend t-caption t-faint');
  legend.appendChild(el('span', 'saju-compare__swatch saju-compare__swatch--three'));
  legend.appendChild(document.createTextNode(t('saju.compareNow')));
  legend.appendChild(el('span', 'saju-compare__swatch saju-compare__swatch--four'));
  legend.appendChild(document.createTextNode(t('saju.compareWithHour')));
  dist.appendChild(legend);

  const chips = el('div', 'saju-compare__chips');
  for (const e of SAJU_ELEMENTS) {
    const chip = el('div', 'saju-compare__chip');
    if (e === profile.dominant) chip.setAttribute('data-emphasis', 'true');
    const elName = el('span', 'saju-compare__el num', t('element.' + e));
    elName.setAttribute('data-el', e);
    chip.appendChild(elName);
    chip.appendChild(el('span', 'saju-compare__count num', String(profile.counts[e])));
    chip.appendChild(el('span', 'saju-compare__strength t-caption', t(SAJU_STRENGTH_KEY[sajuStrengthOf(e, profile)])));
    chips.appendChild(chip);
  }
  dist.appendChild(chips);
  card.appendChild(dist);

  // 강약 해설(sajuSection 과 동일 시드·픽 → 문구 일치). 팩 부재 → 분포만(graceful).
  const domPool = pack && pack.dominant ? pack.dominant[profile.dominant] : null;
  const lackPool = pack && pack.lacking ? pack.lacking[profile.lacking] : null;
  const domLine = pickSeededLine(domPool, hashSeed(`saju:d:${birth}:${profile.dominant}`));
  const lackLine = pickSeededLine(lackPool, hashSeed(`saju:l:${birth}:${profile.lacking}`));
  if (domLine || lackLine) {
    const box = el('div', 'today-fold__strength box-alt stack--tight');
    if (domLine) {
      box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('today.sajuStrong')));
      box.appendChild(el('p', 't-body', domLine));
    }
    if (lackLine) {
      box.appendChild(el('div', 'today-card__section-label t-label t-muted', t('today.sajuWeak')));
      box.appendChild(el('p', 't-body t-muted', lackLine));
    }
    card.appendChild(box);
  }
  return card;
}

/**
 * fold ②③ 미니 카드 — 수비학(오늘의 개인일) | 별자리(궁+한 줄). 컴프 2열.
 * ★ 개인일 수 = 순수 엔진 personalDayNumber(birth, date)(1..9·마스터 미보존). 라벨·해설은
 *   content/{locale}/numerology.json `personalDay`. 부분 생일(연도만)이면 개인일 null → 생명수로 폴백.
 */
function numerologyFoldCard(birth, date, pack) {
  const pd = personalDayNumber(birth, date);
  const card = el('div', 'today-fold__mini today-fold__mini--numer stack--tight');
  if (pd != null && pack && pack.personalDay && pack.personalDay[String(pd)]) {
    const entry = pack.personalDay[String(pd)];
    card.appendChild(el('div', 'today-fold__mini-eyebrow t-caption', `${t('today.numerology')} · ${t('numer.personalDay')}`));
    const figure = el('div', 'today-fold__mini-figure');
    figure.appendChild(el('span', 'today-fold__mini-num num', String(pd)));
    if (entry.label) figure.appendChild(el('span', 't-caption t-muted', entry.label));
    card.appendChild(figure);
    const line = pickSeededLine(entry.lines, hashSeed(`personalday:${birth}:${date}`));
    if (line) card.appendChild(el('p', 'today-fold__mini-line t-caption t-muted', line));
    return card;
  }
  // 폴백(부분 생일·팩 부재) — 생명수(생일 기반, 날짜 무관)로 대체.
  const language = getLanguage();
  const nameState = getSelfName();
  const nameStr = typeof nameState === 'string' && nameState !== 'skip' ? nameState : null;
  const num = computeNumerology(birth, nameStr, language);
  card.appendChild(el('div', 'today-fold__mini-eyebrow t-caption', `${t('today.numerology')} · ${t('numer.lifePath')}`));
  const figure = el('div', 'today-fold__mini-figure');
  figure.appendChild(el('span', 'today-fold__mini-num num', String(num.lifePath)));
  if (num.lifePath === 11 || num.lifePath === 22) figure.appendChild(el('span', 't-caption t-muted', t('numer.masterBadge')));
  card.appendChild(figure);
  const lpPool = pack && pack.lifePath ? pack.lifePath[String(num.lifePath)] : null;
  const lpLine = pickSeededLine(lpPool, hashSeed(`numer:lifepath:${birth}:${num.lifePath}`));
  if (lpLine) card.appendChild(el('p', 'today-fold__mini-line t-caption t-muted', lpLine));
  return card;
}
function starsignFoldCard(birth, date, pack) {
  const sign = starSign(birth);
  const card = el('div', 'today-fold__mini today-fold__mini--star stack--tight');
  card.appendChild(el('div', 'today-fold__mini-eyebrow t-caption', `${t('today.starsign')} · ${t('sign.' + sign)}`));
  const pool = pack && pack.signs ? pack.signs[sign] : null;
  const line = pickSeededLine(pool, hashSeed(`starsign:${sign}:${date}`));
  if (line) card.appendChild(el('p', 'today-fold__mini-line t-caption t-muted', line));
  return card;
}

/**
 * fold ④ 타로 카드 — 카드 비주얼 + 이름/방향 + 의미 한 줄 + 키워드 칩. tarotSection 과 동일 draw·팩 소비(재구성만).
 * ★ 키워드 칩 = tarot 팩 `cards.<key>.keywords`(로케일 네이티브·순수 표시) — 없으면 생략(graceful).
 */
function tarotFoldCard(birth, date, pack) {
  const { card: cardKey, reversed } = drawTarot(birth, date);
  const info = pack && pack.cards ? pack.cards[cardKey] : null;
  const wrap = el('div', 'today-fold__tarot');
  const visual = el('div', 'today-fold__tarot-visual');
  visual.setAttribute('aria-hidden', 'true');
  wrap.appendChild(visual);
  const body = el('div', 'today-fold__tarot-body stack--tight');
  body.appendChild(el('div', 'today-fold__mini-eyebrow t-caption', t('today.tarot')));
  const name = info && info.name ? info.name : '';
  const orient = t(reversed ? 'tarot.reversed' : 'tarot.upright');
  body.appendChild(el('div', 'today-fold__tarot-name t-body', name ? `${name} (${orient})` : t('today.tarot')));
  const meaning = info ? (reversed ? info.reversed : info.upright) : '';
  if (meaning) body.appendChild(el('p', 't-caption t-muted', meaning));
  const kws = info && Array.isArray(info.keywords)
    ? info.keywords.filter((k) => typeof k === 'string' && k && !k.includes('[VI-TODO]'))
    : [];
  if (kws.length) {
    const chips = el('div', 'today-fold__tarot-chips');
    for (const kw of kws) chips.appendChild(el('span', 'today-fold__tarot-chip t-caption', kw));
    body.appendChild(chips);
  }
  wrap.appendChild(body);
  return wrap;
}

/**
 * REQ-7(1d) 오늘의 다른 흐름 fold(컴프 4카드). bored/기본 today 결과에서 mountToday 요약 뒤·공유 앞에 삽입.
 * @param {string} birth 'YYYY-MM-DD'
 * @param {string} date  'YYYY-MM-DD'
 * @param {{sajuPack:object, numerologyPack:object, starPack:object, tarotPack:object}} packs
 * @returns {HTMLElement} details.today-fold(기본 접힘)
 */
/**
 * fold ④ 대체 — 그날 뽑은 **리추얼 카드**. 안 뽑았거나 팩이 없으면 `null`(호출부가 타로로 폴백).
 * 표시는 카드 이름 한 줄뿐이다 — 관찰문 전문은 `#/ritual` 소관(같은 문장을 두 곳에 안 쓴다).
 */
function ritualFoldCard(date, ritualPack, onGo) {
  const done = getRitual(date);
  // 0449 §5-3: 걸음 ④ 를 마친 날, 고른 리추얼이 없으면 기존 타로로 폴백한다.
  if (homeTodayDone() && !(getRitual(todayStr())?.picked)) return null;
  // ★D-R2-1 조건 1 이행(2026-08-11) — **「fold 타로가 빠진 자리 처분」**.
  //   원문은 「대체」였는데 첫 구현이 **덧씌움**(뽑은 날만)이라 **안 뽑은 날 그 자리가 비어 있었다**.
  //   그래서 `#/ritual` 진입점이 **0** 이었다(라우트만 있고 사용자는 못 갔다 · 표 ㉑).
  //   → 처분: **안 뽑음 = 리추얼 진입**(비우지 않는다) · **스킵 = 기존 타로**(오늘 리추얼을 안 하기로 한 것).
  //   새 UI 를 만들지 않는다 — **같은 fold 카드 골격에 상태 하나**만 더한다.
  if (!ritualPack) return null;
  if (!done) {
    const wrap = el('div', 'today-fold__tarot tap');
    wrap.setAttribute('role', 'button');
    wrap.setAttribute('tabindex', '0');
    const visual = el('div', 'today-fold__tarot-visual');
    visual.setAttribute('aria-hidden', 'true');
    wrap.appendChild(visual);
    const body = el('div', 'today-fold__tarot-body stack--tight');
    body.appendChild(el('div', 'today-fold__mini-eyebrow t-caption', t('ritual.oneCard')));
    body.appendChild(el('div', 'today-fold__tarot-name t-body', t('ritual.foldEntry')));
    body.appendChild(el('p', 't-caption t-muted', t('ritual.foldEntrySub')));
    wrap.appendChild(body);
    const go = () => onGo && onGo();
    wrap.addEventListener('click', go);
    wrap.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    return wrap;
  }
  if (!done.picked) return null;   // 스킵한 날 = 기존 타로(폴백)
  const card = ritualPack.cards.find((x) => x && x.id === done.picked);
  if (!card) return null;
  const wrap = el('div', 'today-fold__tarot');
  const visual = el('div', 'today-fold__tarot-visual');
  visual.setAttribute('aria-hidden', 'true');
  wrap.appendChild(visual);
  const body = el('div', 'today-fold__tarot-body stack--tight');
  body.appendChild(el('div', 'today-fold__mini-eyebrow t-caption', t('ritual.oneCard')));
  body.appendChild(el('div', 'today-fold__tarot-name t-body', card.name));
  wrap.appendChild(body);
  return wrap;
}

function genericTodayFold(birth, date, packs) {
  const d = document.createElement('details');
  d.className = 'today-fold';
  d.setAttribute('data-comp-pending', '1d-fold');

  const summary = document.createElement('summary');
  summary.className = 'today-fold__summary tap';
  summary.appendChild(el('span', 'today-fold__summary-title t-body', t('today.more')));
  summary.appendChild(el('span', 'today-fold__summary-sub t-caption t-faint', t('today.moreSub')));
  const chev = el('span', 'today-fold__chev');
  chev.setAttribute('aria-hidden', 'true');
  summary.appendChild(chev);
  d.appendChild(summary);

  const body = el('div', 'today-fold__body');
  body.appendChild(sajuDetailCard(birth, packs.sajuPack));
  const row2 = el('div', 'today-fold__row2');
  row2.appendChild(numerologyFoldCard(birth, date, packs.numerologyPack));
  row2.appendChild(starsignFoldCard(birth, date, packs.starPack));
  body.appendChild(row2);
  // ★충돌 13b① — **같은 날 카드가 둘이면 안 된다.** 리추얼을 뽑은 날은 그 카드가 정본이고,
  //   안 뽑은 날에만 종전 `drawTarot(birth,date)` 가 그린다(뽑기 전 사용자 = 렌더 바이트 동일).
  const _rit = ritualFoldCard(date, packs.ritualPack, () => { location.hash = '#/ritual'; });
  body.appendChild(_rit || tarotFoldCard(birth, date, packs.tarotPack));
  body.appendChild(el('p', 'today-fold__note t-caption t-faint', t('today.foldNote')));
  d.appendChild(body);
  return d;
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
/* 오행 관계 키(엔진 element 축) → 온도 레벨. ★순수·key 값에만 의존(같은 페어=같은 레벨=결정론).
 * 상생(서로 북돋음)=warm · 상극(밀당 긴장)=spark · 동일 결=easy · 그 외/중립=calm. */
const DATE_TEMP_LEVEL = {
  aFeedsB: 'warm',
  bFeedsA: 'warm',
  aControlsB: 'spark',
  bControlsA: 'spark',
  same: 'easy',
  neutral: 'calm',
};
/* 레벨별 게이지 채움 범위(표시 전용·엔진 미변경). 밴드 내 결정론 값 = web hashSeed
 * (axisDisplayScore 선례와 동일 방식) → 같은 페어·날이면 동일 퍼센트. */
const DATE_TEMP_RANGE = { warm: [70, 85], spark: [58, 72], easy: [62, 78], calm: [45, 60] };
function dateTempPercent(level, sortedKey, ctx) {
  const [lo, hi] = DATE_TEMP_RANGE[level] || DATE_TEMP_RANGE.calm;
  const span = hi - lo + 1;
  const h = hashSeed('datetempbar:' + sortedKey + ':' + ctx);
  return lo + (((h % span) + span) % span);
}
/**
 * 블록③: 오늘의 온도 — 라이브 컴프(2026-07-17 §E 회신) 구조: 레벨 라벨(큰 값) + 짧은 캡션 + 무드 게이지.
 * ★ 엔진=데이터 공급자(v6 개정2): element 축 key → 레벨(순수 매핑) · 캡션은 콘텐츠 팩 결정론 픽 ·
 *   퍼센트는 표시 전용 hashSeed. 신규 엔진·시드 0(격리 salt `date:temp:`/`datetempbar:`).
 * ★ 기존 긴 dateTemp 문단 풀은 컴프에 자리가 없어 미표시(팩엔 보존 — 부채로 문서화).
 */
function dateTempSection(rax, sortedKey, ctx, axesPack) {
  const elAxis = rax && Array.isArray(rax.axes) ? rax.axes.find((a) => a.axis === 'element') : null;
  const key = (elAxis && elAxis.key) || 'neutral';
  const level = DATE_TEMP_LEVEL[key] || 'calm';
  const pool =
    axesPack && axesPack.dateTempCaption && Array.isArray(axesPack.dateTempCaption[level])
      ? axesPack.dateTempCaption[level]
      : [];
  const caption = applyLocaleText(
    pickSeededLine(pool, hashSeed('date:temp:' + sortedKey + ':' + ctx)),
    getLanguage()
  );
  if (!caption) return null; // 팩 부재 → graceful 스킵(기존 계약)
  const section = el('section', 'date-temp card stack--tight stack');
  // 정식화(2026-08-02): 라이브 컴프 3c 캡션이 "온도+다가가기 2블록 정식 편입" 으로 바뀌었고
  //   아트보드 안에 COMP-PENDING 마킹이 0회다 → `data-comp-pending="3c"` 제거(마커가 썩어 있었다).
  section.appendChild(el('h2', 'date-temp__title', t('signal.dateTemp.title')));
  const row = el('div', 'date-temp__row');
  row.append(
    el('span', 'date-temp__value', t('signal.dateTemp.level.' + level)),
    el('span', 'date-temp__caption', caption)
  );
  section.appendChild(row);
  // 무드 게이지(단일 지표 · 비교 차트 아님) — 폭은 결정론 퍼센트.
  const track = el('div', 'date-temp__track');
  const fill = el('div', 'date-temp__fill');
  fill.style.width = `${dateTempPercent(level, sortedKey, ctx)}%`;
  track.appendChild(fill);
  track.setAttribute('role', 'img');
  track.setAttribute('aria-label', `${t('signal.dateTemp.title')}: ${t('signal.dateTemp.level.' + level)}`);
  section.appendChild(track);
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
/* R3: dateChemiAxesCard(DOM)의 순수 데이터 등가물 — 컴프 3c 블러 5축 카드(dating.js)에 슬롯 바인딩.
 * 산식·salt·slice 경계 전부 원본과 바이트 동일(퍼널 경계 불변) · DOM 0. */
function dateChemiRows(rax, sortedKey, ctx) {
  const order = RELAXES_ORDER.date || RELAXES_AXES;
  const byAxis = new Map((rax && Array.isArray(rax.axes) ? rax.axes : []).map((a) => [a.axis, a]));
  const rows = order.map((axis, i) => {
    const a = byAxis.get(axis);
    const dir = a ? axisDirection(axis, a.key) : 'flat';
    const band = dir === 'up' ? 'good' : dir === 'down' ? 'caution' : 'mid';
    const score = axisDisplayScore(dir, axis, sortedKey, ctx);
    return { label: t('signal.dateChemi.axis.' + DATE_CHEMI_LABEL_KEYS[i]), band, score };
  });
  // rows(5축 전량)는 가산 반환 — 6d 소프트잠금 해금(room-unlock)이 "동일 표시 산식"으로 5축을 그린다.
  //   퍼널 경계(공개 2 / 잠금 3)는 publicRows·lockedCount 그대로(무접촉).
  return { rows, publicRows: rows.slice(0, 2), lockedCount: Math.max(0, rows.length - 2) };
}

/* 블록④: 오늘 다가가기 좋은 순간 — daily-people(partner 셀) 결정론 픽(:approach salt 재사용).
 * ★ curious 와 동일 salt·동일 pickDailyPeopleLine — 신규 salt/콘텐츠 0, curious 렌더 무접촉(순수 읽기). */
function dateApproachSection(dailyPack, band, aId, bId, ctx) {
  const line = pickDailyPeopleLine(dailyPack, band, 'partner', aId, bId, ctx, ':approach');
  if (!line) return null;
  const section = el('section', 'date-approach card stack--tight stack');
  // 정식화(2026-08-02): 컴프 3c 가 이 블록을 정식 편입했다 → 마커 제거.
  //   ⚠️ 남은 것은 **컴프 질문이 아니라 코드 배치**다 — 이 섹션은 여전히 app.js 소유이고
  //     매니페스트도 그렇게 선언한다(`3c 먼저 다가가기 좋은 순간` owner:'app'). dating.js 로 옮기는 건 별건.
  section.appendChild(el('h2', 't-h2', t('signal.dateApproach.title')));
  section.appendChild(el('p', 't-caption t-muted', t('signal.dateApproach.sub')));
  section.appendChild(el('p', 't-body', line));
  return section;
}

/* ── 오늘 결과 시그니처 3요소(콤프 1d 632-691) — 표시 계층만·엔진/시드 무접촉 ──
 * 모두 기존 계산 출력을 "읽기만" 한다: sajuProfile.counts(도넛)·personToMeet/generatePairwise
 * (만나면 좋을 사람)·goodDirection/daily.timeline(방향·시간 칩). 신규 엔진/시드 0. */

/* #1 오행 밸런스 도넛(콤프 644-659) — elementWheel(심심 전속·재사용) + 5행 범례.
 * counts 는 sajuProfile(birth, hour).counts(접힌 "사주 오행" 섹션과 **동일 출처**).
 *   ⚠️★2026-09-03(`0170` 조건 2-3)까지 이 줄은 「동일 출처」라고 적혀 있었지만 **코드는 3주로 세고 있었다**
 *     (`buildTodayCtx` 가 `sajuProfile(birth)`). 주석이 맞고 코드가 틀린 자리였다 — 코드를 주석에 맞췄다. 범례 도트=primary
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
 * ⛔ 성별은 **더 이상 묻지 않는다**(지시 `0164` §3) — 우정 한 줄은 항상 `friend.neutral` 이다.
 * ★ 결정론(시드 계약 무접촉): 우정 콘텐츠 픽은 hashSeed('friend:...:'+정렬페어+':'+ctx) 격리
 *   인덱스(같은 페어/날 동일). generatePairwise/relationAxes 의 기존 시드는 그대로 재사용. */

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

/* 우정 한 줄 — ★**성별을 묻지 않는다**(지시 `0164` §3). 항상 `friend.neutral` 이다.
 * 예전엔 self·상대 성별을 받아 `sameGender`/`diffGender` 를 골랐지만, 그 둘은 실측상
 * **직접 진입에서 한 번도 안 나왔고**(`0161`) 성별을 바꿔도 화면이 **0자** 바뀌었다(`0163`).
 * ⇒ 입력을 없애고 `neutral` 로 고정한다. ★**시드 문자열은 그대로다**(`friend:gender:…:neutral`)
 *   — 예전에도 미질문 상태의 기본이 이 문자열이었다(결정론 무접촉). */
function friendNeutralSection(friend, sortedKey, ctx) {
  const line = pickSeededLine(friend && friend.neutral, hashSeed('friend:gender:' + sortedKey + ':' + ctx + ':neutral'));
  if (!line) return null;
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('p', 't-body', line));
  return section;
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
  if (!getSelfBirth() || isSelfBirthUnsaved()) return null; // a birth date kept only in memory is not "saved"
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
 * ★**실제로 적어 둔 이름만** — 없으면 빈 문자열(2026-09-02 · 지시 0156 조건 2 · QA-001).
 *
 * `selfDisplayName()` 는 없을 때 `t('me')`(「나」)를 준다 — **표시용 폴백**이라 방 로스터에 보내면
 * 모두가 「나」가 된다. 방으로 나가는 값은 **적어 둔 이름이 있을 때만** 있어야 한다.
 * ⚠️★**이 값은 「화면이 보여 준 것」과 같아야 한다** — QA-001 의 뿌리가 그 어긋남이었다(§A 참조).
 * @returns {string} 이름 또는 ''(미입력·skip)
 */
/**
 * ★★QA-011(2026-09-02 · 지시 0156 조건 5ⓑ) — **결과를 주소가 기억하게**(새로고침 유실 방지).
 *
 * 실측(`_workspace/0156/qa011-probe.txt`): `#/today`·`#/couple`·`#/curious` 셋 다 결과를 연 뒤
 * 새로고침하면 **입력 폼으로 돌아간다**(주소는 그대로였다).
 *
 * ⚠️★**`history.replaceState` 를 쓴다** — `location.hash = …` 는 `hashchange` 를 쏘고 라우터가
 *   화면을 **다시 그린다**(방금 연 결과가 사라진다). 주소만 갈아 끼우고 렌더는 건드리지 않는다.
 * ⚠️★**개인정보는 주소에 안 싣는다** — 이 함수가 다루는 것은 **`r=1` 같은 표식**뿐이다.
 *   2인 결과(`couple`·`curious`)는 상대 생년월일이 상태라 **주소에 못 싣는다**(보고 §C-2 · 감독 판정 요청).
 * @param {string} name 파라미터 이름
 * @param {string} value 값
 */
function markHashParam(name, value) {
  if (typeof location === 'undefined' || typeof history === 'undefined') return;
  if (typeof history.replaceState !== 'function') return;
  const raw = location.hash || '';
  const [path, qs = ''] = raw.replace(/^#/, '').split('?');
  const params = new URLSearchParams(qs);
  if (params.get(name) === value) return; // 이미 그 값이면 아무것도 안 한다
  params.set(name, value);
  history.replaceState(history.state, '', `#${path}?${params.toString()}`);
}

/**
 * ★★**결과가 열려 있었다는 사실 + (필요하면) 그 입력**을 남긴다 — QA-011 (지시 0158 조건 1ⓑⓒ).
 *
 * ★**부르는 방식은 하나다**(조건 1ⓒ · 「두 벌 만들지 마라」): 어느 화면이든 `resumeSave(route, state)`
 *   로 남기고 `resumeLoad(route)` 로 되찾는다. **다른 것은 저장 자리뿐**이다:
 *   · `#/today` — 남길 입력이 **없다**(전부 로컬 프로필에서 다시 나온다) ⇒ 주소의 `r=1` 만.
 *   · `#/couple`·`#/curious` — 상태가 **상대 생년월일**이다 ⇒ ⛔**주소에 안 싣는다**(감독 판정 §4ⓐ).
 *     주소엔 `r=1` 만 남기고 값은 **`sessionStorage`** 에 — 주소·기록·공유 링크에 안 남고 탭을 닫으면 사라진다.
 * ⚠️★**방침 문안이 한 줄 필요하다**(§1(5)가 `localStorage` 만 이름으로 든다) — **감독 자리**(보고 §A-3).
 * @param {string} route 라우트 키('couple'·'curious'…)
 * @param {object|null} [state] 되살릴 입력(없으면 주소 표식만)
 */
function resumeSave(route, state) {
  markHashParam('r', '1');
  if (!state) return;
  try {
    sessionStorage.setItem(`lumi:resume:${route}`, JSON.stringify(state));
  } catch {
    /* private mode·quota → 주소 표식만 남는다(새로고침 복원만 안 될 뿐 회귀 0) */
  }
}

/**
 * 되살릴 입력을 꺼낸다. **한 번 쓰고 지우지 않는다** — 새로고침을 여러 번 해도 살아야 하기 때문이다
 * (탭을 닫으면 `sessionStorage` 가 알아서 지운다).
 * @param {string} route
 * @returns {object|null}
 */
function resumeLoad(route) {
  try {
    const raw = sessionStorage.getItem(`lumi:resume:${route}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function selfRealName() {
  const n = getSelfName();
  return n && n !== 'skip' ? n : '';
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
  const birthText = birthLabelOf(birth, getSelfBirthCal(), (b) => b, t); // Q-3 — 음력 사용자 = 「음력 YYYY.MM.DD」(양력 = 그대로)
  const btn = el('button', 'card self-chip tap');
  btn.type = 'button';
  btn.setAttribute('aria-label', `${display} · ${birthText} · ${t('signal.selfChipEdit')}`);
  if (label) btn.appendChild(el('span', 'self-chip__label t-caption t-muted', label));
  const row = el('div', 'self-chip__row');
  row.appendChild(el('span', 'self-chip__name t-h2', display));
  row.appendChild(el('span', 'self-chip__birth t-caption t-muted num', birthText));
  btn.appendChild(row);
  btn.appendChild(el('span', 'self-chip__edit t-caption', t('signal.selfChipEdit')));
  btn.addEventListener('click', () => {
    location.hash = '#/settings';
  });
  return btn;
}

/* ══════════════════════════════════════════════════════════════════════
 * R3 개정3 step4 — 결과 4종 ctx 빌더(순수 데이터 조립 · DOM 0 · 엔진/시드/freeze 읽기만).
 * web/screens/{today,friend,work,dating}.js 가 소유한 컴프 마크업에 값만 주입한다.
 * Option B(R3 §0): 기존 DOM 섹션빌더는 호출하지 않는다 — 동일 엔진/콘텐츠 출력을 데이터로만
 * 다시 읽는다(로직 중복이 아니라 같은 순수 원천 함수의 또 다른 소비자).
 * ══════════════════════════════════════════════════════════════════════ */

/* ment 셀의 {A}/{NAME} 슬롯 → 주어 치환(ActionMentCard.js fillName 과 동일 규약). */
function fillMentName(text, name) {
  if (text == null) return '';
  return String(text).replace(/\{(?:A|NAME)\}/g, name || '');
}
/* ment 텍스트 완전 해소 — ActionMentCard.js resolveDisplay 와 동일 순서:
 * 슬롯→이름(받침 확정) → applyLocaleText(조사쌍 은/는·이/가·을/를·와/과 해소). 모듈은 순수 렌더
 * (치환 없음)이므로 ctx 조립 시점에 미리 완전 해소해 넣는다. */
/**
 * 로케일 스텁([VI-TODO]) 판정 — **마커를 걷어내면 아무것도 안 남는** 셀인가.
 *
 * ★왜 필요한가(2026-07-29): vi 팩은 미번역 셀을 `[VI-TODO] <ko 텍스트>` 또는 `[VI-TODO]` 단독으로
 *   둔다(B8 부채·승인된 규약). 앞의 형태는 내용이 있어 기존대로 노출하지만, **단독 마커**는 화면에
 *   문자 그대로 `[VI-TODO]` 만 찍힌다 — 사용자에게 의미 0인 노이즈다.
 *   scenario.work.ment 는 `copy`·`line` **양쪽 8셀 전부** 마커이고 5~8번은 단독 마커다.
 * @param {string} [v]
 * @returns {boolean} 마커 제거 후 빈 문자열이면 true
 */
function isStubOnly(v) {
  return !String(v == null ? '' : v).replace(/\[VI-TODO\]/g, '').trim();
}

/**
 * 표시용 행동 문구 선택 — 우선순위 필드가 스텁 단독이면 다음 필드로, 전부 스텁이면 ''.
 * @param {{copy?:string, line?:string}|null} cell
 * @param {string[]} order 필드 우선순위(예: ['copy','line'])
 * @returns {string}
 */
function pickMentField(cell, order) {
  if (!cell) return '';
  for (const k of order) if (!isStubOnly(cell[k])) return cell[k];
  return '';
}

/* 문장 속 상대 이름 — 닉네임이 비었거나 공백이면 「이 사람」(i18n). 표시·복사 전용이며 저장 닉네임·Person·ID·캐시키에는 쓰지 않는다. */
function sentencePersonName(nickname) {
  if (getLanguage() !== 'ko') return nickname || t('people.anonymous');
  return (typeof nickname === 'string' ? nickname.trim() : '') || t('people.sentenceSubject');
}

// Keep nickname provenance for vi sentence labels; never change the stored person or header.
function partnerSentenceName(nickname, person) {
  if (getLanguage() !== 'vi') return nickname;
  const labels = reportNameLabels({ sentence: true });
  return reportSentencePair({ b: person || { nickname } }, labels).b.nickname;
}

function resolveMentText(text, name) {
  return applyLocaleText(fillMentName(text, name), getLanguage());
}

/* 오늘 최고 케미 저장 사람(데이터만) — todayMeetTopPerson(DOM)과 동일 산식(memo 키 동일). */
function todayMeetTopPersonData(self, date) {
  const saved = excludeSelfDuplicates(listPeople().filter((p) => p && p.birth)); // G3: self 중복 제외
  if (saved.length === 0) return null;
  const enginePack = { chemistry: [] };
  const sortedIds = saved.map((p) => personFromRaw(p).id).sort().join(',');
  return memo(`today-meet:${date}:${self.id}:${sortedIds}`, () => {
    let best = null;
    for (const raw of saved) {
      const pw = generatePairwise(self, personFromRaw(raw), date, enginePack);
      if (!best || pw.score > best.score) {
        // v7 §A 위반 V1 처분(요약+링크): 표시 축소용 raw.id 를 실어 보냄(점수 계산·memo 키 무접촉).
        best = { id: raw.id, nickname: raw.nickname || t('people.anonymous'), score: pw.score, band: pw.band };
      }
    }
    return best;
  });
}

/* 오늘(1d) — today.js todayHtml ctx 계약.
   `lead`(R1 W3 C3) = web/leadBlock.js buildLead() 결과 또는 null. null 이면 리드 블록 전체가
   생략되고 히어로는 종전대로 daily.fragments.overall 이다(팩 404 graceful). **1d 전속**. */
function buildTodayCtx({ daily, self, date, birth, scenarioPack, lead = null }) {
  const score = daily && daily.scores ? daily.scores.overall : 0;
  const band = toBand(score);
  const fragment = daily && daily.fragments && daily.fragments.overall ? daily.fragments.overall : '';
  /* ★0170 조건 2-3 — **한 화면에서 오행 분포가 둘이었다.**
   *   도넛은 `sajuProfile(birth)`(3주)로 셌는데, 같은 화면의 접힌 사주 카드(`:1035`)와
   *   fold(`:1392`)는 `sajuProfile(birth, hour)`(4주)다. 생시를 저장한 사용자는 **다른 두 그림**을 봤다.
   *   실측(`_workspace/0170/donut-hour-shift.txt` · 생일 12,784 × 생시 24 = 306,816쌍):
   *     dominant 29.1% · lacking 27.5% · **둘 중 하나라도 49.2%** 가 달랐다.
   *   ⇒ 도넛을 **이미 4주로 세던 두 자리에 맞춘다.**
   *   ★**문구는 안 움직인다** — 문구를 고르는 시드(`:1052` `saju:d:`/`saju:l:`)는 **원래 4주 프로필**을
   *     쓰고 있었다. 이번 수정이 움직이는 것은 **도넛 그림뿐**이다.
   *   ★생시가 없으면 `sajuProfile(birth, undefined)` 가 3주로 폴백 ⇒ 그 사용자는 **바뀌는 것이 0**. */
  const rawHour = getSelfBirthHour(); // number|'unknown'|null
  const profile = sajuProfile(birth, typeof rawHour === 'number' ? rawHour : undefined);
  const counts = profile && profile.counts ? profile.counts : {};
  const statusKey = wheelStatusKey(counts);
  // 도넛 허브 강조어 = 짧은 상태어(컴프 1d "안정적"). 긴 상태 문장은 카드 부제(balanceSub)로.
  //   (이전엔 긴 문장을 허브에 넣어 84px 홀을 넘쳐 오버플로 — V6-6 A 수정.)
  const balanceWord = statusKey ? t('signal.wheel.word.' + statusKey) : '';

  // v7 §A 위반 V1 처분: "오늘 만나면 좋을 사람" = 요약+링크(4d)만. 육합 유형 배지(personToMeet
  //   → summon.line)는 관계 근거 문구 블록이라 제거 — 이름·점수 요약과 #/people/:id 링크만 남긴다.
  const topPerson = todayMeetTopPersonData(self, date);

  const dirKey = goodDirection(self, date);
  const placeChips = [];
  const placePool =
    scenarioPack && scenarioPack.bored && Array.isArray(scenarioPack.bored.place) ? scenarioPack.bored.place : [];
  if (placePool.length) {
    const n = placePool.length;
    const chipOf = (e) => (e && typeof e === 'object' ? e.chip : e);
    const i1 = luckyPlace(self, date, n);
    const c1 = chipOf(placePool[i1]);
    if (c1) placeChips.push(c1);
    if (n > 1) {
      const step = 1 + (hashSeed('today:place2:' + self.id + ':' + date) % (n - 1));
      const c2 = chipOf(placePool[(i1 + step) % n]);
      if (c2) placeChips.push(c2);
    }
  }
  let timeChip = '';
  if (daily && Array.isArray(daily.timeline) && daily.timeline.length > 0) {
    let bestSlot = null;
    for (const s of daily.timeline) {
      if (!s || typeof s.score !== 'number') continue;
      if (!bestSlot || s.score > bestSlot.score) bestSlot = s;
    }
    if (bestSlot && typeof bestSlot.slot === 'string') timeChip = slotLabel(bestSlot.slot);
  }

  const mindPool =
    scenarioPack && scenarioPack.bored && Array.isArray(scenarioPack.bored.mindset) ? scenarioPack.bored.mindset : [];
  const mindsetBody = mindPool.length ? mindPool[mindsetHint(self, date, mindPool.length)] : '';

  const lucky = daily && daily.lucky ? daily.lucky : {};
  const first = (arr) => (Array.isArray(arr) && arr.length > 0 ? arr[0] : '');
  const mentCell = pickActionMentCell('bored', scenarioPack, hashSeed(`ment:bored:${birth}:${date}`));

  return {
    wheelTitle: t('result.today.wheelTitle'),
    wheelHub: t('result.today.wheelHub'),
    copyLabel: t('signal.action.copyLong'),
    score,
    band,
    bandLabel: bandLabel(band),
    fragment,
    lead, // R1 W3 C3 — 있으면 히어로 h1 = lead.heroText · fragment 는 본문 ④ 로 하강
    // 컴프 1d eyebrow = 풀 날짜(로케일 안전 Intl) + t() 접미("오늘의 흐름").
    weekdayCaption: `${fullDateLabel()} · ${t('situation.boredVerb')}`,
    counts: {
      wood: Math.max(0, Math.round(Number(counts.wood) || 0)),
      fire: Math.max(0, Math.round(Number(counts.fire) || 0)),
      earth: Math.max(0, Math.round(Number(counts.earth) || 0)),
      metal: Math.max(0, Math.round(Number(counts.metal) || 0)),
      water: Math.max(0, Math.round(Number(counts.water) || 0)),
    },
    balanceWord,
    balanceSub: statusKey ? t('signal.wheel.status.' + statusKey) : t('today.elementBalanceSub'),
    meet: topPerson
      ? {
          id: topPerson.id,
          name: topPerson.nickname,
          score: topPerson.score,
          band: topPerson.band,
          avatarInitial: firstChar(topPerson.nickname),
        }
      : null,
    meetEmptyLabel: t('today.meetEmpty'),
    directionChip: t('scenario.dir.' + dirKey),
    placeChips,
    timeChip,
    mindsetBody,
    lucky: { color: first(lucky.colors), number: first(lucky.numbers), menu: first(lucky.menus) },
    ment: mentCell ? resolveMentText(pickMentField(mentCell, ['line', 'copy']), t('signal.action.subjectBored')) : '',
    _mentCopy: mentCell ? resolveMentText(pickMentField(mentCell, ['copy', 'line']), t('signal.action.subjectBored')) : '', // 클립보드 우선 copy
  };
}

/* 회사(3b) — work.js workHtml ctx 계약. G-W2(빈 로스터)는 ranking=[] 로 graceful(타이틀만 노출·
 * 컴프 전용 빈상태 변형은 후속 웨이브 부채로 기록).
 *
 * 8e focus 배선: focusKey(진입 칩 · workFocusKey) 는 (a) 할일/피할일/행동 멘트 픽을 격리 salt로
 * 분기시키고(pickWorkFocusContent · 엔진 0수정) (b) 섹션 순서를 hoist 한다(workSectionOrder).
 * focusKey='' (미선택·no-self 폴백 폼) → 레거시 경로 바이트 동일(★freeze). 랭킹/상사(엔진
 * bossForecast)·memo('coworker:…') 캐시 키는 focus 무관 → 그대로 재사용(회귀 0). */
async function buildWorkCtx(person, date, scenarioPack, focusKey = '', detail = null) {
  // G3: self 중복 인물 제외 — "오늘의 사람" 랭킹과 동일 버그의 다른 표면.
  //   self 생일과 같은 인물이 relation:'work' 로 저장돼 있으면 동료 케미 랭킹에 사실상
  //   자기 자신인 "분신" 행이 낀다(정보량 0). 로스터에서는 지우지 않는다.
  //   ※ 점수 오염이 아니다 — 근거는 excludeSelfDuplicates 주석의 ★정정 참조.
  const workPeople = excludeSelfDuplicates(
    listPeople().filter((p) => p && p.birth && p.relation === 'work')
  );
  let ranking = [];
  if (workPeople.length > 0) {
    const language = getLanguage();
    const dpPack = await loadDailyPeoplePack(language);
    const enginePack = { chemistry: [] };
    ranking = workPeople
      .map((p) => {
        const tp = personFromRaw({ id: `p:${p.birth}:${p.nickname || ''}`, birth: p.birth, nickname: p.nickname });
        const key = [person.id, tp.id].sort().join('|');
        const pw = memo(`coworker:${key}:${date}`, () => generatePairwise(person, tp, date, enginePack));
        const cell = dpPack && dpPack[pw.band] && Array.isArray(dpPack[pw.band].work) ? dpPack[pw.band].work : [];
        const seed = hashSeed(`${person.id}-${tp.id}:${date}`);
        const line = cell.length ? cell[((seed % cell.length) + cell.length) % cell.length] : '';
        // v7 §A 위반 3b 처분(요약+링크): raw.id 를 실어 각 행이 #/people/:id(4d) 링크가 되게 한다
        //   (점수 계산·memo 키 무접촉 · line 은 더 이상 렌더 안 함 = 관계 문구 블록 제거).
        return { id: p.id, name: p.nickname || t('people.anonymous'), score: pw.score, band: pw.band, line };
      })
      .sort((a, b) => b.score - a.score)
      .map((r, i) => ({ rank: i + 1, ...r }));
  }

  const work = scenarioPack && scenarioPack.work ? scenarioPack.work : null;
  // 상사 시그널 = focus 픽 대상 아님(엔진 bossForecast 그대로 · 시드 무접촉).
  const bossPool = work && Array.isArray(work.boss) ? work.boss : [];
  const bf = bossForecast(person, date, bossPool.length);
  // 할일/피할일/행동 멘트 = focus 별 분기(미선택이면 workTasks + base ment seed = 레거시 동일).
  const picked = pickWorkFocusContent(person, date, scenarioPack, focusKey);
  const mentCell = picked.mentCell;

  const headline =
    ranking.length > 0
      // The headline adds 「님」, so a nameless coworker takes the report's word, not the list label.
      ? t('result.work.headline', { name: ranking[0].name === t('people.anonymous') ? reportNameLabels({ sentence: true }).otherLabel : ranking[0].name })
      : t('result.work.headlineEmpty');

  return {
    headline,
    ranking,
    workDo: picked.workDo,
    workAvoid: picked.workAvoid,
    boss: bossPool.length ? bossPool[bf.index] : '',
    // ★ 3b(회사)는 컴프가 **행(row) 콜아웃**이다 — 라벨 옆 한 줄에 짧은 행동 구가 들어간다
    //   (컴프 L1924 `오늘의 행동` / `보고는 오전 중에`). 여기에 `cell.line`(문장 2~3개)을 넣으면
    //   내용과 배치가 어긋난다(6h 콜아웃에서 고친 것과 같은 유형).
    //   ★신규 셀 집필 불요: 팩이 이미 짧은 구를 `cell.copy` 로 들고 있다(클립보드용). 그걸 **표시**하면
    //   컴프처럼 "보이는 문구 = 복사되는 문구" 가 되고, 시드·풀·셀 무접촉이라 결정론이 그대로다.
    //   1d·3a·3c 는 컴프가 세로(column) + 긴 문장이라 `cell.line` 유지 — 여기만 스코프한다.
    //   ★ 구조적 상충 주의: `copy` 는 **클립보드 문장이면서 표시 directive를 겸한다**(content/GUIDE.md §14-1).
    //   두 역할의 톤 요구가 달라 풀을 고칠 때 양쪽을 같이 봐야 하고, 이탈이 2셀을 넘으면
    //   표시 전용 셀 분리(원 A안)로 되돌리는 게 맞다. 1줄 상한 = 한글 18자(실측 430px).
    //   ★ vi 폴백: `copy` 가 스텁 단독이면 `line`, 둘 다 스텁 단독이면 '' → 카드 자체 미렌더
    //   (work.js SECTION_BUILDERS.action 가드). 마커가 화면에 찍히는 일 0.
    ment: mentCell ? resolveMentText(pickMentField(mentCell, ['copy', 'line']), t('signal.action.subjectWork')) : '',
    _mentCopy: mentCell ? resolveMentText(pickMentField(mentCell, ['copy', 'line']), t('signal.action.subjectWork')) : '',
    rankTitle: t('result.work.rankTitle'),
    workDoLabel: t('result.work.doLabel'),
    workAvoidLabel: t('result.work.avoidLabel'),
    bossLabel: t('result.work.bossLabel'),
    // 8e: 선택 focus 관련 섹션을 상단으로(미선택 → 기본 순서 = 현행 바이트 동일).
    sectionOrder: workSectionOrder(focusKey),
    ...(detail ? workDetailContext({ ...detail, person, date, scenarioPack }) : {}),
  };
}

/* 친구(3a) — friend.js friendHtml ctx 계약. bondFriendshipSections(DOM)과 동일 salt/픽 로직
 * (softRevealFull 의 소프트잠금 해금 경로와 문구 통일 · DRY 는 salt 재사용으로 보존). */
function splitTitleBody(line) {
  if (!line) return { title: '', body: '' };
  const parts = String(line).split(/(?<=[.!?])\s+/).filter(Boolean);
  if (parts.length >= 2) return { title: parts[0], body: parts.slice(1).join(' ') };
  return { title: parts[0] || String(line), body: '' };
}
async function buildFriendCtx({ score, sortedKey, ctx, partnerName, partner, signals }) {
  const sentenceName = partnerSentenceName(partnerName, partner);
  const scenarioPack = await loadScenarioPack(getLanguage());
  const friend = scenarioPack && scenarioPack.friend ? scenarioPack.friend : null;
  const band = toBand(score);

  const indexLine = bandLinePick(friend && friend.index, score);

  const traitPool = friend && Array.isArray(friend.trait) ? friend.trait : [];
  const traitCards = [];
  if (traitPool.length > 0) {
    const first = pickSeededLine(traitPool, hashSeed('friend:trait:' + sortedKey + ':' + ctx));
    traitCards.push(splitTitleBody(first));
    if (traitPool.length > 1) {
      let second = pickSeededLine(traitPool, hashSeed('friend:trait2:' + sortedKey + ':' + ctx));
      if (second === first) {
        const idx = ((hashSeed('friend:trait:' + sortedKey + ':' + ctx) % traitPool.length) + traitPool.length) % traitPool.length;
        second = traitPool[(idx + 1) % traitPool.length];
      }
      traitCards.push(splitTitleBody(second));
    }
  }

  const todoBody = pickSeededLine(friend && friend.todo, hashSeed('friend:todo:' + sortedKey + ':' + ctx));
  const mentCell = actionMentCellFor('friend', scenarioPack, hashSeed('ment:friend:' + sortedKey + ':' + ctx), signals);

  return {
    partnerName,
    score,
    band,
    indexTitle: t('scenario.sec.friendIndex'),
    indexLine,
    traitCards,
    todoTitle: t('result.friend.todoTitle'),
    todoBody,
    ment: mentCell ? resolveMentText(pickMentField(mentCell, ['line', 'copy']), sentencePersonName(sentenceName)) : '',
    _mentCopy: mentCell ? resolveMentText(pickMentField(mentCell, ['copy', 'line']), sentencePersonName(sentenceName)) : '',
    copyLabel: t('signal.action.copyLong'),
    ctaLabel: t('result.friend.cta', { name: sentencePersonName(sentenceName) }),
    // 컴프 3a 관계 리포트 CTA(인라인 티저 대체) — 조사 해소(와/과)는 화면 직전 로케일 처리.
    reportCtaLabel: applyLocaleText(
      t('result.friend.reportCta', { name: sentencePersonName(sentenceName) }),
      getLanguage()
    ),
    // ⛔ genderHint 를 **내렸다**(지시 `0162` §3ⓐ) — 지킬 수 없는 약속이라 지운다. 대체 문장 없음.
  };
}
/* pickActionMentCell 별칭(가독성 — friend/work/today 공통 호출부 명명 일관). */
function actionMentCellFor(cat, scenarioPack, seed, signals) {
  return pickActionMentCell(cat, scenarioPack, seed, signals);
}

/* 소개팅(3c) — dating.js datingHtml ctx 계약. 퍼널 경계(공개2·잠금3 slice)는 dateChemiRows 그대로. */
function buildDatingCtx({ pairwise, rax, sortedKey, ctx }) {
  const { rows, publicRows, lockedCount } = dateChemiRows(rax, sortedKey, ctx);
  /* ★★2026-08-28(지시 `0114` 조건 1ⓒ) — **열 수 없는 자물쇠는 거짓말이다.**
   *   과금이 꺼지면 돈 낼 방법이 없는데 「남은 분석 3개」를 보여 주고 있었다.
   *   ⇒ 잠금을 **걷고 다섯 축을 다 보여 준다**(광고 모델에서 값은 **보게 하는 것**이다).
   *
   *   ⚠️★**걷기 전에 뒤를 쟀다**(발주 조건): 블러 뒤에 **글자는 있었지만**
   *     그 값은 `dating.js` 의 `LOCKED_AXES` **컴프 상수**(에너지 63·가치관 71·거리감 58)였다 —
   *     ★**진짜 계산값이 아니었다.** 그대로 블러만 벗기면 **가짜 숫자를 진짜처럼** 보여 주게 된다.
   *   ⇒ 그래서 `rows`(실제 계산된 다섯 축)를 통째로 넘긴다. **새 문구 0 · 새 값 0** — 이미 있던 계산이다. */
  /* ★★2026-09-07(지시 `0202` · Kenny 결정) — **리포트는 유료가 아니라 최종이다.**
   *   잠금은 「돈을 내면 열린다」는 뜻이었는데 낼 자리가 없어졌다 ⇒ **항상 다섯 축 전부**.
   *   ⛔플래그를 읽지 않는다(`premiumEnabled` 는 남아 있지만 이 경로의 뜻이 사라졌다). */
  const showAll = true;
  return {
    score: pairwise.score,
    band: pairwise.band,
    headline: t('result.dating.headline'),
    publicRows: showAll ? rows : publicRows,
    lockedCount: showAll ? 0 : lockedCount,
    firstLine: t('couple.dateFirstLine'),
    scoreCaption: t('result.dating.scoreCaption'),
    copyLabel: t('signal.action.copyLong'),
    reportCtaLabel: t('result.dating.reportCta'),
  };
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
  // ★ CW-C R2: 화면 모듈 선택은 **라우트 값만** 본다(screenSituation 은 인자가 1개라 칩을 받을 수
  //   조차 없다). 칩으로 "일이 많아요"(→work)를 골라도 1d 화면이 3b 로 점프하지 않는다.
  const isWork = screenSituation(situation) === 'work';
  let workMode = isWork && flag('v2Category4') && new URLSearchParams(String(location.hash).split('?')[1] || '').get('mode') === 'school' ? 'school' : 'work';
  // ★ CW-C R1: Context 칩은 **지역 상태**로만 산다. `_situation` 전역에 절대 대입하지 않는다
  //   (과거 "party 지뢰" 재현 방지) → 다음 라우트로 새지 않고 결정론이 유지된다.
  let contextChip = null; // CONTEXT_CHIPS key('meet'|'alone'|'busy') · 미선택 = null
  let lastFocusTags = null; // After Context 재계산 시 8e focus 선택 보존
  // W6-2 ①: self 프로필(생일)이 있으면 내 생일 재입력 요구 0. 없으면(데이터삭제·미마이그레이션)
  //   기존 생일 입력 폼 폴백(회귀 0).
  const hasSelf = !!getSelfBirth();
  const selfDisplay = selfDisplayName();

  const note = el('p', 'form-note');
  note.hidden = true;

  // R3 개정3: 결과 4종 바인드 모듈(오늘=today.js·회사=work.js)이 뒤로·카테고리·마스코트·공유를
  //   컴프 verbatim 마크업 안에 전부 소유 → bareResult(외부 head/bar 렌더 0).
  let sharePerson = null; // reveal 시점의 self Person(공유 카드용 · birth/id 미유입)
  let cta = null; // 폼 모드(인라인 진입)에서만 존재 — 모듈 진입(work-entry)은 모듈이 submit 소유
  let input = null; // no-self 폴백 폼에서만 존재
  const rv = createResultView(wrap, {
    situation,
    onBack: () => {
      if (cta) cta.textContent = t('today.reveal');
      // Work result Back: drop r=1, or a reload jumps straight to the result again.
      if (isWork) {
        const q = new URLSearchParams(String(location.hash).split('?')[1] || '');
        q.delete('r');
        q.delete('talk');
        const pushed = history.state?.workStep === true;
        history.replaceState(null, '', `#/today?${q}`);
        if (pushed) history.back(); // same address below, so the screen is not drawn again
      }
    },
    bareResult: true,
  });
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

  // An opened work result or chat is its own history step: phone Back returns to the drawer list.
  // A restored result (`r=1` already there) has its step from before the reload.
  const pushWorkStep = (mark = '') => {
    const [, query = ''] = String(location.hash).split('?');
    if (!isWork || !hasSelf || history.state?.workStep || ['r', 'talk'].some((key) => new URLSearchParams(query).has(key))) return;
    history.pushState({ workStep: true }, '', `${location.hash}${mark}`);
  };

  // 8e: 진입 모듈이 넘긴 focus 태그(회사만) → 정규 focusKey. 폼 폴백/기타 카테고리 → ''(레거시).
  const doReveal = async (focusTags) => {
    lastFocusTags = focusTags;
    const focusKey = isWork ? workFocusKey(workMode === 'school' ? ['focus'] : focusTags) : '';
    // ★ CW-C C-3: 엔진 인자·캐시 키에 쓸 실효 상황 = 칩이 있으면 칩, 없으면 라우트 렌즈.
    //   칩 미선택이면 resolveDailySituation 이 situation 을 **가공 없이 그대로** 돌려주므로
    //   시드·캐시 키 문자열이 레거시와 바이트 동일하다(freeze · 북마크 동결).
    const effectiveSituation = resolveDailySituation(situation, contextToSituation(contextChip));
    // 칩/모듈 모드: 생일/생시는 SSOT(getSelfBirth/getSelfBirthHour) — 재입력 없음. 폼 모드: 폼 값.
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
      // 0362 F3 — 칸 인라인 오류가 선 갈래는 폼 노트 0(한 자리에 한 피드백).
      if (input.validate() === 'error') { note.hidden = true; note.textContent = ''; return; }
      note.hidden = false;
      note.textContent = t(birthNoteKey(birth)); // C199 — 사유별
      return;
    }
    if (input) { // Q2-207 / K-032 — 폼 모드의 「나」 생일 = 나라 하한(KR 13 · VN 16). 칩 모드 생일은 저장 때 이미 검증됐다.
      const ageNote = await selfAgeNote(birth);
      if (ageNote) { note.hidden = false; note.textContent = ageNote; return; }
    }
    note.hidden = true;

    const date = todayStr();
    const language = getLanguage();
    const user = getSoloUser(birth, { language, country: getCountry(), today: date });
    /* ★생일 없는 첫 사용자의 착지(판정 `0323` §6-A 1 · `0326` §5-B) — 폼(v1)은 그대로 · **제출 뒤**만
     *   `todayShell` 에 맡긴다. 위 `getSoloUser` 가 생일을 저장했으므로(부산물 · 불변 #5) 주소가 무상황·심심이면
     *   v2 오늘 면으로 다시 그린다 — 같은 날 같은 사람이 「오늘」을 두 엔진으로 받지 않게(다시 방문과 같은 답).
     *   회사·그 밖 `?s=` 는 아래 v1 결과 그대로(주소가 정본 · 전역 `_situation` 으로 가르지 않는다). */
    if (input && todayShell(parseQuery(String(location.hash).split('?')[1] || ''), true) === 'v2') {
      markCoreComplete(); // v2 는 계측 0(14장) — 도달한 사람을 drop_off 로 세지 않는다
      mount();
      return;
    }

    // W1-4: 결과 슬롯 스켈레톤(레이아웃 시프트 방지) — 팩 로드 동안 회색 박스.
    resultSlot.replaceChildren(loadingSkeleton());
    // v5 §B: 뷰 스왑 — 입력 폼을 결과 뷰로 전면 교체(같은 라우트). 요약 칩 = 나 · 카테고리.
    rv.reveal(`${selfDisplayName()} · ${situationLabel(situation) || t('today.title')}`);
    pushWorkStep();
    // ★QA-011(0156 조건 5ⓑ) — 주소가 「열려 있음」을 기억한다 → 새로고침해도 결과로 돌아온다.
    //   ⚠️생일·이름은 안 싣는다(전부 로컬 프로필에서 다시 나온다).
    resumeSave('today'); // ★남길 입력이 없다 — 주소 표식만(공통 진입점)
    // The work focus is not in the address: keep it in this tab so a reload gives the same lines.
    if (isWork) resumeSave('work-focus', { tags: focusTags || [] });
    _todayRendered = { hash: location.hash, date: todayStr() }; // an open result also refreshes after midnight

    // W1-4: 콘텐츠 팩을 Promise.all 로 병렬 로드(기존 순차 await 워터폴 제거). 각 도메인
    // 독립 graceful — 404/빈이면 엔진이 빈 fragment/분포/섹션으로 폴백(회귀 0). scenario 는
    // bored/work 분기에서만 쓰지만 미리 병렬 로드(캐시 히트 시 무비용·워터폴 0).
    const [pack, sajuPack, starPack, zodiacPack, tarotPack, numerologyPack, scenarioPack, discoveryPack, ritualPack, leadPack] =
      await Promise.all([
        loadFortunePack(language),
        loadSajuPack(language),
        loadStarsignPack(language),
        loadZodiacPack(language),
        loadTarotPack(language),
        loadNumerologyPack(language),
        loadScenarioPack(language),
        loadDiscoveryPack(language), // CW-C W-B: 왜? 접기 · 내일 예고(404 → null → 블록 생략)
        loadRitualPack(language), // W3 충돌 13b①: 뽑은 날은 fold 타로를 리추얼 카드로 대체
        // R1 W3: L1 리드 팩. **소비는 today 분기 전속**이지만 로드는 여기서 병렬로 한다
        //   (분기 안에서 await 하면 워터폴). 3b 는 이 값을 읽지 않으므로 렌더 바이트 동일.
        loadLeadPack(language),
      ]);

    // Work drawers, fortune pack failed to load: say so with a retry instead of an empty result.
    if (situation === 'work' && flag('v2Category4') === true && !pack.fragments.length) {
      showScenarioMissing(resultSlot, () => doReveal(focusTags));
      return;
    }

    // 불변 #3(갱신): 데일리 시드 = hashSeed(birth:date) → memo 키도 birth 포함(생일 바뀌면 재계산).
    // WAVE B: 상황(situation)도 캐시 키·엔진 인자에 반영 → 같은 생일/날짜라도 상황별 완전 차등.
    // ★ CW-C R3: 캐시 키에 실효 상황(칩 반영)을 반드시 포함 — 누락하면 칩을 바꿔도 옛 결과가
    //   돌아와 "죽은 컨트롤"이 된다. 미선택 시 situationCacheKeyPart(effective) === (situation||'').
    const daily = memo(`today:${user.id}:${birth}:${date}:${situationCacheKeyPart(effectiveSituation)}`, () =>
      generateDaily(user, date, pack, undefined, effectiveSituation)
    );

    // R3 개정3: 결과 4종 모듈이 자체 공유 버튼(하단 "오늘 결과 공유하기"/상단 "공유")을 소유 —
    //   handlers.onShare 로 배선(아래). 대상 = self 최고 케미 유형(★ birth/raw id 미유입).
    sharePerson = personFromRaw({ id: user.id, birth });

    // ── CW-C W-B: 발견 경험 블록(오늘 1d · 회사 3b 공용) ───────────────
    // C-2 근거 자동 일치: 엔진이 픽한 셀의 메타데이터를 돌려주지 않으므로(engine diff 0 계약)
    //   렌더된 히어로 문장을 팩에서 역인덱스로 되찾아 그 셀의 reason 을 쓴다. 미등록(레거시 셀)이면
    //   그날 두드러진 엔진 신호 순(칩 > 개인일 > 시간대 > 오행)으로 폴백한다.
    const discoverySeedKey = `${birth}:${date}:${situationCacheKeyPart(effectiveSituation)}`;
    const discoverySlots = {
      ELEMENT: t(`element.${dayElement(date)}`), // 값의 출처 = 엔진 dayElement(계획 §7)
      PERSONAL_DAY: personalDayNumber(birth, date),
    };
    // ── CW-C W-C: C-4 재계산 기억 ─────────────────────────────────────
    // ★ 사과-사과: 과거 7일도 **오늘과 같은 effectiveSituation** 으로 재계산한다. 오늘만 칩을
    //   끼우고 과거를 무상황으로 계산하면 칩을 바꾸는 행위 자체가 "지난주보다 좋아짐"을
    //   만들어낸다(칩 = 점수 가중이므로 계통 오차 = 거짓 신호).
    // ★ 저장 0: 과거 점수를 localStorage/서버에 쓰지 않는다. memo 는 같은 렌더 세션의
    //   중복 계산만 막는 **인메모리** 캐시다(7일 재계산 실측 0.15ms — 캐시가 없어도 무해).
    const recent = memo(
      `recent:${user.id}:${birth}:${date}:${situationCacheKeyPart(effectiveSituation)}`,
      () =>
        recentTrend({
          user,
          date,
          todayScore: daily.scores && daily.scores.overall,
          pack,
          situation: effectiveSituation,
        })
    );
    const discoverySource = soloReasonSource({
      index: memo(`reasonidx:${language}:${getPackVersion(language, 'fortune')}`, () => buildCellReasonIndex(pack)),
      heroText: daily.fragments && daily.fragments.overall,
      hasContext: !!contextChip,
      personalDay: discoverySlots.PERSONAL_DAY,
      timelineSlot: bestTimelineSlot(daily),
      // ★ W-C 승격: W-B 까지 'recent' 근거는 팩이 선언한 라벨뿐이었다. 이제 실제 재계산이
      //   근거를 뒷받침한다 — 화면의 "지난주보다…" 문장과 접기의 근거가 같은 계산에서 나온다.
      recentTrend: recent && recent.trend,
    });
    const tomorrowNote = tomorrowNoteFor({ pack: discoveryPack, date });
    // C-4 문장(그래프 없음 · 결과 상단 = "문장 먼저"). 추세가 없으면(표본 0) 조용히 생략.
    const recentNote = recentNoteFor({
      pack: discoveryPack,
      trend: recent && recent.trend,
      seedKey: discoverySeedKey,
      samples: recent && recent.samples, // 표시 전용 점 개수(컴프 turn-12 12a) — 값·기간 미노출
    });

    // REQ-7(1d/3b): 애드혹 섹션 레시피(sectionFactory/TODAY_RECIPE) 폐기 — 오늘=컴프 1d fold(genericTodayFold),
    //   회사=work.js 모듈 전속. self Person 은 두 분기(today/work)가 공유.
    const self = personFromRaw({ id: user.id, birth });
    if (situation === 'work' && !scenarioPack) {
      showScenarioMissing(resultSlot, () => doReveal(focusTags));
      return;
    }
    if (situation === 'work') {
      // R3 개정3 · REQ-7(3b): work.js(컴프 3b·픽셀 0-diff) 바인드 모듈 — 랭킹표·2열·상사·행동을 모듈이 소유.
      //   ★ 범용 사주 오행·지수(coworker/workLuck) "더 보기" 제거(디자인 확정: 회사 결과에 범용 운세 금지).
      //   결과는 랭킹/할일·아껴둘것/상사/행동/저장으로 포커스 종결(§5.3 workGaugeSections MUST-SURVIVE 폐기).
      const person = self;
      const detailed = flag('v2Category4') === true;
      const workCtx = await buildWorkCtx(person, date, scenarioPack, focusKey, detailed ? { daily, fortunePack: pack, mode: workMode } : null);
      const moduleEl = el('div');
      resultSlot.replaceChildren(moduleEl);
      mountWork(moduleEl, workCtx, {
        onBack: rv.back,
        onCopyMent: (event) => {
          copyWithFeedback(event.currentTarget, workCtx._mentCopy);
          track('action_ment_copy', { category: 'work' });
        },
        onShare: () => {
          if (workCtx.workDo) shareWorkCard(workCtx, workMode);
          else if (sharePerson) shareTodayCard(sharePerson);
        },
      });
      const save = soloSaveCta(); // getSelfBirth 없으면 null(선입력 강요 0) → append 가드 필요
      // ★ 3b 는 **리드 무접촉**이다 — `variant` 미전달 = base 풀(현행 경로 바이트 동일).
      //   회사 결과의 `hour` 근거는 타임라인 시간대에서 오므로 `hour.solo`(사주 리드가 저자인
      //   1d 전용)를 넘기면 방향만 반대인 같은 거짓 귀속이 된다(_workspace/55_w3_c4.md §1-2).
      const whyFold = whyFoldFor({
        pack: discoveryPack,
        source: discoverySource,
        seedKey: discoverySeedKey,
        slots: discoverySlots,
      });
      // CW-C: 앵커(A안)는 모듈 히어로 [data-anchor] 에 **그 자리에서** 얹는다(문장 복제 0).
      if (!detailed) anchorIn(moduleEl);
      // C-4 기억 = 결과 바로 아래 문장 1줄 · 왜? 접기 = 히어로 근거 1개(화면당 1) ·
      // 내일 예고 = 항상 최하단(컴프 11d).
      if (detailed) resultSlot.append(...[save].filter(Boolean));
      else resultSlot.append(...[recentNote, whyFold, save, tomorrowNote].filter(Boolean));
      focusResultHeading(moduleEl.querySelector?.('[data-anchor="hero"]'));
    } else {
      // R3 개정3 · REQ-7(1d): today.js(컴프 1d·픽셀 0-diff) 바인드 모듈 — 히어로·오행도넛·만나면·방향칩·
      //   가지면 좋을 생각·럭키·행동·공유를 모듈이 소유. 그 뒤 "오늘의 다른 흐름 더 보기" fold =
      //   컴프 4카드(genericTodayFold: 상세 사주 오행·수비학·별자리·타로). ★ 애드혹 레시피(sectionFactory/
      //   TODAY_RECIPE) 폐기 → fold 는 컴프 고정 구조. 커리어스 서브진입·저장 CTA(심심)는 wrap 레벨 보존.
      // ── DW-2R R1 W3 C3: L1 리드 블록(컴프 13d) — **오늘 1d 전속** ───────────
      // ★ A1급: 히어로 h1 의 **소스가 바뀐다**(daily.fragments.overall → lead.json hero[engine]).
      //   기존 사용자의 그날 1d 히어로 문장은 전부 다른 문장이 된다(의도 · 동결 문서 §L1 143행).
      //   구 총운은 사라지지 않고 **본문 ④** 로 내려간다(today.js) — fortune 팩의 reason 보유
      //   120셀이 사장되지 않게.
      // ★ 생시는 **존재 여부만** 넘긴다(값 미유입 · 시드 미진입 · 로컬 전용 PII).
      const hasHour = typeof getSelfBirthHour() === 'number'; // 'unknown'·null 은 false
      // memo 키에 **상황 + 생시 유무**를 반드시 넣는다 — 빠뜨리면 상태를 바꿔도 옛 픽이 돌아와
      //   죽은 컨트롤이 된다(C-3 캐시 키 규약과 같은 이유). 팩 버전·로케일·칩까지 포함.
      const lead = leadPack
        ? memo(
            `lead:${birth}:${date}:${situationCacheKeyPart(effectiveSituation)}:${contextChip ? 'c' : ''}:`
              + `${hasHour ? 'h' : ''}:${language}:${getPackVersion(language, 'lead')}`,
            () =>
              buildLead({
                pack: leadPack,
                birth,
                date,
                situation: effectiveSituation,
                hasContext: !!contextChip,
                hasHour,
                locale: language,
                t,
              })
          )
        : null;
      // 상단 이유 1줄 ↔ 하단 why fold 가 **같은 엔진**을 가리키게 한다: 히어로 텍스트를
      //   리드 셀 역인덱스로 되짚으면 LEAD_REASON[engine] 이 나온다(reasonSource.js 코드 변경 0 —
      //   `buildCellReasonIndex` 가 이미 셀 배열 shape 를 받는다). 팩 404 면 현행 경로 그대로.
      const todaySource = lead
        ? soloReasonSource({
            index: memo(`leadreasonidx:${language}:${getPackVersion(language, 'lead')}`, () =>
              buildCellReasonIndex(leadHeroCells(leadPack))
            ),
            heroText: lead.heroText,
            hasContext: !!contextChip,
          })
        : discoverySource;
      // `variant:'solo'` 는 **1d 에서만** 넘긴다(3b·6f·보드 미전달 = 기존 바이트 동일).
      //   base `why.zodiac`·`why.hour` 는 2인/타임라인 기준 집필이라 솔로 화면에서 거짓이 된다.
      const whyFold = whyFoldFor({
        pack: discoveryPack,
        source: todaySource,
        seedKey: discoverySeedKey,
        slots: discoverySlots,
        variant: lead ? 'solo' : null,
      });
      const todayCtx = buildTodayCtx({ daily, self, date, birth, scenarioPack, lead });
      const moduleEl = el('div');
      resultSlot.replaceChildren(moduleEl);
      mountToday(moduleEl, todayCtx, {
        onBack: rv.back,
        onCopyMent: (event) => {
          copyWithFeedback(event.currentTarget, todayCtx._mentCopy);
          track('action_ment_copy', { category: 'bored' });
        },
        onShare: () => { if (sharePerson) shareTodayCard(sharePerson); },
        onAddPerson: () => { location.hash = '#/people'; },
      });
      // 심심 진입만 저장 CTA 보존(직접 #/today 는 컴프 1d 순수 유지 — selfSavedHint 자체가 self 없으면 null).
      const save = situation === 'bored' ? soloSaveCta() : null;
      const fold = genericTodayFold(birth, date, { sajuPack, numerologyPack, starPack, tarotPack, ritualPack });
      // CW-C: 앵커(A안) — 모듈 히어로 h1[data-anchor] 을 종이 톤으로 강조 + 캡션(문장 복제 0).
      anchorIn(moduleEl);
      // C-2 밀도(하이브리드): 히어로 근거 접기는 화면당 **1개**. genericTodayFold 안의 근거성
      //   카드(사주·수비학·별자리·타로)가 각자 <details> 를 갖는 건 별개로 허용된다.
      // CW-C C-3 After Context(컴프 11a 소형 변형) — 결과 안에서 칩을 바꾸면 재계산.
      // C-6 내일 예고는 **언제나 마지막**(컴프 11d "모든 결과 화면 최하단").
      // C-4 재계산 기억은 **차트가 아니라 문장**이라 결과 직후에 둔다("문장 먼저" · 지시서 v7).
      resultSlot.append(
        ...[recentNote, whyFold, contextSwitchBlock(), fold, save, tomorrowNote].filter(Boolean)
      );
    }
    trackFortuneReveal(); // fortune_reveal 계측
    markCoreComplete(); // 운세 도달 → drop_off 해제
    if (cta) cta.textContent = t('today.retry');
  };

  /**
   * 컴프 13e — 결과 직전 3~5초 질문 스테이지. 진입 폼을 **교체**하고(§B 뷰 스왑 규약) 결과로 넘긴다.
   * ★칩은 **2택**이다 — `alone`(혼자 보내요)은 **스킵과 중복**이라 안 그린다
   *   (컴프 주석: "「전체」는 스킵 버튼이 담당하므로 중복 항목 없음").
   *   스킵 = 상황 미선택 = 레거시 경로 = `bored` = 배포의 `alone`. **정의(`CONTEXT_CHIPS`)는 보존**한다.
   * ★지연 없음(충돌⑥) — 계산은 0.1ms 급이라 `읽는 중이에요` 펄스를 인위적으로 끌지 않는다.
   */
  const STAGE_CHIP_KEYS = ['meet', 'busy'];
  //   ★호스트는 **호출 시점에** 주입받는다 — `formHost` 는 이 함수보다 아래 스코프에서 선언된다
  //     (선언 순서를 바꾸는 대신 인자로 받는다 · 호이스팅에 기대지 않는다).
  const showContextStage = (host) => {
    mountContextStage(host, {
      chips: STAGE_CHIP_KEYS.map((k) => ({ key: k, label: t(`stage.chip.${k}`) })),
    }, {
      // ★대기 표시는 **대기가 끝나면 반드시 사라져야 한다** — 실렌더에서 잔존이 잡혔다
      //   (`doReveal` 이 결과를 아래에 붙일 뿐 스테이지를 걷어내지 않는다).
      //   `await` 후 호스트를 비운다 = 폼→결과 뷰 스왑(§B)과 같은 규약.
      onPick: async (key) => { contextChip = key; await doReveal(); host.replaceChildren(); },
      onSkip: async () => { contextChip = null; await doReveal(); host.replaceChildren(); },
    });
  };

  // ── CW-C C-3 Context 칩(컴프 11a) ────────────────────────────
  // 스코프: 오늘(1d) 진입 전속. 회사(8e)는 이미 focus 칩을 갖고 있어 이중 칩 금지(계획 §3-1).
  const contextChipDefs = () =>
    CONTEXT_CHIPS.map((c) => ({ key: c.key, label: t(`discovery.context.chip.${c.key}`) }));
  const contextLabel = (key) => (key ? t(`discovery.context.chip.${key}`) : t('discovery.context.none'));
  /** After Context: **무언 교체 금지**(§G v1.5) — 전환 문구 → 새 캐시 키로 재계산 → 재마운트+scrollTop. */
  const changeContext = (key) => {
    contextChip = key || null;
    toast(t('discovery.context.changed'));
    doReveal(lastFocusTags);
  };
  const contextSwitchBlock = () => {
    const block = el('div', 'stack');
    block.appendChild(el('p', 't-body t-muted', t('discovery.context.changeHelp')));
    block.appendChild(buildContextSwitch({
      prefixLabel: t('discovery.context.prefix'),
      currentLabel: contextLabel(contextChip),
      changeLabel: t('discovery.context.change'),
      chips: contextChipDefs(),
      selected: contextChip || '',
      onSelect: changeContext,
    }));
    return block;
  };

  // Company and school drawer chats (Korean only) stand in for the drawer result.
  // A missing pack or a null mount falls back to that result.
  const WORK_TALKS = {
    v2PresentTalk: { load: loadPresentTalkPack, mount: mountPresentTalk },
    v2ExamTalk: { load: loadExamTalkPack, mount: mountExamTalk },
    v2DecideTalk: { load: loadDecideTalkPack, mount: mountDecideTalk },
    v2FocusTalk: { load: loadFocusTalkPack, mount: mountFocusTalk },
    v2ClassTalk: { load: loadClassTalkPack, mount: mountClassTalk },
    v2ProjectTalk: { load: loadProjectTalkPack, mount: mountProjectTalk },
    v2SchoolmateTalk: { load: loadSchoolmateTalkPack, mount: mountSchoolmateTalk },
    v2CollabTalk: { load: loadCollabTalkPack, mount: mountCollabTalk },
  };
  const DRAWER_TALKS = { present: 'v2PresentTalk', collab: 'v2CollabTalk', decide: 'v2DecideTalk', focus: 'v2FocusTalk' };
  // School drawers added beside the exam one. Each is listed only while its chat flag is on.
  const SCHOOL_TALKS = { class: 'v2ClassTalk', project: 'v2ProjectTalk', schoolmate: 'v2SchoolmateTalk' };
  let talkRevision = 0;
  const openWorkTalk = async (name, tags) => {
    const revision = ++talkRevision;
    const language = getLanguage();
    const date = todayStr();
    const birth = getSelfBirth();
    const back = el('button', 'btn btn--ghost tap result-view__back', t('common.backToForm'));
    back.type = 'button';
    const leave = () => { talkRevision += 1; rv.back(); };
    back.addEventListener('click', leave);
    resultSlot.replaceChildren(back, loadingSkeleton());
    rv.reveal();
    pushWorkStep('&talk=1'); // the chat has no `r=1`; this makes its address differ from the list
    try { sessionStorage.setItem('lumi:resume:work-talk', JSON.stringify({ name, tags })); } catch { /* no restore */ }
    // The school results (exam included) also need their shared words and the today screen's chart titles.
    const school = name === 'v2ExamTalk' || Object.values(SCHOOL_TALKS).includes(name);
    const [loadedPack, frame, fortunePack, shared, chartPack, wordings] = await Promise.all([
      WORK_TALKS[name].load(), loadFrameTalkPack(), loadFortunePack(language),
      school ? loadSchoolResultPack() : undefined, school ? loadTalkPack(language) : undefined,
      WORDING_GROUPS[name] ? loadWordingsPack() : undefined,
    ]);
    // The day picks one of the wordings of a sentence; without the list the chat reads its base sentences.
    const pack = withDayWordings(loadedPack, date, rowsOf(wordings, WORDING_GROUPS[name] || []));
    if (revision !== talkRevision || !rv.isRevealed()) return;
    const user = getSoloUser(birth, { language, country: getCountry(), today: date });
    const hour = getSelfBirthHour();
    const body = el('div');
    // The chat draws the back button in its own head row, as on the today screen.
    resultSlot.replaceChildren(body);
    // Hour and calendar only feed the storage stamp; the day's numbers come from the same user as today.
    const mounted = pack && frame && fortunePack && WORK_TALKS[name].mount({
      body,
      person: { ...user, hour: Number.isInteger(hour) ? hour : undefined, cal: getSelfBirthCal() },
      when: date,
      daily: generateDaily(user, date, fortunePack),
      pack,
      frame,
      shared,
      chartPack,
      onBack: leave,
    });
    if (!mounted) return doReveal(tags);
    trackFortuneReveal();
    markCoreComplete();
  };

  // ── 진입 폼 ─────────────────────────────────────────────────
  // R3(V6-6 배선): self 프로필이 있으면 컴프충실 진입 모듈 사용 — 회사(work)=work-entry(8e·focus-chip),
  //   그 외(심심/기본)=today-entry(8b·rich 내정보 카드·생시 row). no-self 폴백(데이터삭제·미마이그레이션)만
  //   기존 인라인 폼 유지. 생시 = 표시 전용(설정에서 편집). focus 칩(8e) = onSubmit 으로 doReveal 에
  //   전달돼 결과 픽·섹션 순서에 실제 소비(workFocus.js · 엔진 0수정). 라우팅은 그대로 없음.
  if (hasSelf) {
    const entryCtx = {
      selfInitial: firstChar((selfDisplay || '').trim()),
      selfName: selfDisplay,
      selfBirth: birthLabelOf(getSelfBirth(), getSelfBirthCal(), (b) => b.replace(/-/g, '. '), t), // Q-3
    };
    const formHost = el('div', 'screen-bleed'); // 컴프 풀블리드 진입 모듈 → .app 거터 탈출
    wrap.appendChild(formHost);
    const goHome = () => { backTo('#/'); };
    const goSettings = () => { location.hash = '#/settings'; };
    if (isWork) {
      const mountWork = (drawers) => mountWorkEntry(formHost, { ...entryCtx, drawers }, {
        onBack: goHome,
        onEditInfo: goSettings,
        onSelectFocus: () => {}, // 선택 시점엔 결과가 없음(표시 토글은 모듈 소유) — 소비는 onSubmit
        onSubmit: (tags, mode = 'work') => {
          workMode = flag('v2Category4') && mode === 'school' ? 'school' : 'work';
          const params = new URLSearchParams(String(location.hash).split('?')[1] || '');
          if (workMode === 'school') params.set('mode', 'school');
          else params.delete('mode');
          params.delete('talk'); // left over after a reload on a chat
          history.replaceState(null, '', `#/today?${params.toString()}`);
          const talk = mode === 'school' ? SCHOOL_TALKS[tags[0]] || 'v2ExamTalk' : DRAWER_TALKS[tags[0]];
          if (drawers && talk && flag(talk) === true && getLanguage() === 'ko') return openWorkTalk(talk, tags);
          return doReveal(tags);
        },
      });
      // 플래그 v2Category4 — 서랍 속 문장은 결과 화면이 고르는 것과 같은 함수·같은 날짜로 뽑는다.
      if (flag('v2Category4') === true) {
        const loadDrawers = (retried) => loadScenarioPack(getLanguage()).then((scenarioPack) => {
          if (!scenarioPack) { mountWorkEntry(formHost, { ...entryCtx, loadFailed: true }, { onBack: goHome, onEditInfo: goSettings, onRetry: () => loadDrawers(true) }); return; }
          const person = { birth: getSelfBirth() };
          const date = todayStr();
          const drawers = ['present', 'collab', 'decide', 'focus'].map((key) => {
            const picked = pickWorkFocusContent(person, date, scenarioPack, workFocusKey([key]));
            return { key, doText: picked.workDo, avoidText: picked.workAvoid };
          });
          const school = workDetailContext({ person, date, scenarioPack, mode: 'school' });
          drawers.push({ key: 'school', doText: school.workDo, avoidText: school.workAvoid });
          if (getLanguage() === 'ko') {
            for (const [key, name] of Object.entries(SCHOOL_TALKS)) if (flag(name) === true) drawers.push({ key });
          }
          formHost.replaceChildren();
          mountWork(drawers);
          if (retried) focusScreen();
        }, () => mountWork(null));
        loadDrawers();
      } else {
        mountWork(null);
      }
    } else {
      mountTodayEntry(formHost, entryCtx, {
        onBack: goHome,
        onEditInfo: goSettings,
        onAddHour: goSettings, // 생시는 설정에서 편집(SSOT) — 진입 카드는 표시 전용
        onSubmit: () => doReveal(),
        // ★컴프 13e — 진입 칩을 **결과 직전 스테이지로 승격**한다(충돌② 판정 · 신규 3번째 표면 금지).
        //   `contextBlock` 을 안 넘기므로 진입 모듈의 칩 자리는 비고, 선택은 스테이지가 받는다.
        onSubmit: () => showContextStage(formHost),
      });
    }
    wrap.appendChild(note);
  } else {
    // no-self 폴백: 무드 헤더(달)+생일 입력 폼+CTA. 온보딩 통과 시엔 도달 안 함(데이터삭제 등 edge).
    const prefill = _joinSelfPrefill;
    _joinSelfPrefill = null;
    wrap.appendChild(moodHeader(situation || 'bored', { title: t('today.title') }));
    wrap.appendChild(el('p', 't-body t-muted', t(isWork ? 'today.introWork' : 'today.intro')));
    wrap.appendChild(el('p', 't-body t-muted', t(isWork ? 'today.workEntryHelp' : 'today.entryHelp')));
    input = BirthInput({
      groupLabel: '',
      value: prefill ? prefill.birth : '', // 0449: 표시만 · 기존 doReveal/getSoloUser 때 저장.
      birthLabel: t('birth.label'),
      birthHint: t('birth.hint'),
      showNickname: false,
      max: todayStr(), // 미래 생일 차단(P0-2)
      // P5: 생시(선택 · 모름 1급). birth 만 필수 — 생시 없어도 3주로 전 기능 동작(불변 #5).
      showHour: true,
      hourLabel: t('birth.hourLabel'),
      hourUnknownLabel: t('saju.hourUnknown'),
      hourOptions: buildHourOptions(),
      pickerLabels: buildBirthPickerLabels(),
    });
    wrap.appendChild(input.el);
    input.el.addEventListener('input', () => { note.hidden = true; }); // 0362 F3 — 칸 입력 때 노트 숨김
    cta = el('button', 'btn btn--primary btn--block tap', t('today.reveal'));
    cta.type = 'button';
    cta.addEventListener('click', () => doReveal());
    wrap.appendChild(cta);
    wrap.appendChild(note);
  }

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

  /* ★QA-011(0156 조건 5ⓑ) — 주소가 「열려 있었다」고 하면 **그 결과로 되돌아간다.**
   *   ⚠️프로필(생일)이 없으면 열 수 없다 — 그때는 표식을 무시하고 폼을 보여 준다(막다른 길 0).
   *   ⚠️표식은 **1회 소비**한다(`_situation` 과 같은 형태) — 다음 라우트로 새지 않게. */
  const autoReveal = _resultOpen;
  _resultOpen = false;
  const savedTags = autoReveal && isWork ? resumeLoad('work-focus')?.tags : null;
  const onTalk = isWork && new URLSearchParams(String(location.hash).split('?')[1] || '').has('talk');
  const talk = !autoReveal && onTalk ? resumeLoad('work-talk') : null;
  if (hasSelf && WORK_TALKS[talk?.name] && flag(talk.name) === true && getLanguage() === 'ko') openWorkTalk(talk.name, talk.tags);
  else if (hasSelf && savedTags?.length) doReveal(savedTags);
  else if (autoReveal && hasSelf) doReveal();

  return wrap;
}

/* ── 라벨 헬퍼(t() 값 주입 — 컴포넌트 자체 리터럴 0) ──────────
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
function saveRowFor(person, origin = 'result', situation = '', relationNow = 'friend') {
  return SavePersonRow({
    person,
    saveLabel: t('save.person'),
    savedLabel: t('save.saved'),
    relationLabel: t('save.relationLabel'),
    relationOptions: personRelationOptions(),
    defaultRelation: relationNow,
    onSave: (relation) => {
      // 로컬 우선 저장(부산물). relation 은 서버 enum 화이트리스트와 동일.
      savePerson({ nickname: person.nickname, birth: person.birth, relation });
      if (!noteIfPeopleUnsaved()) return false; // 남지 않았으면 「저장됨」으로 잠그지 않는다
      trackPersonSave(relation, situation); // ★ 저장률 KPI + W5-4 카테고리 귀속
      if (origin === 'party') trackPartyToSave(relation); // ★ 북극성 퍼널: 파티→저장 (T6)
    },
  });
}

/** 사람 목록이 저장소에 남지 않았으면 말하고 false. */
function noteIfPeopleUnsaved() {
  if (!isPeopleUnsaved()) return true;
  toast(t('error.saveFailed'), { failed: true });
  return false;
}

/**
 * 컴프 3a/3c 저장 행 카드(결과 하단 1행 = 상대만). saveRowFor 와 **동일 저장 경로**
 * (savePerson + trackPersonSave) 를 쓰고 UI 만 컴프 카드로 교체 — 신규 저장 API 0(불변 #5).
 * 상황별 분기는 관계 기본값(bond=친구 · date=연인)과 버튼색(tone)뿐.
 * @param {{nickname?:string, birth:string}} person 저장 대상(결과가 이미 쓴 값)
 * @param {'bond'|'date'} situation 진입 상황(톤·기본 관계)
 * @returns {HTMLElement}
 */
function saveCardFor(person, situation) {
  const tone = situation === 'date' ? 'date' : 'bond';
  const defaultRelation = situation === 'date' ? 'partner' : 'friend';
  return SaveRowCard({
    person,
    tone,
    hint: t('save.rowHint'),
    saveLabel: t('save.person'),
    savedLabel: t('save.saved'),
    relationLabel: t('save.relationLabel'),
    relationOptions: personRelationOptions(),
    defaultRelation,
    onSave: (relation) => {
      savePerson({ nickname: person.nickname, birth: person.birth, relation });
      if (!noteIfPeopleUnsaved()) return false;
      trackPersonSave(relation, situation || ''); // 저장률 KPI + 카테고리 귀속(기존 스키마)
    },
  });
}

/**
 * S3 2인 궁합(B3-4) — 두 생년월일 입력 → engine.generatePairwise → 바인드 모듈(friend.js/dating.js).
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

/* v7 E-3(§A) 위반 V3 처분 — `summonTeaser()` 삭제(2026-07-20).
 *   유일 소비자였던 bondFriendshipSections → softRevealFull(소프트잠금 해금)에서 제거되어 고아가 됐다.
 *   상대가 합류해 **관계 결과**를 보는 화면에 **내 육합 최고 케미 유형(띠·오행)** = 주어 "나(단독)" 블록이
 *   섞이던 위반(이미 제거된 "소개팅 육합 self 블록"과 동일 유형).
 *   ★ summonTypeOf·summonLabelFor·`summon.*` i18n 키는 삭제 금지 — 반쪽 화면(room-solo/room-waiting)·
 *     공유카드(share.js·shareTodayCard)가 계속 사용. 고아가 된 건 `summon.tailBond` 뿐(ko/vi 동시 제거).
 */

/**
 * V6-1 오늘 결과 공유 카드(콤프 1d) — self 의 최고 케미 유형(zodiac/element 인덱스만)으로
 * "오늘의 흐름" 카드 조립. situation='bored'(라벤더 공간색). 점수/생일/raw id 유입 0(summonType=키만).
 * 오늘 칸 공유 어포던스(summon 카드 계열 · 방/QR 없음 · 일방향).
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

/* Work result card: only the day's do / avoid lines. The headline is left out because it can name a coworker. */
async function shareWorkCard(workCtx, mode) {
  const title = mode === 'school' ? t('result.school.title') : t('result.work.title');
  const data = buildSummonShareData({
    summonType: null,
    summonLabel: {
      headline: workCtx.workDo,
      sub: workCtx.workAvoid ? `${workCtx.workAvoidLabel}: ${workCtx.workAvoid}` : '',
    },
    brand: t('share.brand'),
    title,
    cta: t('share.cta'),
    situation: 'work',
  });
  track('today_share', { surface: 'work' });
  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);
  const result = await shareOrDownload(canvas, { fileName: 'lumi-work.png', shareTitle: t('share.brand'), shareText: title });
  if (result === 'shared' || result === 'downloaded') track('today_share_done', { surface: 'work' });
}

/* ── 6i 공유 시트(딥링크 /c/<code> + 9:16 카드) ─────────────────────────
 * 결과 화면(3a 친목·3c 소개팅) 상단 [공유] → 바텀시트. 두 산출:
 *   [링크 복사]      = api/share.php create → <origin>/c/<code> 클립보드(무설치 랜딩)
 *   [카드 이미지 저장] = 기존 9:16 캡처 경로 재사용(capture.renderShareCard + share.shareOrDownload)
 *
 * ★★ 프라이버시 계약(security-auditor 지정 · 위반 = 불변 위반):
 *   - 서버로 가는 값은 정확히 4개: nameA·nameB·score·tier.
 *   - nameA = **익명 라벨 t('me') 고정** — getSelfName()(실명·PII·로컬 전용)·personId·anonId·
 *     원시 id·생일·생시·성별은 이 경로에 **한 글자도 진입하지 않는다**(이번 스코프 실명 전송 0).
 *   - nameB = 화면에 이미 노출된 상대 **표시명**(사용자가 직접 입력/저장한 닉네임) 또는 익명 라벨.
 *   - score/tier = 클라 엔진이 **이미 계산한 값**(신규 계산·rng 소비 0 · tier=t7-N 인덱스 키).
 *   - 축 상세 점수·리포트 본문·roomId·pairKey 전송 0.
 */

/** 점수 → 서버 전송용 등급 키(t7-0..6 · 계약 tier 정규식 ^[A-Za-z0-9_.\-]{1,24}$ 충족). */
function tierKeyOf(score) {
  return `t7-${tier7(score)}`;
}

/**
 * 공유용 표시명 조립(★ 실명 미유입). 상대 표시명이 비면 관계 익명 라벨로 폴백.
 * @param {string} situation 'bond'|'date'
 * @param {string} partnerName 화면에 이미 보이는 상대 표시명(원시 id 아님)
 * @returns {{nameA:string, nameB:string, pairLabel:string}}
 */
function shareNamesFor(situation, partnerName) {
  const nameA = t('me'); // ★ 고정 익명 라벨 — getSelfName() 미참조(실명 전송 0)
  const nameB =
    (partnerName || '').trim() ||
    t(situation === 'date' ? 'couple.partnerDate' : 'couple.partnerBond');
  return { nameA, nameB, pairLabel: t('share.sheet.pair', { a: nameA, b: nameB }) };
}

/**
 * 6i 시트의 [카드 이미지 저장] — 기존 9:16 캡처 경로 재사용(신규 렌더러 0).
 * 카드에 실리는 값 = 시트 프리뷰와 동일한 4필드(표시명·점수·등급) + 상황 공간색. QR 없음(방 없음).
 * @param {{pairLabel:string, score:number, band:string, tierLabel:string, situation:string}} card
 */
async function saveShareCardImage(card) {
  const data = {
    brand: t('share.brand'),
    title: t(card.situation === 'date' ? 'couple.titleDate' : 'couple.titleBond'),
    score: card.score,
    band: card.band,
    headline: card.pairLabel, // 표시명만("나 × 민수")
    sub: card.tierLabel,
    cta: t('share.cta'),
    situation: card.situation,
  };
  trackCardShareTap('couple', 'share_sheet');
  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);
  const result = await shareOrDownload(canvas, {
    fileName: 'yeona-couple.png',
    shareTitle: t('share.brand'),
    shareText: card.pairLabel,
  });
  if (result === 'shared' || result === 'downloaded') trackShareComplete('couple', 'share_sheet');
}

/**
 * 6i 공유 시트 열기(결과 3a/3c 상단 [공유]).
 * @param {{situation:'bond'|'date', partnerName:string, score:number}} opts
 *   ★ self Person·raw id·birth 는 인자로 받지 않는다(경로 자체에 PII 부재).
 */
function openShareSheet({ situation, partnerName, score }) {
  const { nameA, nameB, pairLabel } = shareNamesFor(situation, partnerName);
  const tierKey = tierKeyOf(score);
  const card = {
    pairLabel,
    score,
    band: toBand(score),
    tierLabel: tierLabel(tierKey), // 화이트리스트 매핑(share-sheet.js) — 서버 문자열 직접 렌더 0
    situation,
  };

  const host = el('div', 'share-sheet-host');
  document.body.appendChild(host);

  let link = ''; // 발급된 딥링크(<origin>/c/<code>)
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    api.close();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);

  const api = mountShareSheet(
    host,
    { ...card, linkText: '', busy: true },
    {
      onClose: close,
      onSaveImage: () => saveShareCardImage(card),
      onCopyLink: async () => {
        if (!link) return; // 발급 전/실패 → 무음(버튼 비활성 상태)
        trackCardShareTap('link', 'share_sheet');
        const ok = await copyToClipboard(link);
        if (ok) {
          api.setCopied(true);
          trackShareComplete('link', 'share_sheet');
          setTimeout(() => {
            if (!closed) api.setCopied(false);
          }, 1600);
        }
      },
    }
  );
  api.setBusy(true);

  // 링크 발급(비동기) — 시트는 즉시 열리고, 코드 수신 후 링크 행이 채워진다.
  (async () => {
    let res;
    try {
      res = await createShare({ nameA, nameB, score, tier: tierKey });
    } catch (_e) {
      res = { error: 'network_error' }; // 네트워크 실패 → 친절 처리(막다른 길 금지)
    }
    if (closed) return;
    if (isShareError(res)) {
      api.setLink(
        res.error === 'rate_limited' ? t('share.sheet.linkRateLimited') : t('share.sheet.linkFailed')
      );
      api.setBusy(true); // 복사 버튼 비활성 유지(이미지 저장은 계속 가능)
      return;
    }
    link = shareLinkFor(res.code);
    api.setLink(t('share.sheet.linkWith', { link: shareLinkDisplay(link), pair: pairLabel }));
    api.setBusy(false);
  })();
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
 * 초대 링크 공유(RoomCode·room-waiting 선례 재현 · 대기실/소프트잠금 공용):
 * navigator.share(딥링크) → 미지원/실패 시 clipboard 복사 + 알림. Closing the share sheet copies nothing.
 * ★ 링크는 joinUrlFor(roomId) 뿐 — birth·원시 id·selfName 미유입.
 * @param {string} roomId
 * @param {string} title 공유 시트 제목(호출부 t())
 */
async function shareInviteLink(roomId, title) {
  const url = joinUrlFor(roomId);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text: t('party.shareText'), url });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return; // the person closed the sheet: copy nothing
  }
  const copied = await copyToClipboard(url);
  toast(t(copied ? 'signal.action.copied' : 'signal.invite.copyFailed'), { failed: !copied });
}

/* 밴드 → 색 토큰 var(표시 전용 · 인라인 hex 0). band-dot-swatch CSS 클래스와 동일 토큰. */
const BAND_COLOR_VAR = {
  good: 'var(--token-good-fg)',
  mid: 'var(--token-mid-fg)',
  caution: 'var(--token-caution-fg)',
};
const bandColorVar = (band) => BAND_COLOR_VAR[String(band || '')] || BAND_COLOR_VAR.mid;

/* 소프트잠금 상단 태그 라벨 키(6c/6d 모듈 situation 분기와 동일 규약). */
const softTitleKey = (situation) => (situation === 'bond' ? 'couple.titleBond' : 'couple.titleDate');

/**
 * F2 2인 소프트 상호 잠금 — 본인 생일만으로 방 생성 → 반쪽 결과 즉시 표시(잠금≠페이월),
 * 상대가 무설치 join.html 로 합류하면 폴링이 감지해 풀버전 해금(반쪽→전체 교체).
 * 익명·무로그인 유지 · 상대 데이터 최소(닉네임만) · api/ 무변경(기존 create/get/폴링 재사용).
 * @param {{birth:string, nickname:string}} self 검증된 본인 입력(nickname=id 파생용 원시값)
 * @param {HTMLElement} resultSlot 렌더 대상
 * @param {string|null} situation 상황 렌즈(bond/date/null)
 * @param {string} [selfDisplay] 표시명(W6-2 ②: getSelfName()||"나"). ★ id 미진입 — 표시 전용.
 * @param {{onBack?:()=>void}} [opts] 6c/6d 컴프 모듈의 '‹' 뒤로(rv.back) 훅
 */
async function startSoftLock(self, resultSlot, situation, selfDisplay, opts = {}) {
  const res = await createRoom({
    country: getCountry(),
    locale: getLanguage(),
    birth: self.birth,
    nickname: self.nickname,
    kind: 'pair', // W7-1 ②: 소프트잠금 방 = 2인 전용(상한 2·게스트가 pair UI로 착지 · 파티 로스터 미노출)
  }).catch(() => ({ error: 'network' }));

  // No room to wait in (not made, or gone): say why, offer a new room and the way back to the form.
  const showRoomFail = (message) => {
    const note = el('p', 'form-note', message);
    note.setAttribute('role', 'alert');
    const retry = el('button', 'btn btn--primary tap', t('common.retry'));
    retry.type = 'button';
    retry.addEventListener('click', () => {
      retry.disabled = true;
      startSoftLock(self, resultSlot, situation, selfDisplay, opts);
    });
    const back = opts.onBack ? el('button', 'btn btn--ghost tap', t('common.backToForm')) : null;
    if (back) {
      back.type = 'button';
      back.addEventListener('click', () => { opts.onFail?.(); opts.onBack(); });
    }
    resultSlot.replaceChildren(...[note, retry, back].filter(Boolean));
    retry.focus();
  };

  if (isError(res) || !res || !res.roomId || !res.code) {
    showRoomFail(isError(res) && res.error === 'rate_limited' ? t('error.rateLimited') : t('party.createFailed'));
    return;
  }
  trackRoomJoin('app'); // 호스트 방 생성 1회(게스트 web join 은 join.js 가 'web')
  const roomId = res.roomId;
  pushForRoom(roomId);

  // 본인 Person(반쪽 결과 소환 유형용) — 서버 로스터 도착 전 로컬 파생.
  // 생시가 이 기기의 self 생일과 일치하면 birthHour 부착(리포트 사주 축 4주 · 로컬 판별만).
  // ★ id 는 원시 nickname 에서만 파생(불변) — 표시명(selfDisplay)은 nickname 필드에만 얹어
  //   {A} 치환·헤더에 노출되되 id/시드/pair_key 에는 절대 흐르지 않는다(W6-2 규율).
  const selfPerson = personFromRaw(withSelfHour({
    id: `p:${self.birth}:${self.nickname}`,
    birth: self.birth,
    nickname: selfDisplay || self.nickname || t('couple.personA'),
  }));

  // R3 step4 — 반쪽 결과 = 컴프 6c(room-solo) 바인드 모듈. 소환 유형·"열려요" 톤·참여코드·QR·초대 공유·
  //   대기 표시를 컴프 마크업이 소유(애드혹 DOM 제거). 값(띠·오행·코드)만 ctx 로 주입 · 엔진 호출 0.
  //   ★ 풀블리드 진입 모듈 → .screen-bleed 호스트가 .stack(resultSlot) 의 flex 자식이어야 거터 탈출.
  const soloHost = el('div', 'screen-bleed');
  const summonType = summonTypeOf(selfPerson); // 최고 케미 유형(zodiac/element 인덱스·키만 — PII 0)
  const solo = mountRoomSolo(
    soloHost,
    {
      zodiac: t('zodiac.' + summonType.zodiac),
      element: t('element.' + summonType.element),
      code: res.code,
      situation, // 그라데이션·태그 라벨만 분기(bond/date) — 레이아웃은 컴프 그대로
    },
    {
      onBack: typeof opts.onBack === 'function' ? opts.onBack : undefined,
      // 초대 링크 공유(기존 RoomCode 동작 재현): navigator.share → clipboard 폴백(무음).
      onShareInvite: () => shareInviteLink(roomId, t(softTitleKey(situation))),
    }
  );

  // 실 QR 주입: 컴프 플레이스홀더 SVG 제거 후 canvas 렌더(room-waiting 선례 · 신규 QR 엔진 0).
  if (solo.qrHost) {
    solo.qrHost.replaceChildren();
    solo.qrHost.setAttribute('role', 'img');
    solo.qrHost.setAttribute('aria-label', t('party.codeLabel'));
    renderQrTo(solo.qrHost, joinUrlFor(roomId));
  }

  /* ~~W3-3 티저 잠금~~ ⛔**제거**(지시 `0202` · Kenny: 리포트는 유료가 아니라 최종이다).
   *   「남은 분석 N개 🔒」는 **결제 유도**였다 — 낼 자리가 없어졌으니 자물쇠는 거짓말이 된다.
   *   ⇒ 티저 카드 자체를 안 만든다(`reportTeaserLock` 은 이 삭제로 소비자 0 이 되어 같이 지웠다). */
  resultSlot.replaceChildren(soloHost);

  // 상대 합류 폴링(기존 poller). 2인+ 감지 시 풀버전 해금 후 stop(누수 0 · 기존 패턴).
  const handle = startPolling(() => getRoom(roomId), {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      if (isError(room) && (room.error === 'room_not_found' || room.error === 'room_expired')) {
        handle.stop();
        showRoomFail(t('v2room.gone'));
        return;
      }
      if (!room || isError(room) || !Array.isArray(room.members)) return;
      if (room.members.length >= MIN_BOARD_MEMBERS) {
        handle.stop();
        softRevealFull(room, resultSlot, situation, opts);
      }
    },
  });
  setCleanup(() => handle.stop()); // 라우트 이탈 시 폴링 확실히 중단
}

/**
 * P11 W4 친목(bond) 우정 프레이밍 섹션 조립 — renderCouple 직접입력·softRevealFull 소프트잠금 공유(DRY).
 * 케미(연애) 카드/5축 대신 우정 지수·동성/이성 친구·성향 궁합(우정)·오늘 할 것.
 * ★ 결정론: salt(friend:trait: / friend:todo: + sortedKey + ':' + ctx) 고정 → 같은 페어·날이면
 *   두 진입(직접입력·소프트잠금 해금)이 동일 문구(엔진/시드 무접촉·generatePairwise score 순수 재사용).
 * ★ v5 §C 시각화 분리: 친목 히어로 = 우정 지수 게이지 + 성향 케미 카드 2장(friendTraitCards).
 *   5축 정렬막대는 소개팅(date) 전속으로 되돌림(가드레일 "같은 시각화 금지"). ⇒ rax 는 이 경로에서
 *   미사용(dead param — 호출부 시그니처 호환 위해 유지). 계산은 순수·결정론이라 부작용 0.
 * @param {{score:number, sortedKey:string, ctx:string, rax?:object, partnerName?:string}} args
 * @returns {Promise<HTMLElement[]>}
 */
async function bondFriendshipSections({ score, sortedKey, ctx, rax, partnerName, signals }) {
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
  // 우정 한 줄(`friend.neutral` 고정 · 성별 안 묻는다 — 지시 0164 §3). null 은 push 하지 않는다.
  const neutralSection = friendNeutralSection(friend, sortedKey, ctx);
  if (neutralSection) out.push(neutralSection);
  // 성향 케미 카드 2장(우정 렌즈·연애 프레이밍 0) — friend.trait 결정론 2픽. 소개팅 막대와 텍스처로 구분.
  const traitCards = friendTraitCards(friend, sortedKey, ctx);
  if (traitCards) out.push(traitCards);
  // 오늘 친구와 하면 좋을 것 — friend.todo 격리 인덱스 픽.
  const todoLine = pickSeededLine(friend && friend.todo, hashSeed('friend:todo:' + sortedKey + ':' + ctx));
  if (todoLine) out.push(scenarioTextSection('scenario.sec.friendTodo', todoLine));
  // 행동 카드(계약 3-③ · 친구=논다): friend.ment 셀 + 상대 표시명(실명은 화면·복사만 · 서버 미전송).
  //   O6 파일럿: signals 있으면 friend.mentWhen 교차 신호 조건 셀 픽(격리 스트림), 미매치·부재 → base(freeze).
  const action = actionMentSection('friend', scenarioPack, sentencePersonName(partnerName), hashSeed('ment:friend:' + sortedKey + ':' + ctx), signals);
  if (action) out.push(action);
  // v7 E-3(§A) V3: 소환 teaser(내 육합 최고 케미 유형 = 주어 "나(단독)") 제거. 관계 결과 화면의 주어는
  //   "나×상대" 하나다. 부수 효과로 직접입력 bond(friend.js)와 소프트잠금 해금 bond 의 블록 구성이 일치.
  //   모임 유도는 friend.js 의 "OO도 불러서"(#/party 링크·라벨만)가 계속 담당 → 유도 경로 소실 0.
  return out;
}

/**
 * F2 풀버전 해금 — 상대 합류 후 두 사람으로 궁합+관계 5축 계산해 반쪽→전체 교체.
 * 기존 궁합 엔진(generatePairwise·relationAxes)·시드·캐시 키 그대로 재사용(회귀 0).
 * @param {object} room getRoom 스냅샷(members·hostId)
 * @param {HTMLElement} resultSlot
 * @param {string|null} situation
 * @param {{onBack?:()=>void}} [opts] 6d 컴프 모듈의 '‹' 뒤로(rv.back) 훅
 */
/**
 * ①-안2(2026-07-29) — 폴러 자동 전환의 **위치·포커스 보존 + 공지**.
 *
 * 문제: 상대 합류를 폴러가 감지하면 사용자 조작 0회로 뷰가 교체된다(해금의 의도된 동작).
 *   그때 `replaceChildren` 이 포커스 보유 노드를 떼어 `activeElement` 가 BODY 로 떨어지고,
 *   화면이 길면 스크롤도 0 으로 튄다(실측 date 272 → 0 · bond 는 화면이 짧아 드러나지 않았을 뿐).
 *
 * ★순서 고정: **scrollY 복원 → 포커스**. 반대로 하면 브라우저가 포커스 대상으로 스크롤을 다시
 *   끌어간다. 안전을 위해 `focus({preventScroll:true})` 도 함께 쓴다(두 겹 방어).
 * ★포커스 대상은 `tabindex="-1"` 을 가진 **실제 헤딩**이어야 한다 — 6c 의 `‹` 같은 비포커스
 *   요소를 대상으로 쓰면 `focus()` 가 조용히 실패해 "보존됐다" 는 거짓 통과가 난다.
 * ★공지: 스크롤이 제자리로 복원되면 **위치는 같은데 내용이 바뀌어 있다.** 헤딩 포커스만으로는
 *   스크린리더에게만 전달되므로 토스트(role=status·aria-live=polite)로 시각 사용자도 알게 한다.
 *
 * @param {number} scrollBefore 전환 직전 window.scrollY
 * @param {HTMLElement|null} heading 포커스 착지 헤딩(tabindex=-1)
 */
function restoreAfterAutoSwap(scrollBefore, heading) {
  const se = document.scrollingElement || document.documentElement;
  // ★두 번 적용한다(즉시 + 다음 프레임). replaceChildren 직후에는 새 내용의 레이아웃이 아직
  //   계산되지 않아 문서가 짧게 잡히고, 그 상태에서 복원하면 브라우저가 **0 으로 클램프**한다
  //   (실측: date 272 → 0 · bond 는 스페이서로 문서가 길어 우연히 통과했다).
  const apply = () => {
    se.scrollTop = scrollBefore;                        // ① 위치 먼저
    if (heading && typeof heading.focus === 'function') {
      heading.focus({ preventScroll: true });           // ② 그다음 포커스(스크롤 재유발 차단)
    }
  };
  apply();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(apply);
  toast(t('couple.unlockedNotice'));                    // ③ 공지 1줄(시각+SR)
}

async function softRevealFull(room, resultSlot, situation, opts = {}) {
  // 전환 전 상태 캡처 — replaceChildren 이 일어나기 **전**이어야 한다.
  const scrollBefore = Math.round(window.scrollY);
  /* The packs load late: draw only if the screen that asked is still the one on display. */
  const waiting = resultSlot.firstChild;
  const left = () => !resultSlot.isConnected || resultSlot.firstChild !== waiting;
  const people = peopleFromRaw(room.members || []);
  let selfP = people.find((p) => p.id === room.hostId) || people[0];
  let partnerP = people.find((p) => selfP && p.id !== selfP.id) || people[1];
  if (!selfP || !partnerP) return;
  // 호스트가 이 기기 소유자면 생시 부착(리포트 사주 축 4주 정밀화 · 상대는 3주 freeze).
  selfP = personFromRaw(withSelfHour(selfP));
  // ★ 표시명 폴백(원시 id 노출 차단): 소프트잠금 호스트는 서버 nickname 이 ''(id 파생용 원시값) →
  //   engine/template.js fillTemplate 이 `nickname || id` 로 폴백해 **서버 memberId 가 본문에 노출**됐다.
  //   표시명만 채운다(id·시드·캐시 키 무접촉 — sortedKey 는 p.id 로 계산 · 결정론 불변).
  if (!selfP.nickname) selfP = personFromRaw({ ...selfP, nickname: selfDisplayName() });
  if (!partnerP.nickname) partnerP = personFromRaw({ ...partnerP, nickname: reportNameLabels({ sentence: true }).otherLabel });

  const pack = await loadPack(getLanguage(), 'chemistry');
  const enginePack = { chemistry: Array.isArray(pack) ? pack : [] };
  const axesPack = await loadRelationAxesPack(getLanguage());
  if (left()) return;
  const ctx = todayStr();
  const sortedKey = [selfP.id, partnerP.id].sort().join('|');
  // WAVE B: 소프트잠금 해금도 situation 반영(캐시 키·엔진 인자) — renderCouple 과 동일 차등.
  const pairwise = memo(`couple:${sortedKey}:${ctx}:${situation || ''}`, () =>
    // 호스트 = 이 기기의 나 — 코드가 닉네임으로 준 「나」의 주격은 「내가」(표식 → 되돌림).
    unmaskSelf(
      generatePairwise(maskSelf(selfP, reportNameLabels(), { mine: true }), partnerP, ctx, enginePack, situation),
      reportNameLabels()
    )
  );
  const rax = memo(`relaxes:${sortedKey}:${ctx}:${situation || ''}`, () =>
    unmaskSelf(
      relationAxes(maskSelf(selfP, reportNameLabels(), { mine: true }), partnerP, ctx, { 'relation-axes': axesPack || {} }, situation),
      reportNameLabels()
    )
  );
  if (situation === 'bond') {
    // P11 W4 친목 소프트잠금 해금 = renderCouple 직접입력과 동일 우정 프레이밍(케미 카드/5축 연애 렌즈 미사용).
    //   동일 헬퍼·동일 salt(sortedKey·ctx) → 같은 페어·날이면 두 진입 문구 동일(결정론·시드 무접촉).
    //   소프트잠금은 리포트 CTA 없음(기존과 동일 — 우정 섹션만) + 상단 해금 안내 유지.
    const bondSections = await bondFriendshipSections({
      score: pairwise.score,
      sortedKey,
      ctx,
      rax, // v5 §C: dead param(친목 시각화=성향카드2장 · 5축막대는 소개팅 전속). 시그니처 호환 유지.
      partnerName: partnerP.nickname,
      signals: friendMentSignals(selfP, partnerP, ctx, pairwise.score), // O6: 행동 카드 조건 셀 신호
    });
    if (left()) return;
    // ★③ A안(2026-07-29) — bond 도 컴프 6d 크롬(room-unlock)을 쓴다. **크롬만 공유**하고
    //   본문은 슬롯에 우정 섹션을 주입한다(모듈 안에 bond 전용 분기 0).
    //   왜: 이전엔 여기서 resultSlot 을 우정 섹션으로 통째 교체해 back 을 소유한 6c 모듈이 사라졌고,
    //   해금 후 화면 내 복귀 수단이 **0** 이 됐다(date 는 이 크롬을 써서 1 — 분기 비대칭).
    //   retap-audit·funnel-proof-6cd 두 하네스가 독립적으로 같은 FAIL 을 냈다.
    const bondGrades = axesPack && axesPack.grade ? axesPack.grade.bond || axesPack.grade.default : null;
    const bondHost = el('div', 'screen-bleed'); // 컴프 풀블리드 해금 결과 → .app 거터 탈출
    const bondMount = mountRoomUnlock(
      bondHost,
      {
        partnerName: partnerP.nickname, // 표시명만(생일·원시 id 미노출 · 프라이버시)
        score: pairwise.score,
        tierLabel: applyLocaleText(bondGrades ? bondGrades[tier7(pairwise.score)] || '' : '', getLanguage()),
        bandColor: bandColorVar(pairwise.band),
        line: applyLocaleText(pairwise.line, getLanguage()) || t('couple.noLine'),
        situation: 'bond',
        bodySlot: true, // 기본 본문(5축·첫문장=소개팅 전속) 대신 빈 슬롯 → 우정 섹션 주입
      },
      {
        onBack: typeof opts.onBack === 'function' ? opts.onBack : undefined,
        onShare: () =>
          openShareSheet({ situation: 'bond', partnerName: partnerP.nickname, score: pairwise.score }),
        // onCopy 미주입 — 우정 섹션이 자체 행동 카드(복사)를 소유한다(중복 어포던스 회피).
      }
    );
    if (bondMount && bondMount.bodySlot) bondMount.bodySlot.replaceChildren(...bondSections);
    else bondHost.append(...bondSections); // 슬롯 부재(비정상) 폴백 — 콘텐츠 유실 0
    resultSlot.replaceChildren(bondHost);
    restoreAfterAutoSwap(scrollBefore, bondMount && bondMount.heading);
  } else {
    // R3 step4 — 소개팅(date)·직접진입(default) 해금 = 컴프 6d(room-unlock) 바인드 모듈.
    //   해금 배지(couple.unlocked)·쌍 마스코트·점수/등급·오늘 한 줄·케미 5축·첫 문장(복사)을 컴프가 소유.
    //   ★ 값은 전부 기존 엔진 출력 읽기(generatePairwise·relationAxes) + 기존 표시 산식(dateChemiRows)
    //     재사용 — 신규 산식·시드·엔진 호출 0(결정론 동일). 소프트잠금엔 리포트 CTA 없음(현행 유지).
    const grades = axesPack && axesPack.grade ? axesPack.grade[situation] || axesPack.grade.default : null;
    const gradeLabel = grades ? grades[tier7(pairwise.score)] || '' : '';
    const line = applyLocaleText(pairwise.line, getLanguage()) || t('couple.noLine');
    const { rows } = dateChemiRows(rax, sortedKey, ctx); // 소개팅 5축과 동일 표시값(밴드·hashSeed)
    const firstLine = t('couple.dateFirstLine');

    const unlockHost = el('div', 'screen-bleed'); // 컴프 풀블리드 해금 결과 → .app 거터 탈출
    const dateMount = mountRoomUnlock(
      unlockHost,
      {
        partnerName: partnerP.nickname, // 표시명만(생일·원시 id 미노출 · 프라이버시)
        score: pairwise.score,
        tierLabel: applyLocaleText(gradeLabel, getLanguage()),
        bandColor: bandColorVar(pairwise.band),
        line,
        axes: rows.map((r) => ({ label: r.label, pct: r.score, colorVar: bandColorVar(r.band) })),
        firstLine,
        situation: situation === 'date' ? 'date' : null, // 그라데이션·태그만(기본=컴프 date 톤)
      },
      {
        onBack: typeof opts.onBack === 'function' ? opts.onBack : undefined,
        // 6i 공유 시트(딥링크 + 9:16 카드) — 기존 date 결과 경로와 동일 호출(표시명·점수만 유입).
        onShare: () =>
          openShareSheet({ situation: 'date', partnerName: partnerP.nickname, score: pairwise.score }),
        // 첫 문장 복사(로컬) — GA4 는 기존 date 경로와 동일(action_ment_copy · category date).
        onCopy: () => {
          copyToClipboard(firstLine);
          track('action_ment_copy', { category: 'date' });
        },
      }
    );
    resultSlot.replaceChildren(unlockHost);
    restoreAfterAutoSwap(scrollBefore, dateMount && dateMount.heading);
  }
  markCoreComplete(); // 풀버전 해금 = 궁합 결과 도달 → drop_off 해제
}

/* ══════════════════════════════════════════════════════════════════════
 * R3 step4 — 진입 폼(8c/8c2/8d) 라우터 연결. 컴프 엔트리 모듈이 입력 UI를 소유하고,
 * onSubmit/onSoloStart 핸들러가 기존 reveal 경로(결과 4종 바인드 모듈·저장·리포트·소프트잠금)를
 * 재사용한다. 기존 renderCouple 기본/폴백 경로는 무접촉(프리즈) — 이 경로는 신규 격리 코드.
 * ══════════════════════════════════════════════════════════════════════ */

/* 엔트리 모듈은 BirthInput.isValid()를 제공하지 않으므로(numeric 텍스트 입력) 문자열 검증.
 * 형식·미래 차단(P0-2)·연도 하한·실재 날짜(윤달 등)·만 10세 하한 = birthField SSOT 위임. */
function isPlausibleBirth(v) {
  return isEligibleBirth(v, { minAge: 10 });
}
/** C199 — isPlausibleBirth 에 떨어진 생일의 노트 키(사유별: invalid · future · underMin · 같은 하한 10). 통과한 값을 주면 던진다. */
function birthNoteKey(v) {
  return birthErrorKey(birthReason(v, { minAge: 10 }));
}
/** Q2-207 / K-032 — 「나」 칸 나라 하한(KR 13 · VN 16 = getMinAge 의 같은 약속) 문. 오늘 폼 · 혼자 궁금해요 · 방 호스트가 「나」 생일을 쓰기 전에 부른다.
 *  걸리면 문장 = 온보딩과 같은 onboarding.tooYoung({age}) (새 문구 0) · 통과면 null. 위젯 하한(10) 판정은 호출부가 이미 했다. */
async function selfAgeNote(birth) {
  const minAge = await getMinAge(getCountry());
  return selfBirthVerdict(birth, minAge) === 'tooYoung' ? t('onboarding.tooYoung', { age: minAge }) : null;
}

/* 엔트리 입력(numeric 텍스트) 값 읽기/채우기 — friend-entry.js/dating-entry.js data-role 규약.
 * 입력값은 'YYYY.MM.DD' 표시문자열 → digitsToISO 로 'YYYY-MM-DD'(시드 계약) 산출. */
function readEntryOverlay(host, role) {
  const i = host.querySelector(`[data-role="${role}"]`);
  return i ? digitsToISO(i.value) : '';
}
function setEntryOverlay(host, role, birth) {
  const i = host.querySelector(`[data-role="${role}"]`);
  if (i && birth) i.value = isoToDisplay(birth);
  if (i && birth) i.dispatchEvent(new Event('input', { bubbles: true })); // 선택 패널 동기화(R3)
}

/**
 * 엔트리 폼 제출 → 결과. 기존 date/bond reveal 브랜치(L2778~)를 격리 미러 —
 * 기본 경로(default cta 핸들러) 무접촉(프리즈). displayOnly(8c2 제3자)=저장·리포트·소환·공유 0.
 * @param {{pa,pb,rawA,rawB,situation,rv,resultSlot,displayOnly?}} args
 */
async function revealCoupleEntry({
  pa,
  pb,
  rawA,
  rawB,
  situation,
  chapter = null,
  rv,
  resultSlot,
  displayOnly = false,
}) {
  const pack = await loadPack(getLanguage(), 'chemistry');
  const enginePack = { chemistry: Array.isArray(pack) ? pack : [] };
  const axesPack = await loadRelationAxesPack(getLanguage());
  // Bond cards come from scenario.json: without it, say so and offer a retry, before memo() can keep an empty result.
  if (situation === 'bond' && !(await loadScenarioPack(getLanguage()))) {
    showScenarioMissing(resultSlot, () =>
      revealCoupleEntry({ pa, pb, rawA, rawB, situation, chapter, rv, resultSlot, displayOnly }));
    return;
  }
  const ctx = todayStr();
  const sortedKey = [pa.id, pb.id].sort().join('|');
  // ★ CW-C C-5 챕터 렌즈: 엔진 인자 = `<situation>:ch:<chapter>`(P10 withSituation salt 재사용).
  //   챕터 미선택이면 situation 원본 그대로 → 시드·캐시 키 바이트 동일(freeze · engine diff 0).
  const lensSituation = resolveChapterSituation(situation, chapter);
  // WAVE B: 캐시 키·엔진 인자에 situation 반영 → 기본 경로와 동일 결정론(오상황 캐시 방지).
  //   ★ R3: 캐시 키에도 챕터가 실린 lensSituation 을 쓴다(누락 시 챕터가 죽은 컨트롤이 된다).
  // A 가 이 기기의 나면 닉네임은 코드가 준 「나」 — 표식으로 넣고 결과에서 되돌린다(제3자 A·상대 B 는 그대로).
  const mineA = maskSelf(pa, reportNameLabels(), { mine: true });
  const pairwise = memo(`couple:${sortedKey}:${ctx}:${lensSituation || ''}`, () =>
    unmaskSelf(generatePairwise(mineA, pb, ctx, enginePack, lensSituation), reportNameLabels())
  );
  const rax = memo(`relaxes:${sortedKey}:${ctx}:${lensSituation || ''}`, () =>
    unmaskSelf(relationAxes(mineA, pb, ctx, { 'relation-axes': axesPack || {} }, lensSituation), reportNameLabels())
  );

  /* ⛔`premiumEnabled` 를 안 읽는다(지시 `0202`) — 리포트는 최종이고 결제 게이트가 없다.
   *   ★남은 게이트는 **프라이버시 하나**(`displayOnly` = 제3자면 CTA·저장 억제 · 불변 #5). */
  // 8c2 제3자: 리포트 CTA·저장 억제(프라이버시·불변 #5).
  // ★ CW-C: pairKeyHex 는 situation 을 인자로 받지 않는다 → 챕터를 골라도 리포트 pair_key 안정.
  const pairKey = displayOnly ? '' : pairKeyHex(pa.id, pb.id, ctx);
  // R3 6g: 프리뷰는 뷰 스왑으로 띄운다(형제 노드 hidden 토글 · 슬롯 확정 후 지연 생성).
  let previewSwap = null;
  const openReportPreview = () => {
    if (!ctaBox) return;
    if (!previewSwap) previewSwap = reportPreviewSwap(resultSlot, ctaBox);
    previewSwap.show();
  };
  /* ⛔남은 게이트는 **프라이버시 하나**다(제3자 = `displayOnly` → CTA 자체를 안 만든다 · 불변 #5). */
  const ctaBox = displayOnly
    ? null
    : reportCta(
        pairKey,
        // ★ CW-C R7: 리포트에는 **base 상황 고정**(챕터 토큰 미유입). SITUATION_PHASE 는
        //   'date:ch:first' 를 모르므로 넘기면 result.lens 가 통째로 소실된다(렌즈 콜아웃 회귀).
        { a: pa, b: pb, ctx, situation: reportSituation(situation) },
        situation === 'bond' ? friendPreviewCtx(rawB.nickname) : undefined,
        { onPreviewBack: () => previewSwap && previewSwap.exit() }
      );

  // 컴프 3a/3c 저장 행(상대만 · 모듈 슬롯 주입). 제3자(8c2)는 저장 0(프라이버시).
  const saveCard = displayOnly ? null : saveCardFor({ nickname: rawB.nickname, birth: rawB.birth }, situation);

  let resultChildren;
  if (situation === 'bond') {
    // 친목(3a) 바인드 모듈 — 기본 경로 bond 브랜치와 동일 salt/DRY.
    const friendCtx = await buildFriendCtx({
      score: pairwise.score,
      sortedKey,
      ctx,
      partnerName: rawB.nickname,
      partner: pb,
      signals: friendMentSignals(pa, pb, ctx, pairwise.score),
    });
    const moduleEl = el('div');
    // 컴프 3a 하단 = 저장 행 카드 + 관계 리포트 CTA(인라인 티저 대체). 퍼널·가격 로직 무접촉:
    //   기존 ctaBox(6g 프리뷰+결제)를 초기 숨김 → CTA 탭 시 노출·스크롤(진입 지점만 이동).
    if (ctaBox) ctaBox.hidden = true;
    const friendMountCtx = {
      ...friendCtx,
      displayOnly,
      reportCtaLabel: !displayOnly ? friendCtx.reportCtaLabel : '',
    };
    const friendHandlers = {
      onBack: rv.back,
      onCopyMent: (event) => {
        copyWithFeedback(event.currentTarget, friendCtx._mentCopy);
        track('action_ment_copy', { category: 'friend' });
      },
    };
    // 8c(나와 친구)만 소환·성별·저장·리포트 활성 — 8c2(제3자)는 friend.js displayOnly가 미출력.
    if (!displayOnly) {
      // 6i 공유 시트(딥링크 + 9:16 카드). 제3자(8c2)는 공유 버튼 자체가 미출력(당사자 노출 금지).
      friendHandlers.onShare = () =>
        openShareSheet({ situation: 'bond', partnerName: rawB.nickname, score: pairwise.score });
      friendHandlers.saveCard = saveCard;
      friendHandlers.onReport = openReportPreview;
      friendHandlers.onSummon = () => {
        location.hash = '#/party';
      };
    }
    mountFriend(moduleEl, friendMountCtx, friendHandlers);
    resultChildren = [moduleEl];
  } else {
    // 소개팅(3c) 바인드 모듈 — 기본 경로 date 브랜치와 동일(온도·타이밍·공유 teaser 무료 존치).
    const dailyPack = await loadDailyPeoplePack(getLanguage());
    // ★0112 조건 1 의 게이트는 `premiumEnabled` 였고 `0202` 로 사라졌다 — 라벨은 항상 뜬다.
    const datingCtx = buildDatingCtx({ pairwise, rax, sortedKey, ctx });
    const moduleEl = el('div');
    if (ctaBox) ctaBox.hidden = true;
    mountDating(moduleEl, datingCtx, {
      onBack: rv.back,
      onCopy: () => {
        copyToClipboard(t('couple.dateFirstLine'));
        track('action_ment_copy', { category: 'date' });
      },
      onUnlock: () => {
        track('teaser_unlock_tap', { situation: 'date' });
        openReportPreview();
      },
      // ★ 결제 시퀀스 자동 발화 금지 — 프리뷰(가격·목차·기기 고지)만 열고 결제는 사용자가 누른다.
      //   bond 브랜치와 대칭. 이전엔 여기서 프리뷰의 결제 버튼을 대신 click() 해 PG 창이 고지 전에 열렸다.
      onReport: openReportPreview,
      // 6i 공유 시트(딥링크 + 9:16 카드). 제3자(displayOnly)는 공유 0(당사자 노출 금지).
      onShare: displayOnly
        ? undefined
        : () => openShareSheet({ situation: 'date', partnerName: rawB.nickname, score: pairwise.score }),
      saveCard, // 컴프 3c 저장 행(상대만 · 로즈 · 기본 연인) — displayOnly 면 null
      // COMP-PENDING(3c): 온도·다가가기를 모듈 [data-slot=pending](첫 문장↔저장 행 사이)에 주입 —
      //   design-requests.md 요청 위치 선반영. 컴프 회신 시 위치·스타일 재조정.
      pendingBlocks: [
        dateTempSection(rax, sortedKey, ctx, axesPack),
        dateApproachSection(dailyPack, pairwise.band, pa.id, pb.id, ctx),
      ],
    });
    resultChildren = [moduleEl];
  }
  // ── CW-C W-B: 발견 경험 블록(친목 3a · 소개팅 3c) ──────────────────
  // C-2 근거 자동 일치(2인): relationAxes 5축 중 **중립이 아닌 첫 축**이 근거다(띠합→zodiac,
  //   오행방향→element, 사주합→hour, 별자리→zodiac). 전 축 중립이면 관계 거리(distance).
  //   챕터(C-5)를 골랐다면 그 선택이 결과를 실제로 갈랐으므로 context 가 가장 정직한 근거다.
  const discoveryPack = await loadDiscoveryPack(getLanguage());
  const pairModule = resultChildren[0];
  resultChildren.push(
    whyFoldFor({
      pack: discoveryPack,
      source: pairReasonSource(rax, !!chapter),
      seedKey: `${sortedKey}:${ctx}:${lensSituation || ''}`,
      slots: { ELEMENT: t(`element.${dayElement(ctx)}`) },
    })
  );
  resultChildren.push(ctaBox); // 저장 행은 모듈 슬롯이 소유(컴프 3a/3c) — 별도 섹션 없음
  // C-6 내일 예고는 유료 CTA 뒤 **최하단**(컴프 11d) — 퍼널 노드·순서 로직 무접촉(append 만).
  resultChildren.push(tomorrowNoteFor({ pack: discoveryPack, date: ctx }));
  resultSlot.replaceChildren(...resultChildren.filter(Boolean));
  // 앵커(A안) = 모듈 히어로 [data-anchor](3a 우정 지수 한 줄 · 3c 헤드라인) in-place 강조.
  anchorIn(pairModule);
  markCoreComplete(); // 궁합 결과 도달 → drop_off 해제
}

/**
 * S4-1/S4-2 — 소개팅(8d)·친목(8c/8c2) 엔트리 폼 라우팅. self 프로필 보유가 전제(renderCouple 게이트).
 * bond = 모드 탭(나와 친구 8c ↔ 친구끼리 8c2 · 입력값 보존) · date = 단일 폼(dating-entry).
 * @param {'bond'|'date'} situation
 * @param {{p?:string}} query #/couple?p=<저장 id> 프리셀렉트(bond 친구 생일 프리필)
 * @returns {HTMLElement}
 */
function renderCoupleEntry(situation, query = {}) {
  const selfBirth = getSelfBirth();
  const selfDisplay = selfDisplayName();
  const selfInitial = firstChar((selfDisplay || '').trim());
  const selfBirthDisplay = selfBirth ? birthLabelOf(selfBirth, getSelfBirthCal(), (b) => b.replace(/-/g, '. '), t) : ''; // Q-3

  const wrap = el('section', 'stack--loose stack');
  // bareResult: 결과는 friend.js/dating.js 바인드 모듈이 자체 크롬을 소유(뒤로·카테고리·마스코트·공유).
  const rv = createResultView(wrap, { situation, bareResult: true });
  const resultSlot = rv.resultSlot;

  const formHost = el('div', 'screen-bleed'); // 컴프 풀블리드 궁합 진입(friend/dating) → .app 거터 탈출
  wrap.appendChild(formHost);
  const note = el('p', 'form-note');
  note.hidden = true;
  const showNote = (msg) => {
    note.hidden = false;
    note.textContent = msg;
  };

  const rawSelf = () => ({ id: `p:${selfBirth}:`, birth: selfBirth, nickname: selfDisplay });

  // ── CW-C C-5 챕터 렌즈(컴프 11b · 소개팅 전용) ────────────────
  // ★ 지역 상태(세션 임시·비저장). `_situation` 에 대입하지 않는다 — 무드 틴트/VALID_SITUATIONS
  //   판정은 base('date')로만 이뤄져야 한다(R7).
  let chapter = null;

  // 혼자 시작(소프트잠금) — 본인만 방 생성, 상대는 링크 합류(기존 startSoftLock 재사용).
  const startSolo = async () => {
    /* ★D-d(0362 §9-4 · 0364 DR) — 문 켜짐이면 v1 반쪽(6c) 대신 v2 두 사람 방으로. 꺼짐 = 아래 줄 그대로(바이트 동일). */
    if (flag(COUPLE_DOOR_FLAG) === true) { location.hash = ROOM_HASH; return; }
    note.hidden = true;
    rv.reveal(`${selfDisplay} · ${situationLabel(situation) || t('couple.title')}`);
    await startSoftLock({ birth: selfBirth, nickname: '' }, resultSlot, situation, selfDisplay, {
      onBack: rv.back, // 6c/6d 컴프 '‹' → 입력 폼 복귀(값 보존 · softStarted 가드로 재시작 0)
    });
  };

  // 나 × 상대 즉시 결과(직접 입력 · 저장·리포트 유지).
  let datingEntry = null; // 0361 L1 — 소개팅 진입 폼의 피커 판정(인라인이 선 갈래는 폼 노트 0) · 0362 F3 — 친목 「나와 친구」 폼도 같은 자리
  let pairEntry = null; // 0362 F3 — 친목 「친구와 친구」 폼(A·B 두 칸)
  const revealWithPartner = async (partnerBirth) => {
    if (!isPlausibleBirth(partnerBirth)) {
      if (datingEntry && datingEntry.validateBirth() === 'error') { note.hidden = true; note.textContent = ''; return; }
      showNote(t(partnerBirth ? birthNoteKey(partnerBirth) : 'birth.fillAll')); // 0364 O2 · C199 사유별 — 빈칸 · 덜 적음 = 한 문장
      return;
    }
    note.hidden = true;
    const partnerLabel = situation === 'bond' ? t('couple.partnerBond') : t('couple.partnerDate');
    /* ★0170 조건 2-1 — **화면이 이름을 잃던 자리**. `?p=`·빠른선택 칩으로 들어온 사람도 여기서
     *   `nickname` 이 일반 라벨("친구"/"그 사람")로 덮여, 친구 결과의 상대 이름이 고정되고
     *   저장까지 그 라벨로 들어갔다((62) 소개팅 저장이 전부 "그 사람"). ★**둘은 한 원인이다.**
     *   ⇒ 생일이 같은 **저장된 사람**이 있으면 그 표시명을 쓴다(없으면 종전 라벨 폴백).
     *   ⛔닉네임 입력 필드는 만들지 않는다(발주) — 이미 가진 값을 안 버리는 것뿐이다.
     *   ★**시드 무접촉**: `id` 는 `p:<생일>:` 그대로다(`personFromRaw` 는 `raw.id` 를 그대로 쓰고
     *     `pairSeed` 는 id 로만 정렬한다) ⇒ 점수·문구 픽 바이트 동일. 바뀌는 것은 **표시명뿐**. */
    const knownB = listPeople().find((p) => p && p.birth === partnerBirth && (p.nickname || '').trim());
    const rawA = rawSelf();
    const rawB = { id: `p:${partnerBirth}:`, birth: partnerBirth, nickname: (knownB && knownB.nickname) || partnerLabel };
    const pa = personFromRaw(withSelfHour(rawA));
    const pb = personFromRaw(withSelfHour(rawB));
    rv.reveal(`${rawA.nickname} × ${rawB.nickname} · ${situationLabel(situation) || t('couple.title')}`);
    // ★QA-011(0158 조건 1ⓑ) — 새로고침 복원. **주소엔 표식만**, 상대 생년월일은 sessionStorage.
    resumeSave('couple', { mode: 'partner', b: partnerBirth, s: situation || '' });
    // C-5: 챕터(소개팅 전용 · 미선택 = null → 레거시 경로). 친목/제3자는 항상 null.
    await revealCoupleEntry({ pa, pb, rawA, rawB, situation, chapter, rv, resultSlot, displayOnly: false });
  };

  // 8c2 — 친구 A × 친구 B(제3자 · displayOnly: 저장·리포트·소환·공유 0 · 프라이버시).
  const revealPair = async (birthA, birthB) => {
    if (!isPlausibleBirth(birthA) || !isPlausibleBirth(birthB)) {
      /* 0362 F3T D1 — 노트 숨김은 칸 단위: 인라인이 선 칸 말고 다른 칸이 빈칸 · 덜 적음('none')이면 노트도 선다(인라인 1 + 노트 1). */
      const slots = pairEntry ? pairEntry.validateSlots() : null;
      if (slots && (slots.a === 'error' || slots.b === 'error') && slots.a !== 'none' && slots.b !== 'none') { note.hidden = true; note.textContent = ''; return; }
      showNote(t(birthA && birthB ? birthNoteKey(isPlausibleBirth(birthA) ? birthB : birthA) : 'birth.fillAll')); // 0364 O2 · C199 사유별(먼저 떨어진 칸) — 빈칸 · 덜 적음 = 한 문장
      return;
    }
    note.hidden = true;
    const aName = t('entry.friend.aLabel');
    const bName = t('entry.friend.bLabel');
    const rawA = { id: `p:${birthA}:`, birth: birthA, nickname: aName };
    const rawB = { id: `p:${birthB}:`, birth: birthB, nickname: `${aName} × ${bName}` };
    // 제3자 → 로컬 self 생시 스레딩 없음(둘 다 타인). id는 생년만으로 파생.
    const pa = personFromRaw(rawA);
    const pb = personFromRaw(rawB);
    rv.reveal(`${aName} × ${bName}`);
    // ★QA-011 — 제3자 두 명도 같은 자리에 담는다(주소엔 표식만).
    resumeSave('couple', { mode: 'pair', a: birthA, b: birthB, s: 'bond' });
    await revealCoupleEntry({ pa, pb, rawA, rawB, situation: 'bond', rv, resultSlot, displayOnly: true });
  };

  /* ★QA-011(0158 조건 1ⓑ) — 주소가 「열려 있었다」고 하면 **그 결과로 되돌아간다.**
   *   입력(상대 생년월일)은 `sessionStorage` 에서 온다 — 주소엔 표식뿐이다.
   *   ⚠️표식은 **1회 소비**한다(`_situation` 과 같은 형태) · 값이 없거나 형식이 깨졌으면 **폼 그대로**(막다른 길 0).
   *   ⚠️같은 렌즈일 때만 되살린다 — 친목에서 소개팅 결과가 튀어나오지 않게. */
  const resumeIfOpen = () => {
    const open = _resultOpen;
    _resultOpen = false;
    if (!open) return;
    const st = resumeLoad('couple');
    if (!st || (st.s || '') !== (situation || '')) return;
    // Put the resumed input back into the form too, so result -> back shows it, not p='s saved date.
    if (st.mode === 'partner' && st.b) {
      setEntryOverlay(formHost, situation === 'date' ? 'partnerBirth' : 'friendBirth', st.b);
      revealWithPartner(st.b);
    } else if (st.mode === 'pair' && st.a && st.b) {
      preserved.birthA = st.a;
      preserved.birthB = st.b;
      mountBond('pair');
      revealPair(st.a, st.b);
    }
  };

  if (situation === 'date') {
    datingEntry = mountDatingEntry(
      formHost,
      { selfInitial, selfName: selfDisplay, selfBirth: selfBirthDisplay },
      {
        onBirthInput: () => { note.hidden = true; }, // 0361 L1 — 칸 입력 때 노트 숨김
        onBack: () => {
          backTo('#/');
        },
        onEditInfo: () => {
          location.hash = '#/settings';
        },
        onSoloStart: () => {
          startSolo();
        },
        onSubmit: (partnerBirth) => {
          revealWithPartner(partnerBirth);
        },
        // C-5: 챕터 칩(11b) — 감성 이름 5단 세로 리스트. 선택은 지역 상태만 갱신(소비는 reveal).
        chapterBlock: buildChipGroup({
          title: t('discovery.chapter.title'),
          hint: t('discovery.chapter.hint'),
          chips: DATING_CHAPTERS.map((k) => ({ key: k, label: t(`discovery.chapter.${k}`) })),
          selected: '',
          variant: 'list',
          onSelect: (key) => {
            chapter = key;
          },
        }),
      }
    );
    formHost.appendChild(note);
    // #/couple?p=<id>: prefill the saved partner's birth date, as the bond lens does (display only).
    const preP = query && query.p ? listPeople().find((p) => p && p.id === query.p) : null;
    if (preP && /^\d{4}-\d{2}-\d{2}$/.test(String(preP.birth || ''))) setEntryOverlay(formHost, 'partnerBirth', preP.birth);
    resumeIfOpen();
    return wrap;
  }

  // bond: 모드 탭(8c/8c2) — 부모가 모드 상태·입력값 보존 소유.
  const preserved = { friendBirth: '', birthA: '', birthB: '' };
  // #/couple?p=<저장 id> 프리셀렉트(친구 생일 프리필 · 표시만 · 불변 #5 저장 미트리거).
  if (query && query.p) {
    const preB = listPeople().find((p) => p && p.id === query.p);
    if (preB && /^\d{4}-\d{2}-\d{2}$/.test(String(preB.birth || ''))) {
      preserved.friendBirth = preB.birth;
    }
  }

  const mountBond = (mode) => {
    formHost.replaceChildren();
    const inner = el('div');
    formHost.appendChild(inner);
    formHost.appendChild(note);
    const switchTo = (from, m) => {
      if (from === 'self') preserved.friendBirth = readEntryOverlay(inner, 'friendBirth');
      else {
        preserved.birthA = readEntryOverlay(inner, 'birthA');
        preserved.birthB = readEntryOverlay(inner, 'birthB');
      }
      note.hidden = true; // 0362 F3T O1 — 모드 전환 = 새 폼 → 앞 폼의 노트는 걷힌다
      note.textContent = '';
      if (m !== from) mountBond(m);
    };
    if (mode === 'pair') {
      const savable = listPeople().filter((p) => p && p.birth);
      const savedHint = savable.length
        ? savable.slice(0, 2).map((p) => p.nickname || t('people.anonymous')).join(' · ')
        : '';
      pairEntry = mountFriendEntryPair(
        inner,
        { birthA: preserved.birthA, birthB: preserved.birthB, savedHint },
        {
          onBirthInput: () => { note.hidden = true; }, // 0362 F3 — 칸 입력 때 노트 숨김
          onBack: () => {
            backTo('#/');
          },
          onModeSwitch: (m) => switchTo('pair', m),
          onPickSaved: () => {
            const s = listPeople().filter((p) => p && p.birth);
            if (s[0]) setEntryOverlay(inner, 'birthA', s[0].birth);
            if (s[1]) setEntryOverlay(inner, 'birthB', s[1].birth);
          },
          onSubmit: (a, b) => {
            revealPair(a, b);
          },
        }
      );
    } else {
      datingEntry = mountFriendEntry(
        inner,
        { selfInitial, selfName: selfDisplay, selfBirth: selfBirthDisplay, friendBirth: preserved.friendBirth },
        {
          onBirthInput: () => { note.hidden = true; }, // 0362 F3 — 칸 입력 때 노트 숨김
          onBack: () => {
            backTo('#/');
          },
          onEditInfo: () => {
            location.hash = '#/settings';
          },
          onModeSwitch: (m) => switchTo('self', m),
          onSoloStart: () => {
            startSolo();
          },
          onSubmit: (friendBirth) => {
            revealWithPartner(friendBirth);
          },
        }
      );
    }
  };
  mountBond('self');
  resumeIfOpen();
  return wrap;
}

/* 무상황 #/couple 진입 → 렌즈 치환(범용 "둘의 궁합" 폐기). 저장된 상대의 relation 이 partner 면
 * date(설렘), 그 외(friend/work/group·미저장)면 bond(우정)로 폴백. 순수 함수(부수효과 0)·
 * renderCouple 진입부 단일 지점(SSOT) → People/curious 링크(#/couple?p=<id>)는 무변경(DRY).
 * ★ 딥링크(#/couple?s=bond|date)는 _situation truthy 라 이 매핑을 우회(결정론 freeze 보존). */
function mapRelationToLens(query) {
  if (query && query.p) {
    const p = listPeople().find((x) => x && x.id === query.p);
    if (p && p.relation === 'partner') return 'date';
  }
  return 'bond';
}

function renderCouple(query = {}) {
  armDropOff('couple'); // 궁합 결과 도달 전 이탈 시 drop_off
  // P1-1 상황 렌즈: 친목=친구 톤, 소개팅=설렘 톤(제목·인트로 차등).
  //   딥링크(#/couple?s=…)면 _situation, 무상황 진입이면 mapRelationToLens 로 렌즈 치환(범용 폐기).
  //   ★ couple 은 bond/date 두 렌즈만 지원 — 그 외 값(무상황 null·조작 URL ?s=work/party/bored·
  //   구 북마크)은 mapRelationToLens 로 정규화(bond/date 보장). 정규화 없이 비-bond/date 가 통과하면
  //   reveal 분기(bond/date만)에서 resultChildren 미초기화 → push 크래시(qa 반증). 딥링크 s=bond/date 는 불변.
  let situation = _situation;
  _situation = null;
  if (situation !== 'bond' && situation !== 'date') situation = mapRelationToLens(query);
  // R3 step4: 소개팅(8d)·친목(8c/8c2) 진입 = 컴프 엔트리 폼 모듈(self 프로필 보유 시).
  //   self 없으면(온보딩 미완·데이터 삭제) 아래 기존 BirthInput 폼 폴백(회귀 0).
  if ((situation === 'bond' || situation === 'date') && getSelfBirth()) {
    return renderCoupleEntry(situation, query);
  }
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
  }

  const coupleMax = todayStr(); // 미래 생일 차단(P0-2)
  const inputA = BirthInput({
    groupLabel: t('couple.personA'),
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
    max: coupleMax,
    pickerLabels: buildBirthPickerLabels(),
  });
  const inputB = BirthInput({
    groupLabel: t(personBKey), // v5 §C: 친목="친구" · 소개팅="그 사람" · 직접="두 번째 사람"
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
    max: coupleMax,
    pickerLabels: buildBirthPickerLabels(),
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
  // R3 개정3: 친목(3a)·소개팅(3c) 바인드 모듈이 뒤로·카테고리·마스코트·성별칩·공유를 컴프 verbatim
  //   마크업 안에 전부 소유 → bareResult(외부 head/bar 렌더 0). situation 은 항상 bond/date
  //   (범용 "둘의 궁합" 폐기 · mapRelationToLens 치환) → bareResult 항상 true.
  const bareResult = situation === 'bond' || situation === 'date';
  const coupleCat =
    situation === 'bond' ? 'result.catFriend' : situation === 'date' ? 'situation.date' : 'couple.title';
  const rv = createResultView(wrap, {
    situation,
    onBack: () => {
      cta.textContent = t(revealKey); // v5 §C: 폼 복귀 시 분리된 CTA 라벨 원복
    },
    bareResult,
    head: bareResult
      ? undefined
      : {
          categoryLabel: t(coupleCat),
          mascotLabel: situationLabel(situation || 'date') || t('couple.title'),
          layout: 'center',
        },
  });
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
  inputA.el.addEventListener('input', () => { note.hidden = true; }); // 0362 F3 — 칸 입력 때 노트 숨김
  inputB.el.addEventListener('input', () => { note.hidden = true; });
  syncSoft();
  softBtn.addEventListener('click', async () => {
    if (softStarted) return; // 중복 시작 차단(멱등)
    const a = readA();
    if (!a.birth || !a.valid) {
      // 0362 F3 — 칸 인라인 오류가 선 갈래는 폼 노트 0(한 자리에 한 피드백).
      if (!selfMode() && inputA.validate() === 'error') { note.hidden = true; note.textContent = ''; return; }
      note.hidden = false;
      note.textContent = t(a.birth ? birthNoteKey(a.birth) : 'birth.fillAll'); // 0364 O2 · C199 사유별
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
    await startSoftLock({ birth: a.birth, nickname: a.nickname }, resultSlot, situation, a.display, {
      // 6c/6d 컴프 '‹' → 입력 폼 복귀(값 보존 · softStarted 가드로 재시작 0). The opener stays
      // disabled once a room exists, so focus goes to the form's main button instead.
      onBack: () => { rv.back(); if (softBtn.disabled) cta.focus({ preventScroll: true }); },
      // No room was made: unlock the form so it can be submitted again.
      onFail: () => { softStarted = false; softBtn.disabled = false; inputB.el.hidden = false; },
    });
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
      // 0362 F3 — 칸 인라인 오류가 선 갈래는 폼 노트 0(두 칸 모두 검사해 둘 다 세운다).
      // 0362 F3T D1 — 칸 단위: 다른 칸이 빈칸 · 덜 적음('none')이면 노트도 선다. 나(self) 칩은 이미 유효한 칸이라 'ok'.
      const errA = selfMode() ? 'ok' : inputA.validate();
      const errB = inputB.validate();
      if ((errA === 'error' || errB === 'error') && errA !== 'none' && errB !== 'none') { note.hidden = true; note.textContent = ''; return; }
      note.hidden = false;
      note.textContent = t(birthNoteKey(!a.valid ? a.birth : b.birth)); // C199 — 사유별(먼저 떨어진 칸)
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

    // Same guard as revealCoupleEntry; pressing the form button again re-reads the same inputs.
    if (situation === 'bond' && !(await loadScenarioPack(getLanguage()))) {
      // The result view is still hidden here: reveal it first, then put the message in it.
      rv.reveal(`${rawA.nickname} × ${rawB.nickname} · ${situationLabel(situation) || t('couple.title')}`);
      showScenarioMissing(resultSlot, () => cta.click());
      return;
    }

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

    // ★ pair_key = 정렬 페어 해시(원시 생년 금지 — report.php 가 hex 8~64 만 허용).
    //   궁합 캐시 키와 동일한 정렬 페어+ctx 를 재사용 → 같은 두 사람 = 같은 pair_key(결정론).
    const pairKey = pairKeyHex(pa.id, pb.id, ctx);

    // ★ 저장(불변 #5): 결과의 부산물 — 선택적·강요 아님. situation 은 항상 bond/date(컴프 결과)이므로
    //   저장 행은 각 바인드 모듈(friend.js/dating.js)의 [data-slot=save] 카드가 소유(상대만 1행).
    //   범용 "둘의 궁합"(situation 무) 경로 폐기 → 별도 savePeopleSection 없음.

    // 리포트 퍼널: paid 시 실본문 렌더 위해 두 Person·ctx 재사용(원시 생년 재전송 금지 — 이미 클라 보유).
    // ⛔`premiumEnabled` 를 안 읽는다(지시 `0202` · 리포트 = 최종). CTA 는 항상 선다.
    // 리포트 박스를 먼저 만들어(뷰 스왑 대상) 모듈의 CTA·5축 탭이 그것을 연다.
    //   bond = 아이브로만 우정 맥락(친구 진입 변형). 뷰 스왑 = 형제 hidden 토글(캐시키/시드 무접촉).
    let previewSwap = null;
    const openReportPreview = () => {
      if (!ctaBox) return;
      if (!previewSwap) previewSwap = reportPreviewSwap(resultSlot, ctaBox);
      previewSwap.show();
    };
    const ctaBox = reportCta(
          pairKey,
          { a: pa, b: pb, ctx, situation },
          situation === 'bond' ? friendPreviewCtx(rawB.nickname) : undefined,
          { onPreviewBack: () => previewSwap && previewSwap.exit() }
        );
    let resultChildren;
    if (situation === 'bond') {
      // R3 개정3: friend.js(컴프 3a·픽셀 0-diff) 바인드 모듈. score 는 이미 계산된 pairwise
      //   (generatePairwise) 재사용 → 시드/결정론 무접촉. softRevealFull(소프트잠금 해금)의
      //   bondFriendshipSections 와 동일 salt(friend:trait:/friend:trait2:/friend:todo:/ment:friend:)
      //   → 두 진입 문구 통일(DRY) 유지.
      const friendCtx = await buildFriendCtx({
        score: pairwise.score,
        sortedKey,
        ctx,
        partnerName: rawB.nickname,
        partner: pb,
        signals: friendMentSignals(pa, pb, ctx, pairwise.score), // O6: 행동 카드 조건 셀 신호
      });
      const moduleEl = el('div');
      // 컴프 3a 하단: 저장 행 카드(상대만) + 관계 리포트 CTA(인라인 티저 대체 · 3c 패턴 통일).
      //   ★ 퍼널·가격 경계 불변: 기존 reportCta 박스를 초기 숨김 → CTA 탭 시 노출+스크롤(진입 지점만 변경).
      const saveCard = saveCardFor({ nickname: rawB.nickname, birth: rawB.birth }, 'bond');
      if (ctaBox) ctaBox.hidden = true;
      const friendMountCtx = { ...friendCtx, reportCtaLabel: friendCtx.reportCtaLabel };
      const friendHandlers = {
        onBack: rv.back,
        onCopyMent: (event) => {
          copyWithFeedback(event.currentTarget, friendCtx._mentCopy);
          track('action_ment_copy', { category: 'friend' });
        },
        onSummon: () => { location.hash = '#/party'; },
        onReport: openReportPreview,
        // 6i 공유 시트(딥링크 + 9:16 카드) — 표시명·점수·등급만 전송(생일·id·실명 0).
        onShare: () =>
          openShareSheet({ situation: 'bond', partnerName: rawB.nickname, score: pairwise.score }),
        saveCard,
      };
      mountFriend(moduleEl, friendMountCtx, friendHandlers);
      resultChildren = [moduleEl];
    } else if (situation === 'date') {
      // R3 개정3: dating.js(컴프 3c·픽셀 0-diff) 바인드 모듈 — 케미 점수 히어로·블러 5축 티저(D2)·
      //   첫 문장 복사·리포트 CTA 를 모듈이 소유. 전부 기존 엔진 출력 읽기(신규 엔진 0·rng 미소비).
      //   온도·다가가기 타이밍·공유 teaser 는 무료 추가 블록으로 모듈 아래 존치(G-D2·funnel value).
      const dailyPack = await loadDailyPeoplePack(getLanguage()); // :approach 픽(신규 salt 아님)
      /* ★★2026-08-28(지시 `0112` 조건 1) — **결정을 이 자리에도 적용한다.**
       *   `premium` 은 바로 위 `ctaBox` 와 친목 라벨에만 걸려 있었고, 소개팅 모듈의
       *   자체 CTA 는 **플래그를 안 봤다**(실측: 꺼도 1개 · VN 도 1개).
       *   ⇒ 라벨을 비우면 모듈이 **버튼을 안 그린다**(빈 원색 버튼을 남기지 않는다). */
      const datingCtx = buildDatingCtx({ pairwise, rax, sortedKey, ctx });
      const moduleEl = el('div');
      // ★ 퍼널·가격 경계 불변: 기존 reportCta(pairKey,...) 박스를 그대로 재사용하되, 컴프 자체 CTA
      //   ("자세한 리포트 보기")와 중복 노출을 피하기 위해 초기 숨김 → 모듈 CTA/잠금 탭 시 뷰 스왑으로 교체
      //   (구매·가격·claimToken 로직은 reportCta 내부 그대로 — 여기선 노출·클릭 위임만).
      if (ctaBox) ctaBox.hidden = true;
      mountDating(moduleEl, datingCtx, {
        onBack: rv.back,
        onCopy: () => {
          copyToClipboard(t('couple.dateFirstLine'));
          track('action_ment_copy', { category: 'date' });
        },
        onUnlock: () => {
          track('teaser_unlock_tap', { situation: 'date' });
          openReportPreview();
        },
        // ★ 결제 시퀀스 자동 발화 금지 — 프리뷰(가격·목차·기기 고지)만 열고 결제는 사용자가 누른다.
        //   bond 브랜치와 대칭. 이전엔 프리뷰의 결제 버튼을 대신 click() 해 고지 전에 PG 창이 열렸다.
        onReport: openReportPreview,
        // 6i 공유 시트(딥링크 + 9:16 카드) — 상단 [공유]가 유일 공유 어포던스(하단 §E 티저 제거).
        onShare: () =>
          openShareSheet({ situation: 'date', partnerName: rawB.nickname, score: pairwise.score }),
        // 컴프 3c 저장 행(상대만 · tone=로즈 · 기본 관계=연인). 저장 경로=savePerson(기존).
        saveCard: saveCardFor({ nickname: rawB.nickname, birth: rawB.birth }, 'date'),
        // COMP-PENDING(3c): 온도·다가가기를 모듈 [data-slot=pending](첫 문장↔저장 행 사이)에 주입 —
        //   design-requests.md 요청 위치 선반영(주경로 revealCoupleEntry 와 동일 · 미러 정합).
        pendingBlocks: [
          dateTempSection(rax, sortedKey, ctx, axesPack), // 오늘의 온도(무료 추가 · G-D2)
          dateApproachSection(dailyPack, pairwise.band, pa.id, pb.id, ctx), // 다가가기 타이밍(:approach)
        ],
      });
      resultChildren = [moduleEl];
    }
    // situation 은 항상 bond/date(범용 "둘의 궁합" 폐기) → 각 모듈이 티저·잠금을 소유
    //   (bond=우정 프레이밍·티저 미노출 / date=컴프 3c 블러 5축 카드가 티저). 별도 티저 잠금 카드 없음.
    resultChildren.push(ctaBox);
    resultSlot.replaceChildren(...resultChildren.filter(Boolean));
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
    //   bareResult: 컴프 6f 모듈이 자체 상단바(‹ = data-act="back")를 소유 → 외부 "다시 보기" 바 미렌더.
    const rv = createResultView(wrap, { bareResult: true });
    const resultSlot = rv.resultSlot;
    const markResult = () => {
      if (resultTracked) return;
      resultTracked = true;
      trackCuriousResult();
    };
    wrap.appendChild(curiousTargetPicker(self, query, resultSlot, markResult, rv));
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
    pickerLabels: buildBirthPickerLabels(),
  });
  box.appendChild(input.el);
  const note = el('p', 'form-note');
  note.hidden = true;
  input.el.addEventListener('input', () => { note.hidden = true; }); // 0362 F3 — 칸 입력 때 노트 숨김
  box.appendChild(note);
  const cta = el('button', 'btn btn--primary btn--block tap', t('curious.selfGateCta'));
  cta.type = 'button';
  cta.addEventListener('click', async () => {
    const { birth } = input.read();
    if (!birth || !input.isValid()) {
      if (birth && input.validate() === 'error') { note.hidden = true; note.textContent = ''; return; } // 0362 F3 — 인라인이 선 갈래는 노트 0
      note.hidden = false;
      note.textContent = t(birth ? birthNoteKey(birth) : 'birth.fillAll'); // 0364 O2 · C199 사유별
      return;
    }
    const ageNote = await selfAgeNote(birth); // Q2-207 / K-032 — 「나」 칸 나라 하한(KR 13 · VN 16)
    if (ageNote) { note.hidden = false; note.textContent = ageNote; return; }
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
function curiousTargetPicker(self, query, resultSlot, markResult, rv) {
  const section = el('section', 'stack--tight stack');

  // W6-2 ①: 나 측은 이미 self 게이트를 통과한 상태 — 재입력 대신 "나" 칩으로 누구 관점인지 표시.
  const chip = selfChip({ label: t('me') });
  if (chip) section.appendChild(chip);

  section.appendChild(el('h2', 't-h2', t('curious.pickTitle')));

  const people = listPeople().filter((p) => p && p.birth);

  // 프리셀렉트: ?p=<저장 id> 가 존재하는 사람이면 즉시 결과(저장된 사람 타깃 → 넛지 생략).
  const pre = query && query.p ? people.find((p) => p.id === query.p) : null;
  if (pre) {
    resumeSave('curious', { mode: 'saved', id: pre.id });
    showCuriousResult(pre, true, resultSlot, markResult, rv);
  } else if (_resultOpen) {
    /* ★QA-011 — 주소가 「열려 있었다」고 하면 그 결과로 되돌아간다(값은 sessionStorage).
     *   ⚠️표식은 1회 소비 · 값이 없거나 사람이 지워졌으면 **폼 그대로**(막다른 길 0). */
    const st = resumeLoad('curious');
    if (st && st.mode === 'saved' && st.id) {
      const again = people.find((x) => x.id === st.id);
      if (again) showCuriousResult(again, true, resultSlot, markResult, rv);
    } else if (st && st.mode === 'adhoc' && st.birth) {
      showCuriousResult({ nickname: st.nickname || '', birth: st.birth }, false, resultSlot, markResult, rv);
    }
  }
  _resultOpen = false;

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
          onAction: () => {
            // ★QA-011 — 저장된 사람은 **id 만** 담는다(생년월일은 이미 로컬에 있다).
            resumeSave('curious', { mode: 'saved', id: p.id });
            showCuriousResult(p, true, resultSlot, markResult, rv);
          },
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
    pickerLabels: buildBirthPickerLabels(),
  });
  section.appendChild(input.el);
  const note = el('p', 'form-note');
  note.hidden = true;
  input.el.addEventListener('input', () => { note.hidden = true; }); // 0362 F3 — 칸 입력 때 노트 숨김
  section.appendChild(note);
  const cta = el('button', 'btn btn--primary btn--block tap', t('curious.reveal'));
  cta.type = 'button';
  cta.addEventListener('click', () => {
    const { birth, nickname } = input.read();
    if (!birth || !input.isValid()) {
      if (birth && input.validate() === 'error') { note.hidden = true; note.textContent = ''; return; } // 0362 F3 — 인라인이 선 갈래는 노트 0
      note.hidden = false;
      note.textContent = t(birth ? birthNoteKey(birth) : 'birth.fillAll'); // 0364 O2 · C199 사유별
      return;
    }
    note.hidden = true;
    // 즉석 입력 타깃(저장 안 됨) → 결과 하단 저장 넛지 노출(불변 #5 부산물).
    // ★QA-011(0158 조건 1ⓑ) — 주소엔 표식만, 상대 생년월일은 sessionStorage(주소·공유 링크에 안 남는다).
    resumeSave('curious', { mode: 'adhoc', nickname, birth });
    showCuriousResult({ nickname, birth }, false, resultSlot, markResult, rv);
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

/* 타깃 타임라인에서 가장 점수 높은 슬롯 키(morning|afternoon|evening|night). 없으면 ''. 순수. */
function bestTimelineSlot(daily) {
  if (!daily || !Array.isArray(daily.timeline)) return '';
  let best = null;
  for (const s of daily.timeline) {
    if (!s || typeof s.score !== 'number') continue;
    if (!best || s.score > best.score) best = s;
  }
  return best && typeof best.slot === 'string' ? best.slot : '';
}

/* curious 관찰 카피 픽 — scenario.curious 풀에서 결정론 1줄.
 * 시드 = 타깃 솔로 데일리 시드(=hashSeed(target.birth:date)) + 카드 salt → **나(self) 무관**
 * (같은 사람·같은 날이면 누가 보든 같은 관찰 결과 = 솔로 주어의 정의). 신규 엔진 salt 0(웹 표시 픽). */
function pickCuriousLine(pool, dailySeed, salt) {
  if (!Array.isArray(pool) || pool.length === 0) return '';
  const s = hashSeed(`${dailySeed}:curious:${salt}`);
  return pool[((s % pool.length) + pool.length) % pool.length];
}

/**
 * curious 결과(컴프 6f "그 사람의 오늘") — **타깃 솔로 데일리의 관찰자 축소판**.
 *
 * ★ 주어 격자(lumi-ux-realign-v1 §A·§B · v7 CW-A E-2): 이 화면의 주어는 그 사람 1명이다.
 *   관계(나×상대) 분석 본문은 couple(3a/3c) 전속 → **generatePairwise 호출 0**(self 파라미터조차
 *   받지 않는다) · 관계 점수/등급 표시 0. 관계로 가는 길은 푸터 "나와의 케미 보기" 링크 1개뿐.
 * ★ 엔진: 기존 generateDaily(target, date, fortunePack) 재사용 — engine/ diff 0 · 신규 엔진 salt 0.
 *   savedPeople 미전달 → 엔진 내부 todayChemistry(pairwise) 경로도 미진입.
 * ★ 프라이버시: room/report/신규 POST 호출 0 · 방 생성 0 · 폴링 0(상대 무통지) · 공유 버튼 없음
 *   · 타깃 생일/내부 id 미노출. 저장은 즉석 타깃일 때만 saveRowFor(사용자 클릭 · 불변 #5).
 * @param {{id?:string, nickname?:string, birth:string, relation?:string}} targetRaw 타깃
 * @param {boolean} fromSaved 저장된 사람 타깃 여부(true 면 저장 넛지·행 생략)
 * @param {HTMLElement} resultSlot
 * @param {() => void} markResult 결과 도달 계측
 */
async function showCuriousResult(targetRaw, fromSaved, resultSlot, markResult, rv) {
  const date = todayStr();
  const language = getLanguage();

  // 타깃 Person. 즉석 입력은 couple 규약대로 생년+닉네임에서 id 파생(제3자 · 생시 미부착=3주).
  const raw = fromSaved
    ? targetRaw
    : { id: `p:${targetRaw.birth}:${targetRaw.nickname || ''}`, birth: targetRaw.birth, nickname: targetRaw.nickname || '' };
  const target = personFromRaw(raw);
  const displayName = raw.nickname || t('people.anonymous');

  const [fortunePack, scenarioPack, discoveryPack] = await Promise.all([
    loadFortunePack(language),
    loadScenarioPack(language),
    loadDiscoveryPack(language), // CW-C W-B(404 → null → 블록 생략)
  ]);

  // 타깃 본인의 솔로 데일리(=오늘 1d 와 동일 엔진 경로 · 시드 hashSeed(birth:date)).
  //   mode:'general' = 솔로 진입(getSoloUser 기본)과 동일 페르소나 → 같은 사람이면 어디서 보든 동일.
  //   ★ 캐시 키 교체(E-2 게이트): 구 `curious:${sortedKey}:${date}`(페어) → `curious-daily:${target.id}:${date}`(솔로).
  const daily = memo(`curious-daily:${target.id}:${date}`, () =>
    generateDaily({ ...target, mode: 'general' }, date, fortunePack)
  );

  const band = toBand(daily.scores.overall);
  const slot = bestTimelineSlot(daily);
  const pools = scenarioPack && scenarioPack.curious ? scenarioPack.curious : {};
  const tempPool = pools.temp && pools.temp[band];
  const flowPool = slot && pools.flow ? pools.flow[slot] : null;
  const timingPool = slot && pools.approach ? pools.approach[slot] : null;

  // 폴백(팩 부재·슬롯 부재): 타깃 자신의 솔로 fragment/타임라인 문장 — 관계 계산으로 내려가지 않는다.
  const slotFragment = slot
    ? (daily.timeline.find((s) => s && s.slot === slot) || {}).fragment || ''
    : '';
  const tempBody = pickCuriousLine(tempPool, daily.seed, 'temp') || daily.fragments.overall || '';
  const flowBody = pickCuriousLine(flowPool, daily.seed, 'flow') || slotFragment;
  const timingBody = pickCuriousLine(timingPool, daily.seed, 'timing') || flowBody;

  // R3 개정3: curious-result.js(컴프 6f) 바인드 모듈이 카드 3장 고정 마크업을 소유(시각화 없음).
  const result = el('section', 'stack--tight stack');
  const moduleEl = el('div');
  result.appendChild(moduleEl);

  mountCurious(
    moduleEl,
    {
      header: {
        avatarInitial: personInitial(displayName),
        // 표시명만 노출(내부 id·생년 미노출 — PersonCard 규약).
        name: t('curious.headerName', { name: partnerSentenceName(sentencePersonName(raw.nickname), raw) }),
        sub: t('curious.headerSub'),
        band, // 타깃 **본인**의 솔로 밴드(관계 밴드 아님) — 아바타 톤 전용(숫자 미표시)
      },
      privacyNote: t('curious.privacyNote'),
      temp: { title: t('curious.tempTitle'), body: resolveMentText(tempBody, partnerSentenceName(sentencePersonName(raw.nickname), raw)) },
      flow: { title: t('curious.flowTitle'), body: applyLocaleText(flowBody, language) },
      timing: { title: t('curious.timingTitle'), body: applyLocaleText(timingBody, language) },
      ctaLabel: t('curious.toCouple'),
      footerNote: t('curious.footerNote'),
    },
    {
      // 상단바 ‹ = 결과 뷰 닫기(입력 픽커 복귀 · 입력값 보존 · v5 §B 규약).
      onBack: () => {
        if (rv && typeof rv.back === 'function') rv.back();
      },
      // 푸터: 나와의 케미 보기 — 관계는 여기서부터(couple 렌즈 라우팅 · 기존 #/couple?p=<id> 규약,
      //   mapRelationToLens 가 partner→소개팅(3c)·그 외→친목(3a)로 치환). 미저장 id 면 프리필 생략(graceful).
      //   ★ 프라이버시: couple 진입도 reveal 전까지 방/알림 0(직접입력 경로) → 상대 무통지 유지.
      onToCouple: () => {
        location.hash = coupleLinkFor(target.id); // ★0362 §9-4 D-c — 문 켜짐 = v2 · 꺼짐 = 앞 판 글자 그대로
      },
    }
  );

  // ── CW-C W-B: 발견 경험 블록(그사람 6f) ────────────────────────────
  // ★ 프라이버시 유지: 여기서도 room/report/신규 POST 호출 0 · 타깃 생일·내부 id 노출 0.
  //   근거는 **타깃 본인의 솔로 데일리**에서 나온다(관계 계산으로 내려가지 않음 — 6f 규약).
  //   제3자의 개인일 수는 수집·계산하지 않으므로 numerology 근거는 성립하지 않는다(폴백이 시간대).
  const curiousWhy = whyFoldFor({
    pack: discoveryPack,
    source: soloReasonSource({ heroText: tempBody, timelineSlot: slot }),
    seedKey: `curious:${target.id}:${date}`,
    slots: { ELEMENT: t(`element.${dayElement(date)}`) },
  });
  if (curiousWhy) result.appendChild(curiousWhy);
  // 앵커(A안) = 6f "오늘 온도" 문장([data-anchor]) in-place 강조. 보드(3d)는 미적용.
  anchorIn(moduleEl);

  // 저장 넛지 + 실 폼(불변 #5): 컴프에 없는 기능 경로라 모듈 밖에 append — 즉석 입력 타깃일 때만.
  if (!fromSaved) {
    result.appendChild(el('p', 't-caption t-faint', t('curious.saveNudge')));
    result.appendChild(saveRowFor({ nickname: raw.nickname, birth: raw.birth }));
  }

  // C-6 내일 예고 = 결과 최하단(컴프 11d).
  const curiousTomorrow = tomorrowNoteFor({ pack: discoveryPack, date });
  if (curiousTomorrow) result.appendChild(curiousTomorrow);

  resultSlot.replaceChildren(result);
  // v5 §B: 뷰 스왑 — 입력 픽커 전면 교체(그 사람이 주인공 · §B). 요약 칩 = 대상 표시명.
  if (rv && typeof rv.reveal === 'function') rv.reveal(displayName);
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
 * 컴프 6g 친구 진입 변형 ctx — **헤더/서브만** 우정 맥락(본문·가격·목차 동일 · 컴프 주석).
 * @param {string} partnerName 상대 표시명
 * @returns {{title:string, eyebrow:string, hero:string, subtitle:string}}
 */
function friendPreviewCtx(partnerName) {
  const name = partnerName || t('people.anonymous');
  return {
    title: t('report.friend.title'),
    eyebrow: t('report.friend.title'),
    hero: applyLocaleText(t('report.friend.hero', { name }), getLanguage()),
    subtitle: t('report.friend.subtitle'),
  };
}

/**
 * ★★**최종 리포트 박스** — 결제 퍼널이 사라진 자리 (지시 `0202` 조건 2 · Kenny 결정).
 *
 * ── 무엇이 없어졌나 ────────────────────────────────────────────────────
 *   ~~`intent → createReport → mock-pay → getReport(paid) → 실본문`~~
 *   ⇒ **두 Person·ctx 가 이미 클라에 있으므로 로컬로 바로 계산해 그린다.**
 *   ⛔`api/report.php` 호출 **0**(`createReport`·`completeMockPayment`·`getReport`·`getPrice` 전부) ·
 *     가격 슬롯 0 · 목차 프리뷰 0 · `claimToken` 0.
 *   ⚠️서버 코드(PG·주문 레코드)는 **지우지 않았다** — 검수 뒤 되살릴 수 있어야 한다(발주 §1).
 *
 * ── 남은 것 ────────────────────────────────────────────────────────────
 *   · **뷰 스왑**(`hooks.onPreviewBack`) — 결과 ↔ 리포트 전면 교체와 되돌아가기는 결제와 무관한 UX 다.
 *   · **핀 저장**(15장 §0 v2 · 0326 §3-①) — 본문이 **처음 보일 때 한 번** `pinReportOnce`(답 있는 같은 키는 안 덮는다).
 *     ★「산 것이 조용히 달라진다」가 「**본 것**이 조용히 달라진다」로 바뀔 뿐 같은 병이다.
 *   · 계측 — `report_view` 계열은 그대로(구매 단계 계측은 발생하지 않는다).
 *
 * @param {string} pairKey 해시 hex(원시 생년 금지 · 핀 레코드 키)
 * @param {{a: object, b: object, ctx: string, situation?: string}} pair 궁합 화면의 두 Person·ctx 재사용
 * @param {{eyebrow?: string}} [previewCtx] 친구 진입 변형 — **아이브로만** 넘긴다(6g 프리뷰가 없어졌다)
 * @param {{onPreviewBack?: Function}} [hooks]
 * @returns {HTMLElement}
 */
function reportCta(pairKey, pair, previewCtx, hooks) {
  const box = el('section', 'stack');

  const status = el('p', 'form-note');
  status.hidden = true;
  box.appendChild(status);

  const resultSlot = el('div', 'stack');
  box.appendChild(resultSlot);

  /* 되돌아가기 — 프리뷰 모듈이 갖고 있던 back 을 여기로 옮겼다(막다른 길 방지).
   * ⚠️새 문구 0: `common.backToForm`("← 다시 보기")은 §B 뷰 스왑이 이미 쓰는 키다. */
  const back = el('button', 'btn btn--ghost tap', t('common.backToForm'));
  back.type = 'button';
  let opener = null; // the control that opened the report; focus returns to it
  back.addEventListener('click', () => {
    box.hidden = true;
    if (hooks && hooks.onPreviewBack) hooks.onPreviewBack();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  box.appendChild(back);

  /* 본문 — 로컬 계산 → 바로 렌더. 실패해도 화면이 비지 않게 안내를 남긴다.
   * ★핀(15장 §0 v2 · ★0324 §3-②) — **열 때** 그 화면의 **답 전부**와 계산 날짜(`when`)를 남긴다.
   *   재열람(`renderReportArchive`)은 이것만 그린다(엔진 호출 0). `claimToken`·`orderId` 는 없다.
   *   ★쓰기 실패(가득 참·차단)는 **속성으로** 든다(`data-pin-unsaved` · `v2ReportPin` 과 같은 꼴 · ⛔새 글자 0). */
  /* ★0326 §3-① — 저장은 **「계산 끝」 그리고 「본문이 처음 보임」** 두 조건이 다 선 순간 한 번.
   *   계산(`reportResult`)은 지금 자리·순서 그대로(L6 무접촉) — 미루는 것은 `pinReportOnce` 와 `data-pin` 뿐.
   *   표시 신호 = caller 가 박스를 보일 때 부르는 `box.__reportShown()`(뷰 스왑 `show` · 사람 상세 펼침). */
  let computedView = null;
  let shown = false;
  let pinned = false;
  const pinIfSeen = () => {
    if (pinned || !shown || !computedView || !pairKey) return;
    pinned = true;
    const view = computedView;
    const pin = view.__reportPin;
    // 같은 키에 답 있는 레코드가 있으면 덮지 않는다(첫 판이 기록 · 답 없는 옛 레코드만 덮는다).
    const kept = pinReportOnce({
      pairKey,
      pair: pairRecordOf(pair),
      meta: view.__reportMeta,
      answers: pin ? pin.answers : null,
      when: pin ? pin.when : null,
    });
    // 'kept' = 이 화면은 새로 계산했고 저장소엔 먼저 본 판이 그대로다(v2 'stored' 와 다르다 — 저장본을 그린 게 아니다).
    view.setAttribute('data-pin', kept.kept ? 'kept' : 'fresh');
    if (!kept.saved) view.setAttribute('data-pin-unsaved', kept.reason || '1');
  };
  let retryButton = null; // set while the last load failed
  box.__reportShown = () => {
    opener = typeof document === 'undefined' ? null : document.activeElement;
    shown = true;
    if (retryButton) load();
    pinIfSeen();
  };

  const load = async () => {
    const hadFocus = Boolean(retryButton) && retryButton === document.activeElement;
    if (retryButton) retryButton.remove();
    retryButton = null;
    status.hidden = true;
    try {
      const view = await reportResult(pair, previewCtx && previewCtx.eyebrow
        ? { eyebrow: previewCtx.eyebrow }
        : undefined);
      resultSlot.replaceChildren(view);
      // ★핀(0324 §3-② → 0326 §3-①) — 답 전부 + when · 저장은 첫 표시 뒤로(pinIfSeen) · 실패는 속성으로(⛔새 글자 0).
      if (pairKey) {
        computedView = view;
        pinIfSeen();
        observeReportRead(view, pairKey);
        instrumentReportView(view, { pair_key: pairKey });
      }
      if (hadFocus) back.focus({ preventScroll: true });
    } catch {
      status.hidden = false;
      status.textContent = t('report.placeholder');
      retryButton = el('button', 'btn tap', t('common.retry'));
      retryButton.type = 'button';
      retryButton.dataset.act = 'report-retry';
      retryButton.addEventListener('click', load);
      status.after(retryButton);
      if (hadFocus) retryButton.focus({ preventScroll: true });
    }
  };
  load();

  return box;
}

/**
 * 리포트 **첫 열람** 본문. 궁합의 두 Person·ctx 재사용(원시 생년 재전송 금지) →
 * loadReportPack(로케일) → 「답」 계산(`computeReportAnswers`) → 「옷」 입혀 그리기(`renderReportAnswers`).
 * 팩/입력 부재 시 graceful 안내.
 *
 * ★0324 핀 — 이 함수는 **처음 열 때만** 부른다. 재열람(`#/report`)은 저장된 답으로 `renderReportAnswers` 만 부른다
 *   (엔진·결정론 픽 호출 0). 시계는 **여기서 한 번**(`when`) 읽고 예보의 기준일로 같이 쓴다.
 *   `view.__reportPin = {answers, when}` 을 caller(`reportCta`)가 첫 표시 때 `pinReportOnce` 에 싣는다. 답은 **그리기 전에**
 *   JSON 사본을 떠 둔다(그리는 쪽이 객체를 건드려도 저장본은 계산 그대로).
 * @param {{a: object, b: object, ctx: string, situation?: string}} [pair]
 * @param {{eyebrow?:string}} [opts] 표시 전용 오버라이드. eyebrow = TL;DR 아이브로 교체(친구 진입 변형).
 *   미전달 시 기존 코치 아이브로 그대로(회귀 0) · 본문 15섹션·점수·시드 무관(표시 라벨 1개).
 * @returns {Promise<HTMLElement>}
 */
async function reportResult(pair, opts) {
  const language = getLanguage();
  // pack.report 풀 로드(404/빈 → null → 여기서 던진다 · 상자가 안내 + 다시 시도를 띄운다).
  const pack = await loadReportPack(language);
  if (!pack) throw new Error('report pack not loaded');
  // O7 결과 버전 스탬프(경량·web 가산 — 엔진 generateReport 출력은 미변경/freeze).
  const meta = currentReportMeta(language);
  // ★0324 — 답을 계산한 날짜: **한 번의 시계 읽기**(예보 7점의 기준일과 같다).
  const when = todayStr();
  const answers = computeReportAnswers(pair, pack, when);
  const pinned = pair && pair.a && pair.b ? { answers: JSON.parse(JSON.stringify(answers)), when } : null;
  const view = renderReportAnswers(answers, pair, meta, { ...opts, when }, language);
  // 신규 생성 caller(reportCta)가 첫 표시 때 pinReportOnce 에 meta·답·when 을 그대로 실어 저장 → 재열람은 이것만 그린다.
  view.__reportMeta = meta || null;
  view.__reportPin = pinned;
  return view;
}

/**
 * ★0324 「답」 — 이 화면이 **엔진 호출·결정론 픽**으로 얻는 값 전부(재열람 때 다시 만들지 않는 것).
 *   ① `report`   = `generateReport` 출력 통째(점수·밴드·15섹션·reasons·header·hero·phases·dialog·forecast·
 *                  hourHabit·numPair·facts·breakdown·lens·element …)
 *   ② `forecastPoints` = `forecastPointsFor` 7점(`generatePairwise` × 7 · 기준일 = `when`)
 *   ③ `weekAction` = `pickSeededLine`(`hashSeed('reportaction:…')`) 주간 행동 한 줄
 *   (+ 저장 레코드의 `when` = 계산 날짜)
 * ⛔`t()` 라벨·조사 해소·슬롯 라벨(「옷」)은 여기 없다 — `renderReportAnswers` 가 그릴 때 입힌다(얼리지 않는다).
 * @param {{a: object, b: object, ctx: string, situation?: string}} [pair]
 * @param {object|null} pack report 팩
 * @param {string} when 'YYYY-MM-DD'
 * @returns {{report: object, forecastPoints: Array<{value:number}>, weekAction: string}}
 */
function computeReportAnswers(pair, pack, when) {
  const labels = reportNameLabels({ sentence: true });
  const displayPair = reportSentencePair(pair, labels);
  const a = displayPair && displayPair.a;
  const b = displayPair && displayPair.b;
  // 입력 부재(비정상 진입) → 빈 리포트로 graceful(크래시 0).
  //   situation(6번째·optional) = 궁합 진입 상황(bond/date/work/party). 부재(직접진입·북마크)면
  //   undefined → 엔진 렌즈 미세팅(result.lens 없음) → 기존 15섹션 렌더 그대로(회귀 0).
  const situation = pair && pair.situation;
  const report =
    a && b
      ? unmaskSelf(
          generateReport(maskSelf(a, labels, { mine: true }), maskSelf(b, labels), pair.ctx, { report: pack }, undefined, situation),
          labels
        )
      : { score: 0, band: 'mid', sections: [] };
  // W3-2 forecast 스파크라인 포인트 — 다가오는 7일 궁합 점수(결정론·엔진 순수 · 기준일 = when).
  const forecastPoints = a && b ? forecastPointsFor(a, b, when) : [];
  // 6h/1e "이번 주 행동" 콜아웃 문구 — 짧은 명령문 셀(report.weekAction).
  //   ★ 왜 별도 풀인가: 예전엔 forecast.week(4문장 예보 문단)를 그대로 넣어 (1) 콜아웃이 문단이 되고
  //     (2) 아래 "이번 주 예보" 섹션과 글자 그대로 중복되고 (3) [복사]가 그 문단을 통째로 복사했다.
  //     컴프 6h 는 짧은 행동 라벨("먼저 안부 묻기")이다.
  //   ★ 엔진 무접촉: generateReport 출력에 필드를 더하지 않는다(15섹션 freeze). 표시 계층에서
  //     팩을 읽어 결정론 픽(격리 salt `reportaction:` · 기존 시드 스트림과 무충돌 · rand 미소비).
  const weekActionPool = (a && b && pack && pack.weekAction && pack.weekAction[report.band]) || [];
  const weekAction = weekActionPool.length
    ? pickSeededLine(
        weekActionPool,
        hashSeed(`reportaction:${[a.id, b.id].sort().join('|')}:${pair.ctx}`)
      )
    : '';
  return { report, forecastPoints, weekAction };
}

/** 닉네임 없는 사람의 리포트 표시명(내 쪽 = 저장한 이름 또는 「나」). 시드·pairKey 에는 흐르지 않는다. */
function reportNameLabels({ sentence = false } = {}) {
  // Korean report sentences add an honorific, so a nameless partner is 「상대」, not the list label.
  const otherLabel = t(getLanguage() === 'ko' ? 'v2steps.namePlaceholder' : 'people.anonymous');
  const labels = { selfId: getAnonId(), selfLabel: selfDisplayName(), otherLabel, pronoun: t('me') };
  if (!sentence || getLanguage() !== 'vi') return labels;
  const selfName = getSelfName();
  const selfNamed = !!(selfName && selfName !== 'skip');
  // These sentence labels exist only in vi; Korean retains its original dictionary and path.
  const sentenceKey = name => 'report.names.' + name;
  return {
    ...labels,
    selfLabel: selfNamed ? labels.selfLabel : t(sentenceKey('self')),
    otherLabel: t(sentenceKey('other')),
    sentenceNames: true,
    selfNamed,
    selfFallbacks: [t('me'), t('couple.personA')],
    otherFallbacks: [t('couple.partnerBond'), t('couple.partnerDate'), t('couple.personB'), t('people.anonymous')],
    knownPeople: listPeople(),
  };
}

/**
 * ★0324 「옷」을 입혀 그린다 — 저장된(또는 방금 계산한) 답만 읽는다. ⛔엔진·결정론 픽 호출 0.
 * 「옷」(얼리지 않는 것): `t()` 라벨 전부 · 조사 해소(`applyLocaleText`) · 슬롯 라벨(`resolveSlots` + `t`) ·
 *   밴드/등급/섹션/차트/렌즈/오행관계 라벨 · 마스코트 kind · 상대 표시명(저장 pair 의 닉네임).
 * @param {{report: object, forecastPoints: Array<{value:number}>, weekAction: string}} answers
 * @param {{b?: {nickname?: string}, situation?: string}|null} pair 표시명·상황만 읽는다(원시 pair 레코드여도 된다)
 * @param {object|null} meta O7 버전 스탬프(재열람 = 생성 당시 meta · null = 없음)
 * @param {{eyebrow?:string, archiveMode?:boolean, when?:string}} [opts] eyebrow = TL;DR 아이브로 교체 · archiveMode = 재열람(5그룹 펼침 · 컴프 6h)
 *   · when = 답의 기준일(추이 요일 줄 · 없는 옛 기록은 줄 생략)
 * @param {string} language 콘텐츠 로케일
 * @returns {HTMLElement}
 */
function renderReportAnswers(storedOrFresh, pair, meta, opts, language) {
  // 닉네임 없이 저장된 답은 문장에 id 가 박혀 있다 — 조사 해소 전에 표시명으로 바꾼다.
  const labels = reportNameLabels({ sentence: true });
  const displayPair = reportSentencePair(pair, labels);
  const answers = reportSentenceAnswers(nameAnswers(storedOrFresh, pair, labels), pair, displayPair, labels);
  opts = reportSentenceAnswers(opts, pair, displayPair, labels);
  const report = answers.report;
  const b = displayPair && displayPair.b;
  const situation = pair && pair.situation;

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
  // W3-2 forecast 스파크라인 포인트 — 답(첫 열람 때 계산 · 재열람은 저장본).
  const forecastPoints = Array.isArray(answers.forecastPoints) ? answers.forecastPoints : [];

  // 콤프 1e eyebrow/캡션 상대 표시명 — 온디바이스 자기 데이터(닉네임)만 화면 표시(서버/GA4 미유입).
  //   부재(비정상 진입) → 익명 라벨 폴백. PII: 표시명은 소유자에게만 노출(People 목록 규약과 동일).
  const reportTargetName = (b && b.nickname) || t('v2steps.namePlaceholder');

  // 6h/1e "이번 주 행동" 콜아웃 문구 — 답(`computeReportAnswers` ③).
  const weekActionText = answers.weekAction || '';

  const view = ReportView({
    report: displayReport,
    title: t('report.paid'),
    scoreLabel: t('couple.scoreLabel'),
    bandLabel,
    sectionLabel: reportSectionLabel,
    reasonsTitle: t('report.reasons.title'),
    reasonLabel: (axis) => t('relaxes.' + axis),
    empty: t('report.placeholder'),
    labels: reportSectionLabels(!!(opts && opts.archiveMode)),
    dialogLabels: { recommend: t('report.dialog.recommend'), avoid: t('report.dialog.avoid') },
    breakdownDirLabel: (dir) => t(REPORT_BREAKDOWN_DIR_KEY[dir] || REPORT_BREAKDOWN_DIR_KEY.flat),
    hourBadge: t('report.hourHabit.badge'),
    lensTitle,
    focusBadge: t('report.lens.focusBadge'),
    // 컴프 6h 콜아웃 배지 = 국면 이름(연애·우정·업무). 렌즈 부재/미매핑이면 '' → 배지 행 미생성.
    lensPhaseBadge: lens && REPORT_LENS_PHASE_KEY[lens.focus] ? t(REPORT_LENS_PHASE_KEY[lens.focus]) : '',
    // 아카이브(재열람)만 5그룹 전면 펼침 — 컴프 6h "15섹션 펼침". 최초 열람은 접힘 유지
    //   (GA4 section_expand 토글 지표 보존 · 분석사전 #17).
    archiveMode: !!(opts && opts.archiveMode),
    // 코치/그룹 라벨(콤프 1e). eyebrow = "이번 주 코치 · {상대}님"(상대 표시명은 온디바이스 자기 데이터 ·
    //   서버/GA4 미유입). 상대 닉네임 부재 → 익명 라벨 폴백.
    coachLabels: {
      eyebrow: (opts && opts.eyebrow) || t('report.coach.eyebrow', { target: reportTargetName }),
      weekLabel: (opts && opts.archiveMode) ? t('report.coach.weekLabelReview') : t('report.coach.weekLabel'), // 콜아웃 라벨("이번 주 행동")
      weekAction: weekActionText, // 콜아웃 본문 = 짧은 명령문(부재 시 ReportView 가 기존 폴백)
      progressAria: t('report.coach.progressAria'), // 1e TL;DR progress bar aria(색만 의미전달 금지)
      // 콜아웃 [복사] — 무료 플로우와 동일 복사 라벨(signal.action.*) 재사용(category:'report_coach_send').
      copyLabel: t('signal.action.copy'),
      copiedLabel: t('signal.action.copied'),
      copyAriaLabel: t('signal.action.copyAria'),
    },
    groupHelp: {
      overview: t('report.groupHelp.overview'),
      strengths: t('report.groupHelp.strengths'),
      phases: t('report.groupHelp.phases'),
      advice: t('report.groupHelp.advice'),
      forecast: t('report.groupHelp.forecast'),
    },
    groupHelpArchive: { phases: t('report.groupHelp.phasesReview') },
    groupHelpMore: {
      overview: t('report.groupHelpMore.overview'),
      strengths: t('report.groupHelpMore.strengths'),
      phases: t('report.groupHelpMore.phases'),
      advice: t('report.groupHelpMore.advice'),
      forecast: t('report.groupHelpMore.forecast'),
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
    // 요일 줄 = 기준일부터 7일(총괄 2026-11-25 결정 · 컴프 1e 의 「과거 6일→오늘」과 다름: 점이 기준일 뒤 7일 예보다).
    forecastDays: forecastDays(opts && opts.when, todayStr())
      .map((d) => ({ today: d.today, label: d.today ? t('today.title') : t(`birth.weekday.${d.dow}`) })),
    // P4a 코치 히어로 페어 마스코트(콤프 1e) — self='moon'(나/오늘 브랜드), target=상황 마스코트
    //   (bond→cloud·date→heart·work→block·party→sun · 부재→bond 폴백). kind 문자열만 전달 →
    //   ReportView 는 신원/PII 미인지, 마스코트만 렌더. 라벨/캡션은 t()(비PII·하드코딩 0).
    heroMascots: {
      self: 'moon',
      target: mascotForSituation(situation || 'bond'),
      selfLabel: labels.sentenceNames ? labels.selfLabel : t('me'),
      targetLabel: reportTargetName,
      caption: t('report.coach.pairCaption', { target: reportTargetName }),
    },
    // E-2 발신 CTA ActionMentCard 조사 해소 분기(본문은 이미 해소됨 → 사실상 no-op·안전).
    locale: language,
    // O7 아카이브 하단 각주(작게) — 생성 당시 엔진/팩 버전. meta 부재(구레코드 재열람) → '' → 미표시.
    versionStamp: reportVersionStamp(meta),
  });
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
  /* ★0170 조건 2-5 — **디버그 조건 뒤로 옮긴다.**
   *   이 각주는 개발 문자열(`engine 1.0.0 · report pack 9`)인데 게이트가 **없었다** —
   *   `meta` 만 있으면 항상 떴고, 지금 안 보이는 이유는 과금이 꺼져 있어서일 뿐이다.
   *   ⇒ 기본 꺼짐 · `?test=stamp` 로만 켠다. ⛔문자열·`meta` 저장 경로는 그대로 둔다. */
  if (!flag('debugVersionStamp')) return '';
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
 * W3-4 저장 pair 레코드가 **짝을 갖췄나**(두 사람 생일까지). 필드 부재(구 레코드) → false.
 * ★0324: 예전 `rebuildReportPair`(Person 재구성 → 재계산) 자리 — 재열람이 재계산을 안 하므로 **판별만** 남았다.
 * @param {{a:object,b:object}|null} rawPair
 * @returns {boolean}
 */
function isCompleteReportPair(rawPair) {
  return !!(rawPair && rawPair.a && rawPair.b && rawPair.a.birth && rawPair.b.birth);
}

/**
 * REQ-4 아카이브 공유 — 구매 리포트 요약을 9:16 카드 이미지로 공유(saveShareCardImage 재사용·신규 렌더러 0).
 * ★ 프라이버시: 카드에 실리는 값 = 표시명(나=t('me') 고정·상대=닉네임) · 점수 · 등급 · 상황 공간색 뿐.
 *   리포트 본문 15섹션·생일·생시·성별·pairKey·claimToken·원시 id 는 한 글자도 진입하지 않는다.
 *   ★0324: 점수 = **저장된 답**의 `report.score`(첫 열람 때 본 점수) — ⛔`generatePairwise` 재호출 0.
 * @param {object} rec 저장 레코드(`answers` 가 있어야 한다 · 없으면 아무것도 안 한다)
 */
async function shareReportSummaryCard(rec) {
  const answers = storedAnswers(rec);
  if (!answers) return;
  const rawPair = rec.pair || {};
  // 공유카드 공간색·제목은 bond/date 만 지원(2인 관계 리포트=친목/소개팅) — 그 외는 bond 로 폴백.
  const situation = rawPair.situation === 'date' ? 'date' : 'bond';
  const score = answers.report.score;
  const partnerName = (rawPair.b && rawPair.b.nickname) || '';
  const { pairLabel } = shareNamesFor(situation, partnerName);
  await saveShareCardImage({
    pairLabel,
    score,
    band: toBand(score),
    tierLabel: tierLabel(tierKeyOf(score)),
    situation,
  });
}

/**
 * W3-4 재열람 훅(구매자 한정) — 홈 관계 영역의 **요약 + 링크 행**. 로컬 구매 이력 있으면 노출.
 *
 * ★ R6b(승인 D1 = 안 A) 교살자 ④: 홈은 라우터다. 유료 리포트 본문을 인라인으로 펼치던 구 렌더
 *   (reportResult → ReportView 인라인 슬롯)는 v7 §E-3 의 V1·3b 와 같은 "본문성 블록" 위반이라
 *   **삭제**하고, 여기서는 아이브로 + `#/report`(컴프 6h 아카이브 화면) 링크만 남긴다.
 *   → 홈 DOM 에 리포트 본문 0 · data-subject="link"(요약+링크 · 관계 본문 아님).
 *   공유(9:16 요약 카드)와 본문 열람·계측은 전부 `#/report` 화면 소관으로 이동.
 * @returns {HTMLElement|null} 이력 없으면 null(미노출)
 */
function reportReviewSection() {
  const latest = latestReport();
  if (!latest) return null;
  const section = el('section', 'stack--tight stack');
  section.dataset.subject = 'link';
  const head = el('div', 'report-review__head');
  head.appendChild(el('span', 'report-review__eyebrow t-label t-muted', t('report.review.title')));
  section.appendChild(head);
  const link = el('a', 'btn btn--ghost btn--block tap', t('report.review.cta'));
  link.setAttribute('href', '#/report');
  // GA4 계약 보존: report_reopen 은 **아카이브 뷰 마운트**에서 발화한다(renderReportArchive).
  //   여기(링크 탭)에서 쏘면 직접·딥링크·앞으로가기 진입이 누락돼, 종속 이벤트
  //   (report_scroll_depth·section_expand)가 report_reopen 없이 발화한다 —
  //   구 인라인 확장에서는 불가능했던 상태라 재열람→완독률 퍼널이 끊긴다(qa-verifier C2).
  section.appendChild(link);
  return section;
}

/**
 * R6b `#/report` — 구매 리포트 아카이브 화면(컴프 6h 승격 · 승인 D1 = 안 A).
 *
 * 구성 = **껍데기(컴프 6h 셸: ‹ · "구매한 리포트" · 공유) + 본문(기존 ReportView 15섹션 5그룹)**.
 *   본문 슬롯을 모듈이 소유하면 15섹션 → 5문단 후퇴라, 셸만 모듈에서 취하고 본문은
 *   `renderReportAnswers()`(→ ReportView)를 그대로 재사용한다(freeze 계약 무접촉).
 * ★★0324 핀: 재열람은 **저장된 답만 그린다** — ⛔`generateReport`·`generatePairwise`·`forecastPointsFor`·
 *   `pickSeededLine` 호출 0. 옛 레코드(답 없음 · 판별 = 답의 유무)는 **아무 값도 새로 만들지 않고**
 *   `report.archive.notKept` 한 줄 + 홈 링크(⛔`report_reopen` 안 쏜다 — 본문이 없다).
 * ★ 프라이버시: claimToken·pairKey 는 URL·DOM 에 유입하지 않는다(계측 파라미터 해시만).
 * ★ 막다른 길 금지: 이력 없음/짝 없음/보관 안 됨 → 안내 + 홈 링크 폴백.
 * @returns {HTMLElement}
 */
function renderReportArchive() {
  const wrap = el('section', 'stack');
  Promise.resolve().then(scrollToTop); // after the route mounts: do not keep the previous screen's scroll
  const latest = latestReport();
  const answers = storedAnswers(latest);

  // 이력 없음 · 짝 없음 · 답 없음(옛 레코드) → 폴백 화면(재계산 0).
  if (!latest || !answers) {
    wrap.appendChild(screenHeader(t('report.review.title')));
    // 정적 키(계약 검증 가능 · 동적 t() 회피): 이력 없음 / 짝 레코드 없음 / 보관 안 됨(답 없음).
    if (latest && isCompleteReportPair(latest.pair)) {
      wrap.appendChild(el('p', 't-body-relaxed t-muted', t('report.archive.notKept')));
    } else {
      const note = latest ? t('report.archive.stale') : t('report.archive.empty');
      wrap.appendChild(el('p', 't-body-relaxed t-muted', note));
      wrap.appendChild(el('p', 't-caption t-faint', t('report.archive.emptyHint')));
    }
    const people = el('a', 'btn btn--ghost btn--block tap', t('report.archive.peopleCta'));
    people.setAttribute('href', '#/people');
    wrap.appendChild(people);
    const home = el('a', 'btn btn--ghost btn--block tap', t('common.goHome'));
    home.setAttribute('href', '#/');
    wrap.appendChild(home);
    return wrap;
  }

  // 컴프 진입 모듈 = 풀블리드 호스트(.stack 자식이라야 stretch 로 430 풀폭 · 6g 선례).
  const host = el('div', 'screen-bleed');
  wrap.appendChild(host);
  const bodySlot = mountReportArchive(
    host,
    { shareable: true },
    {
      onBack: () => {
        backTo('#/');
      },
      // REQ-4 공유 = 9:16 요약 카드(표시명·점수·등급·공간색만 · 본문·PII·토큰 미유입).
      // ★0324: 점수 = 저장된 답(재호출 0).
      onShare: () => shareReportSummaryCard(latest),
    }
  );
  if (!bodySlot) return wrap;

  bodySlot.appendChild(loadingSkeleton(2));
  // GA4 report_reopen — 이름·파라미터 불변(`{}`), 발화 지점 = 재열람 뷰 진입 1회.
  //   마운트에 두면 홈 링크 탭·직접 진입·딥링크·앞/뒤로가기가 모두 1:1 로 잡히고,
  //   종속 이벤트(scroll_depth·section_expand)가 항상 이 뒤에 오는 순서 불변이 복원된다.
  track('report_reopen', {});
  // O7 재열람 = 생성 당시 버전 표시(현재 버전 재계산 아님). 저장 meta 없으면 null → 스탬프 생략(graceful).
  // ★0324 아이브로 = 「{date}에 연 리포트 · {상대}님」 — 핀 뒤 재열람은 **그날의 답**이다(「이번 주」는 다음 주에 거짓).
  //   {date} = 저장한 `when` 의 월·일(요일 없이 · `fullDateLabel` 꼴).
  const rawPair = latest.pair || {};
  const archiveEyebrow = t('report.review.eyebrow', {
    date: monthDayLabel(latest.when),
    target: (rawPair.b && rawPair.b.nickname) || t('people.anonymous'),
  });
  // 라우트 마운트 뒤에 붙인다(예전 비동기 렌더와 같은 순서 — 계측 정리 체인이 라우트에 걸린다).
  Promise.resolve().then(() => {
    const view = renderReportAnswers(answers, rawPair, latest.meta || null,
      { eyebrow: archiveEyebrow, archiveMode: true, when: latest.when }, getLanguage());
    view.setAttribute('data-pin', 'stored');
    bodySlot.replaceChildren(view);
    // 로드 중 라우트를 떠났으면 계측 배선 생략(스크롤 리스너 누수 0).
    if (!host.isConnected) return;
    // W5-4 재열람 뷰도 완독률(report_scroll_depth)·섹션 펼침(section_expand) 계측
    //   (pair_key 해시만 · PII 아님). 발화 지점 = 아카이브 화면 마운트(구 인라인 확장과 동치).
    instrumentReportView(view, { pair_key: latest.pairKey || '' });
  });
  return wrap;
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
 * ★0324: 기준일은 인자(`when` · 첫 열람의 한 번의 시계 읽기) — 재열람은 이 함수를 부르지 않고 저장 7점을 쓴다.
 * @param {object} a self Person
 * @param {object} b partner Person
 * @param {string} [when] 기준일 'YYYY-MM-DD'(부재 → 오늘)
 * @returns {Array<{value:number}>} 7포인트(기준일→+6일)
 */
function forecastPointsFor(a, b, when) {
  const enginePack = { chemistry: [] };
  const base = new Date(`${when || todayStr()}T00:00:00`);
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
function reportSectionLabels(archive = false) {
  return {
    breakdown: t('report.section.breakdown'),
    phaseLove: t('report.section.phaseLove'),
    phaseFriend: t('report.section.phaseFriend'),
    phaseWork: t('report.section.phaseWork'),
    dialog: t('report.section.dialog'),
    forecastWeek: archive ? t('report.section.forecastWeekReview') : t('report.section.forecastWeek'),
    forecastMonth: archive ? t('report.section.forecastMonthReview') : t('report.section.forecastMonth'),
    hourHabit: t('report.section.hourHabit'),
    numPair: t('report.section.numPair'),
    numPairCaption: t('report.section.numPairCaption'),
  };
}

/* breakdown 기여 방향 → i18n 키(정적 매핑). up/flat/down. */
const REPORT_BREAKDOWN_DIR_KEY = {
  up: 'report.breakdown.up',
  flat: 'report.breakdown.flat',
  down: 'report.breakdown.down',
};

/* 렌즈 국면(SITUATION_PHASE 결과) → 짧은 국면 이름 키 — 컴프 6h 콜아웃 배지(연애·우정·업무).
   ★ report.lens.focusBadge("이 관계의 핵심")와 자리가 다르다: 그건 본문 phase **헤더** 배지고,
   이건 상단 콜아웃 안 우측 배지다(컴프 RC3-3). 정적 맵으로 계약 검증 가능하게 둔다. */
const REPORT_LENS_PHASE_KEY = {
  love: 'report.lens.phase.love',
  friend: 'report.lens.phase.friend',
  work: 'report.lens.phase.work',
};

/* 렌즈 상황(카테고리) → 라벨 i18n 키(정적 매핑 · 계약 정적 검증 가능). */
const REPORT_LENS_CATEGORY_KEY = {
  bored: 'situation.bored',
  bond: 'situation.bond',
  party: 'situation.party',
  date: 'situation.date',
  work: 'situation.work',
};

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
  if (result === 'shared' || result === 'downloaded') { trackShareComplete('seating', surface); toast(t(result === 'shared' ? 'feedback.shared' : 'feedback.imageDownloaded')); }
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
  if (result === 'shared' || result === 'downloaded') { track('summon_share_done', { surface }); toast(t(result === 'shared' ? 'feedback.shared' : 'feedback.imageDownloaded')); }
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
  if (result === 'shared') toast(t('feedback.shared'));
  else if (result === 'downloaded') toast(t('feedback.imageDownloaded'));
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
  /* ★0154 조건 1ⓑ — **보드에서 뒤로 오면 대기실이다.** 이 문서 세션에서 이미 들어가 있던 방이면
   *   [이어하기] 를 다시 묻지 않는다(방금 그 방에 있었으니 「암묵 재사용」이 아니다).
   *   ⚠️리로드·새 탭이면 `_partyLiveRoom` 이 없어 아래 W7-1 분기로 간다(그 규율은 그대로다). */
  if (_partyLiveRoom && activeParty()) {
    const wrap = el('section', 'stack--loose stack');
    mountHostRoom(wrap, _partyLiveRoom.roomId, _partyLiveRoom.code);
    return wrap;
  }
  // W7-1 ④: 진행 중 활성 파티가 있으면 암묵 재사용 대신 [이어하기]/[새 모임] 명시 분기.
  // ★`activeParty()` 로 읽는다 — 리로드 뒤에는 세션에서 되살아나고, 만료면 스스로 버린다.
  if (activeParty()) return renderPartyResume();
  return renderPartyCreate();
}

/**
 * ★★케미 보드 화면(`#/board`) — 2026-09-02 · 지시 0154 조건 1.
 *
 * ★**왜 라우트인가**: 앞 판은 「보드 열기」가 **대기실 아래에 DOM 을 이어 붙였다**(실측 `0155 §A-1`).
 *   가득 찬 원형 버튼이 「간다」를 약속하는데 주소도 안 바뀌고 대기실도 그대로여서,
 *   누른 사람은 **아무 일도 안 일어난 줄 안다**. 뒤로 가기도 공유 복귀도 갈 곳이 없었다.
 *   ⇒ **주소가 바뀌고**(`#/board`) · **뒤로 가기가 대기실로** 돌아오고 · **그 주소로 새로고침해도** 보드가 뜬다.
 *
 * ⚠️**새 창이 아니다**(`window.open` 0) — 같은 앱 안에서의 전환이다.
 * ⚠️방 손잡이는 `activeParty()`(세션)에서 읽는다 — 주소에 방 id 를 안 싣는다(위 라우터 주석).
 *   손잡이가 없으면(다른 기기 · 세션 만료) **막다른 길을 만들지 않고** 파티 입구로 되돌린다.
 * @returns {HTMLElement}
 */
function renderBoardRoute() {
  const active = activeParty();
  const wrap = el('section', 'stack--loose stack');
  if (!active || !active.roomId) {
    // 손잡이 없음 = 이 기기에 진행 중인 방이 없다. 안내 한 줄 + 파티 입구(막다른 길 금지).
    wrap.appendChild(screenHeader(t('board.title'), 'party'));
    wrap.appendChild(el('p', 't-body t-muted', t('board.noRoom')));
    const back = el('a', 'btn btn--primary btn--block tap', t('party.newRoomCta'));
    back.href = '#/party';
    wrap.appendChild(back);
    const join = el('a', 'btn btn--ghost btn--block tap', t('party.codeInput'));
    join.href = 'join.html';
    const history = el('a', 'btn btn--ghost btn--block tap', t('history.detailTitle'));
    history.href = '#/history';
    wrap.append(join, history);
    return wrap;
  }
  // 대기실과 같은 마운트를 쓰되 **바로 연다** — 첫 폴링으로 로스터를 받는 순간 보드가 뜬다.
  mountHostRoom(wrap, active.roomId, active.code, { openImmediately: true });
  return wrap;
}

/** The page a tap on a group room's push message opens. A number of the room, so the address does not hold its id. */
const partyTapRoute = (roomId) => `#/party?open=${hashSeed(roomId)}`;

/**
 * W7-1 ④ 파티 재진입 명시 분기 — 활성 파티 핸들이 있을 때 [이어하기]/[새 모임] 선택.
 * 이어하기: getRoom 으로 TTL 유효성 확인(만료면 clearActiveParty 후 새 폼) → 유효하면 같은
 *   roomId·code 로 mountHostRoom(폴링 재개). 새 모임: clearActiveParty 후 생성 폼으로 교체.
 * @returns {HTMLElement}
 */
function renderPartyResume() {
  const active = activeParty();
  const wrap = el('section', 'stack--loose stack');
  const header = screenHeader(t('party.title'), 'party');
  wrap.appendChild(header);
  const ask = el('p', 't-body t-muted', t('party.resumePrompt'));
  wrap.appendChild(ask);

  const resumeBtn = el('button', 'btn btn--primary btn--block tap', t('party.resume'));
  resumeBtn.type = 'button';
  const newBtn = el('button', 'btn btn--ghost btn--block tap', t('party.newRoom'));
  newBtn.type = 'button';
  const note = el('p', 'form-note');
  note.hidden = true;
  const slot = el('div', 'stack--loose stack');
  wrap.append(resumeBtn, newBtn, note, slot);

  resumeBtn.addEventListener('click', async () => {
    if (resumeBtn.disabled) return;
    resumeBtn.disabled = true;
    newBtn.disabled = true;
    note.hidden = true;
    // 실제 API의 명시적 소멸 코드만 방을 버린다. 통신 실패는 같은 자리에서 재시도한다.
    const room = await getRoom(active.roomId).catch(() => ({ error: 'network' }));
    if (isError(room) && (room.error === 'room_not_found' || room.error === 'room_expired')) {
      clearActiveParty();
      // 만료 → 곧바로 생성 폼으로 교체(막다른 길 방지).
      replaceWithExpiredRoom(wrap);
      return;
    }
    if (isError(room) || !room || !Array.isArray(room.members)) {
      note.hidden = false;
      note.textContent = t('join.error.network');
      resumeBtn.disabled = false;
      newBtn.disabled = false;
      resumeBtn.focus?.({ preventScroll: true });
      return;
    }
    // 유효 → 선택 UI 감추고 같은 방으로 호스트 UI 재마운트(폴링 재개).
    resumeBtn.hidden = true;
    newBtn.hidden = true;
    ask.hidden = true;
    header.hidden = true; // the room has its own head
    if (slot.isConnected === false) return; // left while the room was being read: no polling off screen
    mountHostRoom(slot, active.roomId, active.code);
    slot.querySelector?.('[data-act="shareInvite"]')?.focus({ preventScroll: true });
  });
  // A tap on a push message names the room already, so it does not ask again. The message of another room asks.
  if (flag('v2Push') && location.hash === partyTapRoute(active.roomId)) queueMicrotask(() => resumeBtn.click());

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
/**
 * S4-3 — 컴프 room-create 엔트리 모듈 라우팅(호스트 방 생성 · self 프로필 보유 시).
 * 입력 UI는 모듈이 소유하고, onCreate가 기존 createRoom→mountHostRoom(폴링·QR)을 재사용한다.
 * ★ getSelfName(PII·로컬)은 서버 미전송 — 명시 입력한 방 별명(roomNickname)만 nickname으로 전송.
 * @returns {HTMLElement}
 */
function renderPartyCreateComp() {
  const wrap = el('section', 'stack--loose stack');
  const formHost = el('div', 'screen-bleed'); // 컴프 풀블리드 방 만들기 → .app 거터 탈출
  wrap.appendChild(formHost);
  const slot = el('div', 'stack--loose stack');
  wrap.appendChild(slot);

  const selfBirth = getSelfBirth() || '';
  /* ★★★QA-001(2026-09-02 · 지시 0156 조건 2) — **화면이 보여 준 이름이 방에 안 붙었다.**
   *
   *   앞 판: 이 화면은 `selfDisplayName()`(= 프로필 이름)을 **닉네임 행에 그려 놓고**
   *   「기본 이름」이라고 라벨까지 달았는데, 서버로 보내는 `roomNickname` 은 **빈 문자열**이었다
   *   (바텀시트에서 **다시 타이핑해야만** 채워졌다). ⇒ 보드 아홉 장이 전부 **「이름 없는 친구」**.
   *   ★**①(버튼이 「간다」고 하고 안 감)과 같은 병이다 — 화면이 약속하고 코드가 안 지킨다**(규율 ㉛).
   *
   * ⇒ **보여 주는 값과 보내는 값을 하나로 묶는다.** 적어 둔 이름이 있으면 그것이 기본값이고,
   *   없으면 **둘 다 비어 있다**(모듈이 「닉네임」 자리표시를 그리고 서버는 익명 폴백을 쓴다).
   * ⚠️★**프라이버시 결정을 뒤집는 것이 아니다** — 값은 여전히 **화면에 보이고 사용자가 지울 수 있다**
   *   (방침 §1 「이용자가 화면에서 직접 입력」·「닉네임(선택)」과 같은 자리). 감독 판정 요청은 보고 §A-2. */
  let roomNickname = selfRealName(); // 방 별명 — 적어 둔 이름이 기본값(없으면 '')
  const hostName = roomNickname;     // ★보여 주는 값 = 보내는 값

  let creating = false;
  let createError = '';
  const create = async () => {
    if (creating) return;
    creating = true;
    createError = '';
    renderCreateForm();
    const res = await createRoom({
      country: getCountry(),
      locale: getLanguage(),
      birth: selfBirth,
      nickname: roomNickname,
      kind: 'party', // W7-1 ②: 모임 방(상한 12 · 게스트가 파티 로스터/보드 UI로 착지)
    }).catch(() => ({ error: 'network' }));

    if (isError(res) || !res || !res.code || !res.roomId) {
      creating = false;
      createError =
        isError(res) && res.error === 'rate_limited' ? t('error.rateLimited') : t('party.createFailed');
      renderCreateForm();
      formHost.querySelector?.('[data-act="create"]')?.focus({ preventScroll: true });
      return;
    }
    setActiveParty(res.roomId, res.code); // W7-1 ④: 재진입 [이어하기]
    trackRoomJoin('app'); // 호스트 방 생성 1회
    pushForRoom(res.roomId, partyTapRoute(res.roomId));
    formHost.hidden = true; // 중복 생성 방지(호스트는 이미 member #1)
    if (slot.isConnected === false) return; // left while creating: the saved handle offers Resume
    mountHostRoom(slot, res.roomId, res.code);
    slot.querySelector?.('[data-act="shareInvite"]')?.focus({ preventScroll: true });
    scrollToTop(); // the room replaces the form in place: start at its head
  };

  /* ★0156 QA-001 — **고친 값이 화면에 보여야 고친 것이다.** 바텀시트에서 별명을 바꾸면
   *   `roomNickname` 만 바뀌고 화면은 옛 값을 그대로 그리고 있었다(같은 병의 세 번째 얼굴).
   *   ⇒ 값이 바뀌면 **같은 자리에 다시 그린다**(모듈 재mount · 새 문구 0 · 레이아웃 무변경). */
  const renderCreateForm = () => mountRoomCreate(
    formHost,
    { hostInitial: firstChar((roomNickname || '').trim()), hostName: roomNickname,
      hostBirth: selfBirth.replace(/-/g, '. '), creating, error: createError },
    {
      onBack: () => {
        backTo('#/');
      },
      onEditInfo: () => {
        location.hash = '#/settings';
      },
      onEditNickname: () => {
        // §10 계층 3 — 서브 입력은 바텀시트(네이티브 prompt 금지). 저장 시 계층 2 토스트.
        bottomSheet({
          title: t('feedback.nicknameTitle'),
          content: (close) => {
            const box = el('div', 'stack stack--tight');
            const input = el('input', 'birth-field');
            input.type = 'text';
            /* RC23-K 15a type.input 16 — 글자 크기 선언이 없어 브라우저 기본 13.33(iOS 확대)이었다(0334 C2). */
            input.style.fontSize = 'var(--type-input-size)';
            input.style.lineHeight = 'var(--type-input-line)';
            input.style.fontWeight = 'var(--type-input-weight)';
            input.value = roomNickname || '';
            input.setAttribute('aria-label', t('feedback.nicknameTitle'));
            input.maxLength = 20;
            const save = el('button', 'btn btn--primary btn--block tap', t('feedback.nicknameSave'));
            save.type = 'button';
            const commit = () => {
              /* ★★2026-09-03(지시 0158 조건 1ⓐ) — **비우면 빈 채로 나간다.**
               *   앞 판은 `if (v) roomNickname = v;` 라 **지워도 옛 값이 그대로 남았다** —
               *   프로필 이름을 기본값으로 넣은 뒤로는 그게 **「지울 수 없는 자동채움」**이 된다.
               *   ★자동채움이 **강제**가 되면 그건 다른 결함이다(감독 조건). ⇒ 빈 값도 그대로 받는다. */
              roomNickname = input.value.trim();
              close('save');
              renderCreateForm(); // ★바꾼 값이 그 자리에 보인다(0156)
              formHost.querySelector?.('[data-act="editNickname"]')?.focus({ preventScroll: true });
              toast(t('feedback.saved'));
            };
            save.addEventListener('click', commit);
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commit(); } });
            box.appendChild(input);
            box.appendChild(save);
            return box;
          },
        });
      },
      onCreate: create,
      onJoinCode: () => {
        location.href = new URL('join.html', location.href).toString();
      },
    }
  );
  renderCreateForm();

  return wrap;
}

function renderPartyCreate() {
  // R3 step4: self 프로필 보유 시 컴프 room-create 엔트리 모듈. 없으면(온보딩 미완) 기존 폼 폴백(회귀 0).
  if (getSelfBirth()) return renderPartyCreateComp();
  const wrap = el('section', 'stack--loose stack');
  const header = screenHeader(t('party.title'), 'party');
  wrap.appendChild(header); // W5-1 헤더 무드(모임)

  const intro = el('p', 't-body t-muted', t('party.intro'));
  wrap.appendChild(intro);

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
    // ★0156 QA-001 — 적어 둔 이름을 **기본값으로**(보이는 입력칸이라 지우거나 고칠 수 있다).
    //   비어 있으면 그대로 비운다 = 서버 익명 폴백(폴백을 지우지 않는다 · 조건 2ⓑ).
    hostNick.value = selfRealName();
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
      pickerLabels: buildBirthPickerLabels(),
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
  let creating = false;
  const syncGate = () => {
    cta.disabled = creating || !readHost().birth;
  };
  if (hostInput) hostInput.el.addEventListener('input', syncGate);
  if (hostInput) hostInput.el.addEventListener('input', () => { note.hidden = true; }); // 0361 L1 — 칸 입력 때 노트 숨김
  syncGate();

  cta.addEventListener('click', async () => {
    if (creating) return;
    const host = readHost();
    if (!host.birth) {
      syncGate();
      return;
    }
    if (!host.valid) {
      /* 0361 L1 — 칸 인라인 오류가 선 갈래(양력 없는 날 · 미래)는 아래 노트 0(한 자리에 한 피드백). 인라인이 없으면 노트가 말한다. */
      if (hostInput && hostInput.validate() === 'error') { note.hidden = true; note.textContent = ''; return; }
      note.hidden = false;
      note.textContent = t(birthNoteKey(host.birth)); // C199 — 사유별
      return;
    }
    creating = true;
    syncGate();
    if (hostInput) { // Q2-207 / K-032 — 폼 모드의 「나」 생일 = 나라 하한(KR 13 · VN 16). 칩 모드 생일은 저장 때 이미 검증됐다.
      let ageNote;
      try {
        ageNote = await selfAgeNote(host.birth);
      } catch {
        creating = false;
        syncGate();
        cta.focus?.({ preventScroll: true });
        note.hidden = false;
        note.textContent = t('party.createFailed');
        return;
      }
      if (ageNote) { creating = false; syncGate(); cta.focus?.({ preventScroll: true }); note.hidden = false; note.textContent = ageNote; return; }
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

    if (isError(res) || !res || !res.code || !res.roomId) {
      creating = false;
      syncGate();
      cta.focus?.({ preventScroll: true });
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
    pushForRoom(res.roomId, partyTapRoute(res.roomId));

    // 방 생성 후 입력·CTA·합류 진입점 숨김(중복 생성 방지 · 호스트는 이미 member #1 로 등록됨).
    header.hidden = true; // the room has its own head
    intro.hidden = true;
    hostArea.hidden = true;
    hostHint.hidden = true;
    cta.hidden = true;
    joinPrompt.hidden = true;
    joinLink.hidden = true;
    if (slot.isConnected === false) return; // left while creating: the saved handle offers Resume
    mountHostRoom(slot, res.roomId, res.code);
    slot.querySelector?.('[data-act="shareInvite"]')?.focus({ preventScroll: true });
    scrollToTop(); // the room replaces the form in place: start at its head
  });

  return wrap;
}

/** Swaps a dead room screen for the create form, says why, and focuses its first control. */
function replaceWithExpiredRoom(node) {
  const next = renderPartyCreate();
  const why = el('p', 'form-note', t('party.resumeExpired'));
  why.setAttribute('role', 'alert');
  next.prepend(why);
  node.replaceWith(next);
  next.querySelector?.('button, input, select, a[href]')?.focus({ preventScroll: true });
}

/**
 * 호스트 방 UI: 코드+QR, 폴링 로스터, closeFriends 토글, 보드 열기/공유.
 * @param {HTMLElement} slot 렌더 대상
 * @param {string} roomId
 * @param {string} code 6자리 참여 코드
 */
function mountHostRoom(slot, roomId, code, opts = {}) {
  // ★0154: 이 문서 세션이 「지금 이 방에 있다」는 표식(뒤로 가기가 대기실로 돌아오게 · 저장 0).
  _partyLiveRoom = { roomId, code };
  // R3(6b 재설계) — 컴프 room-waiting 대기실 셸(모듈)로 렌더. 폴링·보드열기·저장 로직은 불변,
  //   셸만 애드혹 el() 구성 → 컴프충실 모듈 배선으로 교체. 반응 영역(로스터·카운트·소환)은
  //   폴링이 roomWaiting.update()로 갱신, spicy 토글은 setSpicy()로 상태 반영.
  const moduleHost = el('div', 'screen-bleed'); // 컴프 풀블리드 대기실 → .app 거터 탈출

  // 오케스트레이션 층(컴프 대기실 아트보드 밖): 연결 배너·게이트 안내·보드 슬롯.
  // O5: 연결 불안정 배너(파티=네트워크 필수). 폴링 N회 연속 실패 시 노출·재시도(poke)·복구 시 자동 재개.
  const connBanner = ConnectionBanner({
    message: t('offline.partyUnstable'),
    retryLabel: t('offline.retry'),
    onRetry: () => handle.poke(),
  });
  const boardSlot = el('div', 'stack');

  slot.replaceChildren(connBanner.el, moduleHost, boardSlot);

  // ★ T3 매운맛 전역 옵트아웃: 토글 UI 자체를 숨겨 villain 진입 차단(spicyOn=false 유지 → villain 제외).
  const spicyOptedOut = isSpicyOptedOut();
  /* 친한친구 모드(구 toggle.checked) — 컴프 토글 상태·openBoard/setRoomFlags 진실원.
   * ★**거부가 초기값을 막는다**(2026-08-21 · 지시 0072 조건 1ⓑ). 앞 판은 `spicyOptedOut` 이
   *   **토글 핸들러(`return`)와 UI 숨김**만 막고 **초기값은 안 막았다** — 지금은 리터럴 `false` 라
   *   차이가 안 보이지만, `spicyDefault` 플래그를 배선하는 순간 **거부한 호스트도 켜진 채 시작**한다.
   *   ⇒ 초기값 자체를 거부 아래 둔다. **지금 값은 그대로(false)** 이고 **미래의 구멍만 막는다.** */
  let spicyOn = spicyOptedOut ? false : SPICY_INITIAL;
  // 최신 방 스냅샷(보드 열기 시 사용).
  let latestRoom = { id: roomId, members: [] };
  let boardOpen = false;
  let boardLoading = false;
  let packFailed = false; // only the retry or the open button asks for the card pack again
  const playOn = flag('v2Play') === true && getLanguage() === 'ko';
  let play = null; // group play, loaded only when it is on

  // 컴프 대기실 셸(room-waiting 모듈). data-act 는 이벤트 위임 → 소환 재렌더 후에도 핸들러 유지.
  const roomWaiting = mountRoomWaiting(
    moduleHost,
    { code, members: [], count: 0 },
    {
      // Back leaves the room (history.back() would reopen the board); #/party then offers resume or a new meetup.
      onBack: () => { _partyLiveRoom = null; backTo('#/'); },
      onShareInvite: () => shareInviteLink(roomId, t('party.title')),
      // 친한친구 토글: 이 기기에만 기억한다. 서버에는 보드를 열 때 한 번에 보낸다(0454).
      onToggleSpicy: () => {
        if (spicyOptedOut || recallFriendChoice(roomId)?.locked) return void applyFriendChoice();
        spicyOn = !spicyOn;
        roomWaiting.setSpicy(spicyOn);
        rememberFriendChoice(roomId, spicyOn);
      },
      /* ★★2026-09-02(지시 0154 조건 1) — **버튼은 이동만 한다.**
       *   앞 판은 이 자리에서 `openBoard()` 를 불러 **대기실 아래에 보드를 이어 붙였다** —
       *   가득 찬 원형 버튼이 「간다」를 약속하는데 주소도 안 바뀌고 위쪽도 그대로였다.
       *   ⇒ 이제 **라우트를 바꾼다**(`#/board`). 그리는 것은 그 라우트가 한다 —
       *   ★그래야 **뒤로 가기가 대기실로 돌아오고**, 그 주소로 **새로고침해도 보드가 뜬다**. */
      onOpenBoard: () => {
        lockFriendChoice();
        if (location.hash === '#/board') openBoard(); // already there (failed card pack): no route event would come
        else location.hash = '#/board';
      },
      // FP-V2 소환: hostId에 맞는 멤버를 Person 파생(host birth 있을 때만 노출).
      onSummon: () => {
        const first = latestRoom.members?.find(m => m && m.id === latestRoom.hostId);
        if (!first || !first.birth) return;
        shareSummonCard(peopleFromRaw([first])[0], roomId, 'wait').catch(() => toast(t('share.failed'), { failed: true }));
      },
      ...(playOn ? { onPlay: () => play?.then(p => p?.open([moduleHost], roomWaiting.playBtn)) } : {}),
    }
  );

  const openNote = roomWaiting.gateNote;
  // 실 QR 주입: 모듈 플레이스홀더 SVG 제거 후 canvas 렌더(A3 6시간 TTL 안내는 모듈 셸에 포함).
  if (roomWaiting.qrHost) {
    roomWaiting.qrHost.replaceChildren();
    roomWaiting.qrHost.setAttribute('role', 'img');
    roomWaiting.qrHost.setAttribute('aria-label', t('party.codeLabel'));
    renderQrTo(roomWaiting.qrHost, joinUrlFor(roomId));
  }
  if (spicyOptedOut && roomWaiting.toggleEl) roomWaiting.toggleEl.hidden = true;
  roomWaiting.setGate(false);
  // 기억한 선택(잠겼으면 잠금까지)을 화면에 되살린다. 거부가 언제나 이긴다.
  function applyFriendChoice() {
    const kept = recallFriendChoice(roomId);
    if (!kept) return;
    spicyOn = kept.on && !spicyOptedOut;
    roomWaiting.setSpicy(spicyOn);
    if (kept.locked) roomWaiting.lockSpicy();
  }
  function lockFriendChoice() {
    applyFriendChoice(); // a stale tab takes the shared choice first
    rememberFriendChoice(roomId, spicyOn, true);
    applyFriendChoice();
  }
  applyFriendChoice();

  // 폴링: 로스터 실시간 갱신. 이탈/reveal 시 stop(누수 0).
  const soundJoin = friendJoinSound();
  const handle = startPolling(async () => {
    const room = await getRoom(roomId);
    // A failed get counts toward the retry banner; only "room gone" ends the polling.
    const gone = isError(room) && (room.error === 'room_not_found' || room.error === 'room_expired');
    if (!gone && (!room || isError(room) || !Array.isArray(room.members))) {
      throw new Error('party: roster unavailable');
    }
    return room;
  }, {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      // 폴링 성공 = 네트워크 도달 → 불안정 배너 해제(자동 재개).
      const retryHadFocus = typeof document !== 'undefined' && connBanner.el.contains?.(document.activeElement);
      connBanner.hide();
      if (isError(room)) { // only a gone room gets past the check above
        handle.stop();
        clearActiveParty();
        // A running game is played on until it is left; the expired screen comes then.
        const expire = () => replaceWithExpiredRoom(slot.closest?.('section') ?? slot);
        if (play) play.then(p => (p ? p.end(expire) : expire()));
        else expire();
        return;
      }
      if (retryHadFocus) moduleHost.querySelector?.('[data-act="shareInvite"]')?.focus({ preventScroll: true });
      latestRoom = room;
      // An opened room keeps the value it was opened with. Before that the server value never switches it on.
      if (room.openedAt && !recallFriendChoice(roomId)?.locked) rememberFriendChoice(roomId, room.closeFriends === true, true);
      applyFriendChoice(); // another tab may have changed or locked it
      // 로스터 표시행(아바타 이니셜+표시명+호스트 배지). 표시명=닉네임 또는 익명(Roster 규칙 동일).
      const rosterMembers = toPartyRosterMembers(room.members, room.hostId);
      soundJoin(room.members);
      // 소환 line(호스트 최고 케미 zodiac/element 표시 라벨) — host birth 있을 때만. 없으면 소환 카드 생략.
      let summon = null;
      const host = room.members.find(m => m && m.id === room.hostId);
      if (host && host.birth) {
        const type = summonTypeOf(peopleFromRaw([host])[0]);
        summon = { zodiac: t('zodiac.' + type.zodiac), element: t('element.' + type.element) };
      }
      roomWaiting.update({ members: rosterMembers, count: room.members.length, summon });
      loadPlay();
      play?.then(p => p?.entry(roomWaiting.playBtn));
      const enough = room.members.length >= MIN_BOARD_MEMBERS;
      // 보드가 아직 안 열렸을 때만 게이트 상태 반영.
      if (!boardOpen) {
        roomWaiting.setGate(enough);
      }
      /* ★2026-09-02(0154 조건 1ⓒ) — **보드 주소로 바로 들어온 경우**(새로고침·앞으로가기·공유 복귀).
       *   로스터를 한 번 받아야 보드를 계산할 수 있으므로 **첫 폴링 결과에서** 연다.
       *   ⚠️인원이 모자라면 안 연다 — 대기실이 그대로 보이고 그게 정직하다(막다른 길 아님). */
      if (opts.openImmediately && !boardOpen && !packFailed && enough) openBoard();
    },
    // 폴링 throw(오프라인/불안정망) N회 연속 → 안내 배너(폴러는 백오프하며 계속 재시도).
    onError: (_err, failCount) => {
      if (failCount >= OFFLINE_FAIL_THRESHOLD) connBanner.show();
    },
  });
  // 라우트 이탈 시 폴링 확실히 중단.
  setCleanup(() => handle.stop());
  // A load that failed is tried again on a later poll or when the board opens. A browser remembers a failed
  // module by its address, so each try asks under a new one.
  let playFailed = 0;
  function loadPlay() {
    if (!playOn || play || playFailed >= 5) return;
    play = import(playFailed ? `./play/open.js?again=${playFailed}` : './play/open.js').then(m => m.playEntry({
      slot,
      room: () => latestRoom,
      flags: Object.fromEntries(['v2PlayRomance', 'v2PlayClose', 'v2PlayInvite'].map(name => [name, flag(name)])),
      onInvite: () => shareInviteLink(roomId, t('party.title')),
    })).catch(() => { playFailed++; play = null; return null; });
  }
  loadPlay();
  chainCleanup(() => { play?.then(p => p?.dispose()); });

  const openBoard = async () => {
    if (latestRoom.members.length < MIN_BOARD_MEMBERS || boardLoading) return;
    lockFriendChoice(); // before anything is sent; every retry carries this value
    // Load the cards before leaving the waiting room: a failed download must not become an empty, saved board.
    boardLoading = true;
    roomWaiting.openBtn.disabled = true;
    // The download can take seconds: say so, and give up after a limit so the retry appears.
    const loadingNote = el('p', 't-body t-muted', t('common.loading'));
    loadingNote.setAttribute('role', 'status');
    boardSlot.replaceChildren(loadingNote);
    slot.insertBefore(boardSlot, moduleHost); // above the room: the fixed bottom button would cover it
    let timer;
    const pack = await Promise.race([
      loadEnginePack(getLanguage()),
      new Promise((resolve) => { timer = setTimeout(resolve, HOST_BOARD_PACK_WAIT_MS, { chemistry: [] }); }),
    ]);
    clearTimeout(timer);
    boardLoading = false;
    loadingNote.remove();
    if (!boardSlot.isConnected) return;
    packFailed = pack.chemistry.length === 0;
    if (packFailed) {
      roomWaiting.openBtn.disabled = false;
      showScenarioMissing(boardSlot, openBoard);
      return;
    }
    boardSlot.replaceChildren();
    slot.appendChild(boardSlot);
    boardOpen = true;
    handle.stop(); // reveal 시 폴링 정지(로스터 확정).
    connBanner.hide(); // nothing is read any more, so its retry could do nothing
    roomWaiting.openBtn.disabled = true;
    openNote.hidden = true;
    /* ★2026-09-02(0154 조건 1ⓑ) — **화면 전환이다.** 대기실을 남겨 두지 않는다.
     *   주소(`#/board`)가 위쪽을 대신 기억하고, 뒤로 가기가 그리로 돌아온다. */
    moduleHost.hidden = true;
    openNote.hidden = true;
    /* ★계측은 **방마다 한 번**(0154). 라우트가 그리는 구조라 새로고침·뒤로가기로 이 함수가
     *   다시 돌 수 있는데, 그때마다 이벤트를 쏘면 **보드 생성 수가 부풀어** 오른다.
     *   ⚠️문서 세션 단위 가드다 — 탭을 새로 열면 다시 한 번 쏜다(그건 다른 세션이다). */
    if (!_boardGenerated.has(roomId)) {
      _boardGenerated.add(roomId);
      playSound('result'); // the host's phone only: the guests' phones lie next to it
      trackBoardGenerate(latestRoom.members.length);
    }
    markCoreComplete(); // 보드 열기 도달 → drop_off 해제

    // Final closeFriends sync, and the only write of `opened` (0104): guests follow this flag.
    // Not awaited: the board must not wait for the network. A failed send is repeated until the screen is left.
    let left = false, retryTimer = null;
    let openFail = null; // made only when every repeat failed: guests are still waiting, so say so
    const sendOpened = async (delays) => {
      const res = await setRoomFlags({ roomId, closeFriends: spicyOn, opened: true }).catch(() => ({ error: 'network' }));
      if (left || !isError(res)) return;
      if (res.error === 'room_not_found' || res.error === 'room_expired') {
        // Sending again cannot help: say the room is gone and leave the board as it is.
        const goneNote = el('p', 't-body t-muted', t('v2room.gone'));
        goneNote.setAttribute('role', 'status');
        slot.prepend(goneNote);
        return;
      }
      if (delays.length) {
        retryTimer = setTimeout(() => sendOpened(delays.slice(1)), delays[0]);
        return;
      }
      if (!openFail) {
        openFail = ConnectionBanner({
          message: t('error.generic'),
          retryLabel: t('offline.retry'),
          onRetry: () => { openFail.hide(); sendOpened([]); },
        });
        slot.prepend(openFail.el);
      }
      openFail.show();
    };
    chainCleanup(() => { left = true; clearTimeout(retryTimer); });
    sendOpened([2000, 5000, 10000]);

    const board = computeBoard(latestRoom, pack, {
      closeFriends: spicyOn,
      anonymousLabel: t('party.anonymousMember'),
    });

    // T4: 지난 모임 히스토리 스냅샷(닉네임·점수만 — 생일·원시 id 미저장, villain 미포함).
    const openedAtMs = Date.now();
    saveHistory(
      buildSnapshot(latestRoom, board, {
        date: todayStr(),
        closeFriends: spicyOn,
        anonymousLabel: t('party.anonymousMember'),
        // R6c(플래그 boardReplay · 기본 꺼짐) — 꺼짐이면 이 키들이 **아예 없다**(스냅샷 바이트 동일). 켬 = 열린 시각 · 집계 근거(이름 · 생일 0).
        ...(flag('boardReplay') ? { replay: true, openedAt: openedAtMs } : {}),
      })
    );
    // R6d(플래그 boardSeal · 기본 꺼짐) — 이 모임이 열렸으니 **다른 방**의 봉인을 연다(기기 시계 의존: 방 열린 시각 한 번 읽은 값을 그대로 넘긴다 · 서버 0).
    if (flag('boardSeal')) releaseSeals(latestRoom.id, openedAtMs);
    // DS-1(2/4) 개봉 둘 상태 후보 — 다른 방 · 개봉 표지(releasedAt) 가 붙은 · 집계 근거(agg)가 있는 봉인 하나(최신순 첫 것). 플래그 꺼짐이면 null.
    const releasedSealRec = flag('boardSeal') ? (listHistory().find((h) => h && h.roomId !== latestRoom.id && h.seal && h.seal.releasedAt != null && h.agg) || null) : null;

    // ★ 조사 적용: 카드 line 을 화면/공유 직전 로케일 해소(엔진 memo 는 불변).
    const displayBoard = localizeBoard(board, getLanguage());

    // ★ 저장(불변 #5): 보드 멤버별 저장 액션(부산물·선택적). 멤버 birth·nickname 재사용.
    //   birth 있는 멤버만(호스트/게스트 입력 있음). 제3자 최소·비공개(닉네임만 표시).
    const savePeopleSection = el('section', 'stack--tight stack');
    savePeopleSection.appendChild(el('h2', 't-h2', t('board.savePeopleTitle')));
    let sawSavable = false;
    // Unnamed guests get the same label the cards use. It is shown only, never saved as their nickname.
    const saveNames = new Map(displayPeople(latestRoom, t('party.anonymousMember')).map((p) => [p.id, p.nickname]));
    for (const m of latestRoom.members || []) {
      if (m && m.birth && m.id !== latestRoom.hostId) {
        sawSavable = true;
        savePeopleSection.appendChild(saveRowFor({ nickname: m.nickname, birth: m.birth, displayName: saveNames.get(m.id) }, 'party', 'party', savedRelationOf(m.nickname, m.birth))); // a saved partner stays a partner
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
      onShareSeating: (plan) => shareSeatingCard(plan, seatNameOf, latestRoom.id, 'app').catch(() => toast(t('share.failed'), { failed: true })),
    };

    const boardEl = BoardView(
        displayBoard,
        {
          t,
          title: t('board.title'),
          shareAll: t('board.shareAll'),
          ...(flag('v2Category4') === true ? { resultPeople: displayPeople(latestRoom, t('party.anonymousMember')), onBack: () => { backTo('#/party'); } } : {}),
          empty: t('board.empty'),
          // ★0172 조건 1 — 빈 자리 카드의 인원 판 문구가 조사를 해소하려면 로케일이 필요하다.
          //   boardView 는 문자열도 로케일도 스스로 안 정한다(주입 규약 그대로).
          locale: getLanguage(),
          // R4-14a(플래그 boardQueue · 기본 꺼짐) — 꺼짐이면 이 키가 **아예 없다**(보드 화면 바이트 동일).
          ...(flag('boardQueue') ? { queue: true } : {}),
          // R6d(플래그 boardSeal · 기본 꺼짐 · 호스트 기기만) — 꺼짐이면 이 키가 **아예 없다**. 「오늘은 여기까지」 = 위 T4 기록에 봉인 {n, at} 하나(이름 0 · 서버 0) · 마지막을 열면 거둔다.
          // S-1(0434 SEAL-TOP) `last.nameOf` = 마지막 카드의 주인 이름 풀이(랭킹·좌석과 같은 표시명 파생 · 화면에만 — 콜백 인자·저장분에 이름 0).
          ...(flag('boardSeal') ? { seal: { sealed: !!(getHistory(latestRoom.id) || {}).seal, last: { nameOf: seatNameOf }, onSeal: (n) => markSealed(latestRoom.id, { n, at: Date.now() }), onUnseal: () => unseal(latestRoom.id), ...(releasedSealRec ? { released: { agg: { traitKey: releasedSealRec.agg.traitKey, n: releasedSealRec.agg.n, total: releasedSealRec.agg.total, majority: releasedSealRec.agg.majority }, onOpen: () => unseal(releasedSealRec.roomId) } } : {}) } } : {}),
          // R6b(플래그 boardEvent · 기본 꺼짐) — 꺼짐이면 이 키가 **아예 없다**(보드 화면 · 요청 본문 바이트 동일). 「이 결과 저장」= 위 T4 스냅샷(닉네임 · 점수만)을 같은 방식으로 다시 쓴다.
          ...(flag('boardEvent') ? { event: { onSave: () => { saveHistory(buildSnapshot(latestRoom, board, { date: todayStr(), closeFriends: spicyOn, anonymousLabel: t('party.anonymousMember'), ...(flag('boardReplay') ? { replay: true, openedAt: openedAtMs } : {}) })); return keepHistory(latestRoom.id); }, keepState: keepState(latestRoom.id) } } : {}),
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
    );
    /* ★D-B2(0430 · FX-B) — 라우트 이탈(공유 이동 포함) 때 Echo 타이머를 끊는다(「판마다 1」 소진 방지). 꺼짐이면 훅이 없다(큐가 안 선다). */
    if (typeof boardEl.disposeQueue === 'function') chainCleanup(() => boardEl.disposeQueue());
    const children = [
      // 0432 RB-7: 보드는 그라데이션 머리로 시작한다(컴프 3d) — 앞 리드 줄 삭제(음수 위 여백이 덮어 제목이 겹쳤다). 히어로=좌석맵(모임 전속·boardView.seatingSection).
      boardEl,
    ];
    // FP-V3 재소집 훅(호스트 전용 · 공유 섹션 인접): 방 QR + 재소집 문구로 "다음에 또".
    // 익명이라 멤버 자동복원 불가 → 재입장 벡터(방 링크)만 제공(정직). host birth 없으면 숨김.
    // 방장은 hostId 로 찾는다(목록 순서는 1초 단위라 방장이 첫 줄이 아닐 수 있다). 맞는 사람이 없으면 첫 줄.
    const reconveneHost = latestRoom.members?.find((m) => m && m.id === latestRoom.hostId) || latestRoom.members?.[0];
    if (reconveneHost && reconveneHost.birth) {
      const reconveneBtn = el('button', 'btn btn--ghost btn--block tap', t('party.reconvene'));
      reconveneBtn.type = 'button';
      reconveneBtn.addEventListener('click', () =>
        shareReconveneCard(peopleFromRaw([reconveneHost])[0], latestRoom.id).catch(() => toast(t('share.failed'), { failed: true }))
      );
      children.push(reconveneBtn);
    }
    if (sawSavable) children.push(savePeopleSection);
    // ── CW-C W-B: 발견 경험 블록(모임 3d · host) ──────────────────────
    // 근거 = **조합의 결**(GUIDE §6 combo) 고정: N인 보드엔 "나의 신호"가 성립하지 않는다.
    // ★ 앵커는 미적용(Kenny 확정) — 같은 이유로 "화면이 기억시킬 한 줄"이 성립하지 않는다.
    // The two blocks are filled in when their file arrives; the board does not wait for it.
    const discoverySlot = el('div', 'stack');
    const boardDate = todayStr();
    children.push(discoverySlot);
    loadDiscoveryPack(getLanguage()).then((boardDiscovery) => {
      if (!boardSlot.isConnected) return;
      const blocks = [
        whyFoldFor({
          pack: boardDiscovery,
          source: BOARD_REASON_SOURCE,
          seedKey: `board:${latestRoom.id}:${boardDate}`,
          slots: { ELEMENT: t(`element.${dayElement(boardDate)}`) },
        }),
        tomorrowNoteFor({ pack: boardDiscovery, date: boardDate }),
      ].filter(Boolean);
      if (blocks.length) discoverySlot.replaceChildren(...blocks);
      else discoverySlot.remove();
    });
    boardSlot.replaceChildren(...children.filter(Boolean));
    if (document.activeElement === document.body) focusScreen(); // the pressed retry or open button is gone
    // G2: one gated entry; no new route, polling, storage or server fields.
    if (playOn) { // the group play takes the place of the group talk
      const playBoardBtn = el('button', 'btn btn--ghost btn--block tap');
      playBoardBtn.type = 'button';
      playBoardBtn.hidden = true;
      playBoardBtn.setAttribute('data-role', 'playEntry');
      playBoardBtn.addEventListener('click', () => play?.then(p => p?.open([boardSlot], playBoardBtn)));
      boardSlot.appendChild(playBoardBtn);
      loadPlay();
      play?.then(p => p?.entry(playBoardBtn));
    }
    if (!playOn && flag('v2GroupTalk') === true && ['ko', 'vi'].includes(getLanguage()) && latestRoom.members.filter(m => m && m.birth).length >= 3) {
      const groupEntry = el('button', 'btn btn--ghost btn--block tap', t('v2grouptalk.entry'));
      groupEntry.type = 'button';
      let groupRoot = null, groupHost = null, groupClosed = false, groupBack = null;
      chainCleanup(() => { groupClosed = true; groupBack?.(true); groupRoot?.dispose(); });
      groupEntry.addEventListener('click', async () => {
        if (groupEntry.disabled || groupClosed) return;
        groupEntry.disabled = true;
        groupEntry.textContent = t('v2grouptalk.loading');
        try {
          // A failed module download stays cached for this URL, so a second try needs a new URL.
          const { mountGroupTalk } = await import('./screens/v2-group-talk.js').catch(() => import(`./screens/v2-group-talk.js?retry=${Date.now()}`));
          if (groupClosed) return;
          const members = displayPeople(latestRoom, t('party.anonymousMember')).map(m => ({
            ...m, name: m.id === latestRoom.hostId ? t('me') : m.nickname,
          }));
          groupHost = el('div', 'stack');
          const previous = Array.from(boardSlot.children).map(node => [node, node.hidden]);
          const close = () => {
            groupBack?.(); groupBack = null;
            groupHost.remove(); groupHost = null; groupRoot = null;
            for (const [node, hidden] of previous) node.hidden = hidden;
            groupEntry.disabled = false; groupEntry.textContent = t('v2grouptalk.entry'); groupEntry.focus();
          };
          const root = await mountGroupTalk({ host: groupHost, members, when: boardDate, onBack: close });
          if (groupClosed) { root?.dispose(); return; }
          if (!root) throw new Error('groupTalk: pack unavailable');
          groupRoot = root;
          for (const [node] of previous) node.hidden = true;
          boardSlot.appendChild(groupHost);
          root.setAttribute('tabindex', '-1'); root.focus();
          // The phone's Back closes the talk and keeps the board.
          groupBack = backGuard(() => { groupBack = null; root.dispose(); close(); });
        } catch {
          groupHost?.remove(); groupHost = null;
          groupEntry.disabled = false; groupEntry.textContent = t('v2grouptalk.unavailable');
          if (document.activeElement === document.body) groupEntry.focus(); // the disabled button dropped it
        }
      });
      boardSlot.appendChild(groupEntry);
    }
    // 보드 열었으니 CTA 를 "다시 열기"로(closeFriends 토글 변경 후 재생성).
    roomWaiting.openBtn.disabled = false;
    roomWaiting.openBtn.textContent = t('party.reopen');
  };
  // 보드 열기 클릭은 모듈 onOpenBoard(이벤트 위임)로 배선됨 — 별도 리스너 불필요.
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
  /* ★★2026-08-27(지시 `0102` 조건 2ⓒ) — **실패하면 사람이 아무 말도 못 들었다.**
   *   실측: `toBlob` 과 `toDataURL` 을 **둘 다** 막으면 다운로드도 안 되고 **화면 변화도 0** 이다
   *   (`_workspace/0103/share-probe.mjs` ②). 버튼을 눌렀는데 **아무 일도 안 일어난 것으로 보인다.**
   *   ⚠️★`toBlob` **하나만** 막았을 땐 `toDataURL` 폴백으로 **그냥 됐다** — 그걸 결함으로 적었으면
   *   **성공을 결함으로** 보고할 뻔했다. 둘 다 막고서야 진짜 실패가 드러났다.
   *   ⇒ 실패를 **삼키지 않고** 토스트로 말한다(`design.md §10` 계층 2). 성공 경로는 무접촉. */
  const shareFailed = () => toast(t('share.failed'), { failed: true });
  const onShare = async () => {
    let result = null;
    try {
      result = await shareOrDownload(canvas, {
        fileName: 'lumi-card.png',
        shareTitle: t('share.brand'),
        shareText: t('share.cta'),
      });
    } catch { return void shareFailed(); }
    if (result === 'shared' || result === 'downloaded') {
      trackShareComplete(shareKind, 'web');
      toast(t(result === 'shared' ? 'feedback.shared' : 'feedback.imageDownloaded')); // as on the guest screen
    }
    // ★`cancelled`(사용자가 공유 시트를 닫음)는 실패가 아니다 — 아무 말도 안 하는 것이 맞다.
  };
  const onDownload = () => {
    try { downloadCard(canvas, 'lumi-card.png'); } catch { return void shareFailed(); }
    trackShareComplete(shareKind, 'web');
    toast(t('feedback.imageDownloaded'));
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
/* R3 개정3 묶음2 step3 — people-list.js(컴프 4c) 바인드 모듈이 헤더·검색·필터·행을 전부 소유.
 * 검색/필터 상태는 라우터가 소유(모듈은 표시 전용 · people-list.js 헤더 주석 "step3 rebind 분리 원칙").
 * ★ 검색 입력 중에는 입력창 노드를 그대로 두고 목록 영역만 바꾼다(재마운트는 한글·베트남어 조합을 깨뜨린다). */
function renderPeople() {
  trackPeopleView(); // W5-4 people 방문율(관계 대시보드 진입 1회)
  const wrap = el('section', 'stack--loose stack');

  const moduleEl = el('div');
  wrap.appendChild(moduleEl);

  // v7 E-1(§C-3): 추가 폼은 화면 하단 인라인 슬롯이 아니라 **바텀시트**(계층 3).
  //   목록 문맥을 유지한 채 서브 입력만 얹는다 — 폼 본체(peopleAddForm)·저장 경로는 그대로.
  const state = { q: '', filter: 'all' };

  const buildRows = () => {
    const all = listPeople();
    const self = getSelfPerson();
    const date = todayStr();
    const scores = peopleTodayScores(self, all, date);
    return filterPeopleList(all, state).map((p) => {
      const pid = p.birth ? personFromRaw(p).id : null;
      const sc = pid && scores ? scores[pid] : null;
      const name = p.nickname || t('people.anonymous');
      return {
        id: p.id,
        name,
        relationLabel: p.relation ? personRelationLabel(p.relation) : '',
        band: sc ? sc.band : null,
        score: sc ? sc.score : null,
        avatarInitial: personInitial(name),
      };
    });
  };

  // 추가 진입(빈 상태·목록 상태 공유). 저장 0명 위임 경로도 동일 핸들러 사용.
  const onAddToggle = () => { openAddPersonSheet(); };

  const draw = () => {
    const all = listPeople();
    // R3 W-E: 저장 0명(컴프 7b)은 dedicated 바인드 모듈(people-empty)에 위임 — 정본 people-list
    //   빈 상태 브랜치와 바이트 동일(showControls=!!hasAnyPeople → 검색/필터 미노출·filterEmpty 미해당).
    //   저장 0명일 땐 검색/필터가 무의미하므로 필터 계산·핸들러 배선을 건너뛴다(회귀 0).
    if (all.length === 0) {
      mountPeopleEmpty(moduleEl, null, { onAddPerson: onAddToggle });
      if (flag('boardReplay')) placeHistoryEntry(moduleEl.querySelector('[data-act="add"]'), createHistoryEntry(t));
      return;
    }
    const filters = [
      { value: 'all', label: t('people.filterAll'), active: state.filter === 'all' },
      ...personRelationOptions().map((o) => ({ ...o, active: state.filter === o.value })),
    ];
    const listCtx = () => ({
      hasAnyPeople: all.length > 0,
      filters,
      rows: buildRows(),
      emptyLabel: t('people.empty'),
      emptyHint: t('people.placeholder'),
      filterEmptyLabel: t('people.filterEmpty'),
      searchValue: state.q,
    });
    mountPeopleList(
      moduleEl,
      listCtx(),
      {
        onAdd: onAddToggle,
        onSearchInput: (v) => {
          state.q = v;
          updatePeopleRows(moduleEl, listCtx());
        },
        onFilterSelect: (v) => {
          state.filter = v;
          draw();
          moduleEl.querySelector(`[data-act="filter"][data-value="${v}"]`)?.focus();
        },
      }
    );
    // R6c(플래그 boardReplay · 기본 꺼짐) — 머리 「+」 왼쪽에 「지난 모임 ›」(탭 추가 0 · 모임 0 이어도 늘 선다 · 눌러서 빈 상태로 닿는다).
    if (flag('boardReplay')) placeHistoryEntry(moduleEl.querySelector('[data-act="add"]'), createHistoryEntry(t));
  };
  draw();
  // A filter chip reached by Tab must be fully visible in its scrolling row.
  wrap.addEventListener?.('focusin', (event) => {
    if (event.target?.dataset?.act === 'filter') event.target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });

  // W4-3 pull-merge(best-effort·throw 0): 초대 완성분이 있으면 로컬 birth 갱신 후 목록 재렌더.
  pullMergeBirths().then((n) => { if (n > 0) draw(); }, () => {});

  return wrap;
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
 * opts.person 이 있으면 수정 모드 — 값을 채워 열고 updatePerson(id)으로 저장한다.
 * @returns {HTMLElement}
 */
function peopleAddForm(onDone, opts = {}) {
  const person = opts.person || null;
  const section = el('section', 'people-add-form');
  const header = el('header', 'people-add__header');
  const title = el('h2', 't-h2', person ? t('people.editTitle') : t('people.addTitle'));
  title.id = 'people-add-title';
  const closeBtn = el('button', 'btn btn--ghost tap', t('common.close'));
  closeBtn.type = 'button';
  closeBtn.addEventListener('click', () => { if (typeof onDone === 'function') onDone(); });
  header.append(title, closeBtn);
  const scroll = el('div', 'people-add__scroll');
  section.append(header, scroll);
  scroll.appendChild(el('p', 't-caption t-muted', t('people.addHint')));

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
    pickerLabels: buildBirthPickerLabels(),
    pickerFoldOnDone: true,
    ...(person && typeof person.birthHour === 'number' ? { hourValue: person.birthHour } : {}),
  });
  if (person) input.fill({ birth: person.birth || '', nickname: person.nickname || '' });
  // 생일 칸을 건드리지 않았으면 저장된 값을 그대로 둔다(연도만 있는 생일 · 그 사이 pull-merge 된 생일 보존).
  const birthText0 = person ? input.readEntry().text : '';
  // RC40: 이름 우선은 이 호출부만. 공용 BirthInput의 기본 DOM/읽기 순서는 유지한다.
  const nicknameField = input.el.querySelector('input:not([inputmode])').closest('label');
  input.el.prepend(nicknameField);
  const hourSelect = input.el.querySelector('select:not(.birth-picker__year):not(.birth-picker__month)');
  const hourField = hourSelect.closest('label');
  hourField.prepend(el('span', 'field__label', t('birth.hourLabel')));
  hourSelect.options[0].textContent = t('saju.hourUnknown'); // 표시만: 미선택 값 ''/readHour null은 그대로.
  let hourTouched = false;
  hourSelect.addEventListener('change', () => { hourTouched = true; });
  scroll.appendChild(input.el);

  // relation 셀렉트 — ★ family 없음(기존 ENUM 만). 기본 friend.
  const relField = el('label', 'field');
  relField.appendChild(el('span', 'field__label', t('save.relationLabel')));
  const relSelect = el('select', 'input');
  for (const opt of personRelationOptions()) {
    const o = el('option', undefined, opt.label);
    o.value = opt.value;
    if (opt.value === (person?.relation || 'friend')) o.selected = true;
    relSelect.appendChild(o);
  }
  relField.appendChild(relSelect);
  scroll.appendChild(relField);

  // L1 성향 태그(로컬 전용) — Set 수집 후 저장 시 setPersonLocalFields.
  const selectedTags = new Set(person?.tags || []);
  const tagsWrap = el('section', 'stack--tight stack');
  tagsWrap.appendChild(el('span', 'field__label', t('signal.tags.title')));
  tagsWrap.appendChild(el('p', 't-caption t-muted', t(isStorageBlocked() ? 'error.storageBlocked' : 'signal.tags.note')));
  const chips = el('div', 'roster__list');
  for (const tag of PERSON_TAGS) {
    const chip = el('button', 'btn btn--ghost tap', t('signal.tag.' + tag));
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(selectedTags.has(tag)));
    if (selectedTags.has(tag)) chip.classList.add('is-selected');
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
  scroll.appendChild(tagsWrap);

  const note = el('p', 'form-note');
  note.hidden = true;
  input.el.addEventListener('input', () => { note.hidden = true; }); // 0362 F3 — 칸 입력 때 노트 숨김
  scroll.appendChild(note);

  const saveBtn = el('button', 'btn btn--primary btn--block tap', t(person ? 'common.save' : 'people.addSave'));
  saveBtn.type = 'button';
  note.setAttribute('role', 'alert');

  const cancelBtn = el('button', 'btn btn--ghost tap', t('common.cancel'));
  cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', () => { if (typeof onDone === 'function') onDone(); });
  const dock = el('footer', 'people-add__dock');
  dock.append(cancelBtn, saveBtn);
  section.appendChild(dock);

  saveBtn.addEventListener('click', () => {
    const read = input.read();
    const nm = (read.nickname || '').trim();
    const birthText = input.readEntry().text;
    const keepBirth = !!person && birthText === birthText0;
    const birth = keepBirth ? person.birth || '' : read.birth;
    // 덜 친 생일은 조용히 버리지 않고 알려 준다(추가·수정 공통).
    const unfinished = !keepBirth && !birth && !!birthText.trim();
    // 이름·생일 중 최소 1개(빈 저장 방지).
    if (!nm && !birth && !unfinished) {
      note.hidden = false;
      note.textContent = t('people.addNeedInput');
      return;
    }
    // 생일 입력했으면 유효성 검사(미래·비정상 연도 차단).
    if (unfinished || (!keepBirth && birth && !input.isValid())) {
      if (input.validate() === 'error') { note.hidden = true; note.textContent = ''; return; } // 0362 F3 — 인라인이 선 갈래는 노트 0
      note.hidden = false;
      note.textContent = t(birthNoteKey(birth)); // C199 — 사유별
      note.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    note.hidden = true;
    if (person) {
      const result = updatePerson(person.id, {
        nickname: nm, ...(keepBirth ? {} : { birth }),
        // 관계가 없던 사람은 고르지 않았으면 비워 둔다.
        relation: person.relation || relSelect.value !== 'friend' ? relSelect.value : undefined,
      });
      if (result.error === 'duplicate') {
        note.hidden = false;
        note.textContent = t('people.editDuplicate');
        note.scrollIntoView?.({ block: 'nearest' });
        return;
      }
      if (!result.error) {
        const local = { tags: [...selectedTags] };
        const hour = input.readHour();
        if (hourTouched) local.birthHour = typeof hour === 'number' ? hour : null;
        setPersonLocalFields(person.id, local);
        invalidateEngineCache(); // 결과 memo 키는 id 기준이라 바뀐 생일·이름이 남지 않게 비운다.
        opts.onSaved(result.person);
      }
      if (typeof onDone === 'function') onDone();
      return;
    }
    // 저장(로컬 진실원 + best-effort 서버). relation 은 ENUM 화이트리스트만(family 없음).
    const saved = savePerson({ nickname: nm, birth: birth || '', relation: relSelect.value });
    // L1 태그 · L4 생시 = 로컬 전용(setPersonLocalFields · 서버/공유/GA4 미유입).
    const hourState = input.readHour();
    const patch = {};
    if (selectedTags.size > 0) patch.tags = [...selectedTags];
    if (typeof hourState === 'number') patch.birthHour = hourState;
    if (Object.keys(patch).length > 0) setPersonLocalFields(saved.id, patch);
    trackPersonSave(saved.relation || 'friend', ''); // 저장률 KPI(situation 귀속 없음)
    // 폼 닫기 → 관계 대시보드(#/people/:id) 진입.
    //   ★ 시트 호출부(onSaved 주입)는 이동을 "닫힘 완료 후"로 미룬다 — backGuard 가 닫을 때
    //     history.back() 을 쏘기 때문에, 여기서 바로 hash 를 바꾸면 그 back 이 이동을 되돌린다.
    if (typeof opts.onSaved === 'function') opts.onSaved(saved);
    if (typeof onDone === 'function') onDone();
    if (typeof opts.onSaved !== 'function') {
      location.hash = `#/people/${encodeURIComponent(saved.id)}`;
    }
  });

  return section;
}

/**
 * v7 E-1(§C-3·§D) — 사람 추가 = 바텀시트(계층 3). 홈·People 공용 진입점.
 * 입력 사다리 폼(peopleAddForm)을 그대로 재사용 → 저장 경로·`lumi:people` 스키마 무변경.
 * 시트를 쓰는 이유: 홈/목록 문맥을 유지한 채 서브 입력만 얹기 위함(화면 전환·인라인 폼 아님).
 * @returns {{close:(reason?:string)=>void}}
 */
// Set while moving to a just-added person: the button that opened the sheet is gone there, so focus moves on arrival.
let focusAddedPerson = null;
/* edit = { person, onClose(saved) } — 있으면 같은 시트를 수정 모드로 연다(이동 없음). */
function openAddPersonSheet(edit = null) {
  let savedId = null;
  let form;
  const controller = bottomSheet({
    content: (close) => {
      form = peopleAddForm(() => close('done'), {
        person: edit?.person,
        onSaved: (saved) => { savedId = saved.id; }, // 이동은 onClose 로 연기(backGuard history.back 경합 방지)
      });
      return form;
    },
    onClose: () => {
      // 저장 실패 알림은 화면이 다시 그려진 뒤에 띄운다 — mount() 가 토스트를 지운다.
      if (edit) { edit.onClose(!!savedId); if (savedId) noteIfPeopleUnsaved(); return; }
      if (!savedId) return;
      focusAddedPerson = savedId;
      window.addEventListener('hashchange', () => noteIfPeopleUnsaved(), { once: true });
      location.hash = `#/people/${encodeURIComponent(savedId)}`;
    },
  });
  // 공용 시트의 배선(딤/뒤로/ESC/트랩)은 그대로 쓰고, RC40의 내부 스크롤만 범위화한다.
  const sheet = form.closest('.feedback-sheet');
  sheet.classList.add('people-add-sheet');
  sheet.setAttribute('aria-labelledby', 'people-add-title');
  return controller;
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

/* 상세의 「수정」 버튼 — 저장 시트를 값이 채워진 채 연다. */
function personEditButton(id, onClose) {
  const btn = el('button', 'btn btn--ghost tap person-edit-btn', t('common.edit'));
  btn.type = 'button';
  btn.setAttribute('data-act', 'edit-person');
  btn.addEventListener('click', () => {
    const person = getPerson(id);
    if (person) openAddPersonSheet({ person, onClose });
  });
  return btn;
}

function personDetailHeader(name, relation, band, birth, editButton) {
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
  if (editButton) head.appendChild(editButton);
  return head;
}

/* P3 사람 삭제(상세 하단). 되돌릴 수 없음 안내. 확정 시 목록으로 복귀.
 * 목록 행이 전부 탭 가능해지며 삭제를 여기로 이동(오탭 삭제 방지·행 클린).
 *
 * ★★2026-08-26(지시 `0098` 조건 2ⓐ) — **인라인 2단계 상자 → `confirmDialog`**.
 *   `design.md §10` 이 **파괴적 액션은 확인 다이얼로그**로 정했는데 그 컴포넌트를
 *   **아무도 부르지 않고 있었다**(`0097` 도달 축 `9c` = 호출부없음).
 *   ★**정책·컴포넌트·유닛이 다 있고 호출부만 없던 자리**다 — 이번 회차가 그것을 잇는다.
 *   ⚠️ 문구는 **그대로**다(`people.delete`·`personDetail.deleteConfirm*`) — 옮긴 것은 **그릇**이다. */
function personDeleteSection(id) {
  const section = el('section', 'stack--tight stack');
  const btn = el('button', 'btn btn--ghost tap person-delete-btn', t('people.delete'));
  btn.type = 'button';
  section.appendChild(btn);

  btn.addEventListener('click', async () => {
    const name = getPerson(id)?.nickname || t('people.anonymous');
    const body = t('personDetail.deleteConfirm', { name });
    const ok = await confirmDialog({
      title: body,
      confirmLabel: t('personDetail.deleteConfirmYes'),
      cancelLabel: t('common.cancel'),
      destructive: true,
      appearance: 'delete',
    });
    if (!ok) return;                 // 취소·ESC·백·딤 — 아무 일도 안 일어난다
    deletePerson(id);                // 로컬 진실원 삭제(서버 전파 포함) → 목록 복귀.
    history.replaceState(null, '', '#/people');
    mount();
    noteIfPeopleUnsaved();           // 지움이 저장소에 안 남았으면 다시 열 때 돌아온다
    // ★서버 쪽 결과를 **본다**(0128 조건 2) — 화면은 먼저 넘기고, 실패했을 때만 말한다.
    await reportDeleteSync();
  });
  return section;
}

/* Copy a ment and say whether it worked. Focus stays on the button. */
function copyWithFeedback(button, text) {
  const box = button.parentElement; // read now: currentTarget is gone once the copy resolves
  copyToClipboard(text).then((ok) => {
    if (box.nextElementSibling?.matches('.form-note')) box.nextElementSibling.remove();
    if (ok) return toast(t('signal.action.copied'));
    // Shown in place: the failure text is too long for the two-line toast at 240px.
    const note = el('p', 'form-note', t('v2friendtalk.copyFailed'));
    note.setAttribute('role', 'alert');
    box.after(note);
  });
}

/* R3 개정3 묶음2 step3 — people-detail.js(컴프 4d) 바인드 모듈이 self 있을 때의 해피패스
 * (헤더·오늘신호·스파크·모임·생년안내·CTA)를 소유. comp 미정의 상태(self 없음)는 100% 기존
 * 경로 그대로(모듈 미사용) — 사다리 잠금 표시·완성초대·성향태그는 self 유무 무관 모듈 "아래"에
 * append(today.js "더 보기" 트레일링 콘텐츠 보존 패턴 · 사용자 지시 "사다리 잠금 표시 유지" 충족).
 */
function renderPersonDetail(id) {
  let decodedId = '';
  try { decodedId = id ? decodeURIComponent(id) : ''; } catch { /* broken address: shown as not found below */ }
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

  // GA4: 카테고리(relation)만 — 닉네임·생일·태그 미유입(PII 0).
  track('person_detail_view', { relation: person0.relation || 'none' });

  // 수정 시트가 닫힌 뒤: 저장했으면 다시 그리고, 포커스는 「수정」 버튼으로 돌려놓는다.
  let focusEdit = false;
  const focusEditButton = () => wrap.querySelector('[data-act="edit-person"]')?.focus({ preventScroll: true });
  const onEditClosed = (saved) => {
    if (!saved) { focusEditButton(); return; }
    focusEdit = true;
    draw();
  };

  // 화면 전체 재렌더(태그 토글·생시 추가·self 게이트 통과·수정 저장 시 재호출).
  const draw = () => {
    const fresh = getPerson(decodedId) || person0; // 로컬 변경(태그·생시·수정) 반영
    const displayName = fresh.nickname || t('people.anonymous');
    const level = resolutionOf(fresh);
    const rank = levelRank(level);
    wrap.replaceChildren();

    const self = getSelfPerson();

    if (!self) {
      // comp 4d 는 self 있음 전제 — self 없음은 모듈 미사용(100% 기존 경로 그대로).
      wrap.appendChild(detailBackNav());
      wrap.appendChild(personDetailHeader(displayName, fresh.relation, null, fresh.birth, personEditButton(decodedId, onEditClosed)));
      wrap.appendChild(resolutionLadderSection(fresh, level, () => { draw(); focusScreen(); }));
      if (rank < 3) wrap.appendChild(personCompleteInviteSection(fresh, displayName));
      wrap.appendChild(personTagsSection(fresh, (tag) => { draw(); wrap.querySelector(`[data-tag="${tag}"]`)?.focus({ preventScroll: true }); }));
      // 신호 블록은 self 필요 → 인라인 게이트(강요 0 · getSoloUser 부산물 저장). 통과 시 재렌더.
      wrap.appendChild(curiousSelfGate(() => { draw(); focusScreen(); }));
      // self 없어도 함께한 모임 블록은 노출(닉네임 매칭 · self 불필요).
      const meet0 = personMeetupsSection(fresh);
      if (meet0) wrap.appendChild(meet0);
      // P3: 삭제는 여기(상세 하단·2단계 확인) — 목록 행에서 이동(행 클린·오탭 삭제 방지).
      wrap.appendChild(personDeleteSection(decodedId));
      if (focusEdit) { focusEdit = false; setTimeout(focusEditButton, 0); }
      return;
    }

    const moduleEl = el('div');
    wrap.appendChild(moduleEl);

    // 리포트 CTA 슬롯(퍼널·가격 경계 불변 — dating.js 와 동일 hide→reveal 패턴). rank>=3 만 채워짐.
    const reportSlot = el('div');
    reportSlot.hidden = true;
    wrap.appendChild(reportSlot);

    /* ★21c 「{name}의 오늘 보기 ›」(0394 EN ⓒ · 판 RC30-T) — 궁합 ?p= 주입과 같은 손(partnerFromSaved)으로 그 사람을 집는다.
       생일을 판단에 못 쓰면 null → 입구 0(⛔폼을 세우지 않는다). 이름 = 부르는 이름(6자) · 없으면 기존 「상대의 오늘 보기 ›」. */
    const curiousHold = personCuriousHold(partnerFromSaved(fresh), decodedId);

    const paint = (retried = false) => buildPersonDetailCtx(self, fresh, decodedId, rank, displayName).then((ctx) => {
      if (curiousHold) ctx.curious = { label: curiousEntryLabel(curiousHold.name, t) };
      mountPeopleDetail(moduleEl, ctx, {
        onBack: () => { backTo('#/people'); },
        onRetry: () => {
          const retry = moduleEl.querySelector('[data-act="retry"]');
          if (retry) retry.disabled = true;
          paint(true);
        },
        /* ★누르는 순간 그 사람을 메모리 손에 쥐여 준다(주소에 생일 0 · 저장 0 · 네트워크 0) — 이동은 링크가 한다.
           돌아올 면(DOM)은 잡지 않는다(null) · 돌아갈 곳 = 4d(held.back) · 상대 보기를 떠나면 손을 놓는다(home 빈 글자). */
        onOpenCurious: () => {
          if (curiousHold) holdCoupleScene(`person:${decodedId}`, null, '', CURIOUS_ENTRY_HASH, curiousHold);
        },
        onCopyMent: (event) => {
          if (ctx.signal && ctx.signal.tier === 'full' && ctx.signal.ment) {
            copyWithFeedback(event.currentTarget, ctx.signal.ment);
            track('action_ment_copy', { category: fresh.relation === 'work' ? 'work' : 'friend' });
          }
        },
        onOpenReport: () => {
          // ★0329 §2-8 — `reportCta` 의 박스 안 「← 다시 보기」는 **박스 자신**(`box.hidden`)만 닫는다
          //   (`reportCta` 는 `hooks.onPreviewBack` 없이 호출돼 바깥 `reportSlot` 을 모른다).
          //   그래서 가드가 `reportSlot.hidden` 만 보면 그 뒤로는 늘 "이미 열려 있다"로 읽혀 다시 안 열렸다.
          //   박스 자체의 숨김도 같이 봐야 재열람이 된다.
          const builtBox = reportSlot.dataset.built ? reportSlot.firstElementChild : null;
          if (reportSlot.hidden || (builtBox && builtBox.hidden)) {
            if (!reportSlot.dataset.built) {
              const tp = personFromRaw(fresh);
              const ctxDate = todayStr();
              const pairKey = pairKeyHex(self.id, tp.id, ctxDate);
              reportSlot.appendChild(reportCta(pairKey, { a: self, b: tp, ctx: ctxDate, situation: null }));
              reportSlot.dataset.built = '1';
            }
            reportSlot.hidden = false;
            const box = reportSlot.firstElementChild;
            if (box) box.hidden = false;
            // ★0326 §3-① 표시 신호 — 누르는 순간 펼쳐 보인다(핀은 한 번 · 재펼침은 no-op).
            if (box && typeof box.__reportShown === 'function') box.__reportShown();
            reportSlot.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        },
      });
      // 상단 줄 오른쪽 빈 칸 자리에 「수정」.
      moduleEl.querySelector('[data-act="back"]')?.parentElement?.lastElementChild
        ?.replaceWith(personEditButton(decodedId, onEditClosed));
      if (focusEdit && moduleEl.isConnected !== false) { focusEdit = false; setTimeout(focusEditButton, 0); }
      if (focusAddedPerson === decodedId) {
        focusAddedPerson = null;
        setTimeout(() => moduleEl.querySelector('[data-act="back"]')?.focus({ preventScroll: true }), 0);
      }
      // Retry keeps the keyboard here: the retry button again, or what replaced it.
      if (retried) ['retry', 'copy', 'back'].map((act) => moduleEl.querySelector(`[data-act="${act}"]`)).find(Boolean)?.focus({ preventScroll: true });
    });
    paint();

    // 아래는 comp 미정의(사용자 지시로 보존) — 사다리 잠금 표시·완성초대·성향태그·삭제.
    // ★ V6-3 순서 유지: 모듈(신호·스파크·모임·CTA) → 사다리/초대/태그 → 삭제.
    wrap.appendChild(resolutionLadderSection(fresh, level, () => { draw(); focusScreen(); }));
    if (rank < 3) wrap.appendChild(personCompleteInviteSection(fresh, displayName));
    wrap.appendChild(personTagsSection(fresh, (tag) => { draw(); wrap.querySelector(`[data-tag="${tag}"]`)?.focus({ preventScroll: true }); }));
    wrap.appendChild(personDeleteSection(decodedId));
  };
  draw();

  // W4-3 pull-merge(best-effort·throw 0): 초대 완성으로 서버 birth 가 로컬보다 완전해졌으면
  // 로컬 birth 만 갱신(태그·birthHour 불변) → 해상도 상승 시 재렌더로 축 해금.
  pullMergeBirths().then((n) => { if (n > 0) draw(); }, () => {});

  return wrap;
}

/**
 * people-detail.js ctx 조립(순수 async · self 있음 전제). rank 별 signal tier 분기는 원본
 * fillPersonTodaySignal 산식 그대로(같은 memo 키·seed) — DOM 대신 데이터만 반환.
 * @param {object} self getSelfPerson()
 * @param {object} fresh getPerson(id) 최신값
 * @param {string} decodedId
 * @param {number} rank levelRank(resolutionOf(fresh))
 * @param {string} displayName
 * @returns {Promise<object>} people-detail.js ctx 계약
 */
async function buildPersonDetailCtx(self, fresh, decodedId, rank, displayName) {
  const date = todayStr();
  const tp = personFromRaw(fresh);
  const sortedKey = [self.id, tp.id].sort().join('|');

  let headBand = null;
  if (fresh.birth) {
    const pw0 = memo(`persondetail:${sortedKey}:${date}`, () =>
      generatePairwise(self, tp, date, { chemistry: [] })
    );
    headBand = pw0.band;
  }
  const header = {
    name: displayName,
    avatarInitial: personInitial(displayName),
    subLabel: [
      fresh.relation ? personRelationLabel(fresh.relation) : '',
      fresh.birth ? t('zodiac.' + zodiacIndex(fresh.birth)) : '',
    ]
      .filter(Boolean)
      .join(' · '),
  };

  let signal;
  if (rank <= 1) {
    signal = { tier: 'needBirth' };
  } else if (rank === 2) {
    const zh = zodiacHarmony(self.zodiac, tp.zodiac);
    signal = { tier: 'zodiacOnly', text: t('signal.zodiacHarmony.' + zh.key) };
  } else {
    const pw = memo(`persondetail:${sortedKey}:${date}`, () =>
      generatePairwise(self, tp, date, { chemistry: [] })
    );
    const cat = fresh.relation === 'work' ? 'work' : 'friend';
    const scenarioPack = await loadScenarioPack(getLanguage());
    const seed = hashSeed(`persondetail:${sortedKey}:${date}`);
    const cell = actionMentCellFor(cat, scenarioPack, seed);
    const ment = cell ? resolveMentText(cell.line, sentencePersonName(partnerSentenceName(fresh.nickname, fresh))) : '';
    signal = { tier: 'full', score: pw.score, band: pw.band, ment, ...(scenarioPack ? {} : { mentMissing: true }) };
  }

  let spark = null;
  if (rank >= 3) {
    const points = historyPointsFor(self, tp);
    const values = points.map((p) => p.value);
    const hi = values.length ? Math.max(...values) : 0;
    const lo = values.length ? Math.min(...values) : 0;
    const svgMarkup = sparkline({ points, ariaLabel: t('personDetail.sparkAria', { hi, lo }), highlightLast: true, labelRails: true });
    const base = new Date(`${date}T00:00:00`);
    const weekdayLabels = [];
    for (let i = 6; i >= 1; i--) {
      const d = new Date(base.getTime() - i * 86400000);
      weekdayLabels.push(t(`birth.weekday.${d.getDay()}`)); // 짧은 요일 — 첫 글자 자르기는 vi 에서 화~토가 전부 T
    }
    const trendKey = personSparkTrendKey(values);
    spark = {
      svgMarkup,
      trendCaption: trendKey ? t(trendKey) : '',
      weekdayLabels,
      todayLabel: t('personDetail.sparkToday'),
      hi,
      lo,
    };
  }

  const names = historyNames(fresh); // 지금 이름 + 수정 전 이름
  const matches = listHistory().filter((h) => h && Array.isArray(h.memberNicknames) && h.memberNicknames.some((nm) => names.includes(nm)));
  const meetups = !names.length
    ? null
    : matches.length === 0
      ? { emptyLabel: t('personDetail.meetupsEmpty'), rows: [] }
      : {
          rows: matches.map((h) => ({
            title: h.date || t('history.detailTitle'),
            dateLabel: '',
            scoreLabel: (Array.isArray(h.memberNicknames) ? h.memberNicknames.filter((nm) => !names.includes(nm)) : []).join(', '),
            band: 'good',
            href: `#/history/${encodeURIComponent(h.roomId)}`,
          })),
        };

  const zodiacHint = rank <= 1 ? t('personDetail.zodiacHint') : null;

  const links =
    rank >= 3
      ? { coupleHref: coupleLinkFor(decodedId), reportEnabled: true } // ★0362 §9-4 D-c(문 꺼짐 = 앞 판 글자)
      : null;

  return { header, signal, spark, meetups, zodiacHint, links, copyLabel: t('signal.action.copy') };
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
  const syncHourSave = () => { btn.disabled = typeof hourCtl.read() !== 'number'; };
  hourCtl.el.addEventListener('change', syncHourSave);
  syncHourSave();
  btn.addEventListener('click', () => {
    const h = hourCtl.read();
    if (typeof h !== 'number') return;
    // 생시 추가 자리: 고른 숫자만 저장. ★ 로컬 전용 — bestEffortSync 미호출.
    setPersonLocalFields(person.id, { birthHour: h });
    onDone();
    noteIfPeopleUnsaved();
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
      btn.focus();
      return;
    }
    // GA4: relation 만 — token·birth·태그 미유입(프라이버시).
    track('person_invite_create', { relation: person.relation || 'none' });
    const link = completeUrlFor(person.id, res.token);
    mountInviteLink(linkSlot, link);
    pushForPerson(getAnonId(), person.id);
    btn.hidden = true; // 발급 후 버튼 숨김(링크·QR 노출)
    linkSlot.querySelector?.('button')?.focus();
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
    } catch (e) {
      if (e && e.name === 'AbortError') return; // the person closed the sheet: copy nothing
    }
    const ok = await copyToClipboard(link);
    failNote.hidden = ok;
    if (ok) {
      shareBtn.textContent = t('signal.invite.copied');
      setTimeout(() => { shareBtn.textContent = t('signal.invite.shareLabel'); }, 2000);
    }
  });
  const failNote = el('p', 'form-note', t('signal.invite.copyFailed'));
  failNote.setAttribute('role', 'alert');
  failNote.hidden = true;

  const hint = el('p', 'room-code__hint', t('signal.invite.qrHint'));
  box.append(qrBox, linkText, shareBtn, failNote, hint);
  container.replaceChildren(box);
}

/* W4-2 L1 성향 태그 — 중립 어휘 화이트리스트 칩(PERSON_TAGS→signal.tag.*). 자유입력 금지.
 * ★ 콘텐츠 팁만·엔진 신호 미생성·로컬 전용(setPersonLocalFields·서버/공유/GA4 미유입). */
function personTagsSection(person, onChange) {
  const section = el('section', 'stack--tight stack');
  section.appendChild(el('h2', 't-h2', t('signal.tags.title')));
  section.appendChild(el('p', 't-caption t-faint', t(isStorageBlocked() ? 'error.storageBlocked' : 'signal.tags.note')));
  const current = new Set(Array.isArray(person.tags) ? person.tags : []);
  const chips = el('div', 'roster__list');
  for (const tag of PERSON_TAGS) {
    const on = current.has(tag);
    const chip = el('button', 'btn btn--ghost tap' + (on ? ' is-selected' : ''), t('signal.tag.' + tag));
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(on));
    chip.setAttribute('data-tag', tag);
    chip.addEventListener('click', () => {
      const set = new Set(current);
      if (set.has(tag)) set.delete(tag);
      else set.add(tag);
      // ★ 로컬 전용 저장 — 서버/공유/GA4/URL 미유입(제3자 주관 평가 격리).
      setPersonLocalFields(person.id, { tags: [...set] });
      onChange(tag);
      noteIfPeopleUnsaved();
    });
    chips.appendChild(chip);
  }
  section.appendChild(chips);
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
  const names = historyNames(person); // 지금 이름 + 수정 전 이름
  if (!names.length) return null; // 닉네임 없으면 스냅샷 매칭 불가(의도)
  const matches = listHistory().filter(
    (h) => h && Array.isArray(h.memberNicknames) && h.memberNicknames.some((nm) => names.includes(nm))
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
    const others = (h.memberNicknames || []).filter((nm) => !names.includes(nm));
    if (others.length) {
      link.appendChild(el('div', 'person-card__relation t-caption t-muted', others.join(', ')));
    }
    list.appendChild(link);
  }
  section.appendChild(list);
  return section;
}

/* R3 개정3 묶음2 step3 — settings.js(컴프 4e) 바인드 모듈이 4그룹 마크업 전부를 소유.
 * 모듈은 슬롯(data-slot="<rowKey>")만 비워 두고, 실 인터랙션(생일/이름/성별/생시
 * 인라인 편집기 · 삭제 2단계 확인)은 이 라우터가 기존 로직 그대로 그 슬롯에 주입한다.
 * ★ 저장 후 갱신은 부분 갱신(settingsRowRefresh)만 — mountSettings 전체 재마운트를 부르면
 *   편집기 슬롯(입력 중인 폼)까지 통째로 사라진다(입력값 유실 회귀 방지). */
// Set before the reload that applies a new language, so focus returns to that row.
const FOCUS_LANGUAGE_KEY = 'lumi:focus-language';
function renderSettings() {
  const wrap = el('section', 'stack--loose stack');
  try {
    if (sessionStorage.getItem(FOCUS_LANGUAGE_KEY)) {
      sessionStorage.removeItem(FOCUS_LANGUAGE_KEY);
      setTimeout(() => wrap.querySelector('[data-row="language"]')?.focus({ preventScroll: true }), 0);
    }
  } catch { /* focus is best-effort */ }
  const moduleEl = el('div', 'settings-edit');
  wrap.appendChild(moduleEl);

  const buildCtx = () => ({
    rows: {
      birth: settingsRowValue('birth'),
      name: settingsRowValue('name'),
      hour: settingsRowValue('hour'),
      gender: settingsRowValue('gender'),
      ...(pickableLanguages().length ? { language: settingsRowValue('language') } : {}),
    },
    spicyOptedOut: isSpicyOptedOut(),
    ...(flag('v2Sound') === true ? { soundOn: isSoundOn() } : {}),
    ...(flag('v2Music') === true ? { musicOn: isMusicOn() } : {}),
    ...(flag('v2TodayTalk') === true && ['ko', 'vi'].includes(getLanguage()) ? { talkTone: readTalkTone() } : {}),
    ...(flag('v2Move') === true ? { move: true } : {}),
    version: ENGINE_VERSION,
  });

  mountSettings(moduleEl, buildCtx(), {
    onRowTap: (rowKey) => onSettingsRowTap(moduleEl, rowKey),
    /* ★21a 「내 리포트 ›」(0394 §2-4) — 생일 있음 = 링크 그대로(리포트 면) · 없음 = 기본 이동을 막고 바로 위 생일 슬롯(18b)을 연다. */
    onReportEntry: (ev) => {
      const act = reportEntryAction(getSelfBirth());
      if (act.go) return;
      ev.preventDefault();
      openSettingsRow(moduleEl, act.openRow);
    },
    onTone: saveTalkTone,
    onClearAnswers: () => { clearActions(); clearTalkTodo(); clearKeepWeek(); },
    onToggleSpicy: (checked) => { if (!setSpicyOptOut(!checked)) toast(t('error.saveFailed'), { failed: true }); },   // DS-2b1 ⑤ — 스위치 = 「보기」(켬 = 보임) · 저장은 옛 의미(거부 = true) 그대로
    onToggleSound: (checked) => { if (!setSoundOn(checked)) toast(t('error.saveFailed'), { failed: true }); syncMusic(); },
    onToggleMusic: (checked) => { if (!setMusicOn(checked)) toast(t('error.saveFailed'), { failed: true }); syncMusic(); },
    onExport: () => {
      const note = moduleEl.querySelector('[data-note="export"]');
      const ok = exportLocalData();
      if (note) note.textContent = ok ? t('settings.exportDone') : t('settings.exportFailed');
    },
  });

  return wrap;
}

/* 슬롯 행 현재값 조회(comp 4e getValue 로직 그대로 · DOM 미접촉 순수 함수). */
function settingsRowValue(rowKey) {
  if (rowKey === 'birth') {
    const b = getSelfBirth();
    const label = b ? birthLabelOf(b, getSelfBirthCal(), settingsBirthLabel, t) : null; // Q-3 — 양력 = settingsBirthLabel 꼴 그대로
    return label ? { valueText: label } : { valueText: t('settings.notSet'), unset: true };
  }
  if (rowKey === 'name') {
    const nm = getSelfName();
    return nm && nm !== 'skip' ? { valueText: nm } : { valueText: t('me'), unset: true };
  }
  if (rowKey === 'hour') {
    const h = getSelfBirthHour();
    return typeof h === 'number' ? { valueText: settingsHourLabel(h) } : { valueText: t('saju.hourUnknown'), unset: true };
  }
  if (rowKey === 'gender') {
    /* RC40: null의 표시 = 미설정. 명시적 몰라요는 이번 draft에서만 구별한다. */
    const g = getSelfGender();
    if (g === 'F') return { valueText: t('settings.genderFemale') };
    if (g === 'M') return { valueText: t('settings.genderMale') };
    return { valueText: t('settings.notSet'), unset: true };
  }
  if (rowKey === 'language') return { valueText: LOCALE_NAME[getLanguage()] };
  return { valueText: '' };
}

/* 슬롯 행 값 텍스트만 부분 갱신(전체 재마운트 회피 — 다른 열린 편집기 보존). */
function settingsRowRefresh(moduleEl, rowKey) {
  const row = moduleEl.querySelector(`[data-row="${rowKey}"]`);
  if (!row) return;
  const valueSpan = row.querySelector('.settings-row__value');
  if (!valueSpan) return;
  const v = settingsRowValue(rowKey);
  valueSpan.textContent = v.valueText;
  valueSpan.classList.toggle('settings-row__value--unset', !!v.unset);
}

/* 슬롯 행을 **연다**(이미 열렸으면 그대로 — 닫지 않는다) · 행을 눈앞으로(21a-0 · 리포트 입구가 생일 슬롯을 여는 손). */
function openSettingsRow(moduleEl, rowKey) {
  const slot = moduleEl.querySelector(`[data-slot="${rowKey}"]`);
  if (!slot) return;
  if (slot.hidden) onSettingsRowTap(moduleEl, rowKey);
  const row = moduleEl.querySelector(`[data-row="${rowKey}"]`);
  if (row && typeof row.scrollIntoView === 'function') row.scrollIntoView({ block: 'nearest' });
}

/* RC40: 저장형 슬롯은 snapshot 원복. 삭제 행은 슬롯을 펼치지 않고 바로 확인한다. */
function onSettingsRowTap(moduleEl, rowKey) {
  if (rowKey === 'delete') { confirmSettingsDeletion(); return; }
  const row = moduleEl.querySelector(`[data-row="${rowKey}"]`);
  const slot = moduleEl.querySelector(`[data-slot="${rowKey}"]`);
  if (!slot) return;
  const open = slot.hidden;
  const cancellable = ['birth', 'name', 'hour', 'gender', 'language'].includes(rowKey);
  if (cancellable) {
    const snapshot = open ? undefined : slot.firstElementChild.settingsSnapshot;
    const editor = settingsBuildEditor(rowKey, moduleEl, snapshot);
    const save = editor.querySelector('button.btn--ghost');
    const actions = el('div', 'settings-editor__actions');
    const cancel = el('button', 'btn btn--ghost tap', t('common.cancel'));
    cancel.type = 'button';
    cancel.addEventListener('click', () => {
      onSettingsRowTap(moduleEl, rowKey);
      if (row) row.focus({ preventScroll: true });
    });
    save.before(actions);
    actions.append(cancel, save);
    slot.replaceChildren(editor);
    slot.dataset.built = '1';
    if (open) settingsRowRefresh(moduleEl, rowKey);
  } else if (open && !slot.dataset.built) {
    slot.appendChild(settingsBuildEditor(rowKey, moduleEl));
    slot.dataset.built = '1';
  }
  slot.hidden = !open;
  if (row) row.setAttribute('aria-expanded', String(open));
}

/* 슬롯별 편집기 UI(원본 buildEditor 바디 그대로 · refresh()→settingsRowRefresh 부분 갱신). */
function settingsBuildEditor(rowKey, moduleEl, saved) {
  const refresh = () => settingsRowRefresh(moduleEl, rowKey);
  const snapshot = saved || (
    rowKey === 'birth' ? { birth: getSelfBirth(), meta: getSelfBirthCal() } :
    rowKey === 'name' ? { value: getSelfName() } :
    rowKey === 'hour' ? { value: getSelfBirthHour() } :
    rowKey === 'gender' ? { value: getSelfGender() } :
    rowKey === 'language' ? { value: getLanguage() } : null
  );

  if (rowKey === 'language') {
    const box = el('div', 'stack--tight stack');
    box.settingsSnapshot = snapshot;
    let picked = snapshot.value;
    box.innerHTML = languageEditorHtml(pickableLanguages(), picked);
    box.addEventListener('click', (ev) => {
      const chip = ev.target.closest?.('[data-lang]');
      if (!chip) return;
      picked = chip.dataset.lang;
      box.querySelector('[role="radiogroup"]').outerHTML = languageEditorHtml(pickableLanguages(), picked);
      box.querySelector(`[data-lang="${picked}"]`).focus();
    });
    const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      if (picked === getLanguage()) {
        onSettingsRowTap(moduleEl, rowKey);
        moduleEl.querySelector(`[data-row="${rowKey}"]`)?.focus({ preventScroll: true });
        return;
      }
      if (!setLanguage(picked)) { toast(t('error.saveFailed'), { failed: true }); return; }
      location.hash = '#/settings';
      try { sessionStorage.setItem(FOCUS_LANGUAGE_KEY, '1'); } catch { /* focus is best-effort */ }
      location.reload();
    });
    box.append(saveBtn);
    return box;
  }

  if (rowKey === 'birth') {
    const box = el('div', 'stack--tight stack');
    box.settingsSnapshot = snapshot;
    box.appendChild(el('p', 't-body-relaxed t-muted', t('settings.selfBirthHint')));
    // 표준 생년월일 입력(텍스트 SoT + 자체 피커) — 네이티브 date 금지(0334 §3 B7). 저장값은 같은 'YYYY-MM-DD'.
    // ★온보딩 4b 와 같은 칸(W6 · 판정 0360 O1 ④) — 양력·음력 고르기 · 음력 달 · 윤달 줄 · 안 B 여닫이.
    //   다시 열 때 = 음력 메타의 **음력 날짜 글자** · 음력 골라짐 · 윤달 답 복원(C9 · §10-5) — 양력 사용자는 옛 프리필 그대로.
    const restore = entryFromMeta(snapshot.meta, snapshot.birth || '');
    const calendar = selfBirthCalendar(restore);
    // 국가별 최소연령은 편집기를 세울 때 미리 읽는다 → 저장 탭은 동기 그대로(준비 전 탭만 한 번 기다림).
    //   C199 — 칸(피커 라벨)보다 먼저 선언한다: 피커가 「나」 하한 미달 문장을 그릴 때 이 값을 읽는다.
    let minAge = null;
    const minAgeReady = getMinAge(getCountry()).then((n) => { minAge = n; });
    const input = BirthInput({
      groupLabel: '',
      birthLabel: t('birth.label'),
      birthHint: t('birth.hint'),
      showNickname: false,
      max: todayStr(),
      value: calendar ? restore.text : (snapshot.birth || ''),
      pickerLabels: buildBirthPickerLabels({ selfMinAge: () => (minAge != null ? minAge : fallbackMinAge(getCountry())) }), // C199 — 「나」 칸: 하한 미달 = 기존 나이 문장
      pickerOpen: 'collapsible',
      calendar,
    });
    box.appendChild(input.el);
    const note = el('p', 'form-note');
    note.hidden = true;
    /* 0361 L2 — 생일 칸에 글자가 오면 아래 노트는 걷힌다(온보딩 input 리스너와 같은 꼴 · 다시 저장하면 새로 선다). */
    const numericField = input.el.querySelector('input[inputmode="numeric"]');
    if (numericField) numericField.addEventListener('input', () => { note.hidden = true; note.textContent = ''; });
    // RC39 5-5 — 모든 거부는 같은 입력 아래에, 성공 note는 별도로 유지한다.
    const showBirthError = (message) => {
      note.hidden = true;
      note.textContent = '';
      if (message) fieldError(numericField, message);
      revealFieldError(numericField);
    };
    const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', async () => {
      const read = readSelfBirthEntry(input.readEntry()); // 달력 갈래를 아는 읽기 하나(§10-5)
      if (read.status === 'lunarInvalid' || read.status === 'lunarOutOfRange') {
        input.validate(); // 음력 오류 두 줄 = 칸 바로 아래 인라인(온보딩과 같은 꼴)
        showBirthError();
        return;
      }
      const birth = read.status === 'ok' ? read.birth : '';
      // 0334 B7 qa — 값이 눈에 보이게 들어 있는데 「넣어주세요」는 틀린 말이다.
      //   빈 칸 → today.needBirth · 무언가 적혔는데 못 쓰는 값(미래·오늘·없는 날) → birth.invalid · 덜 적음 → birth.fillAll(0364 O2) · 국가 하한(KR 13·VN 16) 미달 → onboarding.tooYoung(아래 0336 A5)
      //   (renderToday·couple 과 같은 갈래 · 컴프 10 「연령 미달은 인라인 문구 birth.invalid」 · 새 문구 0).
      const typed = (input.el.querySelector('input[inputmode="numeric"]') || {}).value || '';
      if (!birth && !typed.trim()) { showBirthError(t('today.needBirth')); return; }
      // 0336 A5 — 온보딩과 같은 연령 상수(getMinAge: KR 13·VN 16)·같은 판정(selfBirthVerdict). 미달 문구 = onboarding.tooYoung({age}) — 온보딩과 같은 키(고정 만 10세 문구는 실제 하한과 달라 거짓).
      if (minAge == null) await minAgeReady;
      if (!saveBtn.isConnected) return; // 대기 중 취소/재탭으로 버린 편집기는 저장하지 않는다.
      const verdict = birth ? selfBirthVerdict(birth, minAge) : 'invalid';
      if (verdict === 'tooYoung') {
        if (input.validate() === 'error') { showBirthError(); return; }
        showBirthError(t('onboarding.tooYoung', { age: minAge })); return;
      }
      if (verdict !== 'ok') {
        // 피커의 구체적인 사유 문구를 보존하고 미완성도 같은 자리에서 알린다.
        if (birth && input.validate() === 'error') { showBirthError(); return; }
        showBirthError(t(birth ? birthErrorKey(verdict) : 'birth.fillAll')); return;
      }
      fieldError(numericField, null);
      getSoloUser(birth, { language: getLanguage(), country: getCountry(), today: todayStr() });
      setSelfBirthCal(read.meta); // 음력이면 메타 · 양력이면 키를 지운다(로컬 · 서버 0)
      snapshot.birth = birth;
      snapshot.meta = read.meta;
      note.hidden = false; note.textContent = t(isSelfBirthUnsaved() ? 'error.saveFailed' : 'settings.selfBirthSaved');
      refresh();
    });
    box.append(saveBtn, note);
    return box;
  }

  if (rowKey === 'name') {
    const box = el('div', 'stack--tight stack');
    box.settingsSnapshot = snapshot;
    const field = el('label', 'field');
    field.appendChild(el('span', 'field__label', t('settings.rowName')));
    const input = el('input', 'input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', t('settings.rowName'));
    input.placeholder = t('me');
    const cur = snapshot.value;
    if (cur && cur !== 'skip') input.value = cur;
    field.appendChild(input);
    box.append(field, el('p', 't-body-relaxed t-muted', t(isStorageBlocked() ? 'error.storageBlocked' : 'settings.selfNameHint')));
    const note = el('p', 'form-note');
    note.hidden = true;
    const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      const v = input.value.trim();
      const stored = setSelfName(v && v !== t('me') ? v : null);
      snapshot.value = v && v !== t('me') ? v : null;
      note.hidden = false;
      note.textContent = stored ? t(v && v !== t('me') ? 'settings.selfNameSaved' : 'feedback.selfNameCleared', { name: t('me') }) : t('error.saveFailed');
      refresh();
    });
    box.append(saveBtn, note);
    return box;
  }

  if (rowKey === 'hour') {
    const box = el('div', 'stack--tight stack');
    box.settingsSnapshot = snapshot;
    box.appendChild(el('p', 't-body-relaxed t-muted', t('saju.hourPrompt')));
    const hourCtl = HourSelect({
      label: t('settings.selfHour'),
      unknownLabel: t('saju.hourUnknown'),
      options: buildHourOptions(),
      value: snapshot.value,
    });
    box.appendChild(hourCtl.el);
    const note = el('p', 'form-note');
    note.hidden = true;
    const saveBtn = el('button', 'btn btn--ghost tap', t('common.save'));
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => {
      const stored = setSelfBirthHour(hourCtl.read());
      snapshot.value = hourCtl.read();
      note.hidden = false; note.textContent = t(stored ? 'feedback.saved' : 'error.saveFailed'); // not the birth-date message
      refresh();
    });
    box.append(saveBtn, note);
    return box;
  }

  if (rowKey === 'gender') {
    /* ★21d 성별(선택) 슬롯(판 RC30-T · 0394 §2-2) — 칩을 고르고 「저장하기」. ⛔이 기기 lumi: 키 하나 · 서버 0.
       칩 = 고르기만(저장 전) · 「몰라요」 = 값 없음(안 넣음과 같은 값 · 대운 = 성별 없음 판). */
    const box = el('div', 'stack--tight stack');
    box.settingsSnapshot = snapshot;
    box.appendChild(el('p', 't-body-relaxed t-muted settings-gender-help', t('settings.genderHelp')));
    let picked = snapshot.value;
    let unknownPicked = false;
    const inner = el('div', 'stack--tight stack');
    const note = el('p', 'form-note');
    note.setAttribute('role', 'status');
    note.hidden = true;
    const draw = () => {
      const group = inner.querySelector('[role="radiogroup"]');
      if (!group) { inner.innerHTML = genderEditorHtml(picked, unknownPicked); return; }
      const next = el('div');
      next.innerHTML = genderEditorHtml(picked, unknownPicked);
      group.replaceWith(next.querySelector('[role="radiogroup"]'));
    };
    draw();
    inner.addEventListener('click', (ev) => {
      const target = ev.target && typeof ev.target.closest === 'function' ? ev.target : null;
      const chip = target ? target.closest('[data-gender]') : null;
      if (chip) {
        const v = chip.getAttribute('data-gender');
        picked = v === 'F' || v === 'M' ? v : null;
        unknownPicked = v === '';
        draw();
        const again = inner.querySelector(`[data-gender="${picked || ''}"]`);
        if (again) again.focus();
        return;
      }
      if (target && target.closest('[data-act="gender-save"]')) {
        const stored = setSelfGender(picked);
        if (stored) snapshot.value = picked;
        note.textContent = t(stored ? 'feedback.saved' : 'error.saveFailed');
        note.hidden = false;
        refresh();
      }
    });
    box.append(inner, note);
    return box;
  }

}

/* RC40: 기기 전체 삭제 행에서 바로 확인. 삭제 본문·확정 뒤 실행 순서는 기존 그대로. */
let _deletionAsked = false;
async function confirmSettingsDeletion() {
  if (_deletionAsked) return; // a second tap while the server is asked
  // After a move the new phone has the same owner number, so its people stay on the server.
  // A phone that never made a code opens the window at once, without the extra file.
  const movedAway = async () => {
    try {
      return !!localStorage.getItem('lumi:moveCodes')
        && await import('./moveData.js').then((m) => m.movedAway());
    } catch { return false; } // syncDelete separately holds every uncertain deletion
  };
  const from = location.hash;
  _deletionAsked = true;
  let moved = await movedAway();
  _deletionAsked = false;
  if (location.hash !== from) return;
  const ok = await confirmDialog({
    title: t('settings.deleteData'),
    body: t(moved ? 'move.deleteConfirm' : keepOn('v2Keep') ? 'settings.deleteConfirmKeep' : 'settings.deleteConfirm'),
    confirmLabel: t('settings.deleteConfirmYes'),
    cancelLabel: t('common.cancel'),
    destructive: true,
    appearance: 'delete',
  });
  if (!ok) return;                  // 취소·ESC·백·딤 — 아무것도 안 지운다
  moved ||= await movedAway(); // the code may have been used while the window was open
  for (const p of listPeople()) { // syncDelete protects both confirmed and uncertain moves
    if (p && p.id) deletePerson(p.id);
  }
  pushForget(); // rooms, and people kept after a move, still hold this phone's token
  const cleared = clearAllLocal();
  await restartAfterDataDeletion(cleared);
  // ★「서버에서도 즉시 삭제됩니다」의 **결과**를 본다(0128 조건 2). 실패했을 때만 말한다.
  await reportDeleteSync();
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

let _onboardingAfterDelete = false;

/** 삭제 뒤에는 부팅 때와 같은 정보 입력을 마칠 때까지 이전 화면을 열지 않는다. */
async function restartAfterDataDeletion(cleared) {
  _onboardingAfterDelete = true;
  runCleanup();
  flushDropOff();
  clearToasts();
  history.replaceState(null, '', '#/');
  if (_tabbarEl) _tabbarEl.remove();
  _tabbarEl = null;
  document.body.classList.remove('has-tabbar');
  _originTab = null;
  _prevTabPath = null;
  const root = document.getElementById('app');
  // Same order as a first visit (age check, then the intro cards), without the splash wait. Not awaited: the toast shows now.
  runOnboarding(root, { splash: false }).then(() => {
    _onboardingAfterDelete = false;
    history.replaceState(null, '', '#/');
    markOnboardedThisSession();
    mountTabBar();
    mount();
    window.scrollTo(0, 0);
  });
  focusScreen();
  window.scrollTo(0, 0);
  if (cleared) toast(t('feedback.localDataDeleted'));
  else toast(t('error.generic'), {
    failed: true,
    action: {
      label: t('common.retry'),
      onAct: () => restartAfterDataDeletion(clearAllLocal()),
    },
  });
}

/**
 * ★★**삭제가 서버까지 갔는지 말한다**(2026-08-31 · 지시 `0128` 조건 2ⓒⓔ).
 *
 * 방침은 「저장한 사람 정보는 서버에서도 **즉시 삭제**됩니다」라고 말한다. 그런데 실패해도
 * **아무 말이 없었다** — 「보냈다」가 「지워졌다」로 읽히고 있었다.
 *
 * ★**처분(조건 2ⓔ)** — **한 번 보내고 결과를 본다 · 실패하면 말한다 · 재시도는 사용자가 누른다.**
 *   ⛔**대기열에 적어 두지 않는다.** 지우려면 먼저 기억해야 하는데 **우리 결정은 기억하지 않는 것**이었다
 *     (`0122 §2`). 무엇을 지우려 했는지 저장소에 남기면 **남기지 않으려던 이유를 잃는다.**
 *     ⇒ 실패 목록은 **이 화면의 메모리**에만 있고, 새로고침하면 사라진다(그때는 서버에 남는다 · 보고 §B-3).
 *   ⛔**자동 재시도도 안 한다.** 조용히 또 실패하면 **같은 결함이 한 층 아래로** 내려갈 뿐이다.
 *   ★사용자가 **그 자리에 있다** — 파괴적 액션을 방금 확인한 사람이라 물어보는 값이 싸다.
 *
 * ⚠️★**새 문구 0** — `error.generic`·`common.retry` 는 **이미 있는 문장**이다. 다만 둘 다
 *   「기기에서는 지웠고 서버에는 남아 있어요」를 **말하지 못한다**. 그 문장은 **감독 자리**라 짓지 않고
 *   보고 §B-4 로 올렸다.
 */
async function reportDeleteSync() {
  let r = null;
  try { r = await flushDeleteSync(); } catch { return; }   // 걷다가 터져도 삭제 흐름은 이미 끝났다
  const notice = deleteSyncNotice(r);                      // ★말할지 말지는 순수 함수가 정한다
  if (!notice) return;                                     // 성공 = 지금과 같다(조용하다)
  sayDeleteSyncFailed(notice);
}

/* A retry that fails again offers retry again. */
function sayDeleteSyncFailed(notice) {
  toast(t(notice.messageKey), {
    failed: true,
    action: {
      label: t(notice.actionKey),
      onAct: async () => {
        const again = await retryDeleteSync(notice.failed).catch(() => ({ failed: notice.failed }));
        const still = deleteSyncNotice(again);
        if (still) sayDeleteSyncFailed(still);
      },
    },
  });
}

/** 로컬 'lumi:*' 키 전체 삭제(throw 0). 데이터 삭제 확정 시 호출. */
function clearAllLocal() {
  // 로컬 PII 메모리 폴백(생일·생시·이름·성별)도 함께 초기화 — localStorage 차단 환경에서
  // 삭제 후 세션 잔존 0(민감속성 성별 포함). resetAnonId 와 유사한 메모리 정리.
  clearSelfMemory();
  // 구매 이력(claimToken·제3자 생일 포함)도 초기화 — in-memory 폴백까지(사생활 모드 잔존 0).
  // ★ store 부재(차단) 시 아래 early return 전에 호출해야 _memory 가 확실히 정리된다.
  clearReports();
  // 리추얼·저널(사용자가 적은 문장 = 최민감)도 초기화 — 같은 이유로 early return 앞에서 호출한다.
  //   `lumi:*` 일괄 삭제만으로는 **차단 환경의 인메모리 폴백**이 남는다(clearReports 선례).
  clearRitual();
  // v2 궁합 상대의 태어난 시 · 부르는 이름(제3자 정보)도 같은 이유로 early return 앞에서 지운다(0332 D5 qa 틈 4).
  clearPartnerHours();
  clearCallNames();
  // v2 액션 장면(궁합 키에 상대 생일이 든다) · 그날 plan(도장 = 내 생일)도 같은 이유로 early return 앞에서 지운다(0334 B1/B2 qa) —
  //   안 지우면 저장소가 막힌 환경에서 같은 사람을 다시 열 때 굴린·드러낸 장면이 되살아난다.
  clearActions();
  clearKeep(); // P3: card collection and 7-day record (memory fallback included)
  clearStarJoin(); // star chains carry member ids (memory only)
  clearPlans();
  // ★0334 mem-clear — 인메모리 폴백 전수(`web/deleteData.test.js` DD3 가 `_memory*` 를 훑어 도출한다):
  //   저장한 사람(제3자 생일) · 지난 모임(별명·페어 점수) · v2 리포트 핀(생일 키) · 연령 확인/매운맛 · 익명 id ·
  //   방 핸들(세션 · 방 id·참여 코드). 저장소가 열린 환경에서 `lumi:*` 일괄 삭제가 만드는 결과와 **같게** 한다.
  //   ⚠️`resetAnonId` 는 id **생성 방식**을 안 바꾼다 — 열린 환경은 이미 `lumi:anonId` 삭제로 새 id 를 받는다(대칭).
  clearPeople();
  clearHistory();
  clearPins();
  clearSettings();
  resetAnonId();
  clearActiveParty();
  dropCoupleScene();
  dropMeetCalendar();
  // ★0336 §2-4 엔진 결과 memo — 지운 사람의 생일에서 나온 계산 결과가 메모리에 남지 않게(early return 앞).
  invalidateEngineCache();
  let cleared = true;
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
    for (const k of keys) if (k !== MOVE_DELETE_HOLD) store.removeItem(k);
  } catch {
    cleared = false;
  }
  preserveMoveDeleteHolds(); // the wipe may have freed space for a previously full queue
  /* ★★2026-08-28(지시 `0114` 조건 2) — **세션 저장소도 지운다.**
   *   실측: 「내 데이터 삭제」 뒤 `localStorage` 는 8키 → **0** 인데
   *   `sessionStorage` 의 `lumi:activeParty` 가 **남아 있었다**(방 id·참여 코드).
   *   ★그 키들은 `0106`·`0108` 에서 **내가 넣은 것**이고, 그때 삭제 경로에 안 물었다 —
   *     ★★**저장소를 늘리면 지우는 자리도 같이 늘어야 한다.**
   *   ⚠️`lumi:room:<id>:member`(재입장 dedup)도 같은 접두라 함께 지워진다. */
  try {
    const sess = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
    if (!sess) return;
    const skeys = [];
    for (let i = 0; i < sess.length; i++) {
      const k = sess.key(i);
      if (k && k.indexOf('lumi:') === 0) skeys.push(k);
    }
    for (const k of skeys) sess.removeItem(k);
  } catch {
    cleared = false;
  }
  return cleared;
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
 * 스플래시 — 로고+태그라인 1.2초(Kenny 12/24: 폰의 움직임 줄이기 설정과 무관). 로고는 yeona 워드마크
 * (에셋 교체 가능하게 .onboarding-splash__logo 로 분리). Promise 로 다음 단계와 순차 연결.
 * @param {HTMLElement} root #app
 * @returns {Promise<void>}
 */
function showSplash(root) {
  return new Promise((resolve) => {
    // C-1b A안: index.html 이 #app 에 정적 달(96px · 글자 0)을 이미 칠했으면 **그 노드를 그대로 이어받는다**
    //   — 옮기지 않고(앵커 고정) 다시 페이드하지 않고(달 노드엔 애니메이션 0) 1.2초를 처음부터 다시 세지 않는다.
    //   남은 대기가 있으면 같은 자리에 별·로고·태그라인만 겹쳐 띄운다(옛 스플래시 흐름과 같은 좌표 · base.css .c1b-intro__copy).
    //   남은 대기 0(느린 회선) = 글자 0 · 곧바로 다음 단계(폼이 replaceChildren 로 갈음).
    const intro = takeStaticIntro(root);
    if (intro) {
      const remaining = splashRemainingMs(1200, introVisibleMs(typeof performance === 'object' ? performance : null));
      if (remaining <= 0) {
        resolve();
        return;
      }
      const layer = el('div', 'c1b-intro__layer');
      for (let i = 1; i <= 3; i += 1) {
        const star = el('span', 'onboarding-splash__star onboarding-splash__star--' + i);
        star.setAttribute('aria-hidden', 'true');
        layer.appendChild(star);
      }
      const copy = el('div', 'c1b-intro__copy');
      copy.appendChild(yeonaWordmark('yeona-logo--xl onboarding-splash__logo'));
      copy.appendChild(el('p', 'onboarding-splash__tagline t-body t-muted', t('app.splashTagline')));
      layer.appendChild(copy);
      intro.appendChild(layer);
      // 장식 덩어리(aria-hidden)에 글자가 들어왔으니 낭독기에 열어 준다 — 달은 SVG 자체가 aria-hidden 이라 그대로 숨는다.
      intro.removeAttribute('aria-hidden');
      setTimeout(resolve, remaining);
      return;
    }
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
// 0449 §5-4: join.js와 키 계약. 매 부팅에 키를 지우고 오늘 진입 값만 폼 마운트까지 메모리에 둔다.
let _joinSelfPrefill = null;
function takeJoinSelfPrefill() {
  try {
    const key = 'lumi:joinSelfPrefill';
    // 이미 본인이 있으면 값은 읽지도 않는다. 다른 진입에서도 잔여를 지운다.
    if (getSelfBirth() || (location.hash || '').split('?')[0] !== '#/today') {
      sessionStorage.removeItem(key); return null;
    }
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key); // 파싱/렌더보다 먼저 지움: 새로고침으로 재사용 0.
    const value = JSON.parse(raw);
    // 이 회차의 발신 폼은 양력만. 알 수 없는 달력 꼴은 양력으로 바꿔 넣지 않는다.
    if (!value || value.cal !== 'solar' || typeof value.birth !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(value.birth) || !isEligibleBirth(value.birth, { minAge: 10 })) return null;
    return { birth: value.birth, nickname: typeof value.nickname === 'string' ? value.nickname : '' };
  } catch { return null; } // 저장소 차단/깨진 값 = 기존 빈 폼.
}

/** edit = the birth form reached later from today's result or home: {copy, onYoung}; no welcome page after it. */
function renderOnboardingProfile(root, minAge, onDone, edit = null) {
  const prefill = edit ? edit.prefill : _joinSelfPrefill;
  if (!edit) _joinSelfPrefill = null;
  // R3 step4: 컴프 4b(내 정보) 바인드 모듈에 위임. host 가 컨트롤·값·게이트를 소유하고,
  //   모듈은 마크업+data-act(display 행 + › 편집) 배선만. 편집=기존 컨트롤을 리빌 슬롯에 노출
  //   (BirthInput·이름·성별·HourSelect 재사용·강요 0·불변 #5) → 완료 시 재마운트로 display 동기화.
  //   ★ 게이트·저장 로직(생일 필수·유효·13+ · setSelfBirth/Name/Hour · confirmAge)은 불변.
  const wrap = el('section', 'onboarding-profile fade-in stack--loose stack');

  // (a) 컴프 4b 직접 입력 폼(모듈 소유) + (b) 검증 노트.
  const moduleEl = el('div', 'screen-bleed'); // 컴프 풀블리드 온보딩 → .app 거터 탈출
  wrap.appendChild(moduleEl);
  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);
  // 0360 §13 D5 — 생일 칸에 글자가 오면 아래 노트는 걷는다(다시 누르면 다시 판정).
  moduleEl.addEventListener('input', (ev) => {
    if (ev.target && ev.target.matches && ev.target.matches('[data-role="birth"]')) note.hidden = true;
  });
  // 신뢰 카피는 모듈이 소유(trust) — 개인정보처리방침 링크는 컴프 밖 컴플라이언스 유지(하단).
  const privacy = el('a', 't-caption t-muted tap-hit', t('settings.privacy'));
  privacy.href = '#/legal/privacy';
  wrap.appendChild(privacy);

  const showNote = (msg) => {
    note.hidden = false;
    note.textContent = msg;
    /* ★★★QA-012(2026-09-02 · 지시 0156 조건 1) — **「무반응」이 아니라 「반응이 화면 밖」이었다.**
     *
     *   실측(`_workspace/0156/qa012-probe.txt`): 빈 값으로 누르면 핸들러는 **돌고**, 노트는 **켜지고**,
     *   포커스도 생일로 간다. 그런데 노트가 늘 `y≈812` 에 서는데 —
     *     · 430×932(개발 기준) → 보인다   · 390×844 → 겨우 보인다   · **360×640 → 화면 밖**
     *   ⇒ 보급형 화면에서는 **아무 일도 안 일어난 것처럼 보인다.** ★검증이 없는 게 아니라 **안 보였다.**
     *
     * ⇒ **문구를 만들지 않는다**(금지) — 이미 있는 그 문장을 **보이는 자리로 끌어온다.**
     *   ⚠️레이아웃은 안 건드린다(스크롤만 · `0156` 조건 5ⓖ 「임의 재배치 금지」). */
    /* ⚠️★**포커스가 스크롤을 되돌린다** — 호출부가 곧바로 `form.focusBirth()` 를 부르고,
     *   포커스는 그 필드로 **즉시** 스크롤한다. 같은 프레임에서 부드러운 스크롤을 걸면 그쪽이 이긴다
     *   (실측: 390×844 는 우연히 맞았고 **360×640 은 그대로 화면 밖**이었다).
     *   ⇒ **다음 프레임에** 끌어온다 — 포커스가 끝난 뒤라 되돌려지지 않는다. */
    const reveal = () => {
      if (typeof note.scrollIntoView === 'function') note.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(reveal);
    else reveal();
  };

  function onStart() {
    const v = form.read(); // { birth(원문), entry({text,cal,leap}), name, hour }
    const raw = (v.birth || '').trim();
    if (!raw) {
      note.hidden = true;
      form.showBirthError(t('onboarding.birthRequired')); // 0443 UX #14 — 칸 바로 아래 인라인(다른 생일 오류와 같은 자리·같은 꼴) · 포커스는 거기서
      return;
    }
    /* ★달력 갈래를 아는 읽기 하나(0360 §10-5) — 양력 = 옛 온보딩 정규화와 같은 값(digitsToISO) ·
       음력 = 표에서 찾은 양력 하나 + 메타. ⛔음력 칸 글자를 양력으로 읽지 않는다. */
    const read = readSelfBirthEntry(v.entry);
    if (read.status === 'lunarInvalid' || read.status === 'lunarOutOfRange') {
      note.hidden = true;
      form.validateBirth(); // 음력 오류 두 줄 = 칸 바로 아래 인라인(17c-4 · 17c-5 · 자동 고침 0)
      form.focusBirth();
      return;
    }
    const birth = read.status === 'ok' ? read.birth : '';
    // 형식·실재 날짜·미래 차단·연도 하한(기존 규칙 그대로 · isPlausibleBirth 재사용).
    const verdict = birth ? selfBirthVerdict(birth, minAge) : 'invalid'; // 설정과 같은 공용 판정(0336 A5)
    if (verdict === 'invalid' || verdict === 'future') { // C199 — 미래는 제 갈래(birth.future) · 하한 미달은 아래 tooYoung
      /* 0360 §13 D5 — 생일 칸에 인라인 오류가 서는 갈래(양력 없는 날 · 미래)는 아래 노트 0 · 인라인만(한 자리에 한 피드백).
         양력이 8 자리 덜 찼으면(birth 없음) 인라인이 없으므로 노트가 말한다(막다른 길 방지). */
      if (birth && form.validateBirth() === 'error') note.hidden = true;
      else { note.hidden = true; form.showBirthError(t(birth ? birthErrorKey(verdict) : 'birth.fillAll')); } // 0364 O2 — 덜 적음 = 한 문장 · C199 사유별 · 0443 #14 인라인
      form.focusBirth();
      return;
    }
    // 연령 게이트 통합: 만 나이 < minAge → 차단(홈 진입 금지). minAge = getMinAge(country) KR 13 · VN 16.
    if (verdict === 'tooYoung') {
      if (edit) { edit.onYoung(v.birth); return; }
      /* C199 — 하한(10) 미달은 칸 인라인이 이미 같은 나이 문장을 세웠다 → 노트 0 · 10~나라 하한은 인라인 0 → 노트. */
      if (form.validateBirth() === 'error') { note.hidden = true; form.focusBirth(); return; }
      showNote(t('onboarding.tooYoung', { age: minAge }));
      return;
    }
    note.hidden = true;
    // 로컬 저장(서버 0): 생일(getSoloUser 부산물)·생시·이름. 전부 로컬 전용(불변 #3 PII).
    //   저장 키 계약: lumi:selfBirth · lumi:selfName · lumi:selfBirthHour. ⛔성별은 묻지 않는다(지시 0164 §3).
    getSoloUser(birth, { language: getLanguage(), country: getCountry(), today: todayStr() });
    // 음력 메타(로컬 · 서버 0) — 음력으로 고른 사람에게만 키가 생긴다(양력 = 키 지움/없음 · L1 ⓕ 2). 양력 저장 **뒤**(짝 검사).
    setSelfBirthCal(read.meta);
    // 생시 3상태: 'unknown'("몰라요" 명시 선택)은 1급 신호로 저장 → 사주 카드 재프롬프트 억제
    //   (구 BirthInput 계약 · 뭉개면 "몰라요" 고른 사용자가 오늘 화면에서 생시를 다시 질문받는다).
    //   '' = 미선택 → 미저장(강요 0 · 불변 #5).
    if (v.hour === 'unknown') {
      setSelfBirthHour('unknown');
    } else if (v.hour !== '' && v.hour != null) {
      const h = Number(v.hour);
      if (Number.isInteger(h)) setSelfBirthHour(h);
    }
    // 이름: 기본값 "나"거나 비면 미저장(getSelfName()||"나" 폴백 유지) — 바꿨을 때만 저장.
    const nm = (v.name || '').trim();
    if (nm && nm !== t('me')) setSelfName(nm);
    confirmAge(); // 연령 게이트 통합 완료 표식(재방문 시 온보딩 재노출 방지 · 회귀 0)
    // R8: 환영 안내를 읽고 다음 버튼으로 홈에 들어간다. 나이 한 번 확인 흐름(ageOneTap)은 환영 화면 없음(12/21 계획 §8 · Kenny 12/23).
    if (edit || flag('ageOneTap')) onDone();
    else showWelcome(root, onDone);
  }

  // 컴프 4b 직접 입력 폼 마운트. 같은 탭 code 합류 값만 표시(수정·비움 자유 · 저장 0).
  const form = mountOnboarding(
    moduleEl,
    {
      birth: prefill ? isoToDisplay(prefill.birth) : '', name: prefill ? prefill.nickname : '', hour: '',
      minAge, // C199 — 「나」 칸 하한 미달 = 기존 나이 문장(onboarding.tooYoung)
      hourOptions: buildHourOptions().map((o) => ({ value: String(o.value), label: o.label })),
      calendar: selfBirthCalendar(prefill ? { cal: 'solar' } : null), // 원래 양력 그대로 · 추정 변환 0
      copy: edit?.copy,
    },
    { onStart, onLater: () => { location.replace('#/'); } }
  );
  // The later form ends with the privacy link, below its two buttons (frozen reference page).
  if (edit) moduleEl.querySelector('[data-role="dock"]').appendChild(privacy);

  root.replaceChildren(wrap);
}

/**
 * P8 온보딩 완료 환영 — 부드러운 달·구름 일러스트 + 환영 한 줄(Finch 톤) 후 홈으로.
 * R8: 모션 설정과 무관하게 다음 버튼을 눌렀을 때만 onDone.
 * @param {HTMLElement} root #app
 * @param {() => void} onDone 완료 콜백(홈 mount)
 */
function showWelcome(root, onDone) {
  const wrap = el('section', 'onboarding-splash fade-in stack');
  wrap.appendChild(emptyIllustration());
  wrap.appendChild(el('p', 'onboarding-splash__tagline t-h2', t('onboarding.welcome')));
  // 어휘 직관성(§4): 제목은 일상어, 비유("결")는 캡션 층으로 강등 — 기존 캡션 클래스 재사용.
  wrap.appendChild(el('p', 't-body t-muted', t('onboarding.welcomeSub')));
  root.replaceChildren(wrap);
  const next = el('button', 'btn btn--primary btn--block tap', t('common.next'));
  next.type = 'button';
  next.addEventListener('click', onDone, { once: true });
  wrap.appendChild(next);
}

/**
 * 첫 실행 온보딩 실행(스플래시 → 내 정보). minAge 는 locale config(하드코딩 금지 · 실패 폴백).
 * @param {HTMLElement} root #app
 * @returns {Promise<void>} 내 정보 저장 완료 시 resolve
 */
async function runOnboarding(root, { splash = true } = {}) {
  const minAge = await getMinAge(getCountry());
  if (splash) await showSplash(root);
  // Four-category home: one age tap, then home. A join that carried a birth date keeps the filled form.
  const oneTap = flag('ageOneTap') && !_joinSelfPrefill;
  await new Promise((resolve) => (oneTap ? renderAgeOne : renderOnboardingProfile)(root, minAge, resolve));
  // 첫 소개 3장(한 번만 · 건너뛰기) — 나이 확인 다음(Kenny 12/23 「다시 켜기」).
  if (flag('introCards') && !introSeen()) await showIntro(root);
}

/** The home header's crescent-moon logo as a node (age screens use the same one as the home). */
function homeWordmarkNode() {
  const host = el('div');
  host.innerHTML = homeWordmark();
  return host.firstElementChild;
}

function ageOneContext(minAge) {
  return {
    minAge,
    logo: () => homeWordmarkNode(),
    art: {
      ask:() => [Mascot({ kind: 'sun', size: 84 }), Mascot({ kind: 'cloud', size: 70 })],
      no: () => [Mascot({ kind: 'moon', size: 96 })],
    },
  };
}

/** Today's talk can run without a birth date (four-category home, Korean). */
function birthlessTalk() {
  return flag('ageOneTap') === true && flag('v2TodayTalk') === true && getLanguage() === 'ko';
}

/** `#/birth` — the same input form, opened later from today's result or home, with "enter it later". */
function renderBirthLater() {
  const host = el('div', 'stack');
  host.dataset.birthLater = ''; // base.css hides the tab bar while this form is up (mock: no tab bar).
  getMinAge(getCountry()).then((minAge) => {
    // replace: back from today returns to where the form was opened, not to the finished form.
    // Opened from today, step back instead: replacing would leave two today entries (a Back that changes nothing).
    // Opened from the birth notice, step back too: the entry below is the screen that asked for the date.
    const fromGate = window.history.state?.birthFromGate;
    const saved = () => {
      // A date kept only in memory is said so — after the route's own toast clearing.
      if (isSelfBirthUnsaved()) window.addEventListener('hashchange', () => toast(t('error.saveFailed'), { failed: true }), { once: true });
      if (fromGate || window.history.state?.birthFromToday) window.history.back(); else location.replace('#/today');
    };
    const form = (prefill) => renderOnboardingProfile(host, minAge, saved, {
      prefill,
      copy: { title: t('birthLater.title'), intro: t('birthLater.intro'), cta: t(fromGate ? 'common.save' : 'birthLater.cta'), later: t('birthLater.later') },
      onYoung: () => young(),
    });
    // The form stays; "that date is right" opens the same page as the first visit's "no". Nothing is stored.
    const young = () => mountBirthYoung(host, { minAge }, {
      onConfirm: () => {
        const kept = [...host.childNodes];
        mountAgeNo(host, ageOneContext(minAge), () => host.replaceChildren(...kept));
      },
    });
    form(null);
  });
  return host;
}

function renderAgeOne(root, minAge, onDone) {
  mountAgeOne(root, ageOneContext(minAge), {
    onYes: () => { confirmAge(); onDone(); },
    // Routing is not active yet, so the policy opens in place and its back link returns here.
    onPrivacy: (back) => root.replaceChildren(renderPrivacyPolicy(back)),
    ...(flag('v2Move') === true ? { onMove: (back) => openMovePhone(root, back) } : {}),
  });
}

/** Moving to a new phone. onBack = opened from the first screen, straight at the code page. Loaded when asked for. */
async function openMovePhone(root, onBack) {
  const screen = await import('./screens/movePhone.js').catch(() => null);
  if (!screen) { toast(t('join.error.network'), { failed: true }); return; }
  const sun = () => Mascot({ kind: 'sun', size: 84 });
  const cloud = () => Mascot({ kind: 'cloud', size: 70 });
  // A fresh start of the page: every store reads the moved records, nothing of the old ones stays in memory.
  const restart = () => { markOnboardedThisSession(); history.replaceState(null, '', '#/'); location.reload(); };
  if (onBack) {
    // One history entry, so the phone Back returns to the age question instead of leaving the app.
    history.pushState({ lumiMove: 1 }, '');
    window.addEventListener('popstate', () => (root.querySelector('[data-screen="move-done"]') ? restart() : onBack()), { once: true });
  }
  screen.mountMovePhone(root, {
    art: { both: () => [sun(), cloud()], sun: () => [sun()], cloud: () => [cloud()] },
    shown: () => { focusScreen(); window.scrollTo(0, 0); },
    say: (text) => toast(text, { failed: true }),
  }, {
    onBack: onBack && (() => history.back()),
    // Left with Back while the records were on their way: the entry is gone already.
    onDone: () => (history.state?.lumiMove ? history.back() : restart()),
  });
}

/** `#/move` — from settings. */
function renderMovePhone() {
  const host = el('div', 'stack');
  host.dataset.birthLater = ''; // the same base.css rule hides the tab bar here (drawing: no tab bar)
  openMovePhone(host);
  return host;
}

/**
 * ★v2 면 다섯의 **셸 거터 탈출**(판정 `0329 §2-3` · 이중 거터).
 * v2 면은 제 거터 `--v2-space-screen`(24 · 컴프 화면 틀 안쪽)를 스스로 둔다. 그런데 `#app` 은 v1 셸 `.app`
 * (좌우 `--space-xl` 24)이라 그대로 그리면 한쪽 48 · 430 에서 내용 폭 334(컴프 382)가 된다.
 * ⇒ v1 풀블리드 모듈과 같은 호스트 `.screen-bleed`(base.css · 음수 마진)를 면 뿌리에 단다 — 새 토큰 값 0 ·
 * 면 모듈(web/screens/v2-*)은 셸을 모른 채 둔다(셸 사정은 셸이 푼다). 생일 없는 홈 링크 폴백(v1 `.stack`)에는 안 단다.
 * 잠금 = `web/v2Gutter.test.js`(G2 뮤테이션이 아래 한 줄을 뺀 사본으로 운다 — 줄 글자를 바꾸면 그 시험도 같이).
 * @param {HTMLElement} node v2 면 뿌리(`.v2-steps` · `.v2-report`)
 * @returns {HTMLElement}
 */
function bleedV2Face(node) {
  node.classList.add('screen-bleed'); // 0329-gutter
  return node;
}

/** 미정의 라우트. */
/**
 * ★걸음 B(`0275` ■2) — `#/v2/today` 의 진입점. ⛔링크 0(문 뒤).
 *
 * 하는 일은 셋뿐이다: **나**를 집고 · **오늘**을 집고 · 화면에 넘긴다.
 * ⛔도구를 여기서 안 고른다 — `planStore.readPlan()` 이 **한 자리에서** 정한다(10장 §7-2).
 * ⚠️생일이 없으면 `plan` 을 못 만든다(엔진이 `birth` 를 받는다) ⇒ 막다른 길 대신 **홈 링크**.
 */
/** R8: shared notice for routes without a birth date. Nothing is computed or saved; links to the birth form (#/birth) and home. */
function renderBirthGate() {
  const wrap = el('section', 'stack');
  wrap.appendChild(screenHeader(t('flow.birthGateTitle')));
  wrap.appendChild(el('p', 't-body t-muted', t('flow.birthGateBody')));
  wrap.dataset.birthGate = ''; // the hashchange below marks a birth form opened from here.
  const enter = el('a', 'btn btn--primary btn--block tap', t('curious.selfGateCta'));
  enter.setAttribute('href', '#/birth');
  wrap.appendChild(enter);
  const home = el('a', 'btn btn--ghost btn--block tap', t('common.goHome'));
  home.setAttribute('href', '#/');
  wrap.appendChild(home);
  return wrap;
}

function renderV2TodayStepsRoute(queryStr = '') {
  const birth = getSelfBirth();
  if (!birth && !birthlessTalk()) return renderBirthGate();
  const date = todayStr();
  _todayRendered = { hash: location.hash, date };
  const rawHour = getSelfBirthHour();
  const hour = typeof rawHour === 'number' ? rawHour : undefined;
  /* 음력 메타가 있으면 그 입력 그대로(v2PersonOf · §9 Q-4 · 양력 = {birth, hour} 바이트 동일). */
  // Without a birth date there is no other day to read: today only.
  return bleedV2Face(birth
    ? renderV2TodaySteps(v2PersonOf({ birth, hour, cal: getSelfBirthCal() }), date, queryStr)
    : renderV2TodaySteps({ anonId: getAnonId() }, date, friendOnlyQuery(queryStr)));
}

/** Only the friend-link mark passes without a birth date: a day (`d`) in the address must not change today. */
function friendOnlyQuery(queryStr) {
  return keepOn('v2SameQuestion') && new URLSearchParams(queryStr).get('from') === 'friend' ? 'from=friend' : '';
}

/**
 * ★뼈대(`0282` §3) — `#/v2/couple` 의 진입점. ⛔링크 0(문 뒤).
 *
 * 오늘 면과 같은 자리를 집는다: **나**와 **오늘**. 상대는 화면이 **사람에게 받는다**
 * (⛔여기서 저장된 사람을 골라 주지 않는다 — 그 갈래는 컴프가 안 그렸다 · 임시 `coupleTarget`).
 */
function renderV2CoupleStepsRoute(queryStr = '') {
  const calendarResult = takeMeetCalendarResult();
  if (calendarResult) return bleedV2Face(calendarResult);
  const birth = getSelfBirth();
  if (!birth) return renderBirthGate();
  const rawHour = getSelfBirthHour();
  const hour = typeof rawHour === 'number' ? rawHour : undefined;
  /* ★주소 쿼리(판정 `0362 §9-4` D-a) — ?face=friend|lover = 관계 고르기에서 미리 골라 둠 · ?p=<저장 id> = 상대 주입
   *   (폼에 같은 생일을 친 것과 같은 판단 입력 · 생일 꼴 아닌 사람 · 없는 id = 폼으로 · 저장 0).
   *   상대 칸 달력 = 「나」 칸과 같은 옵션(D-h · 표 없는 나라 = null). */
  const q = v2CoupleQueryOf(queryStr);
  const saved = q.p ? listPeople().find((p) => p && p.id === q.p) : null;
  /* 음력 메타가 있으면 그 입력 그대로(v2PersonOf · §9 Q-4 · 양력 = {birth, hour} 바이트 동일). */
  const date = todayStr();
  _todayRendered = { hash: location.hash, date }; // a couple or friend result also refreshes after midnight
  return bleedV2Face(renderV2CoupleSteps(v2PersonOf({ birth, hour, cal: getSelfBirthCal() }), date, {
    face: q.face,
    partner: partnerFromSaved(saved),
    partnerCalendar: selfBirthCalendar(),
    pickerLabels: buildBirthPickerLabels(),
  }));
}

/**
 * ★문 하나 + 다시 열기 행(19f · 0364 DR) — 플래그 켜짐 ∧ 살아 있는 방 포인터가 있을 때만 목록 맨 위에 행 하나.
 *   꺼짐 · 포인터 없음 = renderV2Door() 그대로(바이트 동일).
 */
function renderV2DoorRoute() {
  const door = renderV2Door();
  if (flag(COUPLE_DOOR_FLAG) !== true) return door;
  const ptr = latestRoomPointer();
  if (!ptr) return door;
  const list = door.querySelector('.v2-door__list');
  door.insertBefore(resumeRowView(roomHashOf(ptr.roomId)), list);
  return door;
}

/**
 * ★두 사람 방 호스트(0364 §3 DR · 09장 §2-f 이동 ①③④ · 판 19a · 19d · 19e · 19g · 19h).
 *   id 없음 = 새 방(나 = 서버로 생일 · 시 · 음력 메타 · 방의 날 · ⛔이름 0 — 부르는 이름은 서버로 안 간다 · identity) →
 *   주소를 #/v2/room?id= 로 갈음(다시 읽기 = 새 방 0) · id 있음 = 그 방을 다시 연다(서버 로스터를 다시 읽어 같은 방의 날로 다시 계산).
 *   플래그 꺼짐 = notFound(앞 판 그대로).
 */
function renderV2RoomRoute(queryStr = '') {
  if (flag(COUPLE_DOOR_FLAG) !== true) return renderNotFound();
  let id = null;
  try { id = new URLSearchParams(queryStr || '').get('id'); } catch { id = null; }
  /* ★0366 L1 — id 갈래: 이 기기에 그 방의 살아 있는 포인터(내가 만든 방)가 없으면 호스트 화면을 **마운트하지 않고** 손님 길로 보낸다.
   *   (호스트 화면은 meId = hostId 로 서므로, 남의 방 주소를 연 기기가 호스트 시점을 본다 — 앱 방 주소 = 호스트만.)
   *   포인터 확인은 읽기만(남의 포인터 · 지난 포인터를 지우지 않는다). 포인터 있음 = 아래 HEAD 와 같은 길. renderParty 의 리다이렉트와 같은 꼴(글자 = 기존 party.redirecting). */
  if (id && !hasRoomPointer(id)) {
    const wrap = el('section', 'stack');
    wrap.appendChild(el('p', 't-body t-muted', t('party.redirecting')));
    location.replace(joinUrlFor(id));
    return wrap;
  }
  const birth = getSelfBirth();
  if (!birth) return renderBirthGate();
  const slot = el('div', 'v2-room__slot');
  const onLeave = () => { backTo(DOOR_HASH); };   // 방을 떠난다 = 문(다시 열기 행이 거기 선다)
  const open = (roomId) => {
    const h = mountPairHostRoom(slot, { roomId, onLeave, homeHref: '#/' });
    setCleanup(() => h.stop());
  };
  if (id) {
    open(id);
    return bleedV2Face(slot);
  }
  const rawHour = getSelfBirthHour();
  const pair = pairBodyOf({ hour: typeof rawHour === 'number' ? rawHour : null, meta: getSelfBirthCal() });
  const create = (retried = false) => {
    slot.replaceChildren(loadingSkeleton(2));             // the retry button goes with it, so a second tap has nothing to press
    const day = deviceToday();
    createRoom({
      country: getCountry(), locale: getLanguage(), birth, nickname: '', kind: 'pair',
      hour: pair.hour, cal: pair.cal, day,
    }).catch(() => ({ error: 'network' })).then((res) => {
      if (!slot.isConnected) return;                      // 그새 떠났다 — 아무것도 안 한다
      if (isError(res) || !res || !res.roomId) {
        /* 만들지 못했다(망 · 서버 거절 · 레이트 리밋) — 다시 시도 + 홈으로(19g 틀 · 글자 = 기존 party.createFailed).
           ⚠️옛 서버(칸 없음)는 여기가 아니라 get 이 가른다(day 를 버리고 200 → 첫 get 에 키 없음 → 19g ③). */
        slot.replaceChildren(roomGoneView('createFailed', '#/', () => create(true)));
        if (retried) slot.querySelector('[data-act="retry"]').focus({ preventScroll: true });
        return;
      }
      trackRoomJoin('app');
      pushForRoom(res.roomId, roomHashOf(res.roomId));
      rememberRoomPointer(res.roomId, { code: res.code, day });
      try { history.replaceState(history.state, '', roomHashOf(res.roomId)); } catch { /* 주소만 옛 글자 */ }
      open(res.roomId);
    });
  };
  create();
  return bleedV2Face(slot);
}

/** ★뼈대(`0282` §3) — `#/v2/report` 의 진입점. 입구 = 설정 「내 리포트 ›」(0394 · 판 21a) + 문. 나를 집어 층을 편다.
 *   ⛔아래 생일 없음 판(「홈으로」)은 딥링크용으로 그대로 — 설정 입구는 생일 없으면 이리 안 오고 생일 슬롯을 연다(0394 §2-4). */
function renderV2ReportRoute() {
  const birth = getSelfBirth();
  if (!birth) return renderBirthGate();
  const rawHour = getSelfBirthHour();
  const hour = typeof rawHour === 'number' ? rawHour : undefined;
  /* 음력 메타가 있으면 그 입력 그대로(v2PersonOf · §9 Q-4 · 양력 = {birth, hour} 바이트 동일). */
  const me = v2PersonOf({ birth, hour, cal: getSelfBirthCal() });
  /* ★「나」 성별(설정 21d · 이 기기 키만) → 대운 방향(0394 §3-3 EN ⓓ). 없음 = 사람 꼴 그대로(핀 키 · judge 입력 바이트 동일). */
  const gender = genderForJudge(getSelfGender());
  const face = renderV2ReportSections(gender ? { ...me, gender: gender } : me, todayStr());
  const back = backButton(); // inside the face: it stays the page root (gutter rule)
  back.setAttribute('data-act', 'back');
  back.addEventListener('click', () => { backTo('#/settings'); });
  const head = el('div', 'v2-steps__head');
  head.append(back);
  face.prepend(head);
  return bleedV2Face(face);
}

/** ★뼈대(`0282` §3) — `#/v2/board` 의 진입점. 입구 = 사람 탭 「오늘의 관계 ›」(0394 · 판 21b) + 문. 나를 **0 번**으로 넣는다. */
function renderV2BoardRoute() {
  const birth = getSelfBirth();
  if (!birth) return renderBirthGate();
  const rawHour = getSelfBirthHour();
  const hour = typeof rawHour === 'number' ? rawHour : undefined;
  /* 음력 메타가 있으면 그 입력 그대로(v2PersonOf · §9 Q-4 · 양력 = {birth, hour} 바이트 동일). */
  return bleedV2Face(renderV2BoardLenses(v2PersonOf({ birth, hour, cal: getSelfBirthCal() }), todayStr()));
}

function renderNotFound() {
  const wrap = el('section', 'stack');
  // 계획 §8 「없는 주소」 행: 연아가 말하고, 다시 시도와 홈 버튼.
  wrap.style.textAlign = 'center';
  const face = Mascot({ kind: 'moon', size: 96 });
  face.style.alignSelf = 'center';
  wrap.appendChild(face);
  wrap.appendChild(screenHeader(t('error.notFound')));
  const home = el('a', 'btn btn--primary btn--block tap', t('common.goHome'));
  home.setAttribute('href', '#/');
  wrap.appendChild(home);
  const retry = el('button', 'btn btn--ghost btn--block tap', t('common.retry'));
  retry.type = 'button';
  retry.addEventListener('click', () => location.reload());
  wrap.appendChild(retry);
  return wrap;
}

/* ── 개인정보처리방침(T4) ─────────────────────────────────────────
 * 스코프: 개인정보처리방침만. 화면 크롬은 t('legal.*') 키, 본문은 content legal 팩 경유
 * (하드코딩 0). renderHistory 처럼 동기 골격 + 비동기 슬롯 채움. 팩 부재 시 graceful 안내.
 */
function renderPrivacyPolicy(onBack = () => backTo('#/settings')) {
  const wrap = el('section', 'stack--loose stack');

  const back = el('a', 't-caption t-muted tap-hit', t('common.back'));
  back.href = '#/settings';
  back.addEventListener('click', (e) => { e.preventDefault(); onBack(); });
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
  // Legal text is Korean in every language.
  const pack = await loadLegalPack('ko');
  const privacy = pack && pack.privacy && typeof pack.privacy === 'object' ? pack.privacy : null;

  if (!privacy) {
    slot.replaceChildren(el('p', 't-body-relaxed t-muted', t('legal.unavailable')));
    return;
  }

  // The card collection sentence (Kenny 12/24) describes flag v2Keep: shown only while it is on. Korean only.
  const keepPack = keepOn('v2Keep') ? await loadKeepPack() : null;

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

  for (const [index, s] of (Array.isArray(privacy.sections) ? privacy.sections : []).entries()) {
    if (!s || typeof s !== 'object') continue;
    const sec = el('section', 'stack--tight stack');
    if (s.heading) sec.appendChild(el('h2', 't-h2', s.heading));
    if (s.body) sec.appendChild(el('p', 't-body-relaxed', s.body));
    // Section 4 is the retention and deletion section.
    if (index === 3 && keepPack?.['privacy.line']) sec.appendChild(el('p', 't-body-relaxed', keepPack['privacy.line']));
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

  const back = el('a', 't-caption t-muted tap-hit', t('common.back'));
  back.href = '#/settings';
  back.addEventListener('click', (e) => { e.preventDefault(); backTo('#/settings'); });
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
 * A pack that still carries a reviewNotice (vi) shows it at the top; ko has none (Kenny 12/25 item 8).
 *   팩 부재면 graceful 안내 1줄(하드코딩 0 · 라벨만 t()).
 * @param {HTMLElement} slot 채울 슬롯
 */
async function renderTermsBody(slot) {
  const pack = await loadLegalPack('ko');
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

/* ── 지난 모임(T4) — R3 개정3 묶음3: history-detail.js(컴프 5c) 바인드 모듈 ─────── */

/** 'YYYY-MM-DD' → "YYYY. M. D · 요일"(스냅샷 날짜 기준 — weekdayLabel()의 오늘 기준과 별개). */
function historyDateLabel(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateStr || '';
  const [y, m, d] = parts;
  const days = t('home.weekdays');
  const idx = new Date(y, m - 1, d).getDay();
  const wd = Array.isArray(days) && days[idx] != null ? days[idx] : '';
  return `${y}. ${m}. ${d}${wd ? ' · ' + wd : ''}`;
}

/** 스냅샷 멤버 아바타 색 로테이션(개인별 밴드 데이터 없음 · 순수 장식 · 인덱스 3색). */
const HISTORY_AVATAR_BANDS = ['mid', 'good', 'caution'];

/** history-detail.js ctx(header/members/pairs) 조립 — 재계산(replay)은 별도(비동기). */
function buildHistoryCtx(snap) {
  const nicknames = Array.isArray(snap.memberNicknames) ? snap.memberNicknames : [];
  const members = nicknames.map((nm, i) => ({
    initial: firstChar(nm),
    name: nm || t('people.anonymous'),
    band: HISTORY_AVATAR_BANDS[i % HISTORY_AVATAR_BANDS.length],
  }));
  const pairs = (Array.isArray(snap.topPairs) ? snap.topPairs : []).map((p, i) => ({
    rank: i + 1,
    names: `${p.a} · ${p.b}`,
    band: p.band,
    bandLabel: t('band.' + p.band),
    score: p.score,
  }));
  return {
    header: {
      title: t('history.memberCountTitle', { count: nicknames.length }),
      subtitle: historyDateLabel(snap.date),
    },
    members,
    pairs,
    replayLoadingLabel: t('common.loading'),
  };
}

/** R6c — 지난 모임 목록(14i · 반입본 22i). 서버 호출 0(로컬 `lumi:history`) · 행 전체가 링크 · 모임 0 이면 빈 상태. */
function renderReplayList() {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(createReplayList(t, listHistory(), { dateLabel: monthDayLabel }));
  return wrap;
}

/**
 * 지난 모임 상세 — 저장된 스냅샷 렌더(서버 호출 0, 방은 TTL 소멸).
 * "오늘 다시 보면"(익일 훅)은 저장된 사람으로 재계산 가능한 페어만 비동기로 채운다.
 */
// True once the app itself has moved between hashes, so a Back button has somewhere to return to.
let hasMovedInApp = false;

function renderHistory(roomId) {
  const wrap = el('section', 'stack--loose stack');

  let decoded = '';
  try { decoded = roomId ? decodeURIComponent(roomId) : ''; } catch { /* broken address: shown as not found below */ }
  const snap = getHistory(decoded);
  if (!snap) {
    // W7-3: 직접 진입·리로드·TTL 소멸로 스냅샷 부재 → 막다른 길 방지. 홈 링크 1개(다음 행동).
    wrap.appendChild(screenHeader(t('history.detailTitle')));
    wrap.appendChild(el('p', 't-body-relaxed t-muted', roomId ? t('history.notFound') : t('home.emptyRecent')));
    if (roomId) {
      const list = el('a', 'btn btn--ghost btn--block tap', t('history.detailTitle'));
      list.setAttribute('href', '#/history');
      wrap.appendChild(list);
    }
    const home = el('a', 'btn btn--ghost btn--block tap', t('common.goHome'));
    home.setAttribute('href', '#/');
    wrap.appendChild(home);
    return wrap;
  }
  trackHistoryView(); // T6: 지난 모임 상세(유효 스냅샷) 조회 1회

  const moduleEl = el('div');
  wrap.appendChild(moduleEl);

  const baseCtx = buildHistoryCtx(snap);
  const draw = (replay) => {
    mountHistory(moduleEl, { ...baseCtx, replay }, {
      onBack: () => { if (hasMovedInApp) window.history.back(); else backTo('#/'); },
      onRetry: () => buildHistoryReplay(snap).then((next) => {
        draw(next);
        const retry = moduleEl.querySelector('[data-act="retry"]');
        if (retry) { retry.focus({ preventScroll: true }); return; }
        const section = moduleEl.querySelector('[data-role="replay"]');
        section?.setAttribute('tabindex', '-1');
        section?.focus({ preventScroll: true });
      }),
    });
  };
  draw(null);
  buildHistoryReplay(snap).then(draw);

  return wrap;
}

/**
 * "오늘 다시 보면" 데이터 조립: 스냅샷 topPair 중 **양쪽 모두 저장된 사람(닉네임 매칭·생일 보유)** 인
 * 페어만 generatePairwise(ctx=오늘) 로 오늘 점수 재계산 → 그날 점수와 비교해 delta 라인 표시.
 * 결정론(memo key=date). 한쪽이라도 저장 안 됨 → 재계산 불가(생일 없음 · 의도), rows=[].
 * @param {object} snap 스냅샷
 * @returns {Promise<{rows:object[]}>}
 */
async function buildHistoryReplay(snap) {
  const date = todayStr();
  const language = getLanguage();
  const byNick = new Map();
  const people = listPeople();
  for (const p of people) {
    if (p && p.birth) for (const name of historyNames(p, people)) byNick.set(name, p);
  }
  // My own pairs count too; a name that could mean two people gives no row.
  const me = selfRealName();
  const self = getSelfPerson();
  if (me && self) {
    if (byNick.has(me)) byNick.delete(me);
    else byNick.set(me, self);
  }
  const inRoom = Array.isArray(snap.memberNicknames) ? snap.memberNicknames : [];
  for (const name of inRoom) if (inRoom.indexOf(name) !== inRoom.lastIndexOf(name)) byNick.delete(name);
  const recomputable = (Array.isArray(snap.topPairs) ? snap.topPairs : []).filter(
    (p) => byNick.has(p.a) && byNick.has(p.b)
  );
  if (recomputable.length === 0) return { rows: [] };

  const deltaPack = await loadDeltaPack(language);
  const enginePack = { chemistry: [] };
  const ARROW = { rising: '↑', falling: '↓', steadyHigh: '', steadyLow: '' };
  const rows = recomputable.map((p) => {
    const pa = personFromRaw(byNick.get(p.a));
    const pb = personFromRaw(byNick.get(p.b));
    const key = `history-delta:${snap.roomId}:${date}:${pa.id}:${pb.id}`;
    const res = memo(key, () => {
      const pw = generatePairwise(pa, pb, date, enginePack);
      const cell = deltaCell(p.score, pw.score, pw.band);
      return { score: pw.score, band: pw.band, cell };
    });
    // The line stays outside memo(): a failed pack load must not be cached as an empty line.
    const line = pickDeltaLine(deltaPack, res.cell, hashSeed(`${pa.id}-${pb.id}:${date}`));
    return {
      names: `${p.a} · ${p.b}`,
      thenLabel: `${t('history.snapshotOnly')} ${p.score}`,
      nowScore: res.score,
      band: res.band,
      arrow: ARROW[res.cell] || '',
      line,
    };
  });
  return { rows, lineMissing: !deltaPack };
}

/* ── 하단 탭바(W1-1) — 상시 크롬(전 화면 탈출구) ──────────────────
 * 홈·사람·설정 3탭. 라벨은 t() 키(nav.*)만(하드코딩 0). 각 탭은 <a href="#/…"> —
 * 클릭 = 해시 변경 → hashchange → mount → updateTabBar 로 활성 표시(별도 핸들러 불필요).
 * 접근성: nav[aria-label], 활성 탭 aria-current="page", 터치 타깃 ≥48pt(base.css .tabbar__item).
 * 연령 게이트 통과(proceed) 후 1회 마운트 → 게이트 화면엔 미노출. */
const TABS = [
  { key: 'home', route: '#/', labelKey: 'nav.home' },
  { key: 'people', route: '#/people', labelKey: 'nav.people' },
  { key: 'settings', route: '#/settings', labelKey: 'nav.settings' },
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

/* ★B-5 ③ 진입 맥락 탭(`originTab` · web/tabOrigin.js) — 오늘 · 궁합 · 보드 면에서 어느 탭에서 들어왔는지 기억한다.
 *   저장 = 이 모듈 변수뿐(세션 메모리 · 새로고침하면 사라져 「맥락 없음」 규칙 · 영구/세션 저장 0). */
let _originTab = null;
let _prevTabPath = null;

function hashPath() {
  return ((location.hash || '#/').replace(/^#/, '') || '/').split('?')[0];
}

/** 현재 해시로 활성 탭 표시(aria-current + is-active). path 만 매칭(쿼리 무시) · 하나만. */
function updateTabBar() {
  if (!_tabbarEl) return;
  const path = hashPath();
  const activeKey = activeTabKey(path, _originTab);
  for (const child of _tabbarEl.children) {
    const active = child.dataset.tab === activeKey;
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
    /* ★QA-011(0156 조건 5ⓑ) — `r` 은 **결과가 열려 있었다**는 표식 하나다(값은 `'1'` 만 뜻이 있다).
     *   ⚠️★**이 함수가 안 넘기면 라우터는 그 파라미터를 못 본다** — 같은 자리에서 `q.with` 가
     *   그렇게 죽어 있었다(위 `renderRitual` 주석의 「죽은 가지」). 그래서 **여기 같이 적는다.** */
    return {
      p: params.get('p') || null,
      s: VALID_SITUATIONS.has(s) ? s : null,
      r: params.get('r') === '1' ? '1' : null,
    };
  } catch {
    return { p: null, s: null, r: null };
  }
}

/**
 * 리추얼 — 하루 한 장(컴프 13a 고르기 → 13b 결과).
 *
 * 충돌 판정 반영: ①스킵 상시(계약 ③) ②비복원 추출 ③별도 라우트 ④CTA 1개(저장은 R5) ⑤이어서 보기→`#/today`.
 * 하루 고정은 `ritualStore.setRitual` 이 소유한다(이미 있으면 덮어쓰지 않는다 = 재선택 불가).
 * 팩 404 → `#/today` 로 되돌린다(막다른 길 0).
 */
/** The pressed button is gone after a view swap: hand keyboard focus to the new heading. */
function focusResultHeading(heading) {
  if (!heading?.focus || document.activeElement !== document.body) return;
  heading.setAttribute('tabindex', '-1');
  heading.style.outline = 'none';
  scrollToTop();
  heading.focus({ preventScroll: true });
}

function renderRitual(q) {
  // 0449 §5-3: 같은 날 카드 둘 금지. 이미 고른 리추얼은 13c 로 다시 볼 수 있다.
  if (homeTodayDone() && !(getRitual(todayStr())?.picked)) {
    history.replaceState(null, '', '#/today');
    return resolve('#/today')();
  }
  const wrap = el('div', 'screen');
  const date = todayStr();
  const birth = getSelfBirth() || getAnonId();
  const toToday = () => { location.hash = '#/today'; };

  loadRitualPack(getLanguage()).then((pack) => {
    if (!pack) { toToday(); return; }
    const cards = pack.cards;
    const showCard = (cardId, slot) => {
      const card = cards.find((x) => x && x.id === cardId) || cards[0];
      const lines = Array.isArray(card.lines) && card.lines.length ? card.lines : [''];
      const line = lines[drawLine(birth, date, card.id, slot, lines.length)];
      mountRitualCard(wrap, { name: card.name, line }, { onContinue: toToday });
      focusResultHeading(wrap.querySelector?.('h1'));
    };
    const done = getRitual(date);
    // ★13f — 두 사람의 카드(상대 대기). **서버 무접촉**(결정 B): 상대 카드를 그리지 않는다.
    //   ⛔**미배선 — 이 가지는 현재 도달할 수 없다**(2026-08-19 · 보고 0039 실측).
    //   `parseQuery`(아래)가 `{p, s}` 만 만들어 `q.with` 는 **항상 undefined** 다.
    //   `?with=` 를 만드는 자리가 저장소 전체에 **0** 개 — 이 아래 `mountRitualWait` 는 **죽은 가지**다.
    //   ★배선은 **R3 착수**이고, `13g`(동시 플립) 없이 배선하면 **끝나지 않는 대기**가 열린다
    //   (동결 `lumi-ritual-design-v1.md:132` 「합류가 카드를 뒤집는다」). 그래서 **일부러 안 배선했다.**
    if (q && q.with && done && done.picked) {
      mountRitualWait(wrap, { selfName: getSelfName() || t('me'), partnerName: q.with },
        { onResend: () => toast(t('ritual.pairResend')) });
      return;
    }
    if (done && done.picked) {
      // 컴프 13c — **재시도 버튼 자체가 없다**(설명 없는 비활성이 아니라 안 그린다).
      const card = cards.find((x) => x && x.id === done.picked) || cards[0];
      mountRitualDone(wrap, { name: card.name }, { onReopen: () => showCard(done.picked, done.slot || 0) });
      return;
    }
    if (done && done.skipped) { toToday(); return; }   // 스킵한 날은 되돌아온다(막다른 길 0)
    const deck = drawDeck(birth, date, cards.length);
    mountRitualPick(wrap, {}, {
      onBack: () => { backTo('#/today'); },
      onSkip: () => { setRitual(date, { picked: '', slot: -1, skipped: true }); toToday(); },
      onOpen: (slot) => {
        const cardId = cards[deck[slot]].id;
        setRitual(date, { picked: cardId, slot });
        showCard(cardId, slot);
      },
    });
  }).catch(toToday);

  return wrap;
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
        /* ★오늘 면 교체(판정 `0321` §4 · K-001 ①) — 갈래는 `todayShell`(주소 + 내 생일)이 가른다.
         *   v2 면 v1 이 소비하며 지우던 전역 셋을 **갈래가 먼저 지운다**(안 지우면 다음 라우트로 샌다).
         *   ⛔v1 갈래(회사 3b · 그 밖 `?s=` · 생일 없는 폼)는 아래 줄 그대로다. */
        const hasBirth = !!getSelfBirth();
        if (todayShell(q, hasBirth, !hasBirth && birthlessTalk()) === 'v2') {
          _situation = null;
          _todayEmphasis = null;
          _resultOpen = false;
          return renderV2TodayStepsRoute(queryStr);
        }
        if (q.s) {
          _situation = q.s;
          _todayEmphasis = situationEmphasis(q.s);
        }
        // ★QA-011(0156 조건 5ⓑ) — 「열려 있던 결과」로 되돌아온다(새로고침·앞뒤 이동).
        //   ⚠️프로필이 없으면 열 수 없으므로 renderToday 안에서 다시 판정한다(여기선 표식만 전달).
        _resultOpen = q.r === '1';
        return renderToday();
      };
    case 'couple':
      /* ★v2 궁합 문(판정 `0362 §9-4` D-a · `0364 §3 DD` · K-022 Q1 ③) — 켜짐이면 `#/couple`(쿼리 무관 · `?s=` 북마크 포함)을
       *   `#/v2/couple` 로 **갈음 이동**(history replace — 뒤로 가기는 앞 화면 · 막다른 길 0) · ?s=bond|date → 면 · ?p= → 상대.
       *   v1 renderCouple 은 지우지 않는다(되돌리기 = 플래그 · VN). 꺼짐 = 아래 줄 그대로. */
      if (flag(COUPLE_DOOR_FLAG) === true) {
        return () => {
          const to = coupleDoorHash(q);
          try { history.replaceState(history.state, '', to); } catch { /* 막혀도 v2 면은 선다(주소만 옛 글자) */ }
          return renderV2CoupleStepsRoute(to.slice(to.indexOf('?') + 1 || to.length));
        };
      }
      // W1-5: ?s=<situation> 있으면 상황 복원(친목/소개팅 렌즈). couple 은 emphasis 미사용.
      return () => {
        if (q.s) _situation = q.s;
        _resultOpen = q.r === '1'; // ★QA-011 — 같은 표식(값은 sessionStorage)
        return renderCouple(q); // W4-1: ?p=<저장 id> → 상대(B) 프리셀렉트
      };
    case 'curious':
      // 💭 P7 일방향 관계 카드. 홈 상황 그리드 미노출(서브 진입으로만) · ?p=<id> 타깃 프리셀렉트.
      return () => {
        _resultOpen = q.r === '1'; // ★QA-011 — 같은 표식(값은 sessionStorage)
        return renderCurious(q);
      };
    case 'party':
      return () => renderParty(seg[1]); // :id (옵션)
    /* ★★2026-09-02(지시 0154 조건 1) — **케미 보드는 화면이다.**
     *   방 id 를 주소에 안 싣는다: `#/party/:id` 는 **게스트 합류 리다이렉트**라 충돌하고,
     *   호스트의 방 손잡이는 이미 `activeParty()`(세션)가 든다. ⇒ 주소는 `#/board` 하나. */
    case 'board':
      return () => renderBoardRoute();
    case 'share':
      return () => renderShare();
    case 'people':
      // W4-1: #/people/:id → 사람 상세 대시보드. seg[1] 없으면 목록.
      return seg[1] ? () => renderPersonDetail(seg[1]) : () => renderPeople();
    case 'report':
      // R6b: 구매 리포트 아카이브(컴프 6h) — 홈 인라인 확장에서 승격. 이력 없음/구레코드는
      //   renderReportArchive 내부 폴백(안내 + 홈 링크)이 막다른 길을 막는다.
      return () => renderReportArchive();
    case 'history':
      // R6c: 방 id 없는 #/history = 지난 모임 목록(플래그 boardReplay 켬일 때만 — 꺼짐은 예전 그대로 renderHistory(undefined)).
      return () => (!seg[1] && flag('boardReplay') ? renderReplayList() : renderHistory(seg[1])); // 지난 모임 상세(:roomId)
    case 'ritual':
      // DW-2R W3 · 컴프 13a/13b. **별도 라우트**가 충돌 13a③(선택 2탭) 판정이다 —
      // 1d 진입 모듈 칩과 같은 표면에 뜨지 않아 계약 ④(표면당 선택 1개)를 지킨다.
      // R3: 13f(상대 대기)는 `?with=<표시명>` 을 **받도록 설계됐으나 ⛔미배선**이다 —
      //   `parseQuery` 가 `with` 를 안 만든다(보고 0039). 배선 = R3 착수 · `13g` 선행 필요.
      return () => renderRitual(q);
    /* ★걸음 B(`0275` ■2) — **문 뒤의 라우트**. ★정정(0394 · 판 RC30-T): 입구 셋이 v1 화면에 섰다 —
     *   설정 「내 리포트 ›」 → report · 사람 탭 「오늘의 관계 ›」 → board · 사람 상세 「{name}의 오늘 보기 ›」 → curious
     *   (주소는 문의 표 DOORS 에서 집는다 · web/v2Entries.js). 탭바 · 홈 상황 카드 손 0.
     *   `#/v2/today` = 오늘 면 걸음 ①~④(컴프 `4a`·`4b~4d`·`8b`) · 이 주소는 그대로 남는다.
     *   ★`#/today` 는 이제 `todayShell` 이 가른다(판정 `0321` §4) — 무상황·심심 + 내 생일 = v2 오늘 면 ·
     *   회사 3b(`?s=work`)·그 밖 `?s=`·생일 없음 = v1. 되돌리기 = 교체 커밋 revert 한 번. */
    case 'v2':
      /* ★문 하나(`0284` §3) — 면들로 가는 **유일한 입구**. ⛔v1 에서 이리로 오는 링크는 0 이다. */
      if (!seg[1]) return () => renderV2DoorRoute();
      if (seg[1] === 'today') return () => renderV2TodayStepsRoute();
      /* ★두 사람 방(0364 DR) — #/v2/room(새 방) · #/v2/room?id=<방>(다시 열기). 플래그 꺼짐 = notFound(앞 판 그대로). */
      if (seg[1] === 'room') return () => renderV2RoomRoute(queryStr);
      /* ★뼈대(`0282` §3) — `#/v2/couple`. 같은 문 뒤이고 ⛔v1 `#/couple` 무접촉.
       *   임시 일곱을 달고 선다(`web/skeletonTemp.js` 가 센다) — ⛔임시를 숨기지 않는다. */
      if (seg[1] === 'couple') return () => renderV2CoupleStepsRoute(queryStr);
      /* P3 card collection (flag v2Keep; off = notFound). */
      if (seg[1] === 'cards' && keepOn('v2Keep')) return () => bleedV2Face(renderKeepCards(queryStr, todayStr()));
      if (seg[1] === 'send' && keepOn('v2SameQuestion')) return () => bleedV2Face(renderKeepSend());
      if (seg[1] === 'week' && keepOn('v2Keep')) return () => bleedV2Face(renderKeepWeek(todayStr()));
      if (seg[1] === 'meet-calendar') return () => bleedV2Face(renderMeetCalendarRoute(todayStr(), () => {
        history.replaceState(null, '', coupleDoorHash());
        return renderV2CoupleStepsRoute();
      }));
      /* ★뼈대(`0282` §3) — `#/v2/curious`. ⚠️**나를 안 묻는다**(그 사람만 본다) ⇒ 생일 게이트 0. */
      if (seg[1] === 'curious') return () => bleedV2Face(renderV2CuriousSteps(todayStr()));
      /* ★뼈대(`0282` §3) — `#/v2/report`. 걸음이 없는 면(층을 차례로 편다 · 09장 §2-d). */
      if (seg[1] === 'report') return () => renderV2ReportRoute();
      /* ★뼈대(`0282` §3) — `#/v2/board`. 렌즈 셋(09장 §1·§4) · ★액션 무관. */
      if (seg[1] === 'board') return () => renderV2BoardRoute();
      return () => renderNotFound();
    case 'birth':
      return () => (getSelfBirth() ? renderSettings() : renderBirthLater());
    case 'settings':
      return () => renderSettings();
    case 'move':
      return () => (flag('v2Move') === true ? renderMovePhone() : renderNotFound());
    case 'legal':
      // 스코프: 개인정보처리방침(privacy) · 이용약관(terms). 그 외 legal 경로는 미정의.
      if (seg[1] === 'privacy') return () => renderPrivacyPolicy();
      if (seg[1] === 'terms') return () => renderTerms();
      return () => renderNotFound();
    default:
      return () => renderNotFound();
  }
}

let _homeRenderedDate = null;
let _todayRendered = null;
let _homeDayRefreshInstalled = false;

function installHomeDayRefresh() {
  if (_homeDayRefreshInstalled) return;
  _homeDayRefreshInstalled = true;
  const refresh = () => {
    if (document.visibilityState !== 'visible') return;
    const renderedDate = hashPath() === '/' ? _homeRenderedDate
      : (_todayRendered && _todayRendered.hash === location.hash ? _todayRendered.date : null);
    if (!renderedDate || renderedDate === todayStr()) return;
    const editing = document.querySelectorAll('input, textarea, select, [contenteditable="true"], [role="dialog"], dialog[open]');
    if (Array.from(editing).some(node => node.getClientRects().length > 0)) return;
    mount();
  };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('focus', refresh);
}

/** Moves keyboard focus to the screen root when the focused control was replaced. */
function focusScreen() {
  const root = document.getElementById('app');
  if (!root?.focus) return;
  root.setAttribute('tabindex', '-1');
  root.focus({ preventScroll: true });
}

function mount() {
  if (_onboardingAfterDelete) return;
  const root = document.getElementById('app');
  if (!root) return;
  clearToasts();
  runCleanup(); // 직전 화면 정리(폴링 stop 등 — 누수 0)
  flushDropOff(); // 직전 핵심 화면을 완료 없이 이탈했으면 drop_off 발화
  const here = hashPath();
  _originTab = nextOrigin(_prevTabPath, here, _originTab); // B-5 ③: 진입 맥락(렌더 전 · 요청된 경로 기준)
  syncMeetCalendarRoute(location.hash);
  const render = resolve(location.hash);
  _todayRendered = null;
  const active = document.activeElement;
  const hadFocus = !!active && active !== document.body && !!root.contains?.(active);
  root.replaceChildren(render());
  if (hadFocus) focusScreen();
  _prevTabPath = here;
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
  document.body.insertBefore(note, document.getElementById('app'));
}

export async function boot() {
  installMoveDeleteRetry(window); // also before onboarding after a local wipe
  enableDeferredFonts(document); // C-1b: fonts.css 는 media=print 로 비차단 적재 — 실리면 켠다(인라인 onload 0 · CSP)
  /* (205b) 설정 읽기를 i18n 과 나란히 시작한다(판정 `0402 §3-2` ②) — 빈 화면 = 둘 중 늦은 쪽(합이 아니다).
   *   이 순서가 맞는 이유: getCountry() 는 initI18n 의 첫 await 전 동기 구간에서 정해진다(i18nClient.js · configReadOnce.test.js B1 이 문다). */
  const i18nReady = initI18n(); // navigator.language 자동 감지
  const flagsReady = loadFlags(getCountry()); // O1: country 기능 플래그 1회 로드·캐시(실패=안전 기본값 · 한 약속 = 온보딩 getMinAge 도 같은 요청)
  await Promise.all([i18nReady, flagsReady]);
  if (!isI18nReady()) { if (window.__boot) window.__boot.fail(); return; }
  /* ★2026-09-02(지시 0148 조건 2) — **테스트 전용 스위치**. `?test=premium` 이면 이 브라우저에서만
   *   유료 리포트 화면이 열린다(`?test=off` 로 해제). ⚠️`locale/kr/config.json` 은 **안 건드린다** —
   *   그 파일은 배포되고, 켠 채로 오픈되면 결제 퍼널이 실사용자에게 산다. 나가는 것은 게이트가 문다. */
  applyFlagOverrides(typeof location !== 'undefined' ? location.search : '');
  document.documentElement.lang = getLanguage();
  const savedCount = listPeople().length;
  setSavedCountProperty(savedCount); // T6: 북극성 KPI 사용자 속성(이벤트보다 먼저)
  trackSessionStart({ language: getLanguage() }); // §8: 부팅 시 1회만
  /* ★0112 조건 2 — **사용자가 막히면 우리가 아는 길.** 실측(`0111`)에서 이 훅이 0건이었다.
   *   보내는 곳은 **이미 있는 GA4** 뿐이고(새 제3자 0), 생년월일·이름·방 코드는 **안 나간다**
   *   (`web/errorReport.js` `sanitize` · `web/errorReport.test.js` 가 그 계약을 든다). */
  installErrorReporting();
  trackReturnIfDue(savedCount, todayStr()); // T6: 저장 보유자 익일+ 재방문
  installMusic(); // v2Music: the first press starts it.
  installTapSound(); // v2Sound
  initPwa(); // T7: SW 등록 + 방문 카운트 + 조건부 설치 배너(3회+·14일 스누즈)

  // ★ 라우팅 활성화는 온보딩/게이트 통과 후에만. hashchange 리스너를 앞에서 걸면
  //   해시 변경(딥링크·URL 편집)이 mount 를 호출해 온보딩을 우회한다 → 통과 후 등록.
  const proceed = () => {
    // A reload during a play keeps the entry held for Back (web/play/shell.js, loaded only with a room): drop it now,
    // unmarked first so the shell does not step back a second time.
    if (window.history.state?.lumiPlay) {
      window.history.replaceState({ ...window.history.state, lumiPlay: false }, '');
      window.history.back();
    }
    // A reload on an intro card: the age is answered, so no intro follows; drop the entries held for its cards.
    if (window.history.state?.lumiIntro) window.history.go(-window.history.state.lumiIntro);
    window.addEventListener('hashchange', () => { hasMovedInApp = true; });
    // Marked on the history entry itself, so it survives a reload of the birth form (read by renderBirthLater).
    window.addEventListener('hashchange', (e) => {
      if (location.hash === '#/birth' && /#\/today(\?|$)/.test(e.oldURL)) window.history.replaceState({ ...window.history.state, birthFromToday: true }, '');
      // Runs before mount, so the screen being left is still in the page.
      if (location.hash === '#/birth' && document.querySelector('[data-birth-gate]')) window.history.replaceState({ ...window.history.state, birthFromGate: true }, '');
    });
    window.addEventListener('hashchange', mount);
    leaveIntro(); // v2Music: title piece -> background piece.
    mountTabBar(); // W1-1: 온보딩 통과 후 상시 탭바 1회 마운트(온보딩 화면엔 미노출)
    pruneKeepWeek(todayStr()); // P3: the 7-day record keeps topics for seven days only
    installBirthClearRetry(window);
    installHomeDayRefresh();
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
  _joinSelfPrefill = takeJoinSelfPrefill();
  if (window.__boot && !window.__boot.ready()) return;
  mountViewportNotice(); // W8-1: 준비 승인 뒤에만 넓은 뷰포트 안내(모바일 미노출)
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
  boot().catch(() => { if (window.__boot) window.__boot.fail(); });
}
