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
import { trackSessionStart, trackRoomJoin } from './analytics.js';
import { joinRoom, isError } from './roomClient.js';
import { BirthInput } from './ui/BirthInput.js';

// 포팅 경계 seam: 합류 후 보드(2b)에서 동일 engine/ 사용. person 파생 계약은 백엔드가 birth 저장.
void getCountry;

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

/** 합류 완료 + 대기 안내(폴링/보드는 2b). */
function renderJoined(root) {
  const wrap = el('section', 'stack');
  wrap.appendChild(el('h1', 't-h1', t('join.joined')));
  wrap.appendChild(el('p', 't-body-relaxed t-muted', t('join.waiting')));
  root.replaceChildren(wrap);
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
    renderJoined(root);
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
