/**
 * RoomCode — 파티 호스트(S4)의 참여 코드 + QR 표시.
 * 불변 #2: 노출 문자열 전부 t() 값 주입. QR 색은 tokens.css CSS 변수(qr.renderTo 내부).
 *
 * QR 내용 = 무설치 합류 딥링크(<origin>/join.html?room=<roomId>) — 호출부가 조립해 전달.
 * 코드/딥링크 생성 로직은 백엔드(createRoom) 소유 — 이 컴포넌트는 표시만.
 *
 * @param {object} opts
 * @param {string} opts.code  6자리 참여 코드
 * @param {string} opts.joinUrl  QR 로 인코딩할 무설치 합류 URL
 * @param {string} opts.codeLabel  t('party.codeLabel')
 * @param {string} [opts.hint]  t('party.qrHint')
 * @param {(el: HTMLElement, text: string) => void} opts.renderQr  qr.renderTo 주입
 * @returns {HTMLElement}
 */
export function RoomCode({ code, joinUrl, codeLabel, hint = '', renderQr }) {
  const el = document.createElement('div');
  el.className = 'room-code';

  const label = document.createElement('div');
  label.className = 'room-code__label';
  label.textContent = codeLabel;

  const value = document.createElement('div');
  value.className = 'room-code__value num';
  value.textContent = code;
  value.setAttribute('aria-label', `${codeLabel} ${code}`);

  const qrBox = document.createElement('div');
  qrBox.className = 'room-code__qr';
  // QR 는 텍스트 대체 라벨을 컨테이너에 부여(스크린리더). 코드가 텍스트로도 노출되므로 접근성 병행.
  qrBox.setAttribute('role', 'img');
  qrBox.setAttribute('aria-label', codeLabel);
  if (typeof renderQr === 'function' && joinUrl) {
    renderQr(qrBox, joinUrl);
  }

  el.append(label, value, qrBox);

  if (hint) {
    const hintEl = document.createElement('p');
    hintEl.className = 'room-code__hint';
    hintEl.textContent = hint;
    el.appendChild(hintEl);
  }

  return el;
}
