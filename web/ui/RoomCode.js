/**
 * RoomCode — 파티 호스트(S4)의 참여 코드 + QR + 초대 링크 표시.
 * 불변 #2: 노출 문자열 전부 t() 값 주입. QR 색은 tokens.css CSS 변수(qr.renderTo 내부).
 *
 * QR 내용 = 무설치 합류 딥링크(<origin>/join.html?room=<roomId>) — 호출부가 조립해 전달.
 * 코드/딥링크 생성 로직은 백엔드(createRoom) 소유 — 이 컴포넌트는 표시만.
 *
 * 초대 링크는 (a) 읽을 수 있는 텍스트(word-break)로 노출 + (b) 공유/복사 버튼:
 * navigator.share 지원 시 시스템 공유 시트, 미지원 시 clipboard 복사 후 라벨 일시 변경.
 * 실패는 무음/graceful(공유 취소 포함).
 *
 * @param {object} opts
 * @param {string} opts.code  6자리 참여 코드
 * @param {string} opts.joinUrl  QR·초대 링크 무설치 합류 URL
 * @param {string} opts.codeLabel  t('party.codeLabel')
 * @param {string} [opts.hint]  t('party.qrHint')
 * @param {(el: HTMLElement, text: string) => void} opts.renderQr  qr.renderTo 주입
 * @param {object} [opts.shareLabels]  { share, copied, title, text } — 공유/복사 UI t() 라벨(주입).
 * @returns {HTMLElement}
 */
export function RoomCode({ code, joinUrl, codeLabel, hint = '', renderQr, shareLabels }) {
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

  // 초대 링크: 읽을 수 있는 텍스트 + 공유/복사 버튼(라벨은 주입 · 없으면 생략).
  if (joinUrl && shareLabels) {
    const linkText = document.createElement('div');
    linkText.className = 'room-code__link';
    linkText.textContent = joinUrl;
    linkText.setAttribute('aria-label', joinUrl);

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'btn btn--ghost btn--block tap';
    shareBtn.textContent = shareLabels.share;

    shareBtn.addEventListener('click', async () => {
      // navigator.share 지원 시 시스템 공유 시트, 미지원/실패 시 clipboard 복사 폴백.
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share({
            title: shareLabels.title,
            text: shareLabels.text,
            url: joinUrl,
          });
          return; // 공유 성공/취소 모두 라벨 유지(취소 시 rethrow 됨 → catch 로).
        }
      } catch {
        // 공유 취소·미지원 → 복사 폴백으로 진행(무음).
      }
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(joinUrl);
          shareBtn.textContent = shareLabels.copied;
          setTimeout(() => {
            shareBtn.textContent = shareLabels.share;
          }, 2000);
        }
      } catch {
        // clipboard 실패도 무음(graceful) — 링크 텍스트가 화면에 남아 수동 복사 가능.
      }
    });

    el.append(linkText, shareBtn);
  }

  if (hint) {
    const hintEl = document.createElement('p');
    hintEl.className = 'room-code__hint';
    hintEl.textContent = hint;
    el.appendChild(hintEl);
  }

  return el;
}
