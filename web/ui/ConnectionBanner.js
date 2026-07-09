/**
 * LUMI — 연결 불안정 배너 (O5 · 파티 오프라인 안내)
 *
 * 파티(케미 보드)는 네트워크 필수(호스트↔게스트 로스터/보드 동기). 폴링이 N회 연속 실패
 * (오프라인/불안정망 · VN 저품질망)하면 이 통일 배너를 노출한다: "연결이 불안정해요" 안내 +
 * "다시 시도" 버튼(폴러 poke). 네트워크 복구(폴링 성공)면 호출부가 hide() → 배너 제거·자동 재개.
 *
 * 계약:
 *   - 문자열은 전부 t() 로 해소해 주입(하드코딩 0 · 불변 #2). 이 컴포넌트는 표시만.
 *   - 접근성: role=status + aria-live=polite(스크린리더 통지) · 재시도 버튼 ≥48pt(.tap).
 *     색만으로 의미전달 금지 → 안내 문구가 항상 동반(§design.md 접근성).
 *   - show()/hide() 는 멱등. 초기 상태 hidden(정상 네트워크에선 미노출 · 회귀 0).
 *
 * @param {{message:string, retryLabel:string, onRetry:()=>void}} opts
 * @returns {{el:HTMLElement, show:()=>void, hide:()=>void, visible:boolean}}
 */
export function ConnectionBanner({ message, retryLabel, onRetry }) {
  const bar = document.createElement('div');
  bar.className = 'card conn-banner stack--tight stack';
  bar.setAttribute('role', 'status');
  bar.setAttribute('aria-live', 'polite');
  bar.hidden = true; // 정상 네트워크: 미노출

  // V6-R3 6f 컴프: 색만으로 의미 전달 금지 → "!" 아이콘 배지를 문구와 항상 함께 노출.
  const row = document.createElement('div');
  row.className = 'conn-banner__row';

  const icon = document.createElement('span');
  icon.className = 'conn-banner__icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '!';
  row.appendChild(icon);

  const msg = document.createElement('p');
  msg.className = 't-body conn-banner__msg';
  msg.textContent = message;
  row.appendChild(msg);

  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'btn btn--ghost tap conn-banner__retry';
  retry.textContent = retryLabel;
  retry.addEventListener('click', () => {
    if (typeof onRetry === 'function') onRetry();
  });

  bar.append(row, retry);

  return {
    el: bar,
    show() {
      bar.hidden = false;
    },
    hide() {
      bar.hidden = true;
    },
    get visible() {
      return !bar.hidden;
    },
  };
}
