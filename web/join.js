/**
 * LUMI — 무설치 합류(join). public/join.html 진입(B3-6).
 *
 * QR/딥링크 착지(/join.html?room=<id>) 또는 코드 수동입력 → 생년월일(+닉네임) 입력
 * → api/room.join → 합류 완료 + "곧 보드가 열려요" 대기 안내.
 * 무설치: 앱 설치·로그인 강요 0(불변 — 익명). 폴링/보드 reveal 은 Wave-2b.
 *
 * ★ 엔진 재구현 금지 — index(app.js)와 동일 경로로 같은 engine/ 모듈을 import(포팅 경계).
 */
import { initI18n, isI18nReady, t, getLanguage, getCountry } from './i18nClient.js';
import {
  trackSessionStart,
  trackRoomJoin,
  trackBoardGenerate,
  trackCardShareTap,
  trackShareComplete,
} from './analytics.js';
import {
  joinRoom,
  getRoom,
  resolveCode,
  isError,
  rememberMember,
  recallMember,
  forgetMember,
  rememberActiveRoom,
  recallActiveRoom,
  forgetActiveRoom,
  friendModeOn,
} from './roomClient.js';
import { startPolling } from './poller.js';
import { flag, loadFlags } from './flags.js';
import { friendJoinSound, installTapSound } from './sound.js';
import { loadEnginePack, loadDiscoveryPack } from './contentClient.js';
// CW-C W-B: 발견 경험 블록(C-2 왜? · C-6 내일 예고). 게스트 보드는 host(app.js)와 **대칭**으로
//   같은 헬퍼·같은 근거(combo)·같은 salt 를 쓴다 — 두 표면의 문구가 갈리지 않게.
//   ★ 앵커는 보드 미적용(Kenny 확정) → anchorIn 은 import 하지 않는다.
import { whyFoldFor, tomorrowNoteFor } from './discoveryBlocks.js';
import { BOARD_REASON_SOURCE } from './reasonSource.js';
import { dayElement } from '../engine/element.js';
import { computeBoard, BoardView, displayPeople } from './boardView.js';
import { buildSnapshot, saveHistory, keepHistory, keepState } from './history.js';
import { ConnectionBanner } from './ui/ConnectionBanner.js';
import { Mascot } from './ui/mascot.js';
import { ShareCard } from './ui/ShareCard.js';
import { buildShareData, buildSeatingShareData, shareOrDownload, downloadCard } from './share.js';
import { renderShareCard, renderSeatingCard } from './capture.js';
import { applyLocaleText } from './localeText.js';
import { joinUrlFor, appUrlFor } from './urls.js';
import { backTo } from './backTo.js';
import { upgradePersonBirth } from './savedPeople.js';

import { BirthInput } from './ui/BirthInput.js';
import { isoToDisplay, selfBirthVerdict, ageOf, birthErrorKey, birthErrorLabels } from './ui/birthField.js';
import { getMinAge, fallbackMinAge } from './settingsStore.js';

// R3 step4 배선 — 승인된 컴프 바인드 모듈(join-pair/join-waiting). host 가 ctx/handlers·폴링을
//   소유하고 모듈은 마크업+data-act 배선만(app.js today/people 위임 패턴 정합).
//   join-form 은 미배선(보류): 모듈 code 필드가 표시 전용(수동 입력·딥링크 단코드 미해결) — 아래 보고.
import { mountJoinForm } from './screens/join-form.js';
import { mountJoinPair } from './screens/join-pair.js';
import { mountJoinWaiting } from './screens/join-waiting.js';
import { toPartyRosterMembers } from './ui/partyRoster.js';
import { toast } from './ui/feedback/toast.js';
/* ★두 사람 방 v2(판정 0364 §3 DR · 판 RC26-P 19b · 19c · 19g) — 표지 = kind pair ∧ 방의 날(0362 §10-2 G5 A).
 *   방의 날이 없는 pair 방(v1 소프트잠금 · 옛 서버)은 앞 판 그대로 v1 길이다. */
import { isV2Room, roomShapeOf, peopleOfRoom, pairBodyOf } from './screens/v2-room.js';
import { guestJoinView, mountGuestRoom, roomGoneView, guestCalendar } from './screens/v2-room-view.js';

/* ★(180) 손님 길 연령 문(판정 0383 §3 · 행 J) — 온보딩 · 설정과 **같은 진실**: `getMinAge(getCountry())`(locale config → 폴백 KR 13 · VN 16)
 *   + `selfBirthVerdict`. 나라 = 언어 파생(initI18n) — 위치가 아니다. 입구 셋(E1 v1 합류 폼 · E2 v2 손님 폼 · E3 완성 초대)이
 *   **네트워크 앞에서** 이 문을 지난다 — 막힌 생일은 room/save 요청 0 · rememberMember 0(기기 밖으로 안 나간다).
 *   하한은 부팅 때 미리 읽고(boot), 준비 전 제출만 한 번 기다린다(app.js 설정 편집기와 같은 꼴). 새 문구 0 = `onboarding.tooYoung`. */
let _guestMinAge = null;
let _guestMinAgeReady = null;
export function primeGuestMinAge() {
  if (!_guestMinAgeReady) _guestMinAgeReady = getMinAge(getCountry()).then((n) => { _guestMinAge = n; return n; });
  return _guestMinAgeReady;
}
/** 지금 쓸 손님 하한(왔으면 config · 아니면 settingsStore 폴백 · 새 상수 0). */
function guestMinAgeNow() {
  primeGuestMinAge();
  return _guestMinAge != null ? _guestMinAge : fallbackMinAge(getCountry());
}
/**
 * C199 — 손님 본인 생일이 못 쓰는 값일 때 노트 글자(「나」 길): 하한 미달 = 기존 나이 문장 · 미래 = birth.future · 그 밖 = birth.invalid.
 * @param {string} birth 'YYYY-MM-DD'
 * @returns {string}
 */
function guestBirthErrorText(birth) {
  const minAge = guestMinAgeNow();
  const v = selfBirthVerdict(birth, minAge);
  return v === 'tooYoung' ? t('onboarding.tooYoung', { age: minAge }) : t(birthErrorKey(v));
}
/**
 * 손님 자기 생일의 나라 하한 판정. 막히면 노트 문장, 아니면 null.
 * C199 뒤: `selfBirthVerdict` 는 위젯 하한(만 10) 밑도 'tooYoung' 으로 돌린다(옛 판은 'invalid') — E2 는 형식 거름이 미래뿐이라 만 10 미만이 여기까지 온다.
 *   아래 'invalid' ∧ 하한 밑 갈래는 옛 판 그대로 남긴다(없는 날 등 · 각 입구의 기존 거름 몫 · 손 0).
 * @param {string} birth 'YYYY-MM-DD'
 * @returns {Promise<string|null>}
 */
export async function guestAgeNote(birth) {
  /* ★(187)ⓐ 제출 때 하한이 아직 안 왔으면 기다리지 않고 settingsStore 폴백 하한으로 판정(무응답 config 에 단추가 영영 잠기지 않는다 · 새 상수 0 · 시간 상한 0). */
  const minAge = guestMinAgeNow();
  const verdict = selfBirthVerdict(birth, minAge);
  const under = verdict === 'tooYoung' || (verdict === 'invalid' && ageOf(birth) < minAge);
  return under ? t('onboarding.tooYoung', { age: minAge }) : null;
}

/** 로컬 자정 기준 오늘 'YYYY-MM-DD'(히스토리 스냅샷 date · 호스트 todayStr 과 동일 규약). */
function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * 생년월일 선택 패널 라벨 묶음(BirthPicker/BirthInput 주입 · 불변 #2 · app.js 와 동일 규약).
 * BirthPicker 는 노출 문자열 리터럴 0 이므로 라벨을 전부 t() 로 주입받는다.
 * yearValue/monthValue/dayAria 는 '{y}년' 류 **템플릿 원문**을 넘긴다(치환은 BirthPicker 소관).
 * @returns {object} BirthPicker labels
 */
function buildBirthPickerLabels() {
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
    ...birthErrorLabels(t, { selfMinAge: guestMinAgeNow }), // C199 — 손님 본인 칸(「나」): 하한 미달 = 기존 나이 문장
  };
}

/** 2~3초 폴링 주기(호스트와 동일). */
const POLL_INTERVAL_MS = 2500;
/** 보드 생성 최소 인원(엔진 안전 2~10). */
const MIN_BOARD_MEMBERS = 2;
/** 파티 폴링 연속 실패 N회 → "연결 불안정" 배너 노출(O5 · 호스트와 동일 임계값). */
const OFFLINE_FAIL_THRESHOLD = 3;
/** A card download that has not answered by now counts as failed; the retry asks the same request again. */
const BOARD_PACK_WAIT_MS = 8000;

/** 게스트 화면의 활성 폴링 정리(언마운트 시 stop — 누수 0). */
let _guestPoll = null;
let _guestTeardown = null; // poll and window listeners of the mounted party room
function stopGuestPoll() {
  if (_guestPoll) {
    _guestPoll.stop();
    _guestPoll = null;
  }
}

/** /join.html?room=<id> → roomId 파싱(없으면 null). */
export function parseRoomId(search) {
  const qs = new URLSearchParams(
    search || (typeof location !== 'undefined' ? location.search : '')
  );
  return qs.get('room');
}

/**
 * W4-3 완성 초대 딥링크 파싱. /join.html?complete=<personId>.<token>
 * → { personId, token } 또는 null(부재·형식 오류).
 * ★ 페이로드 2요소(모두 '.' 미포함: p_+uuid·hex)만 — 태그·닉네임·birth·**ownerId 없음**(§7.7·
 *   HIGH 수정: ownerId 링크 유출 시 수신자가 action=list 로 소유자 로스터 열람 가능 → 제거).
 * @param {string} [search] location.search(테스트 주입)
 * @returns {{personId:string, token:string}|null}
 */
export function parseCompletePayload(search) {
  const qs = new URLSearchParams(
    search || (typeof location !== 'undefined' ? location.search : '')
  );
  const raw = qs.get('complete');
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const [personId, token] = parts;
  if (!personId || !token) return null;
  return { personId, token };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 보드 카드 kind → i18n 라벨(정적 매핑 — app.js CARD_KIND_KEY 와 동일, contract 정적 검증 가능). */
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
 * 보드 카드 line(조사쌍 마커)을 화면/공유 직전 로케일 해소한 사본(엔진 memo 는 불변, 호스트와 동일).
 * pairScores·roomId 등 나머지 필드는 보존(공유 점수 조회 계약 유지).
 * @param {object} board ChemistryBoard
 * @param {string} locale getLanguage()
 * @returns {object}
 */
function localizeBoard(board, locale) {
  if (!board || !Array.isArray(board.cards)) return board;
  const cards = board.cards.map((c) => ({ ...c, line: applyLocaleText(c.line, locale) }));
  return { ...board, cards };
}

/**
 * 게스트 9:16 공유카드 섹션(호스트 renderShare 로직 재사용 · join 문서는 라우터 없음 → 인라인).
 * 재초대 QR 포함(바이럴). 제3자 최소: 공유카드에 타인 생년 0(닉네임/점수만 · buildShareData 계약).
 * @param {object} displayBoard 조사 해소된 표시용 보드
 * @param {string} roomId 재초대 딥링크 ctx
 * @returns {HTMLElement}
 */
function guestShareSection(displayBoard, roomId) {
  const joinUrl = roomId ? joinUrlFor(roomId) : '';
  const data = buildShareData({
    board: displayBoard,
    brand: t('share.brand'),
    title: t('share.title'),
    cta: t('share.cta'),
    joinUrl,
    kindLabel: cardKindLabel,
    situation: 'party', // W5-1 보드 공유=모임 공간색
  });

  const canvas = document.createElement('canvas');
  renderShareCard(canvas, data);

  const onShare = async () => {
    trackCardShareTap('all', 'web'); // 게스트 공유 탭(via=web)
    let result = null;
    try {
      result = await shareOrDownload(canvas, {
        fileName: 'lumi-card.png',
        shareTitle: t('share.brand'),
        shareText: t('share.cta'),
      });
    } catch { return void toast(t('share.failed'), { failed: true }); }
    if (result === 'shared' || result === 'downloaded') {
      trackShareComplete('all', 'web');
      toast(t(result === 'shared' ? 'feedback.shared' : 'feedback.imageDownloaded'));
    }
  };
  const onDownload = () => {
    trackCardShareTap('all', 'web');
    try { downloadCard(canvas, 'lumi-card.png'); } catch { return void toast(t('share.failed'), { failed: true }); }
    trackShareComplete('all', 'web');
    toast(t('feedback.imageDownloaded'));
  };

  return ShareCard({
    canvas,
    title: t('share.title'),
    cta: t('share.resultCta'),
    download: t('share.download'),
    onShare,
    onDownload,
  });
}

/**
 * FP-V1 게스트 좌석맵 9:16 카드 공유 — 궁합 기반 원형 좌석 링을 스크린샷용으로 산출.
 * 표시명(nameOf 결과)만 캡처(내부 id·생일 유입 0 · 제3자 최소). plan 2 미만이면 무동작.
 * @param {string[]} plan board.seatingPlan
 * @param {(id:string)=>string} nameOf id → 표시명(익명 폴백)
 * @param {string} roomId 재초대 딥링크 ctx
 * @returns {Promise<void>}
 */
async function shareGuestSeating(plan, nameOf, roomId) {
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
  trackCardShareTap('seating', 'web');
  const canvas = document.createElement('canvas');
  renderSeatingCard(canvas, data);
  let result = null;
  try {
    result = await shareOrDownload(canvas, {
      fileName: 'lumi-seating.png',
      shareTitle: t('share.brand'),
      shareText: t('seat.shareHeadline'),
    });
  } catch { return void toast(t('share.failed'), { failed: true }); }
  if (result === 'shared' || result === 'downloaded') {
    trackShareComplete('seating', 'web');
    toast(t(result === 'shared' ? 'feedback.shared' : 'feedback.imageDownloaded'));
  }
}

/** 백엔드 에러코드 → 사용자 메시지 키(러버블 코어 UX: 원인 구분). 그 외 join.failed. */
const JOIN_ERROR_KEY = {
  room_full: 'join.error.roomFull',
  room_not_found: 'join.error.notFound',
  room_expired: 'join.error.expired',
  invalid_birth: 'join.error.invalidBirth',
  /* ★0364 DR 덧 ⑩ — 두 사람 방 칸 오류 = 기존 합류 오류 키(새 글자 0). 클라가 보내는 cal 은 서버 꼴과 같은 글자(calOfMeta)다. */
  invalid_cal: 'join.error.invalidBirth',
  invalid_day: 'join.failed',
  network: 'join.error.network',
  rate_limited: 'error.rateLimited',
};

/** 에러 응답 → t() 메시지(코드별 분기, 미매핑은 일반 실패). */
function joinErrorMessage(res) {
  const code = res && typeof res.error === 'string' ? res.error : '';
  return t(JOIN_ERROR_KEY[code] || 'join.failed');
}

/**
 * 폴링이 resolve(throw 아님)한 "방이 사라짐" 종결 에러 코드. 이건 재시도해도 회복 불가
 * (일시적 네트워크 실패=throw→ConnectionBanner 재시도와 구분) → 폴링 정지·recall 정리·복구 안내.
 * getRoom(get 액션)은 만료/삭제 방을 lazy cleanup 후 room_not_found(또는 room_expired)로 resolve.
 */
const ROOM_GONE_ERRORS = new Set(['room_not_found', 'room_expired', 'notFound', 'expired']);

/** resolve 된 응답이 "방이 사라짐" 종결 에러 shape 인지(만료/삭제). @param {object} res */
function isRoomGone(res) {
  return isError(res) && ROOM_GONE_ERRORS.has(res.error);
}

/**
 * A3 재입장 dedup 후속(막다른 길 수정) — 폴링이 만료·삭제된 방을 감지하면 무한 대기 대신
 * "방을 찾을 수 없어요/만료됐어요" 상태로 전환하고 복구 경로(다시 합류 폼·홈)를 제공한다.
 * 호출 전에 forgetMember 로 stale recall 을 이미 정리 → 새로고침 시 정상 폼 폴백(recall null).
 * @param {HTMLElement} root
 * @param {string} roomId 사라진 방 id(다시 합류 폼 딥링크 ctx)
 * @param {string} errorCode getRoom 이 resolve 한 에러코드(room_not_found|room_expired 등)
 */
function renderRoomGone(root, roomId, errorCode) {
  const expired = errorCode === 'room_expired' || errorCode === 'expired';
  const wrap = el('section', 'stack--loose stack');
  const face = Mascot({ kind: 'moon', size: 96 }); // mock 12/25 screen 2
  face.classList.add('mascot--start');
  wrap.appendChild(face);
  wrap.appendChild(
    el('h1', 't-h1', t(expired ? 'join.error.expired' : 'join.error.notFound'))
  );
  // 왜 사라졌는지 맥락(정책 강점: 방은 6시간 뒤 자동 파기 · §D P0 A3 — policy-notices 등재 렌더 지점).
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('join.ttlGeneral')));
  // 다음 행동(0443 UX #2 · #21 · 총괄 판정 (a)): 방의 정체 + 새 링크 요청 — 고지와 별도 문단(TTL 문장은 위 고지가 담당).
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('join.gone.body')));

  // 1차 복구(0442 C-2): 코드로 들어가기 — 죽은 방에 다시 붙지 않는다. 판 상태 리셋 · 주소의 room 제거 · 코드 칸 폼.
  const retry = el('button', 'btn btn--primary btn--block tap', t('join.mode.code'));
  retry.type = 'button';
  retry.addEventListener('click', () => {
    resetPassState();   // _passMode 가 pass 로 남으면 roomId 없는 폼이 돌려 쓰기로 그려진다
    try {
      const u = new URL(location.href);
      u.searchParams.delete('room');
      u.hash = ''; // an old "#board" must not open the next room's board
      history.replaceState({ lumiCodeForm: true }, '', u); // same mark as markCodeForm(true)
    } catch { /* 주소 정리 실패는 폼 진입을 막지 않는다 */ }
    renderForm(root, null);
  });
  wrap.appendChild(retry);

  // 2차 복구: 앱 본체 홈(바이럴 종착점이 이탈로 끝나지 않게).
  const home = el('a', 'btn btn--ghost btn--block tap', t('common.goHome'));
  home.href = appUrlFor('#/');
  wrap.appendChild(home);

  root.replaceChildren(wrap);
  focusHeading(wrap);
}

/** Moves keyboard focus to the new screen's heading after the focused control was replaced. */
function focusHeading(scope) {
  const heading = scope.querySelector?.('h1, h2');
  if (!heading?.focus) return;
  heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

/** 표시명 첫 글자(아바타 이니셜 · 유니코드 안전 · 빈값 폴백). */
function memberInitial(name) {
  const s = String(name == null ? '' : name).trim();
  return s ? Array.from(s)[0] : '·';
}

/**
 * R3 step4: 폴링 로스터 → join-waiting 모듈 ctx.members shape 로 파생.
 *   name = 닉네임 또는 익명 폴백(party.anonymousMember) · isHost/isMe = id 대조(표시만).
 * @param {Array} members 폴링 room.members
 * @param {string|null} hostId 방장 memberId
 * @param {string|null} meId 이 게스트의 memberId(recallMember)
 * @returns {Array<{initial,name,isHost,isMe}>}
 */
function toWaitingMembers(members, hostId, meId) {
  return toPartyRosterMembers(members, hostId, meId);
}

/**
 * W7-1 ③ 합류 완료 디스패처 — 착지한 방 kind 로 UI 분기.
 *   pair(소프트잠금 방) → 2인 완성 전용 UI(파티 로스터/보드 미노출 · couple 어휘 · 프라이버시 폴백).
 *   party(모임 방) → 현행 파티 로스터·보드 UI(renderJoinedParty · 회귀 0).
 * getRoom 1회로 kind 판별. 판별 실패(네트워크·미상)면 안전하게 파티 UI 폴백(기존 동작 유지).
 * @param {HTMLElement} root
 * @param {string} roomId 합류한 방 id
 */
function renderJoined(root, roomId) {
  // 판별 중 짧은 대기 안내(막다른 길 방지). 판별 후 즉시 적절한 UI 로 교체.
  const wait = el('section', 'stack--loose stack');
  wait.appendChild(el('h1', 't-h1', t('join.joined')));
  wait.appendChild(el('p', 't-body-relaxed t-muted', t('common.loading')));
  root.replaceChildren(wait);
  globalThis.scrollTo?.(0, 0); // the form was scrolled to its button: the joined screen starts at its head

  getRoom(roomId)
    .then((room) => {
      if (isRoomGone(room)) {
        forgetMember(roomId);
        forgetActiveRoom();
        renderRoomGone(root, roomId, room.error);
        return;
      }
      renderJoinedRoom(root, roomId, room);
    })
    .catch(() => renderJoinedParty(root, roomId));
}

/** Picks the screen for the room just read. Unknown kind (error, old server) = group room. */
function renderJoinedRoom(root, roomId, room) {
  /* ★두 사람 방 v2 — 재입장(같은 탭 · 세션 memberId)도 같은 걸음으로(join 다시 0 · 서버 get 값으로 다시 계산). */
  if (room && !isError(room) && isV2Room(room)) {
    renderV2Guest(root, roomId, recallMember(roomId));
  } else if (room && !isError(room) && room.kind === 'pair') {
    renderJoinedPair(root, roomId, room);
  } else {
    renderJoinedParty(root, roomId, room);
  }
}

/**
 * W7-1 ③ pair(소프트잠금) 방 게스트 완성 UI — 2인 케미를 "완성했다" 확인.
 * 파티 로스터·보드·폴링 없음(2인 전용). 결과는 상대(호스트) 화면에서 열림(소프트잠금 모델).
 * ★ 프라이버시: 호스트 실명·태그·기존 데이터 미노출 — 표시명은 호스트 member.nickname(자기기입)
 *   또는 익명 폴백(people.anonymous)만. 소프트잠금 selfMode 는 nickname 을 서버로 보내지 않아
 *   대개 익명 폴백으로 귀결(당사자 노출 최소 · 원시 id/생일 미표시).
 * @param {HTMLElement} root
 * @param {string} roomId
 * @param {object} room getRoom 스냅샷(hostId·members·kind='pair')
 */
function renderJoinedPair(root, roomId, room) {
  void roomId; // pair 완성은 폴링/보드 없음 — roomId 미사용(계약 시그니처 유지)
  const members = Array.isArray(room.members) ? room.members : [];
  const host = members.find((m) => m && m.id === room.hostId);
  const hostName = host && host.nickname ? host.nickname : t('people.anonymous');

  // R3 step4: 승인 컴프(join-pair) 바인드 모듈에 위임 — 순수 대기(핸들러 0). 완성 전이는 host 소유.
  //   프라이버시: 표시명(hostName)만 유입 — 원시 id/생일 미유입(모듈 ctx 계약).
  const wrap = el('section', 'stack--loose stack');
  const moduleEl = el('div', 'screen-bleed'); // 컴프 풀블리드 소프트잠금 합류 → .app 거터 탈출
  wrap.appendChild(moduleEl);
  mountJoinPair(moduleEl, { partnerName: hostName });
  root.replaceChildren(wrap);
  focusHeading(wrap);
}

/**
 * 합류 완료 → 대기 안내 + 2~3초 폴링 로스터 + "보드 열기"(2인+). 게스트도 보드를 본다.
 * 서버 보드 없음 — 게스트/호스트가 같은 로스터로 각자 computeBoard(결정론 동일 결과·불변 #3).
 * closeFriends 는 호스트가 서버(room.php update)로 동기화 → 폴링 room.closeFriends 로 반영
 * (호스트 on 시 게스트에도 villain). 보드 열기 후 9:16 공유카드(재초대 QR·바이럴) 인라인 렌더.
 * @param {HTMLElement} root
 * @param {string} roomId 합류한 방 id(폴링·보드 ctx)
 */
function renderJoinedParty(root, roomId, initialRoom = null) {
  const wrap = el('section', 'stack--loose stack');

  // O5: 연결 불안정 배너(파티=네트워크 필수). 폴링 N회 실패 시 노출·재시도(poke)·복구 시 자동 재개.
  //   배너는 모듈 밖 sibling(모듈은 컴프 join-waiting = 로스터·보드열기·본체다리만 소유 · §5 미변경).
  const connBanner = ConnectionBanner({
    message: t('offline.partyUnstable'),
    retryLabel: t('offline.retry'),
    onRetry: () => {
      if (_guestPoll) _guestPoll.poke();
    },
  });
  wrap.appendChild(connBanner.el);

  // R3 step4: join-waiting 컴프 바인드 모듈 슬롯(합류 헤더 + 로스터 + 보드 열기 + 본체 다리).
  //   폴링 tick 마다 members ctx 로 재mount(renderPeople draw 위임 패턴). 로직은 host 소유.
  const moduleEl = el('div', 'screen-bleed'); // 컴프 풀블리드 합류 대기 → .app 거터 탈출
  wrap.appendChild(moduleEl);

  const boardSlot = el('div', 'stack');
  wrap.appendChild(boardSlot);

  // 게스트 9:16 공유카드 자리(보드 열기 후 채움 · 재초대 QR).
  const shareSlot = el('div', 'stack');
  wrap.appendChild(shareSlot);

  root.replaceChildren(wrap);

  let hasRoster = !!initialRoom && !isError(initialRoom) && Array.isArray(initialRoom.members);
  let latestRoom = hasRoster ? initialRoom : { id: roomId, members: [] };
  let boardOpen = false;
  let drawnBoardKey = null; // roster and friend mode of the board now in boardSlot
  let leftBoard = false; // after a deliberate Back the opened flag must not pull the guest back
  let openedAtBack = null; // did the first read after that Back already see an opening (null = not read yet)
  let boardLoading = false;
  let loadingNote = null; // the line shown while the first card download is running
  let packFailed = false; // only the retry or the open button asks for the card pack again
  const boardKey = () => `${latestRoom.members.map((m) => m.id).sort()}|${friendModeOn(latestRoom)}`;
  const meId = recallMember(roomId);

  // C1 게스트→앱 본체 다리(모듈 appBridge): "내 오늘 케미 보러 가기" → yeona 본체 착지(이탈 방지).
  const appBridge = () => { location.href = appUrlFor('#/couple'); }; // 1:1 match (Kenny 01/02 A8.7)

  let headingFocused = false; // once per join: later poll ticks must not move focus
  // 로스터 모듈 재mount(폴링 tick·보드 열기 후 공통). waiting=보드 미개봉 시 펄스 행 노출.
  const renderWaiting = () => {
    mountJoinWaiting(
      moduleEl,
      {
        members: toWaitingMembers(latestRoom.members, latestRoom.hostId, meId),
        count: (latestRoom.members || []).length,
        waiting: !boardOpen,
        loading: !hasRoster,
        canOpenBoard: hasRoster && latestRoom.members.length >= MIN_BOARD_MEMBERS,
      },
      { onOpenBoard: goToBoard, onAppBridge: appBridge, onBack: () => { backTo(appUrlFor('#/')); } } // history can hold only the forward #board entry, so never a bare history.back()
    );
    if (!headingFocused && typeof document !== 'undefined' && document.activeElement === document.body) {
      headingFocused = true;
      focusHeading(moduleEl);
    }
  };

  /* ★★2026-09-02(지시 0154 조건 1) — **게스트도 「간다」를 지킨다.**
   *   `join.html` 은 라우터가 없다(문서 하나) — 그래서 **해시로 화면을 가른다**:
   *   `#board` = 보드 · 없음 = 대기실. 주소가 바뀌므로 **뒤로 가기가 대기실로** 돌아오고,
   *   그 주소로 **새로고침해도** 보드가 뜬다(합류 상태는 세션 memberId 로 살아 있다).
   *   ⚠️★**자동 추종을 안 깬다**(조건 1ⓓ) — 폴링이 `openedAt` 을 보면 **같은 함수**를 부른다.
   *     즉 「호스트가 열면 게스트가 스스로 따라온다」는 그대로고, **경로만 해시를 지난다.** */
  const goToBoard = () => {
    if (latestRoom.members.length < MIN_BOARD_MEMBERS) return;
    if (location.hash === '#board') openBoard(); // 이미 그 주소면 해시 이벤트가 안 온다
    else {
      const state = globalThis.history?.state;
      location.hash = '#board';
      if (state?.lumiPassDone) history.replaceState(state, ''); // the board's new entry reloads to the room too
    }
  };

  /** 대기실로 되돌리기(뒤로 가기) — 보드를 지우지 않고 **숨긴다**(다시 앞으로 가면 그대로). */
  const showWaiting = () => {
    moduleEl.hidden = false;
    boardSlot.hidden = true;
    shareSlot.hidden = true;
    // People can still join: poll again so a reopened board includes them.
    boardOpen = false;
    leftBoard = true;
    openedAtBack = null;
    startGuestPoll();
    renderWaiting();
    focusHeading(moduleEl);
  };

  const onHashChange = () => {
    if (location.hash === '#board') openBoard();
    else if (boardOpen) showWaiting();
    else if (loadingNote) loadingNote.hidden = true; // Back before the board opened
  };
  // The browser may bring this page back from memory (Back): the poll stopped at pagehide must start again.
  const onPageShow = (e) => { if (e.persisted && !(boardOpen && latestRoom.openedAt) && moduleEl.isConnected) startGuestPoll(); };
  // The balloon on a phone each: it has its own poll, which goes on while a board is up.
  let balloon = null, gone = false;
  if (meId && flag('v2Play') === true && flag('v2PlayInvite') === true) {
    import('./play/guest.js').then(({ watchBalloon }) => {
      if (gone) return;
      balloon = watchBalloon({ slot: wrap, memberId: meId, room: () => latestRoom, reload: () => getRoom(roomId) });
    }).catch(() => {}); // the room works without it; a reload asks for the file again
  }

  const teardown = () => {
    gone = true;
    balloon?.stop();
    stopGuestPoll();
    if (typeof window === 'undefined') return;
    window.removeEventListener('hashchange', onHashChange);
    window.removeEventListener('pagehide', stopGuestPoll);
    window.removeEventListener('pageshow', onPageShow);
  };
  _guestTeardown?.();
  _guestTeardown = teardown;
  if (typeof window !== 'undefined') {
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('pagehide', stopGuestPoll);
    window.addEventListener('pageshow', onPageShow);
  }

  const soundJoin = friendJoinSound();
  function startGuestPoll() {
  stopGuestPoll();
  _guestPoll = startPolling(async () => {
    const room = await getRoom(roomId);
    // HTTP 오류도 첫 get 실패다. 가짜 0명으로 바꾸지 않고 기존 백오프·재시도 배너를 쓴다.
    if (!isRoomGone(room) && (!room || isError(room) || !Array.isArray(room.members))) {
      throw new Error('join: roster unavailable');
    }
    return room;
  }, {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      // 폴링 성공 = 네트워크 도달 → 불안정 배너 해제(자동 재개).
      connBanner.hide();
      // 방이 만료·삭제됨(resolve 된 종결 에러) → 무한 대기 막다른 길 방지:
      //   재입장 recall 정리 + 폴링 정지 + "방을 찾을 수 없어요/만료됐어요" 복구 화면.
      //   (일시적 네트워크 실패는 throw→onError→배너 재시도로 별도 처리 — 여기 도달 안 함.)
      if (boardOpen && isRoomGone(room)) { stopGuestPoll(); return; } // keep the board already on screen
      if (isRoomGone(room)) {
        forgetMember(roomId);
        forgetActiveRoom();   // ★방이 사라졌다 — 다음 리로드가 죽은 방으로 안 데려가게(잔여 0)
        teardown();
        renderRoomGone(root, roomId, room.error);
        return;
      }
      if (!room || isError(room) || !Array.isArray(room.members)) return;
      // The first read failed, so this two-person room was mounted as a group room: move to its own screen.
      if (room.kind === 'pair') {
        teardown();
        if (location.hash) history.replaceState(null, '', location.pathname + location.search);
        renderJoinedRoom(root, roomId, room);
        return;
      }
      // A board opened before the host's: keep reading until that opening, then draw it once with everyone.
      if (boardOpen) {
        if (!room.openedAt) return;
        stopGuestPoll();
        latestRoom = room;
        if (boardKey() !== drawnBoardKey) openBoard(true);
        return;
      }
      hasRoster = true;
      latestRoom = room;
      soundJoin(room.members);
      renderWaiting();
      // Back ignores only an opening that had already happened: one that arrives later is followed once.
      if (leftBoard) {
        if (openedAtBack === null) openedAtBack = !!room.openedAt;
        else if (!openedAtBack && room.openedAt) leftBoard = false;
      }
      /* ★★★0104 조건 1 — **게스트가 스스로 따라온다.**
       *   `0103` 실측: 호스트의 개시는 방 상태에 흔적을 **하나도** 안 남겼다(11 필드 전수) →
       *   게스트는 12초를 기다려도 안 따라왔고 **「케미 보드 열기」를 직접 눌러야** 했다.
       *   원격 방에는 「열었어!」라고 말해 줄 사람이 없다 ⇒ 감독 판정 = **결함**(`0102 §2`).
       *
       *   ⚠️★**앞뒤 호환이 이 두 줄의 전부다.**
       *   · 응답에 `openedAt` 이 **없으면**(옛 서버 · 마이그레이션 전) 아무 일도 안 일어난다 —
       *     지금과 **바이트 동일**하게 게스트가 직접 연다. **깨지지 않는다.**
       *   · **있으면** 다음 폴링 한 주기 안에 `openBoard()` 가 스스로 돈다.
       *   ★상수(12초)가 아니라 **폴링 주기**가 판정한다 — 기다림을 늘려서 초록을 만들지 않는다. */
      if (balloon?.inGame()) return; // the board waits until the game is left
      if (!boardOpen && !leftBoard && !packFailed && room.openedAt && latestRoom.members.length >= MIN_BOARD_MEMBERS) {
        goToBoard(); // ★0154: 같은 자동 추종 · 경로만 해시를 지난다(뒤로 가기가 살아 있게)
      }
      /* ★0154 조건 1ⓒ — **보드 주소로 바로 들어온 경우**(새로고침·공유 복귀).
       *   로스터를 한 번 받아야 계산할 수 있으므로 첫 폴링 결과에서 연다. */
      if (!boardOpen && !packFailed && location.hash === '#board' && latestRoom.members.length >= MIN_BOARD_MEMBERS) {
        openBoard();
      }
    },
    // 폴링 throw(오프라인/불안정망) N회 연속 → 안내 배너(폴러는 백오프하며 계속 재시도).
    onError: (_err, failCount) => {
      // 로스터가 아직 없으면 완료 디스패처의 첫 get 실패 1회도 포함한다.
      if (failCount + (hasRoster ? 0 : 1) >= OFFLINE_FAIL_THRESHOLD) connBanner.show();
    },
  });
  }
  startGuestPoll();

  function showPackMissing() {
    const note = el('p', 'form-note', t('v2steps.packMissing'));
    note.setAttribute('role', 'alert');
    const retry = el('button', 'btn btn--primary tap', t('common.retry'));
    retry.type = 'button';
    retry.addEventListener('click', () => { retry.disabled = true; goToBoard(); }); // puts #board back if Back removed it
    boardSlot.replaceChildren(note, retry);
    boardSlot.hidden = false;
    retry.focus();
  }

  /** The pressed button was in the now hidden waiting room: move keyboard focus to the board. No scrolling. */
  const focusBoard = () => {
    const active = document.activeElement;
    if (active === document.body || moduleEl.contains(active)) focusHeading(boardSlot);
  };

  async function openBoard(redraw = false) {
    if (latestRoom.members.length < MIN_BOARD_MEMBERS) return;
    const unchanged = boardKey() === drawnBoardKey;
    if (!redraw && (boardOpen || unchanged)) { // same people: show the drawn board again, keeping card progress
      if (!boardOpen) { boardOpen = true; if (latestRoom.openedAt) stopGuestPoll(); connBanner.hide(); renderWaiting(); }
      moduleEl.hidden = true;
      boardSlot.hidden = false;
      shareSlot.hidden = false;
      focusBoard();
      return;
    }
    if (boardLoading) { if (loadingNote) loadingNote.hidden = false; return; } // tapped again after Back: show the wait again
    // Load the cards before leaving the waiting room: a failed download must not become an empty, saved board.
    boardLoading = true;
    // With no board drawn yet the download can take seconds: say so instead of looking dead.
    loadingNote = el('p', 't-body t-muted', t('common.loading'));
    loadingNote.setAttribute('role', 'status');
    if (!drawnBoardKey) { boardSlot.appendChild(loadingNote); boardSlot.hidden = false; }
    let timer;
    const pack = await Promise.race([
      loadEnginePack(getLanguage()),
      new Promise((resolve) => { timer = setTimeout(resolve, BOARD_PACK_WAIT_MS, { chemistry: [] }); }),
    ]);
    clearTimeout(timer);
    boardLoading = false;
    loadingNote.remove();
    loadingNote = null;
    if (!boardSlot.isConnected || location.hash !== '#board') return;
    packFailed = pack.chemistry.length === 0;
    if (packFailed) { if (!redraw) showPackMissing(); return; }
    boardSlot.replaceChildren();
    boardOpen = true;
    if (latestRoom.openedAt) stopGuestPoll(); // the host has opened: the roster is settled
    connBanner.hide();
    renderWaiting(); // 펄스 행 제거(waiting=false) · 로스터 확정 반영.
    /* ★0154 조건 1ⓑ — **전환이다.** 대기실을 아래에 남겨 두지 않는다(주소가 그 자리를 기억한다). */
    moduleEl.hidden = true;
    boardSlot.hidden = false;
    shareSlot.hidden = false;
    if (drawnBoardKey === null) trackBoardGenerate(latestRoom.members.length);

    drawnBoardKey = boardKey();
    // closeFriends 는 호스트가 서버(room.php update)로 동기화한 방 플래그를 그대로 사용 →
    // 호스트 on 시 게스트에도 villain(매운맛) 표시. 기본 off·친한친구 한정(프라이버시).
    const board = computeBoard(latestRoom, pack, {
      closeFriends: friendModeOn(latestRoom),
      anonymousLabel: t('party.anonymousMember'),
    });

    // T4: 지난 모임 히스토리 스냅샷(게스트도 저장 — 닉네임·점수만, 생일·id 미저장, villain 미포함).
    const openedAtMs = Date.now();
    saveHistory(
      buildSnapshot(latestRoom, board, {
        date: todayStr(),
        closeFriends: friendModeOn(latestRoom),
        anonymousLabel: t('party.anonymousMember'),
        // R6c(플래그 boardReplay · 기본 꺼짐) — 꺼짐이면 이 키들이 **아예 없다**(스냅샷 바이트 동일). 켬 = 열린 시각 · 집계 근거(이름 · 생일 0).
        ...(flag('boardReplay') ? { replay: true, openedAt: openedAtMs } : {}),
      })
    );

    // 조사 해소(호스트 localizeBoard 와 동일 표시 처리). 엔진 memo 는 불변.
    const displayBoard = localizeBoard(board, getLanguage());

    // F3 페어 랭킹(모임 레시피) — 게스트도 동일 스냅샷. 표시명은 computeBoard 와 같은 규칙 파생.
    const rankNames = new Map(
      displayPeople(latestRoom, t('party.anonymousMember')).map((p) => [p.id, p.nickname])
    );

    boardSlot.replaceChildren(
      BoardView(
        displayBoard,
        {
          t,
          title: t('board.title'),
          shareAll: t('board.shareAll'),
          ...(flag('v2Category4') === true ? { resultPeople: displayPeople(latestRoom, t('party.anonymousMember')) } : {}),
          empty: t('board.empty'),
          // The approved group mock (12/22) has a back button on every screen. The '#' keeps the document when there is
          // no waiting entry to step back to (hashchange then shows the waiting room).
          onBack: () => { backTo(`${location.pathname}${location.search}#`); },
          locale: getLanguage(), // ★0172 — 호스트와 대칭(빈 자리 인원 판의 조사 해소)
          // R4-14a(플래그 boardQueue · 기본 꺼짐) — 호스트와 대칭. 꺼짐이면 이 키가 **아예 없다**(보드 화면 바이트 동일).
          ...(flag('boardQueue') ? { queue: true } : {}),
          // R6b(플래그 boardEvent · 기본 꺼짐) — 호스트와 대칭. 꺼짐이면 이 키가 **아예 없다**(보드 화면 · 요청 본문 바이트 동일).
          ...(flag('boardEvent') ? { event: { onSave: () => { saveHistory(buildSnapshot(latestRoom, board, { date: todayStr(), closeFriends: friendModeOn(latestRoom), anonymousLabel: t('party.anonymousMember'), ...(flag('boardReplay') ? { replay: true, openedAt: openedAtMs } : {}) })); return keepHistory(latestRoom.id); }, keepState: keepState(latestRoom.id) } } : {}),
          // V6-1 콤프 3d 무드 헤더(게스트 — 호스트와 대칭). 방 이름 부재 → board.title, 부제=인원.
          head: {
            situation: 'party',
            categoryLabel: t('result.catParty'),
            mascotLabel: t('result.catParty'),
            title: t('board.title'),
            subtitle: t('board.viewingCount', { count: latestRoom.members.length }),
            shareLabel: t('result.share'),
          },
          // V6-4c 콤프 3d "오늘의 케미 1위" 카드(게스트 — 호스트와 대칭). 표시명은 rankNames 파생.
          topChemi: {
            label: t('board.topChemi'),
            nameOf: (id) => rankNames.get(id) || t('party.anonymousMember'),
          },
          ranking: {
            title: t('board.ranking.title'),
            rankLabel: (n) => t('board.ranking.rank', { n }),
            empty: t('board.ranking.empty'),
            nameOf: (id) => rankNames.get(id) || t('party.anonymousMember'),
          },
          // FP1 좌석맵(게스트 — 호스트와 대칭). 표시명은 랭킹과 동일 rankNames 파생.
          seating: {
            title: t('seat.title'),
            hint: t('seat.hint'),
            // V6-4c 콤프 3d 동적 캡션(강조 이웃 페어 표시명 · 표시명만 · id/생일 유입 0).
            caption: (a, b) => t('seat.caption', { a, b }),
            ariaLabel: t('signal.seating.aria'), // W2-2 in-app 원형 좌석 맵 aria(계약 5)
            nameOf: (id) => rankNames.get(id) || t('party.anonymousMember'),
            // FP-V1 좌석맵 9:16 공유(게스트=web 표면). 표시명만 캡처(제3자 최소 · id/생일 유입 0).
            shareLabel: t('seat.share'),
            onShareSeating: (plan) =>
              shareGuestSeating(
                plan,
                (id) => rankNames.get(id) || t('party.anonymousMember'),
                latestRoom.id
              ),
          },
        },
        // 게스트 공유: 카드/전체 탭 → 9:16 공유카드 섹션으로 스크롤 + 계측(via=web).
        (b, card) => {
          trackCardShareTap(card ? card.kind : 'all', 'web');
          shareSlot.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      )
    );

    // CW-C W-B(모임 3d · guest) — host 와 동일 근거(combo)·동일 seedKey → 같은 방·같은 날이면
    //   호스트와 게스트가 **같은 문장**을 본다(표면이 갈리지 않는다). 앵커는 보드 미적용.
    // The two blocks are filled in when their file arrives; the share card and app button do not wait for it.
    const discoverySlot = el('div', 'stack');
    const boardDate = todayStr();
    const roomKey = latestRoom.id;
    boardSlot.append(discoverySlot);
    loadDiscoveryPack(getLanguage()).then((boardDiscovery) => {
      if (!discoverySlot.isConnected) return; // the board was drawn again or the screen was left
      const blocks = [
        whyFoldFor({
          pack: boardDiscovery,
          source: BOARD_REASON_SOURCE,
          seedKey: `board:${roomKey}:${boardDate}`,
          slots: { ELEMENT: t(`element.${dayElement(boardDate)}`) },
        }),
        tomorrowNoteFor({ pack: boardDiscovery, date: boardDate }),
      ].filter(Boolean);
      if (blocks.length) discoverySlot.replaceChildren(...blocks);
      else discoverySlot.remove();
    });

    // 게스트 9:16 공유카드(재초대 QR — 바이럴). join 문서는 라우터 없어 인라인 렌더.
    shareSlot.replaceChildren(guestShareSection(displayBoard, latestRoom.id));

    /* ★★2026-09-02(지시 0156 조건 5ⓓ) — **「내가 지금 할 수 있는 것」을 보드에 남긴다.**
     *
     *   ⚠️★**이건 `0154` 가 만든 결함의 수리이기도 하다** — 보드를 화면 전환으로 바꾸면서
     *   대기실 모듈을 숨겼는데, **앱 본체 다리(「내 오늘 케미 보러 가기」)가 그 모듈 안에 있었다.**
     *   ⇒ 게스트는 보드에 도착한 순간 **본체로 갈 길을 잃었다**(이탈 방지 장치가 사라졌다).
     *   ★**한 화면을 숨기면 그 안의 행동도 같이 숨는다** — 전환을 만들 때 따라오는 값이다.
     *
     *   ⇒ 같은 핸들러·같은 문구(`join.appBridge`)를 보드 아래 행동 자리에 둔다(**새 문구 0**).
     *   ★본문(카드·점수·문장)은 **그대로** 둔다 — 감독 판정: 「본문은 같게 · 역할 행동만 위로」. */
    const bridgeBtn = el('button', 'btn btn--ghost btn--block tap', t('join.appBridge'));
    bridgeBtn.type = 'button';
    bridgeBtn.addEventListener('click', appBridge);
    shareSlot.appendChild(bridgeBtn);
    focusBoard();
  }

  // 첫 get을 받았으면 그 스냅샷, 아직 못 받았으면 로딩(가짜 인원/행 0).
  renderWaiting();
}

/**
 * ★★**합류 방식 상태 — 메모리에만 산다**(2026-08-26 · 지시 `0096` 조건 3ⓑ).
 *
 * 정본 `5a-2` 가 「**이 기기에만 남고, 판이 끝나면 지워져요**」라고 말한다.
 * ⇒ **`localStorage`·`sessionStorage` 를 안 쓴다.** 탭을 닫으면 이 변수와 함께 사라진다.
 *   ⚠️ 합류 자체(생일)는 **방으로 간다** — 그건 케미 계산에 필요하고 `join.privacyNote` 가 말한다.
 *   여기서 「안 남는다」는 것은 **이 기기가 남의 값을 들고 있지 않는다**는 뜻이다.
 * ★그래서 순번도 **여기 있고**, 앞사람 생일·이름은 **어디에도 안 담는다**(폼이 지워지면 끝).
 * pass 모드 = 메모리만 · code 모드 본인 값 = 같은 탭 1회 넘김(0449).
 */
let _passMode = 'code';
let _passOrdinal = 2;   // 「(N번째 사람)」 — 호스트가 1번이므로 돌려 쓰기의 첫 손님은 2번째다
/**
 * ★**방이 매운맛인가** — 고지를 낼지 정하는 유일한 입력(2026-08-26 · 지시 `0098` 조건 3).
 *   ⚠️ **모듈 변수**다(저장소 0 · 판이 끝나면 같이 사라진다 · `resetPassState` 가 함께 지운다).
 *   ⚠️ 서버에 **보내는 것이 없다** — `getRoom` 한 번 **읽을** 뿐이다(조건 3ⓒ 「서버 0」의 뜻).
 */
let _roomSpicy = false;
let _roomCode = '';

/**
 * ★**딥링크 방을 부팅에서 이미 읽었나**(0124 조건 2).
 *   `renderForm` 은 매운맛 고지를 위해 `getRoom` 을 한 번 읽는다. 부팅 선확인이 **같은 응답**을
 *   이미 읽었으면 폼이 다시 읽지 않는다 — ⇒ **요청 수가 안 는다**(앞당길 뿐이다).
 *   ⚠️ 이 판의 상태가 아니라 **이 페이지 로드**의 상태다 → `resetPassState` 가 안 지운다
 *   (판을 리셋해도 방을 다시 읽을 이유는 없다).
 */
let _roomProbed = false;
let _roomAtCap = false; // no seat left; the form stays so that a member can get back in

/** The next pass-the-phone person is one past whoever the room already holds. */
function setPassOrdinal(room, fallback = _passOrdinal) {
  const members = Array.isArray(room?.members) && !isError(room) ? room.members.length : null;
  _passOrdinal = members === null ? fallback : Math.max(2, members + 1);
  if (members !== null) _roomAtCap = members >= (room.kind === 'pair' ? 2 : 12); // the server's two caps
}

/** 판이 끝나거나 폼을 떠날 때 — ★잔여 0. 테스트가 이 함수를 부른다. */
export function resetPassState() {
  _passMode = 'code';
  _passOrdinal = 2;
  _roomSpicy = false;   // ★고지 상태도 판과 함께 사라진다(잔여 0)
  _roomCode = '';
  _roomAtCap = false;
}

/** 지금 상태(읽기 전용) — 테스트가 「어디에 사는가」를 확인할 수 있게. */
export const passState = () => ({ mode: _passMode, ordinal: _passOrdinal });

/**
 * ★**합류 성공 뒤 무엇을 하나** — 순수 판정(모드 하나에만 의존).
 *
 * ★**분리한 이유**: 「돌려 쓰기에서는 `rememberMember` 를 **안 부른다**」가 이 배선의
 *   가장 조용한 계약이다. 세션 키는 「이 기기가 누구인가」인데 돌려 쓰기의 방금 그 사람은
 *   **이 기기의 정체가 아니다** — 덮어쓰면 재입장 dedup 이 **마지막 사람**을 이 기기로 착각한다.
 *   ⇒ 산문으로 두면 다음 사람이 한 줄 옮기다 깨뜨린다. **순수 함수로 꺼내 테스트가 들게 한다.**
 * @param {'code'|'pass'} mode
 * @returns {{remember:boolean, clearForm:boolean, advance:boolean, goJoined:boolean}}
 */
export function afterJoinPlan(mode) {
  const pass = mode === 'pass';
  return { remember: !pass, clearForm: pass, advance: pass, goJoined: !pass };
}

/* A busy or failing server gets one quiet second try before the fallback: without the room read, a
 * two-person room is shown the old form and the guest is never asked for the birth hour and calendar. */
const READ_RETRY_WAIT_MS = 1000;
const PASSING_ERRORS = ['rate_limited', 'db_error', 'internal_error', 'db_connect_failed', 'config_missing', 'config_invalid', 'network'];
async function readTwice(read) {
  try {
    const res = await read();
    if (!(isError(res) && PASSING_ERRORS.includes(res.error))) return res;
  } catch { /* cut connection: one more try */ }
  await new Promise((resolve) => setTimeout(resolve, READ_RETRY_WAIT_MS));
  return read();
}

/**
 * ★0364 §18-3 DR2b — 코드 합류 갈래 판정(roomId 없음 ∧ code 있음 · 기존 검증 셋 통과 뒤).
 *   resolve(code) → {roomId} → get(roomId) → isV2Room(kind==='pair' ∧ day 있음)이면 'v2'(호출부가 19b 로 바꿔 그린다 · 쓰기 0).
 *   ★이름 붙은 규칙 `codeJoin.fallbackHead`: 그 밖 전부(resolve 오류 · action 모름 · 네트워크 · get 실패 · 파티 · v1 pair)
 *   = HEAD 길 그대로 `joinRoom({roomId: undefined, code, birth, nickname})` — 몸 · 오류 화면 · 문구 HEAD 바이트.
 *   ★이름 붙은 규칙 `codeJoin.v2Branch`: v2 방이면 여기서 join 을 부르지 않는다(19b 가 pair:true 몸으로 부른다).
 * @param {{code:string, birth:string, nickname?:string}} v
 * @param {{resolveCode:Function, getRoom:Function, joinRoom:Function}} [api] 시험 주입(기본 = roomClient)
 * @returns {Promise<{route:'v2', roomId:string, room:object}|{route:'head', res:object}>}
 */
export async function codeJoinRoute({ code, birth, nickname }, api = { resolveCode, getRoom, joinRoom }) {
  try {
    const found = await readTwice(() => api.resolveCode(code));
    if (found && !isError(found) && typeof found.roomId === 'string' && found.roomId) {
      const room = await readTwice(() => api.getRoom(found.roomId));
      if (room && !isError(room) && isV2Room(room)) return { route: 'v2', roomId: found.roomId, room };
    }
  } catch (_e) {
    /* 망 · 파싱 실패 = 해석 못 함 → HEAD 길(아래) */
  }
  const res = await api.joinRoom({
    roomId: undefined,
    code,
    birth,
    nickname: nickname || undefined,
  }).catch(() => ({ error: 'network' }));
  return { route: 'head', res };
}

/** Marks this history entry as "the code form was asked for": reload or Back keeps the form instead of
 *  resuming the stored room. A successful join removes the mark. */
function markCodeForm(on) {
  try { history.replaceState(on ? { lumiCodeForm: true } : null, ''); } catch { /* the form still works */ }
}

/** Leaving the pass-the-phone form: a reload must come back to the room, not to the form.
 *  The history entry remembers that; no memberId is kept, as this device is none of the people it was passed to. */
function finishPass(root, roomId) {
  resetPassState();
  try { history.replaceState({ lumiPassDone: roomId }, ''); } catch { /* a reload shows the form */ }
  renderJoined(root, roomId);
}

/** 합류 폼: 딥링크(roomId) 있으면 코드 입력 생략, 없으면 코드 필드 노출. */
function renderForm(root, roomId) {
  // R3(V6-6 배선): 컴프충실 join-form 모듈(5a) — 태양 마스코트 히어로·코드(수동=input/딥링크=생략)·
  //   생일 오버레이·닉네임 카드·합류 CTA 를 모듈이 소유. ★ 무설치 합류 로직(검증·joinRoom·재입장 dedup)
  //   은 불변 — onJoin 으로 위임만.
  const wrap = el('section', 'stack');
  const host = el('div', 'screen-bleed'); // 컴프 풀블리드 합류 폼 → .app 거터 탈출(.stack flex 자식 stretch)
  wrap.appendChild(host);
  const pass = _passMode === 'pass';
  let finishing = false; // "done" was tapped with a person still typed in
  let sending = false; // values already on their way are not carried to the other mode
  let roomFull = _roomAtCap; // that person cannot be added, so "done" no longer sends them
  const form = mountJoinForm(
    host,
    // 딥링크(roomId)=코드 생략(roomId 로 join)·수동=코드 input.
    // ★`pass` 는 코드 필드 자체가 없다 — 세그먼트는 **딥링크로 방을 아는 때만** 뜬다
    //   (코드도 모르는데 「이 기기를 돌려 쓰기」를 고르면 넣을 방이 없다).
    { showCodeInput: !roomId, max: todayStr(), selfMinAge: guestMinAgeNow, // C199 — 손님 본인 칸 나이 문장
      code: roomId ? _roomCode : '', mode: _passMode, showModes: !!roomId, ordinal: _passOrdinal, spicy: _roomSpicy },
    {
      onMode: (m) => {
        if (m === _passMode) return;
        _passMode = m === 'pass' ? 'pass' : 'code';
        // What is typed and not yet sent survives the switch (memory only).
        const typed = (sending ? [] : ['nick', 'birth']).map((role) => [role, root.querySelector(`[data-role="${role}"]`)?.value]);
        renderForm(root, roomId);   // ★앞 단계를 안 늘린다 — 같은 화면을 다시 그린다
        for (const [role, value] of typed) {
          const input = value && root.querySelector(`[data-role="${role}"]`);
          if (input) { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); }
        }
        root.querySelector(`[data-mode="${_passMode}"]`)?.focus({ preventScroll: true }); // the redraw dropped it
      },
      // ★돌려 쓰기를 마쳤다 — 대기/보드로 넘어간다. 순번은 여기서 초기화한다(잔여 0).
      onPassDone: (typed) => {
        // A too-young birthday keeps the send button off and already shows why, so that person cannot be added either.
        const birth = form.read().birth;
        const young = !!birth && selfBirthVerdict(birth, guestMinAgeNow()) === 'tooYoung';
        if (!typed || young || (roomFull && roomId)) return void finishPass(root, roomId);
        finishing = true;
        host.querySelector('[data-act="join"]').click(); // the handler below takes the flag at once
        finishing = false; // a disabled button leaves it unused
      },
      onJoin: async ({ code, birth: b, nickname, valid }) => {
        const finish = finishing;
        if (!roomId && !code) return void form.showCodeError(t('join.needCode'));
        if (!b) return void form.showBirthError(t('birth.fillAll'));
        if (!valid) return void (form.birthInlineUp() || form.showError(guestBirthErrorText(b))); // C199
        form.busy(true);
        sending = true;
        /* ★(180) E1 — 나라 하한 문(코드 길 resolve · 링크 길 join 둘 다의 앞 · 요청 0). 기다리는 동안 단추는 잠겨 있다(두 번 탭 0). */
        const young = await guestAgeNote(b);
        if (young) { sending = false; form.busy(false); return void form.showError(young); }
        let res;
        if (!roomId) {
          /* ★DR2b 코드 길 — 두 사람 방이면 링크 길과 같은 19b 로(v1 폼 생일 · 이름 = 초깃값 · 저장 0). 그 밖 = HEAD 길. */
          const routed = await codeJoinRoute({ code, birth: b, nickname });
          if (routed.route === 'v2') {
            form.busy(false);
            sending = false;
            return void renderV2Join(root, routed.roomId, routed.room, { birth: b, nickname });
          }
          res = routed.res;
        } else {
          res = await joinRoom({
            roomId,
            code: undefined,
            birth: b,
            nickname: nickname || undefined,
          }).catch(() => ({ error: 'network' }));
        }
        // Handing the phone on stays locked until the next person's form is drawn (the room is read first).
        if (!(pass && !finish && !isError(res) && res?.roomId)) form.busy(false);
        sending = false;

        /* ★★**방이 사라진 것은 폼 안의 빨간 줄로 끝날 일이 아니다**(0103 조건 3ⓑ).
         *   실측: 만료된 딥링크로 들어오면 폼이 **정상으로 보이고**, 생일을 넣고 누른 뒤에야
         *   「방을 찾을 수 없어요」가 한 줄 뜬다 — 그런데 딥링크 폼에는 **코드 입력칸도 홈 링크도 없어서**
         *   거기서 갈 데가 없다(막다른 길). `renderRoomGone` 은 이미 있다(재입장 경로용) — **이어만 준다.**
         *   ⚠️`room_full` 은 여기 안 든다. 방은 **살아 있다** — 사라짐 화면으로 보내면 거짓말이다. */
        // Typed code: a wrong digit must not throw the form away ("room gone" is for links).
        if (!roomId && isRoomGone(res)) return void form.showCodeError(joinErrorMessage(res));
        if (isRoomGone(res)) return void renderRoomGone(root, roomId, res.error);
        if (isError(res) || !res || !res.roomId) {
          // 에러코드별 구분 메시지(room_full/room_not_found/room_expired/invalid_birth/network).
          /* ★★0104 조건 2 — **방은 살아 있는데 갈 데가 없었다.**
           *   `room_full` 은 「가득 찼어요」라고 말하고 **거기서 끝났다**(코드칸도 홈도 없다).
           *   딥링크로 들어온 사람에겐 **다른 방으로 갈 방법이 화면에 없다** = 막다른 길.
           *   ⇒ 폼은 그대로 두고(방이 사라진 게 아니므로) **홈으로 가는 길만** 낸다.
           *   문구는 이미 있는 `common.goHome` 를 쓴다 — 지어내지 않는다. */
          const full = isError(res) && res.error === 'room_full';
          roomFull = full;
          form.showError(
            isError(res) ? joinErrorMessage(res) : t('join.failed'),
            full ? { href: appUrlFor('#/'), label: t('common.goHome') } : null
          );
          return;
        }

        trackRoomJoin('web'); // ★ 저장/합류 신호(via: web 무설치)
        const plan = afterJoinPlan(pass ? 'pass' : 'code');
        if (plan.advance && finish) return void finishPass(root, res.roomId);
        if (plan.advance) {
          /* ★★**돌려 쓰기 — 다음 사람에게 넘긴다.**
           *   ⚠️ `rememberMember` 를 **안 부른다**: 그 세션 키는 「이 기기가 누구인가」이고,
           *   돌려 쓰기에서 방금 넣은 사람은 **이 기기의 정체가 아니다.** 덮어쓰면
           *   재입장 dedup 이 **마지막 사람**을 이 기기로 착각한다(A3 계약 위반).
           *   ★그리고 그것이 「넣은 값이 안 남는다」의 저장소 쪽 실행이기도 하다. */
          setPassOrdinal(await getRoom(res.roomId).catch(() => null), _passOrdinal + 1); // a repeated person adds nobody
          form.reset();                 // 화면에서 앞사람 값을 지운다
          renderForm(root, roomId);     // 순번 라벨 갱신(틀 값만 바뀐다)
          root.querySelector('[data-role="birth"]')?.focus({ preventScroll: true }); // the redraw dropped the focus reset() set
          return;
        }
        // A3 dedup(P1): memberId 를 세션에 보존 → 새로고침·재스캔 시 재join 금지(중복 로스터 방지).
        rememberMember(res.roomId, res.memberId);
        /* ★0108 조건 1 — **어느 방이었는지도 적는다.** `memberKey` 는 방을 알아야 쓸 수 있어서,
         *   코드로 들어온 게스트는 리로드 뒤 **방을 못 찾았다**(`0107` §D 실측).
         *   ⚠️돌려 쓰기(`plan.advance`)는 위에서 이미 `return` 해 여기 안 온다 — `rememberMember` 와 같은 게이트다. */
        rememberActiveRoom(res.roomId);
        markCodeForm(false);
        // 0449 §5-4: afterJoinPlan('code') 성공만. 이 v1 폼은 양력 전용(digitsToISO),
        // 음력·윤달을 받는 v2 폼은 이 길에 오지 않는다. 제출 저장 없이 같은 탭 폼 표시만.
        try {
          // 요청 대기 중 pass로 바뀌었으면 앞 폼의 본인 값을 넘기지 않는다.
          if (_passMode !== 'pass') {
            sessionStorage.setItem('lumi:joinSelfPrefill', JSON.stringify({ birth: b, nickname, cal: 'solar' }));
          }
        } catch { /* 저장소 차단 = 기존 빈 폼으로 진행 */ }
        renderJoined(root, res.roomId);
      },
    }
  );
  if (_roomAtCap) form.showError(t('join.error.roomFull'), { href: appUrlFor('#/'), label: t('common.goHome') });
  root.replaceChildren(wrap);

  /* ★매운맛 고지 — 방 상태를 **한 번 읽어** 참이면 다시 그린다(조건 3).
   *   ⚠️ 폼을 **먼저 띄우고** 나서 읽는다 — 앞 단계를 늘리지 않기 위해서다(빈 화면 대기 0).
   *   ⚠️ 이미 참이면 다시 안 그린다(무한 재렌더 가드). 실패하면 **조용히 그대로**다 — 고지를
   *   못 낸 것이 합류를 막을 이유는 없다(그 판단을 여기 적어 둔다). */
  if (roomId && !_roomSpicy && !_roomProbed) {
    getRoom(roomId).then((room) => {
      if (!room || isError(room) || !friendModeOn(room)) return;
      _roomSpicy = true;
      renderForm(root, roomId);
    }).catch(() => {});
  }
}

/** upgrade 에러코드 → 사용자 메시지 키(원인 구분). 그 외 complete.failed. */
const COMPLETE_ERROR_KEY = {
  forbidden: 'complete.forbidden',
  invalid_birth: 'birth.invalid',
  invalid_token: 'complete.forbidden',
  network: 'join.error.network',
  rate_limited: 'error.rateLimited',
};
function completeErrorMessage(res) {
  const code = res && typeof res.error === 'string' ? res.error : '';
  return t(COMPLETE_ERROR_KEY[code] || 'complete.failed');
}

/**
 * W4-3 완성 랜딩(초대받은 당사자·다른 기기). 소유자 실명·태그·기존 데이터 미노출(당사자 노출 최소).
 * 생일만 입력 → save.php upgrade(token 인증) → 성공 안내. 실패(403/400) graceful.
 * ★ payload(personId·token)만 소비 — ownerId 미포함(링크 유출 차단·HIGH 수정)·소유자 PII 미표시.
 * @param {HTMLElement} root
 * @param {{personId:string, token:string}} payload
 */
function renderComplete(root, payload) {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(el('h1', 't-h1', t('complete.title')));
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('complete.intro')));

  const birth = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    showNickname: false, // 당사자 닉네임 미수집(소유자가 표시명 보유 · 최소 수집)
    max: todayStr(), // 미래 생일 차단
    pickerLabels: buildBirthPickerLabels(),
  });
  wrap.appendChild(birth.el);

  const note = el('p', 'form-note');
  note.hidden = true;
  birth.el.addEventListener('input', () => { note.hidden = true; }); // 0362 F3 — 칸 입력 때 노트 숨김
  wrap.appendChild(note);

  const cta = el('button', 'btn btn--primary btn--block tap', t('complete.submit'));
  cta.type = 'button';
  wrap.appendChild(cta);

  cta.addEventListener('click', async () => {
    const { birth: b } = birth.read();
    if (!b) {
      note.hidden = false;
      note.textContent = t('birth.fillAll');
      return;
    }
    if (!birth.isValid()) {
      if (birth.validate() === 'error') { note.hidden = true; note.textContent = ''; return; } // 0362 F3 — 인라인이 선 갈래는 노트 0
      note.hidden = false;
      note.textContent = guestBirthErrorText(b); // C199 — 「나」 길: 사유별 · 하한 미달 = 기존 나이 문장
      return;
    }
    note.hidden = true;
    cta.disabled = true;
    /* ★(180) E3 — 완성 초대도 자기 생일을 자기 손으로 넣는 이용자다(0383 §3) — 나라 하한 문 · upgrade 요청 앞. */
    const young = await guestAgeNote(b);
    if (young) {
      cta.disabled = false;
      note.hidden = false;
      note.textContent = young;
      return;
    }

    const res = await upgradePersonBirth({
      personId: payload.personId,
      token: payload.token,
      birth: b,
    });
    cta.disabled = false;

    if (!res || res.error || !res.ok) {
      note.hidden = false;
      note.textContent = completeErrorMessage(res);
      cta.focus?.(); // disabling the button while sending dropped keyboard focus
      return;
    }
    renderCompleteDone(root);
  });

  root.replaceChildren(wrap);
}

/** 완성 성공 안내("완성됐어요"). 결과·소유자 PII 미노출(당사자 노출 금지). */
function renderCompleteDone(root) {
  const wrap = el('section', 'stack--loose stack');
  const title = el('h1', 't-h1', t('complete.successTitle'));
  title.setAttribute('tabindex', '-1');
  wrap.appendChild(title);
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('complete.successBody')));
  root.replaceChildren(wrap);
  title.focus?.(); // the form is gone: move keyboard and screen reader to the result
}

/**
 * ★**부팅 선확인의 판정만** — 순수 함수(DOM·네트워크 0 · 테스트가 든다).
 *
 * ★**꺼낸 이유**: 「없는 방이면 폼을 안 띄운다」는 이 회차가 고친 결함 그 자체인데, 그 판정이
 *   `async` 렌더 함수 안에 산문으로 있으면 **테스트가 못 든다**(브라우저를 띄워야 보인다).
 *   ⇒ 판정을 꺼내 **정의대로 다시 계산해 비교**할 수 있게 한다.
 *
 * 계약 — 세 갈래이고, 셋째가 이 함수의 핵심이다:
 *   ① 서버가 **사라졌다고 말했을 때만** `gone`(`room_not_found`·`room_expired`).
 *   ② 살아 있으면 `form` + 매운맛 여부.
 *   ③ ★**못 읽었으면**(`null`·네트워크 실패·다른 에러) `form` — 「못 읽음」은 「없음」이 아니다.
 *      ⚠️ 여기서 `gone` 을 내면 **네트워크가 흔들릴 때마다 멀쩡한 방을 죽었다고** 말한다.
 * @param {object|null} room `getRoom` 이 resolve 한 것(에러 shape 포함) 또는 읽기 실패 시 null
 * @returns {{screen:'gone'|'form', spicy:boolean}}
 */
export function probeVerdict(room) {
  if (isRoomGone(room)) return { screen: 'gone', spicy: false };
  return { screen: 'form', spicy: !!(room && !isError(room) && friendModeOn(room)) };
}

/**
 * ★**확인하는 동안 보이는 것**(0124 조건 2ⓔ) — 빈 화면 0.
 *   `web/app.js loadingSkeleton` 과 같은 뼈대(스피너 아님·레이아웃 시프트 방지)를 쓴다.
 *   ⚠️ **새 문구 0** — 문장은 이미 있는 `common.loading` 하나뿐이다.
 *   ⚠️ 회색 박스만 `aria-hidden`(순수 장식) 하고 **문장은 남긴다** — `#app` 이 `aria-live` 라
 *   전부 숨기면 스크린리더가 기다리는 동안 **아무 말도 못 듣는다**(그게 이 회차가 고치는 결함이다).
 * @param {HTMLElement} root
 */
function renderProbing(root) {
  const wrap = el('section', 'stack');
  const boxes = el('div', 'stack');
  boxes.setAttribute('aria-hidden', 'true');
  boxes.appendChild(el('div', 'skeleton skeleton--hero'));
  boxes.appendChild(el('div', 'skeleton skeleton--card'));
  wrap.appendChild(boxes);
  wrap.appendChild(el('p', 't-caption t-faint skeleton__caption', t('common.loading')));
  root.replaceChildren(wrap);
}

/**
 * ★★**없는 방은 폼을 띄우기 전에 말한다**(0124 조건 2 · `0103` 이 「누른 뒤」만 이었다).
 *
 *   실측(고치기 전): 없는/만료된 방 딥링크로 들어오면 폼이 **정상으로 뜨고**, 생일을 넣고
 *   누른 뒤에야 「방을 찾을 수 없어요」가 떴다. ⇒ **헛수고 + 필요 없는 생년월일 입력**.
 *
 *   ⚠️**요청을 늘리지 않는다** — `renderForm` 이 매운맛 고지 때문에 이미 `getRoom` 을 한 번
 *   읽고 있었다(와이어 실측: 딥링크 부팅 `get` 1건). 그 읽기를 **앞으로 당겨** 여기서 하고,
 *   `_roomProbed` 로 폼 쪽 읽기를 끈다 ⇒ 부팅 요청 수 **1 → 1**.
 *   ⚠️ 읽기가 **실패하면**(네트워크·파싱 throw) 폼으로 간다 — 못 읽은 것이 합류를 막을 이유는
 *   없다(`renderForm` 의 기존 판단과 같은 방향). 「사라짐」은 서버가 그렇게 **말했을 때만**이다.
 * @param {HTMLElement} root
 * @param {string} roomId 딥링크가 들고 온 방 id
 */
async function probeRoomThenRender(root, roomId) {
  renderProbing(root);
  const room = await readTwice(() => getRoom(roomId)).catch(() => null);
  _roomProbed = true;
  const plan = probeVerdict(room);
  if (plan.screen === 'gone') return void renderRoomGone(root, roomId, room.error);
  /* ★두 사람 방 v2 → 19b 폼(v1 폼 0 · 같은 get 한 번 · 요청 수 그대로). */
  if (isV2Room(room)) return void renderV2Join(root, roomId, room);
  if (plan.spicy) _roomSpicy = true;
  setPassOrdinal(room);
  _roomCode = room && !isError(room) && typeof room.code === 'string' ? room.code : '';
  renderForm(root, roomId);
}

/** 게스트가 앱으로 나가는 홈(무설치 문서 → 앱 본체). */
const v2Home = () => appUrlFor('#/');

/** 두 사람 방 화면 자리 — 컴프 풀블리드(.app 거터 탈출 · join 모듈들과 같은 꼴). */
function v2Slot(root) {
  const slot = el('div', 'screen-bleed');
  root.replaceChildren(slot);
  return slot;
}

/**
 * ★19c 게스트 착지 — 합류 응답 직후(또는 재입장) 서버 get 값 둘로 걸음을 세운다(덧 ⑦ · 게스트 폴링 0).
 *   뒤로(관계 고르기에서) = 앱 홈(무설치 문서에는 돌아갈 화면이 없다 · 막다른 길 0).
 */
function renderV2Guest(root, roomId, memberId) {
  stopGuestPoll();
  return mountGuestRoom(v2Slot(root), {
    roomId, memberId, homeHref: v2Home(),
    onLeave: () => { location.href = v2Home(); },
  });
}

/**
 * ★19b 게스트 합류 폼 — 나와 같은 피커(음력 · 윤달 몰라요 · D-h) · 합류 몸에 hour · cal(덧 ①) ·
 *   오류: 사라짐 = 19g ① · 가득 참 = 19g ② · 그 밖 = 폼 아래 한 줄(기존 합류 오류 키 · 덧 ⑩).
 * @param {HTMLElement} root
 * @param {string} roomId
 * @param {object} room 부팅 선확인 get 응답(v2 방)
 * @param {{birth?:string, nickname?:string}} [init] 코드 길(DR2b)이 v1 폼에서 가져온 초깃값 — 칸에 채울 뿐 저장 0
 */
function renderV2Join(root, roomId, room, init = null) {
  if (roomShapeOf(room) !== 'ok') return void v2Slot(root).appendChild(roomGoneView('cantOpen', v2Home()));
  const host = peopleOfRoom(room, room.hostId).me;
  const hostName = host && host.nickname ? String(host.nickname).trim() : t('v2steps.namePlaceholder');
  const form = guestJoinView({
    hostName: hostName || t('v2steps.namePlaceholder'),
    today: todayStr(),
    pickerLabels: buildBirthPickerLabels(),
    calendar: guestCalendar(),
    onJoin: async ({ birth, meta, hour, nickname }) => {
      form.busy(true);
      /* ★(180) E2 — 이 폼의 형식 거름은 미래뿐(하한 0) · 나라 하한 문은 여기 하나 · join 요청 앞. */
      const young = await guestAgeNote(birth);
      if (young) { form.busy(false); return void form.showNote(young); }
      const pair = pairBodyOf({ hour, meta });
      const res = await joinRoom({
        roomId, birth, nickname: nickname || undefined, pair: true, hour: pair.hour, cal: pair.cal,
      }).catch(() => ({ error: 'network' }));
      form.busy(false);
      const full = isError(res) && res.error === 'room_full';
      if (full || isRoomGone(res)) {
        const view = v2Slot(root).appendChild(roomGoneView(full ? 'full' : 'gone', v2Home()));
        const message = view.querySelector('.v2-room__gone-line');
        message?.setAttribute('tabindex', '-1'); // the pressed button is gone: focus the message
        return void message?.focus({ preventScroll: true });
      }
      if (isError(res) || !res || !res.roomId) return void form.showNote(joinErrorMessage(res));
      trackRoomJoin('web');
      rememberMember(res.roomId, res.memberId);
      rememberActiveRoom(res.roomId);
      markCodeForm(false);
      await renderV2Guest(root, res.roomId, res.memberId);
      // The form is gone, so keyboard focus moves to the new screen's heading instead of dropping to <body>.
      if (document.activeElement === document.body) {
        const heading = root.querySelector('.t-h2');   // not v2Slot(): that would replace the screen with an empty one
        if (heading) { heading.setAttribute('tabindex', '-1'); heading.style.outline = 'none'; heading.focus({ preventScroll: true }); }
      }
    },
  });
  v2Slot(root).appendChild(form.el);
  // Both seats taken: say so before anything is typed. The form stays so that a member can get back in.
  if (Array.isArray(room.members) && room.members.length >= 2) form.showNote(t('join.error.roomFull'));
  if (init) {
    /* 초깃값 — 칸에 쓰고 input 이벤트로 피커를 맞춘다(텍스트 칸이 SoT · 저장소 쓰기 0). 시는 19b 가 묻는다. */
    const bi = form.el.querySelector('#v2r-guest');
    const ni = form.el.querySelector('#v2r-guest-name');
    if (bi && init.birth) { bi.value = isoToDisplay(init.birth); bi.dispatchEvent(new Event('input', { bubbles: true })); }
    if (ni && init.nickname) ni.value = String(init.nickname);
  }
}

export async function boot() {
  /* ★0437 FX-JOIN — 호스트(app.js boot)와 **대칭**: 나라는 initI18n 의 동기 앞부분에서 정해지므로 플래그 읽기를 나란히 띄우고
   *   둘 다 기다린 뒤 그린다. 전엔 손님 기기의 flag() 가 전부 코드 기본값이었다(보드 넷 · v2Share · discoveryWhyEnabled …).
   *   config 는 연령 하한(primeGuestMinAge)과 한 약속을 나눠 쓴다(요청 1 회) · 실패/3 초 초과 = 기본값 폴백(flags.js). */
  const i18nReady = initI18n();
  const flagsReady = loadFlags(getCountry());
  await Promise.all([i18nReady, flagsReady]);
  if (!isI18nReady()) { if (window.__boot) window.__boot.fail(); return; }
  installTapSound(); // v2Sound
  primeGuestMinAge(); // (180) 나라가 정해진 직후 하한을 미리 읽는다(제출 때 기다림 0 · 실패 = 폴백 · throw 0)
  document.documentElement.lang = getLanguage();
  trackSessionStart({ language: getLanguage(), via: 'web_join' });
  const root = document.getElementById('app');
  if (!root) return;
  // W4-3: 완성 초대 딥링크가 있으면 완성 랜딩(당사자 생일 입력) — room 합류보다 우선.
  if (window.__boot && !window.__boot.ready()) return;
  const complete = parseCompletePayload();
  if (complete) {
    renderComplete(root, complete);
    return;
  }
  // A3 재입장 dedup(P1): 딥링크(?room=) 재진입 + 이미 이 방에 합류한 기록이 있으면
  //   join 을 다시 호출하지 않고(중복 member INSERT 방지) 로스터 폴링으로 직행.
  const roomId = parseRoomId();
  if (roomId && (recallMember(roomId) || globalThis.history?.state?.lumiPassDone === roomId)) {
    renderJoined(root, roomId);
    return;
  }
  /* ★★0108 조건 1 — **코드로 들어온 게스트도 돌아온다.**
   *   딥링크는 URL 이 방을 들고 있어 위에서 걸린다. 코드로 들어오면 URL 에 방이 없어서
   *   **어느 방이었는지조차 몰랐다** — 그래서 리로드가 빈 합류 폼이었다(`0107` §D).
   *   ⇒ 세션에 적어 둔 방을 꺼낸다. **두 조건을 다 본다** —
   *     ① 만료 안 된 방 핸들이 있고 ② 그 방의 `memberId` 도 있어야 한다.
   *     ②가 없으면 **다시 합류시켜야** 하고(그건 폼이다), 그때 딥링크 ctx 로 넘겨 준다. */
  /* Only on reload or Back/Forward. A normal link ("enter with code") asks for another room, so it gets the
   * form; the stored room stays until a new join replaces it. No type from the browser = resume. */
  if (!roomId && !globalThis.history?.state?.lumiCodeForm && performance.getEntriesByType?.('navigation')[0]?.type !== 'navigate') {
    const last = recallActiveRoom();
    if (last && recallMember(last)) {
      renderJoined(root, last);
      return;
    }
  }
  // ★딥링크는 **방을 먼저 확인한다**(조건 2ⓐ) — 없는 방에 생일을 넣게 두지 않는다.
  //   방을 모르고 들어온 사람(코드 입력)은 확인할 대상이 없으므로 그대로 폼이다(요청 0 유지).
  if (roomId) return void (await probeRoomThenRender(root, roomId));
  markCodeForm(true);
  renderForm(root, roomId);
}

if (typeof document !== 'undefined' && document.getElementById('app')) {
  boot().catch(() => { if (window.__boot) window.__boot.fail(); });
}
