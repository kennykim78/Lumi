/**
 * LUMI — 무설치 합류(join). public/join.html 진입(B3-6).
 *
 * QR/딥링크 착지(/join.html?room=<id>) 또는 코드 수동입력 → 생년월일(+닉네임) 입력
 * → api/room.join → 합류 완료 + "곧 보드가 열려요" 대기 안내.
 * 무설치: 앱 설치·로그인 강요 0(불변 — 익명). 폴링/보드 reveal 은 Wave-2b.
 *
 * ★ 엔진 재구현 금지 — index(app.js)와 동일 경로로 같은 engine/ 모듈을 import(포팅 경계).
 */
import { initI18n, t, getLanguage, getCountry } from './i18nClient.js';
import {
  trackSessionStart,
  trackRoomJoin,
  trackBoardGenerate,
  trackCardShareTap,
} from './analytics.js';
import { joinRoom, getRoom, isError } from './roomClient.js';
import { startPolling } from './poller.js';
import { loadEnginePack } from './contentClient.js';
import { computeBoard, BoardView } from './boardView.js';
import { Roster } from './ui/Roster.js';

import { BirthInput } from './ui/BirthInput.js';

// 포팅 경계 seam: 합류 후 보드(2b)에서 동일 engine/ 사용. person 파생 계약은 백엔드가 birth 저장.
void getCountry;

/** 2~3초 폴링 주기(호스트와 동일). */
const POLL_INTERVAL_MS = 2500;
/** 보드 생성 최소 인원(엔진 안전 2~10). */
const MIN_BOARD_MEMBERS = 2;

/** 게스트 화면의 활성 폴링 정리(언마운트 시 stop — 누수 0). */
let _guestPoll = null;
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

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 백엔드 에러코드 → 사용자 메시지 키(러버블 코어 UX: 원인 구분). 그 외 join.failed. */
const JOIN_ERROR_KEY = {
  room_full: 'join.error.roomFull',
  room_not_found: 'join.error.notFound',
  room_expired: 'join.error.expired',
  invalid_birth: 'join.error.invalidBirth',
  network: 'join.error.network',
};

/** 에러 응답 → t() 메시지(코드별 분기, 미매핑은 일반 실패). */
function joinErrorMessage(res) {
  const code = res && typeof res.error === 'string' ? res.error : '';
  return t(JOIN_ERROR_KEY[code] || 'join.failed');
}

/** 게스트 로스터(폴링 tick 마다 교체). */
function guestRoster(members) {
  return Roster({
    members,
    title: t('party.rosterTitle'),
    countLabel: (n) => t('party.rosterCount', { count: n }),
    anonymous: t('party.title'),
    waiting: t('party.waitingMembers'),
  });
}

/**
 * 합류 완료 → 대기 안내 + 2~3초 폴링 로스터 + "보드 열기"(2인+). 게스트도 보드를 본다.
 * 서버 보드 없음 — 게스트/호스트가 같은 로스터로 각자 computeBoard(결정론 동일 결과·불변 #3).
 * closeFriends 기본 off(정책 격리) — 표준 카드는 호스트와 동일.
 * @param {HTMLElement} root
 * @param {string} roomId 합류한 방 id(폴링·보드 ctx)
 */
function renderJoined(root, roomId) {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(el('h1', 't-h1', t('join.joined')));
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('join.waiting')));

  const rosterSlot = el('div', 'stack');
  rosterSlot.replaceChildren(guestRoster([]));
  wrap.appendChild(rosterSlot);

  const openBtn = el('button', 'btn btn--primary btn--block tap', t('party.openBoard'));
  openBtn.type = 'button';
  openBtn.disabled = true;
  wrap.appendChild(openBtn);

  const boardSlot = el('div', 'stack');
  wrap.appendChild(boardSlot);

  root.replaceChildren(wrap);

  let latestRoom = { id: roomId, members: [] };
  let boardOpen = false;

  stopGuestPoll();
  _guestPoll = startPolling(() => getRoom(roomId), {
    intervalMs: POLL_INTERVAL_MS,
    onUpdate: (room) => {
      if (!room || isError(room) || !Array.isArray(room.members)) return;
      latestRoom = room;
      rosterSlot.replaceChildren(guestRoster(room.members));
      if (!boardOpen) openBtn.disabled = room.members.length < MIN_BOARD_MEMBERS;
    },
  });

  const openBoard = async () => {
    if (latestRoom.members.length < MIN_BOARD_MEMBERS) return;
    boardOpen = true;
    stopGuestPoll(); // reveal 시 폴링 정지(로스터 확정).
    openBtn.disabled = true;
    trackBoardGenerate(latestRoom.members.length);

    const pack = await loadEnginePack(getLanguage());
    const board = computeBoard(latestRoom, pack, { closeFriends: false });

    boardSlot.replaceChildren(
      BoardView(
        board,
        {
          t,
          title: t('board.title'),
          shareAll: t('board.shareAll'),
          empty: t('board.empty'),
        },
        // 게스트 공유: 계측만(전용 공유 화면 라우팅은 index SPA — join 문서는 탭 계측 seam).
        (b, card) => trackCardShareTap(card ? card.kind : 'all', 'web_join')
      )
    );
    openBtn.textContent = t('party.reopen');
    openBtn.disabled = false;
  };
  openBtn.addEventListener('click', openBoard);

  // 문서 언로드 시 폴링 정리(누수 0).
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', stopGuestPoll, { once: true });
  }
}

/** 합류 폼: 딥링크(roomId) 있으면 코드 입력 생략, 없으면 코드 필드 노출. */
function renderForm(root, roomId) {
  const wrap = el('section', 'stack--loose stack');
  wrap.appendChild(el('h1', 't-h1', t('join.title')));
  wrap.appendChild(el('p', 't-body t-muted', t('join.intro')));

  // 코드 수동입력(딥링크 없을 때만).
  let codeInput = null;
  if (!roomId) {
    const field = el('label', 'field');
    field.appendChild(el('span', 'field__label', t('join.codeInput')));
    codeInput = document.createElement('input');
    codeInput.type = 'text';
    codeInput.className = 'input num';
    codeInput.autocomplete = 'off';
    codeInput.setAttribute('aria-label', t('join.codeInput'));
    codeInput.setAttribute('placeholder', t('join.codeHint'));
    field.appendChild(codeInput);
    wrap.appendChild(field);
  }

  const birth = BirthInput({
    groupLabel: '',
    birthLabel: t('birth.label'),
    birthHint: t('birth.hint'),
    nicknameLabel: t('birth.nickname'),
    nicknameHint: t('birth.nicknameHint'),
  });
  wrap.appendChild(birth.el);

  const note = el('p', 'form-note');
  note.hidden = true;
  wrap.appendChild(note);

  const cta = el('button', 'btn btn--primary btn--block tap', t('join.submit'));
  cta.type = 'button';
  wrap.appendChild(cta);

  cta.addEventListener('click', async () => {
    const { birth: b, nickname } = birth.read();
    const code = codeInput ? codeInput.value.trim() : '';

    if (!roomId && !code) {
      note.hidden = false;
      note.textContent = t('join.needCode');
      return;
    }
    if (!b) {
      note.hidden = false;
      note.textContent = t('birth.label');
      return;
    }
    note.hidden = true;
    cta.disabled = true;

    const res = await joinRoom({
      roomId: roomId || undefined,
      code: roomId ? undefined : code,
      birth: b,
      nickname: nickname || undefined,
    }).catch(() => ({ error: 'network' }));
    cta.disabled = false;

    if (isError(res) || !res || !res.roomId) {
      note.hidden = false;
      // 에러코드별 구분 메시지(room_full/room_not_found/room_expired/invalid_birth/network).
      note.textContent = isError(res) ? joinErrorMessage(res) : t('join.failed');
      return;
    }

    trackRoomJoin('web'); // ★ 저장/합류 신호(via: web 무설치)
    renderJoined(root, res.roomId);
  });

  root.replaceChildren(wrap);
}

export async function boot() {
  await initI18n();
  document.documentElement.lang = getLanguage();
  trackSessionStart({ language: getLanguage(), via: 'web_join' });
  const root = document.getElementById('app');
  if (!root) return;
  renderForm(root, parseRoomId());
}

if (typeof document !== 'undefined' && document.getElementById('app')) {
  boot();
}
