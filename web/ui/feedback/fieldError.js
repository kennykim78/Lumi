/**
 * yeona feedback 계층 1 — 인라인 필드 에러 (검증·입력 힌트). design.md §10.
 * 필드 바로 아래 라일락 톤 캡션(아이콘+문구)·흐름 절단 0. aria-invalid + aria-describedby + role=alert.
 * message=null 이면 해제. 문구는 호출부 t() 주입(form-note 문구 흡수).
 *
 * @param {HTMLElement} input 대상 입력 요소
 * @param {string|null} message 에러 문구(t()) 또는 null(해제)
 */
let seq = 0;

export function fieldError(input, message) {
  if (!input) return;
  const host = input.closest('[data-field]') || input.parentElement || input;
  let cap = host.querySelector(':scope > .feedback-field-error');

  if (!message) {
    if (cap) cap.remove();
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
    return;
  }

  if (!cap) {
    cap = document.createElement('p');
    cap.className = 'feedback-field-error t-caption';
    cap.setAttribute('role', 'alert');
    cap.id = 'fb-err-' + (++seq);

    const icon = document.createElement('span');
    icon.className = 'feedback-field-error__icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '!';
    cap.appendChild(icon);

    const span = document.createElement('span');
    span.className = 'feedback-field-error__msg';
    cap.appendChild(span);

    input.setAttribute('aria-describedby', cap.id);
    // 필드 바로 아래에 삽입(§10 계층 1: 필드와 떨어진 위치 금지).
    if (input.parentElement && input.nextSibling) input.parentElement.insertBefore(cap, input.nextSibling);
    else host.appendChild(cap);
  }

  input.setAttribute('aria-invalid', 'true');
  cap.querySelector('.feedback-field-error__msg').textContent = message;
}

/**
 * 제출이 오류를 세운 **그 순간에만** 부른다 — 오류가 선 칸을 창 안으로(가운데) 굴리고 포커스를 옮긴다(design.md §10 계층 1 · 판정 0366 §17-2 1).
 * ⛔fieldError 본체에 넣지 않는다 — 피커의 실시간 호출이 굴리면 입력 중 화면이 뛴다.
 * 굴리기는 scrollIntoView 한 손 · 포커스는 preventScroll(굴림은 위 한 손만) · prefers-reduced-motion 이면 즉시('auto').
 *
 * @param {HTMLElement|null} input 오류가 선 입력 요소
 */
export function revealFieldError(input) {
  if (!input || !input.isConnected) return;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  input.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  input.focus({ preventScroll: true });
}
