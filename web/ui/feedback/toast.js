/**
 * yeona feedback 계층 2 — 토스트 (완료 확인·비차단 알림). design.md §10.
 * 하단 자동 소멸(2.5s)·탭바 위·큐잉(중첩 금지)·aria-live. 문구는 호출부 t() 주입(하드코딩 0).
 * ★ 컴프 9a 정식화(2026-07-20): 차콜 카드(--color-text bg / --color-bg 글자)·radius-md·보더 없음·
 *   탭바 위 16px(bottom 88px)·세이지 체크 아이콘. 두 줄부터 4초(줄 수 제한 없음 · Kenny 12/25).
 *
 * @example toast(t('feedback.copied'))
 * @example toast(t('feedback.saved'), { action: { label: t('feedback.undo'), onAct: undo } })
 */
let host = null;
const queue = [];
let showing = false;
let cancelCurrent = null;

function ensureHost() {
  if (host && document.body.contains(host)) return host;
  host = document.createElement('div');
  host.className = 'feedback-toast-host';
  host.setAttribute('aria-live', 'polite');
  document.body.appendChild(host);
  return host;
}

function pump() {
  if (showing || !queue.length) return;
  showing = true;
  const { message, opts } = queue.shift();
  const h = ensureHost();
  const item = document.createElement('div');
  item.className = 'feedback-toast';
  item.setAttribute('role', 'status');

  // 컴프 9a 세이지 체크 원 · 실패면 연보라 「!」(Kenny 12/25) (장식 · 의미는 인접 문구가 전달 → aria-hidden · 색 단독 금지 준수).
  const icon = document.createElement('span');
  icon.className = 'feedback-toast__icon';
  if (opts.failed) { icon.className += ' feedback-toast__icon--fail'; icon.textContent = '!'; }
  icon.setAttribute('aria-hidden', 'true');
  item.appendChild(icon);

  const msg = document.createElement('span');
  msg.className = 'feedback-toast__msg t-body';
  msg.textContent = message;
  item.appendChild(msg);

  let timer;
  let leaveTimer;
  let removed = false;
  const remove = () => {
    if (removed) return;
    removed = true;
    clearTimeout(timer);
    clearTimeout(leaveTimer);
    item.remove();
  };
  cancelCurrent = remove;
  const dismiss = () => {
    if (removed || leaveTimer) return;
    clearTimeout(timer);
    item.classList.add('is-leaving');
    leaveTimer = setTimeout(() => { remove(); cancelCurrent = null; showing = false; pump(); }, 200);
  };

  if (opts.action && opts.action.label) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'feedback-toast__action tap';
    b.textContent = opts.action.label;
    b.addEventListener('click', () => { try { opts.action.onAct && opts.action.onAct(); } finally { dismiss(); } });
    item.appendChild(b);
    item.classList.add('feedback-toast--action');
  }

  h.appendChild(item);
  requestAnimationFrame(() => { if (!removed) item.classList.add('is-open'); });
  const lineHeight = parseFloat(getComputedStyle(msg).lineHeight);
  const lines = Math.round(msg.getBoundingClientRect().height / lineHeight);
  timer = setTimeout(dismiss, Number(opts.duration) || (lines >= 2 ? 4000 : 2500));
}

/**
 * @param {string} message t() 로 해소된 문구
 * @param {{duration?:number, failed?:boolean, action?:{label:string,onAct:()=>void}}} [opts]
 */
export function toast(message, opts = {}) {
  queue.push({ message: String(message == null ? '' : message), opts: opts || {} });
  pump();
}

/** 화면 전환 시 이전 화면의 알림과 예약된 알림을 함께 걷는다. */
export function clearToasts() {
  queue.length = 0;
  if (cancelCurrent) cancelCurrent();
  cancelCurrent = null;
  showing = false;
}
