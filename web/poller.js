/**
 * LUMI — 폴링 엔진 (빌드리스 ESM)
 *
 * Cafe24 WebSocket 미지원 → 2~3초 REST 폴링(lumi-plan-v2 §1.2 B). 호스트가 getRoom 을
 * 주기 호출해 게스트 합류를 실시간 체감. WebSocket 없음.
 *
 * 계약:
 *   - startPolling(fn, opts) → 핸들 { stop, isRunning }.
 *   - 라우트 이탈/언마운트 시 stop() 필수 — setInterval/타이머 누수 0(불변: 클린업).
 *   - document.hidden 시 폴링 일시정지(백그라운드 낭비 방지), 복귀 시 즉시 1회 + 재개.
 *   - fn 은 async 가능. 진행 중이면 다음 tick 을 건너뛴다(중첩/역주행 방지).
 *
 * @module web/poller
 */

/**
 * @callback PollFn
 * @returns {Promise<any>|any} 매 tick 실행(예: () => getRoom(roomId))
 */

/**
 * 폴링 시작.
 * @param {PollFn} fn 매 주기 실행할 작업(비동기 가능)
 * @param {{
 *   intervalMs?: number,
 *   onUpdate?: (result:any)=>void,
 *   onError?: (err:any)=>void,
 *   immediate?: boolean,
 *   pauseWhenHidden?: boolean
 * }} [opts]
 * @returns {{ stop: () => void, isRunning: () => boolean }} 폴링 핸들
 */
export function startPolling(fn, opts = {}) {
  const intervalMs = opts.intervalMs ?? 2500;
  const onUpdate = typeof opts.onUpdate === 'function' ? opts.onUpdate : null;
  const onError = typeof opts.onError === 'function' ? opts.onError : null;
  const immediate = opts.immediate !== false; // 기본: 시작 즉시 1회
  const pauseWhenHidden = opts.pauseWhenHidden !== false; // 기본: hidden 시 정지

  let timerId = null;
  let stopped = false;
  let inFlight = false;

  const hasDoc =
    typeof document !== 'undefined' && typeof document.addEventListener === 'function';

  async function tick() {
    if (stopped || inFlight) return; // 중첩 방지
    // 백그라운드면 tick skip(다음 주기 또는 visible 복귀에서 재개).
    if (pauseWhenHidden && hasDoc && document.hidden) return;
    inFlight = true;
    try {
      const result = await fn();
      if (!stopped && onUpdate) onUpdate(result);
    } catch (err) {
      if (!stopped && onError) onError(err);
    } finally {
      inFlight = false;
    }
  }

  function startTimer() {
    if (timerId !== null || stopped) return;
    timerId = setInterval(tick, intervalMs);
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function onVisibility() {
    if (stopped) return;
    if (document.hidden) {
      stopTimer(); // 백그라운드: 타이머 자체를 멈춰 자원 절약
    } else {
      tick(); // 복귀 즉시 1회 갱신
      startTimer(); // 그리고 주기 재개
    }
  }

  // 이벤트 리스너 등록(클린업에서 반드시 해제 — 누수 0).
  if (pauseWhenHidden && hasDoc) {
    document.addEventListener('visibilitychange', onVisibility);
  }

  // 시작
  if (!(pauseWhenHidden && hasDoc && document.hidden)) {
    if (immediate) tick();
    startTimer();
  }

  return {
    /** 폴링 확실히 중단: 타이머 clear + 리스너 해제(누수 0). 멱등. */
    stop() {
      if (stopped) return;
      stopped = true;
      stopTimer();
      if (pauseWhenHidden && hasDoc) {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    },
    /** @returns {boolean} 아직 활성(stop 전) 여부 */
    isRunning() {
      return !stopped;
    },
  };
}
