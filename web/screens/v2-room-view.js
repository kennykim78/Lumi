// 두 사람 방(v2) — 화면 · 판정 0364 §3 DR · 판 RC26-P r1 수락본(etag 1792411049853332 · 19a~19h)
//
// ★장 = 09장 §2-f(이동 넷: 반쪽 · 합류 · 해금 · 다시 열기) · 10장 §3 §5. 걸음 화면은 다시 그리지 않는다 —
//   해금 뒤에는 궁합 면(renderV2CoupleSteps)을 상대 주입 길(0364 DD)로 그대로 부르고 room 옵션만 더한다.
// ★공유층 입력 = 두 사람 다 서버 get 값(덧 7) · 사람 = id 로만(덧 6 · v2-room.js).
// ★글자 = i18n 15 키(v2room.*) + 재사용(party.codeLabel · party.shareLink · party.ttlNotice · join.error.roomFull ·
//   common.goHome · v2steps.myToday · v2steps.namePlaceholder · v2steps.faceQuestion · 생일 폼 글자). ⛔새 글자 0 · 리터럴 0.
// ⛔방 화면에 v2steps.storageNote 0(그 자리 = party.ttlNotice · 09장 §2-f) · 점수 · 잠금 · 블러 · 소환 유형 0.
// ⛔서버로 보내는 몸 = roomClient 의 createBody · joinBody 뿐(R4) · 리포트 · 공유 엔드포인트 0(R6).
//
// ⚠️이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.

import { t, getLanguage, getCountry, LOCALE_TAG } from '../i18nClient.js';
import { loadV2Pack } from '../v2Pack.js';
import { judgeToday } from '../../engine/judge.js';
import { getRoom, isError, pickRoom } from '../roomClient.js';
import { startPolling } from '../poller.js';
import { flag } from '../flags.js';
import { createRevealGate, OFFLINE_FAIL_THRESHOLD as REVEAL_OFFLINE_THRESHOLD } from './v2-room-reveal.js';
import { toast } from '../ui/feedback/toast.js';
import { fieldError, revealFieldError } from '../ui/feedback/fieldError.js';
import { ConnectionBanner } from '../ui/ConnectionBanner.js';
import { Mascot } from '../ui/mascot.js';
import { renderTo as renderQrTo } from '../qr.js';
import { joinUrlFor } from '../urls.js';
import { BirthPicker } from '../ui/BirthPicker.js';
import { digitsToISO, formatBirthDigits, birthReason, birthErrorKey } from '../ui/birthField.js';
import { lunarTableFor, readBirthEntry, lunarMonthView, LUNAR_YEARS } from '../lunarCalendar.js';
import { line, backButton, ensureV2Styles, NAME_MAX } from './v2-skeleton-bits.js';
import { curiousSignal0 } from './v2-curious-steps.js';
import { renderV2CoupleSteps, roomChipEl, hourCell, PACK } from './v2-couple-steps.js';
import {
  roomShapeOf, roomInputs, dayDiffers, forgetRoomPointer, roomHashOf, ROOM_SENDS_HOUR,
} from './v2-room.js';
/* ★방 「상대의 오늘 보기 ›」 왕복의 메모리 손 — 방에 돌아오면 놓는다(0364 §16 DR2 ② · 상대 정보가 메모리에 남아 다른 면으로 새지 않게). */
import { dropCoupleScene, takeHeldFace } from '../v2CoupleHold.js';
import { playSound } from '../sound.js';

/** 폴링 간격(호스트 · v1 소프트잠금과 같다) · 연결 배너 문턱(O5 와 같다). */
const POLL_INTERVAL_MS = 2500;
const OFFLINE_FAIL_THRESHOLD = 3;
const ROOM_GONE = new Set(['room_not_found', 'room_expired']);

/** 기기 오늘 YYYY-MM-DD(로컬 자정 · 호스트 todayStr 과 같은 규약). */
export function deviceToday(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 방의 날 → 「10월 19일」 꼴(Intl · 언어 표 · 하드코딩 0). 못 만들면 ''. */
export function monthDayOf(iso) {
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

/** 방 옷 — 궁합 면 옷 위에 방 옷 한 장(한 번만 붙는다). */
export function ensureRoomStyles(doc = document) {
  const ok = ensureV2Styles(doc, 'couple');
  if (!ok) return false;
  const name = 'v2-room.css';
  if (doc.querySelector(`link[data-v2-style="${name}"]`)) return true;
  const link = doc.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL(`../../public/assets/${name}`, import.meta.url).href;
  link.setAttribute('data-v2-style', name);
  doc.head.appendChild(link);
  return true;
}

/** 방 화면 뿌리 — 궁합 면 바탕 · 주어 격자 pair(두 사람의 방). */
function roomRoot(extra) {
  const root = document.createElement('section');
  root.className = `v2-steps v2-steps--couple v2-room${extra ? ` ${extra}` : ''}`;
  root.setAttribute('data-subject', 'pair');
  ensureRoomStyles(document);
  return root;
}

/**
 * ★19g — 사라진 방(gone) · 가득 찬 방(full) · 열 수 없는 방(cantOpen). 문장 + 「홈으로」 하나(r1 · 다시 시도 0 —
 *   410 은 다시 해도 410 · 망 실패는 ConnectionBanner 몫). 뒤로 · 탭바 없음(판 19g).
 *   onRetry(방 만들기 실패만 준다) = 「다시 시도」가 채운 손잡이 · 「홈으로」는 아래 옅은 손잡이.
 *   ⚠️createFailed = 방을 못 만들었다(판 밖 상태 · 19g 틀을 빌린다 · 글자 = 기존 party.createFailed · 「열 수 없어요」로 거짓말하지 않는다).
 * @param {'gone'|'full'|'cantOpen'|'createFailed'} kind
 * @param {string} homeHref 앱 홈(호스트 '#/' · 게스트 = 앱 문서 홈)
 */
export function roomGoneView(kind, homeHref, onRetry) {
  const KEY = { full: 'join.error.roomFull', cantOpen: 'v2room.cantOpen', createFailed: 'party.createFailed', gone: 'v2room.gone' };
  const key = KEY[kind] || KEY.gone;
  const root = roomRoot('v2-room--gone');
  root.setAttribute('data-room-state', kind);
  // Only these two have the moon (mock 12/25 screens 3 and 4); "gone" and "can't open" were not drawn.
  if (kind === 'full' || kind === 'createFailed') {
    const face = Mascot({ kind: 'moon', size: 96 });
    face.classList.add('mascot--center');
    root.appendChild(face);
  }
  root.appendChild(line('v2-room__gone-line', t(key)));
  if (onRetry) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'v2-room__cta';
    retry.setAttribute('data-act', 'retry');
    retry.textContent = t('common.retry');
    retry.addEventListener('click', () => { retry.disabled = true; onRetry(); });
    root.appendChild(retry);
  }
  const home = document.createElement('a');
  home.className = onRetry ? 'btn btn--ghost btn--block tap' : 'v2-room__cta';
  home.setAttribute('href', homeHref);
  home.textContent = t('common.goHome');
  root.appendChild(home);
  return root;
}

/** 한 사람의 오늘 {signal0} — 궁합 걸음 ① 두 틀과 같은 함수(같은 슬롯 · 그 사람 트레이스). */
function signal0Of(pack, person, when) {
  const input = { ...person, when };
  delete input.cal;                                       // 도장 칸 — 판단 입력이 아니다(v2-today-steps judgeInput 꼴)
  return curiousSignal0(pack, judgeToday(input, {})).text;
}

/**
 * ★19a 호스트 반쪽 — 「나의 오늘」 한 틀(위) → 「상대가 들어오면…」 한 줄 → 질문 → 초대 카드(링크 공유 테두리 꼴 · QR · 참여 코드) →
 *   기다림 줄 → 6 시간 안내. 머리 = 뒤로 · 「궁합」(방 칩 0 — 상대 이름이 생기기 전 · 규칙 ②).
 * @param {{me:object, day:string, today:string, code:string, roomId:string, onBack:()=>void}} p
 */
export function hostHalfView({ me, day, today, code, roomId, onBack }) {
  const root = roomRoot('v2-room--half');
  root.setAttribute('data-room-state', 'half');
  const head = document.createElement('div');
  head.className = 'v2-steps__head';
  const back = backButton();
  back.addEventListener('click', () => onBack());
  head.appendChild(back);
  head.appendChild(line('t-h2 v2-steps__title', t('v2steps.coupleTitle')));
  root.appendChild(head);

  const card = document.createElement('div');
  card.className = 'v2-room__today';
  card.setAttribute('data-role', 'todayOne');
  /* G4 — 방의 날이 기기 오늘과 다르면 「나의 오늘」이 아니라 「그날의 나」(거짓 라벨 0). */
  card.appendChild(line('v2-couple__today-label', dayDiffers(day, today) ? t('v2room.dayFrameMe') : t('v2steps.myToday')));
  const sig = line('v2-room__today-signal', '');
  card.appendChild(sig);
  root.appendChild(card);
  /* A failed read keeps the room as it is and offers a retry inside this card (failed packs are not cached). */
  const offerRetry = () => {
    sig.textContent = t('v2steps.packMissing');
    sig.setAttribute('role', 'alert');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn--ghost tap';
    retry.setAttribute('data-act', 'v2-pack-retry');
    retry.textContent = t('common.retry');
    retry.addEventListener('click', () => {
      retry.remove();
      sig.removeAttribute('role');
      sig.tabIndex = -1;                                  // the button is gone, so focus stays on its line
      sig.focus({ preventScroll: true });
      loadSignal();
    });
    card.appendChild(retry);
  };
  const loadSignal = () => loadV2Pack(PACK).then((pack) => {
    if (!pack) { offerRetry(); return; }
    sig.textContent = signal0Of(pack, me, day);
  }).catch(offerRetry);
  loadSignal();

  root.appendChild(line('v2-room__locked', t('v2room.locked')));
  root.appendChild(line('v2-room__q', t('v2room.inviteQ')));

  const invite = document.createElement('div');
  invite.className = 'v2-room__invite';
  const share = document.createElement('button');
  share.type = 'button';
  share.className = 'v2-room__share';
  share.setAttribute('data-role', 'firstHandle');
  share.textContent = t('party.shareLink');
  share.addEventListener('click', () => { shareInvite(joinUrlFor(roomId)); });
  invite.appendChild(share);
  const qrRow = document.createElement('div');
  qrRow.className = 'v2-room__qr-row';
  const qr = document.createElement('div');
  qr.className = 'v2-room__qr';
  qr.setAttribute('role', 'img');
  qr.setAttribute('aria-label', t('party.codeLabel'));
  try { renderQrTo(qr, joinUrlFor(roomId)); } catch { /* QR 없어도 코드 · 링크가 남는다 */ }
  qrRow.appendChild(qr);
  const codeBox = document.createElement('div');
  codeBox.className = 'v2-room__code';
  codeBox.appendChild(line('v2-room__code-label', t('party.codeLabel')));
  const codeValue = line('v2-room__code-value', String(code || ''));
  codeValue.setAttribute('data-role', 'code');
  codeBox.appendChild(codeValue);
  qrRow.appendChild(codeBox);
  invite.appendChild(qrRow);
  root.appendChild(invite);

  const waiting = document.createElement('p');
  waiting.className = 'v2-room__waiting';
  const dots = document.createElement('span');
  dots.className = 'v2-room__dots';
  dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 3; i += 1) dots.appendChild(document.createElement('span'));
  waiting.appendChild(dots);
  waiting.appendChild(document.createTextNode(t('v2room.waiting')));
  root.appendChild(waiting);
  root.appendChild(line('v2-room__ttl', t('party.ttlNotice')));
  return root;
}

/** 초대 링크 공유 — 기기 공유 → 복사하고 알린다(서버 0) · 공유 창을 닫으면 아무것도 안 한다.
 *  ⚠️공유 글 0 — 있는 글(party.shareText)은 「케미 보드」 글이라 두 사람 방에 거짓이 된다 · 새 글자 0 ⇒ 링크만 넘긴다. */
export async function shareInvite(url, say = toast) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ url });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;                 // 사람이 닫았다 — 복사하지 않는다
  }
  try {
    await navigator.clipboard.writeText(url);                 // no clipboard throws too
    say(t('signal.action.copied'));
  } catch { say(t('signal.invite.copyFailed'), { failed: true }); }             // code and QR stay on screen
}

/**
 * ★방 안 걸음(19c · 19d · 19e · 19h) — 궁합 면 그대로 + room 옵션. ⛔공유층 입력 = 서버 get 값 둘(덧 7).
 *   curiousBack = 「상대의 오늘 보기 ›」의 돌아올 방 주소 — 호스트(앱)만 준다 · 게스트 문서는 null(링크 0 · 0364 §16 DR2 ②).
 * @param {{room:object, meId:string, today:string, onLeave:()=>void, onPicker?:(q:HTMLElement)=>void, curiousBack?:string|null,
 *   onGone?:()=>void, onNet?:(failCount:number)=>void}} p
 *   ★12-M — onGone · onNet 은 카드 같이 열기(플래그 v2PairReveal 켜짐)의 대기 폴러가 부른다. 꺼짐이면 아무도 안 부른다.
 * @returns {HTMLElement|null} 못 읽으면 null(호출부 = 19g ③) · 공개 문이 섰으면 view.revealGate(호출부가 이탈 때 dispose)
 */
export function roomStepsView({ room, meId, today, onLeave, onPicker, curiousBack = null, resumeFace = null, onGone, onNet }) {
  const inputs = roomInputs(room, meId);
  if (!inputs || !inputs.them) return null;
  /* ★12-M(판 RC34-X) — 플래그 켜짐 ∧ 두 사람 방(roomStepsView 는 v2 pair 방만 부른다)일 때만 공개 문이 선다.
     꺼짐 = gate null → 아래 room 옵션에 reveal 도 onLeave 포장도 0(요청 본문 · 화면 바이트 동일). 파티 방은 이 함수에 안 온다. */
  let view = null;
  let pickFail = null;               // made only when every resend failed: the other person is still waiting
  const onPickLost = (lost) => {
    if (!pickFail) {
      if (!lost) return;
      pickFail = ConnectionBanner({ message: t('error.generic'), retryLabel: t('offline.retry'), onRetry: () => gate.resendPick() });
      pickFail.el.classList.add('mascot-beside'); // mock 12/25 screen 5: this banner only, not the connection ones
      pickFail.el.appendChild(Mascot({ kind: 'moon', size: 40 }));
      view.before(pickFail.el);
    }
    if (lost) pickFail.show(); else pickFail.hide();
  };
  const gate = flag('v2PairReveal') === true && room.kind === 'pair'
    ? createRevealGate({ roomId: room.id, meId, room, enabled: true, pick: pickRoom, fetchRoom: getRoom, poll: startPolling, onGone, onNet, onPickLost })
    : null;
  const themName = (inputs.themMember.nickname && String(inputs.themMember.nickname).trim()) || t('v2steps.namePlaceholder');
  const differs = dayDiffers(room.day, today);
  view = renderV2CoupleSteps(inputs.me, room.day, {
    partner: { ...inputs.them, name: themName },
    room: {
      chipName: themName,
      frame: differs ? { me: t('v2room.dayFrameMe'), them: t('v2room.dayFrameThem', { name: themName }) } : null,
      dayChip: differs ? t('v2room.dayChip', { date: monthDayOf(room.day) }) : null,
      ttl: t('party.ttlNotice'),
      onLeave: gate ? () => { gate.dispose(); onLeave(); } : onLeave,
      onPicker,
      curiousBack,
      resumeFace,
      ...(gate ? { reveal: gate } : {}),
    },
  });
  ensureRoomStyles(document);
  view.setAttribute('data-room-state', 'steps');
  if (gate) view.revealGate = gate;
  return view;
}

/**
 * ★호스트 방을 띄운다(#/v2/room?id=) — 폴링(2.5 s · 백오프 · 배너) · 반쪽(19a) → 해금(19d · 조작 0) → 걸음.
 *   해금 순서 = v1 restoreAfterAutoSwap 행동: 위치(맨 위) → 포커스(질문 줄) → 토스트 한 줄(v2room.unlocked).
 * @param {HTMLElement} slot 화면이 들어갈 자리
 * @param {{roomId:string, onLeave:()=>void, homeHref:string, today?:()=>string}} p
 * @returns {{stop:()=>void}}
 */
export function mountPairHostRoom(slot, { roomId, onLeave, homeHref, today = () => deviceToday() }) {
  /* ★상대 보기에서 방으로 돌아왔다 — 잡아 둔 상대(서버 값 · 메모리)를 놓는다(방은 서버 값으로 다시 선다 · 0364 §16 DR2 ②). */
  const resumeFace = takeHeldFace(roomHashOf(roomId));    // ★0366 RB — 떠날 때 서 있던 면(같은 방일 때만 · 메모리) · 놓기 전에 읽는다
  dropCoupleScene();
  let shown = null;                  // 'half' | 'steps' | 'end'
  let handle = null;
  let revealGate = null;             // ★12-M — 카드 같이 열기 공개 문(플래그 꺼짐 = 늘 null)
  const banner = ConnectionBanner({
    message: t('offline.partyUnstable'),
    retryLabel: t('offline.retry'),
    onRetry: () => { if (handle) handle.poke(); if (revealGate) revealGate.poke(); },
  });
  const frame = document.createElement('div');
  frame.className = 'v2-room__frame';
  const loading = loadingLine(); // the first answer replaces it
  frame.appendChild(loading);
  slot.replaceChildren(banner.el, frame);

  const end = (kind) => {
    shown = 'end';
    if (handle) handle.stop();
    if (revealGate) { revealGate.dispose(); revealGate = null; }
    banner.hide();
    if (kind === 'gone') forgetRoomPointer(roomId);
    slot.replaceChildren(roomGoneView(kind, homeHref));   // ★배너째 걷는다 — 19g 는 문장 + 손잡이 하나(「다시 시도」 0 · r1)
  };

  /* Nothing on screen yet and the read failed: retry (banner) plus a way home. A later good read replaces it. */
  const offerHome = () => {
    if (shown !== null || (frame.firstChild && frame.firstChild !== loading)) return;
    frame.replaceChildren(homeLink(homeHref));
  };
  let errorAnswers = 0;              // server error answers in a row (the poller only counts thrown reads)

  const onRoom = (room) => {
    if (shown === 'end') return;
    if (isError(room)) {
      if (ROOM_GONE.has(room.error)) { end('gone'); return; }
      errorAnswers += 1;                                  // 그 밖 오류 = 다음 폴링(일시)
      if (shown === null || errorAnswers >= OFFLINE_FAIL_THRESHOLD) { banner.show(); offerHome(); }
      return;
    }
    errorAnswers = 0;
    if (roomShapeOf(room) !== 'ok') { end('cantOpen'); return; }
    const inputs = roomInputs(room, room.hostId);
    if (!inputs) { end('cantOpen'); return; }
    const members = Array.isArray(room.members) ? room.members : [];
    if (members.length < 2) {
      if (shown !== 'half') {
        shown = 'half';
        frame.replaceChildren(hostHalfView({ me: inputs.me, day: room.day, today: today(), code: room.code, roomId, onBack: onLeave }));
      }
      return;
    }
    const wasHalf = shown === 'half';
    if (wasHalf) playSound('friend');
    if (handle) handle.stop();                            // 두 사람이 섰다 — 더 읽을 것이 없다(누수 0)
    banner.hide();
    const view = roomStepsView({
      room, meId: room.hostId, today: today(), onLeave, curiousBack: roomHashOf(roomId), resumeFace,
      onGone: () => end('gone'),
      onNet: (n) => { if (n >= REVEAL_OFFLINE_THRESHOLD) banner.show(); else banner.hide(); },
      onPicker: wasHalf ? (q) => {
        const se = document.scrollingElement || document.documentElement;
        se.scrollTop = 0;                                 // ① 위치(맨 위)
        if (typeof q.focus === 'function') q.focus({ preventScroll: true });   // ② 포커스(질문 줄)
        toast(t('v2room.unlocked'));                      // ③ 토스트 한 줄
      } : undefined,
    });
    if (!view) { end('cantOpen'); return; }
    shown = 'steps';
    if (revealGate) revealGate.dispose();
    revealGate = view.revealGate || null;
    frame.replaceChildren(view);
  };

  handle = startPolling(() => getRoom(roomId), {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      if (!isError(room)) banner.hide();
      onRoom(room);
    },
    onError: (_e, failCount) => { if (failCount >= OFFLINE_FAIL_THRESHOLD) { banner.show(); offerHome(); } },
  });
  return { stop: () => { if (handle) handle.stop(); if (revealGate) { revealGate.dispose(); revealGate = null; } } };
}

/**
 * ★게스트 착지(19c) — 합류 응답 직후 바로(호스트는 늘 먼저 있다 · 게스트 폴링 0). 한 번 읽어 걸음을 세운다.
 * @param {HTMLElement} root
 * @param {{roomId:string, memberId:string, homeHref:string, onLeave:()=>void, today?:()=>string}} p
 */
let joinFocusPending = false;

function loadingLine() {
  ensureRoomStyles(document);
  const p = line('v2-room__note', t('common.loading'));
  p.setAttribute('role', 'status');
  return p;
}

function homeLink(href) {
  ensureRoomStyles(document);
  const home = document.createElement('a');
  home.className = 'v2-room__cta';
  home.setAttribute('href', href);
  home.textContent = t('common.goHome');
  return home;
}

export async function mountGuestRoom(root, { roomId, memberId, homeHref, onLeave, today = () => deviceToday() }) {
  root.replaceChildren(loadingLine());
  const room = await getRoom(roomId).catch(() => null);
  if (!room || (isError(room) && !ROOM_GONE.has(room.error))) {
    /* 망 실패 — 「사라졌어요」가 아니다(거짓말 0). 연결 배너 + 다시 읽기(같은 손). */
    /* A server error answer is temporary too (the host keeps polling on it). */
    let retried = false; // two quick taps = one new screen
    const banner = ConnectionBanner({
      message: t('offline.partyUnstable'),
      retryLabel: t('offline.retry'),
      onRetry: () => {
        if (retried) return;
        retried = true;
        mountGuestRoom(root, { roomId, memberId, homeHref, onLeave, today });
      },
    });
    banner.show();
    root.replaceChildren(banner.el, homeLink(homeHref));
    return 'offline';
  }
  if (isError(room)) {
    root.replaceChildren(roomGoneView('gone', homeHref));
    return 'gone';
  }
  if (roomShapeOf(room) !== 'ok') { root.replaceChildren(roomGoneView('cantOpen', homeHref)); return 'cantOpen'; }
  /* ★12-M — 게스트도 같은 공개 문(플래그 켜짐 ∧ 두 사람 방)을 든다. 대기 폴러의 망 실패 배너만 이 자리가 든다(호스트 배너와 같은 부품 · 같은 글자). */
  const banner = ConnectionBanner({
    message: t('offline.partyUnstable'),
    retryLabel: t('offline.retry'),
    onRetry: () => { if (view && view.revealGate) view.revealGate.poke(); },
  });
  /* Right after the join button: that button is gone, so focus moves to the first question (top first, as on the host). */
  const fromJoin = joinFocusPending;
  joinFocusPending = false;
  const view = roomStepsView({
    room, meId: memberId, today: today(), onLeave,
    onPicker: fromJoin ? (q) => {
      const se = document.scrollingElement || document.documentElement;
      if (se) se.scrollTop = 0;
      q.focus?.({ preventScroll: true });
    } : undefined,
    onGone: () => { if (view && view.revealGate) view.revealGate.dispose(); root.replaceChildren(roomGoneView('gone', homeHref)); },
    onNet: (n) => { if (n >= REVEAL_OFFLINE_THRESHOLD) banner.show(); else banner.hide(); },
  });
  if (!view) { root.replaceChildren(roomGoneView('cantOpen', homeHref)); return 'cantOpen'; }
  if (view.revealGate) root.replaceChildren(banner.el, view);
  else root.replaceChildren(view);
  return 'steps';
}

/** 게스트 생일 칸 달력 옵션 — 「나」 칸(온보딩 · 설정)과 같은 옵션 · 표 없는 나라 = null(달력 칸 0 · D-h). */
export function guestCalendar(country = getCountry()) {
  const table = lunarTableFor(country);
  if (!table) return null;
  return {
    table,
    lunar: { readBirthEntry, lunarMonthView, LUNAR_YEARS },
    cal: 'solar',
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

/**
 * ★19b 게스트 합류 폼(join 문서 · 무설치 · 탭바 없음) — 머리 = 방 칩 하나(호스트 이름) · 질문 · 생일(나와 같은 피커 · 음력 · 윤달 몰라요) ·
 *   부르는 이름 · 태어난 시(13e 칸 · ROOM_SENDS_HOUR 거짓이면 0) · 들어가기 · 6 시간 안내.
 *   ⛔게스트 입력은 기기에 안 남긴다(saveCallName · savePartnerHour 0 · 게스트의 「나」로 저장 0 · W6 면제).
 * @param {{hostName:string, today:string, pickerLabels:object, calendar?:object|null,
 *   onJoin:(v:{birth:string, meta:object|null, hour:number|null, nickname:string})=>void}} p
 * @returns {{el:HTMLElement, showNote:(text:string)=>void, busy:(on:boolean)=>void}}
 */
export function guestJoinView({ hostName, today, pickerLabels, calendar = null, onJoin }) {
  const root = roomRoot('v2-room--join');
  root.setAttribute('data-room-state', 'join');
  const head = document.createElement('div');
  head.className = 'v2-room__join-head';
  head.appendChild(roomChipEl(hostName));
  root.appendChild(head);

  const q = document.createElement('div');
  q.className = 'v2-room__join-q';
  const h1 = document.createElement('h1');
  h1.className = 'v2-room__join-title mascot-beside';
  h1.textContent = t('v2room.joinQ');
  h1.appendChild(Mascot({ kind: 'cloud', size: 40 })); // mock 12/25 screen 6
  q.appendChild(h1);
  q.appendChild(line('v2-room__join-sub', t('v2room.joinSub')));
  root.appendChild(q);

  const birthField = document.createElement('div');
  birthField.className = 'v2-room__field';
  birthField.setAttribute('data-role', 'birthField');
  const birthLabel = line('v2-room__field-label', t('birth.label'));
  birthField.appendChild(birthLabel);
  const input = document.createElement('input');
  input.id = 'v2r-guest';
  input.type = 'text';
  input.inputMode = 'numeric';
  input.maxLength = 10;
  input.className = 'v2-skeleton__target-input';
  input.placeholder = t('birth.hintFormat');
  input.setAttribute('aria-label', t('birth.label'));
  input.setAttribute('data-role', 'firstHandle');
  // Dotted like the other birth boxes. Must stay the first input listener so the picker reads the dotted text.
  input.addEventListener('input', () => {
    const masked = formatBirthDigits(input.value);
    if (masked !== input.value) input.value = masked;
  });
  birthField.appendChild(input);
  const example = line('t-caption t-muted', t('birth.hint'));
  example.setAttribute('data-role', 'birthExample');
  birthField.appendChild(example);
  const calOpt = calendar && calendar.table ? calendar : null;
  const picker = BirthPicker({ input, labels: pickerLabels || {}, calendar: calOpt, foldOnDone: true });
  birthField.appendChild(picker.el);
  root.appendChild(birthField);

  const nameField = document.createElement('div');
  nameField.className = 'v2-room__field';
  nameField.appendChild(line('v2-room__field-label', t('join.nameOptional')));
  const name = document.createElement('input');
  name.id = 'v2r-guest-name';
  name.type = 'text';
  name.maxLength = NAME_MAX;
  name.className = 'v2-skeleton__name-input';
  name.placeholder = t('join.nameExample');
  name.setAttribute('aria-label', t('join.nameOptional'));
  nameField.appendChild(name);
  root.appendChild(nameField);

  const hour = ROOM_SENDS_HOUR ? hourCell('v2r-guest') : null;
  if (hour) root.appendChild(hour.el);

  const foot = document.createElement('div');
  foot.className = 'v2-room__foot';
  const note = line('v2-room__note', '');
  note.setAttribute('role', 'status');
  note.hidden = true;
  foot.appendChild(note);
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'v2-room__cta';
  go.setAttribute('data-role', 'enter');
  go.textContent = t('v2room.joinCta');
  foot.appendChild(go);
  foot.appendChild(line('v2-room__ttl', t('party.ttlNotice')));
  root.appendChild(foot);

  /* ★★폼 아래 한 줄(note · role=status)에 남는 문장 = **합류 오류 하나**(join.js renderV2Join 의 joinErrorMessage · 19g 밖 · 덧 ⑩).
     생일 문장 둘(fillAll · invalid)은 그 칸 fieldError 로 옮겼다(판정 0366 §16-2 1′ · design.md §10 계층 1) — 칸 바로 아래 · 피커 앞 ·
     같은 칸 음력 오류 · 피커 invalid 와 한 노드. 칸 입력이 걷는 것은 피커(refreshValidity 가 빈칸 · 덜 친 칸 · 맞는 날이면 노드를 걷는다)가 한다.
     ⛔무엇을 안 읽힘으로 보나는 앞 판 그대로(판정 손 0). */
  const showNote = (text) => { note.textContent = text; note.hidden = !text; };
  input.addEventListener('input', () => showNote(''));
  const birthError = (text) => { showNote(''); fieldError(input, text); revealFieldError(input); };   // 한 문장 — 합류 오류 줄은 비우고 칸에 · 제출이 세운 순간 그 칸을 창 안으로 · 포커스(0366 §17-2 1)

  go.addEventListener('click', () => {
    let read;
    if (calOpt) {
      read = calOpt.lunar.readBirthEntry(picker.entry(), calOpt.table);
    } else {
      const digits = String(input.value || '').replace(/\D/g, '');
      read = digits.length === 0 ? { status: 'empty' } : digits.length < 8 ? { status: 'incomplete' }
        : { status: 'ok', birth: digitsToISO(digits), meta: null };
    }
    if (read.status === 'lunarInvalid' || read.status === 'lunarOutOfRange') { showNote(''); if (picker.validate() === 'error') revealFieldError(input); return; }   // ★제출이 피커 오류를 본 순간(0366 §19-2 D1′)
    if (read.status !== 'ok') { birthError(t('birth.fillAll')); return; }
    /* ★양력 없는 날(19950230)은 digitsToISO 가 글자만 잇고 read.birth 가 참 · today 이하라 앞 조건을 지나 합류까지 갔다(0366 VN3b 실측 — 피커는 실시간 오류를 세웠는데 제출이 막지 않음).
       피커가 오류를 세운 칸은 여기서 같은 갈래로 막는다(미래 · 음력과 같은 처리). */
    const pickerErr = !!read.birth && picker.validate() === 'error';
    if (!read.birth || read.birth > today || pickerErr) {
      if (picker.validate() !== 'error') birthError(t(birthErrorKey(birthReason(read.birth || '', { asOf: today, minAge: 0 })))); // C199 — 이 갈래 = 빈 날(invalid) · 미래(future) · 하한은 손님 나이 문(join.js) 몫이라 0
      else { showNote(''); revealFieldError(input); }   // ★피커 오류를 제출이 본 순간(0366 §19-2 D1′)
      return;
    }
    joinFocusPending = true;
    onJoin({
      birth: read.birth,
      meta: read.meta || null,
      hour: hour ? hour.value() : null,
      nickname: String(name.value || '').trim().slice(0, NAME_MAX),
    });
  });
  for (const field of [input, name]) {
    field.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      go.click(); // a disabled button ignores this, so a second Enter does not send twice
    });
  }

  return {
    el: root,
    showNote,
    busy: (on) => {
      go.disabled = !!on;
      // Disabling the button dropped focus to body; give it back once it is usable again.
      if (!on && document.activeElement === document.body) go.focus({ preventScroll: true });
    },
  };
}

/**
 * ★19f 다시 열기 행 — 문 목록 맨 위 · 살아 있는 포인터가 있을 때만(없으면 행 0) · 상대 이름 · 방 번호 · 남은 시간 0(글자 없음).
 * @param {string} href 방 주소(roomHashOf)
 */
export function resumeRowView(href) {
  ensureRoomStyles(document);
  const row = document.createElement('div');
  row.className = 'v2-room__resume';
  row.setAttribute('data-role', 'resume');
  const dot = document.createElement('span');
  dot.className = 'v2-room__resume-dot';
  dot.setAttribute('aria-hidden', 'true');
  row.appendChild(dot);
  row.appendChild(line('v2-room__resume-q', t('v2room.resumeQ')));
  const go = document.createElement('a');
  go.className = 'v2-room__resume-go';
  go.setAttribute('href', href);
  go.textContent = t('v2room.resumeCta');
  row.appendChild(go);
  return row;
}
