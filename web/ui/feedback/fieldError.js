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
