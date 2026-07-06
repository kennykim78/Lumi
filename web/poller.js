/**
 * LUMI — 폴링 엔진 (빌드리스 ESM)
 *
 * Cafe24 WebSocket 미지원 → 2~3초 REST 폴링(lumi-plan-v2 §1.2 B). 호스트가 getRoom 을
 * 주기 호출해 게스트 합류를 실시간 체감. WebSocket 없음.
 *
 * ★ 서버 지시형 간격(긴급 감속 밸브): 매 tick 의 결과가 numeric `result.nextPollMs` 를
 *   포함하면 그 값을 다음 폴링 지연으로 사용([1000, 60000] 클램프). 없거나 무효면 기본
 *   `opts.intervalMs ?? 2500` 유지(구서버 하위호환). 서버가 5000 반환 → 5초 주기로 감속.
 *   → 고정 setInterval 이 아니라 self-scheduling setTimeout 루프(tick 마다 간격 재계산).
 *
 * ★ 실패 백오프(O5 · VN 불안정망): fn 이 throw(네트워크/파싱 실패)하면 연속 실패 횟수만큼
 *   지연을 ×BACKOFF_FACTOR(1.5) 씩 늘려 상한 BACKOFF_MAX_MS(20s) 로 감쇠(무한 재시도 폭주
 *   방지). 성공 tick 은 failCount 를 0 으로 리셋하고 지연을 서버 지시형/baseInterval 로 복원
 *   (자동 재개). 서버 nextPollMs 와 공존: 성공 시엔 서버 지시가 우선(리셋), 실패 시엔 서버
 *   응답이 없으므로 백오프가 지연을 결정. onError 는 (err, failCount) 2인자로 실패 횟수를 노출
 *   (호출부가 N회 연속 실패 시 배너 표시 등에 사용). 폴러 자체는 실패해도 멈추지 않음(계속 재시도).
 *
 * 계약:
 *   - startPolling(fn, opts) → 핸들 { stop, isRunning, poke }.
 *   - 라우트 이탈/언마운트 시 stop() 필수 — 타이머 clear + 리스너 해제(불변: 클린업, 누수 0).
 *   - poke() → 대기 타이머 취소 후 즉시 1회 tick(수동 재시도 버튼용 · 이후 self-scheduling 재개).
 *   - document.hidden 시 폴링 일시정지(백그라운드 낭비 방지), 복귀 시 즉시 1회 + 재개.
 *   - fn 은 async 가능. 진행 중이면 다음 tick 을 건너뛴다(중첩/역주행 방지).
 *
 * @module web/poller
 */

const DEFAULT_INTERVAL_MS = 2500;
const MIN_INTERVAL_MS = 1000;
const MAX_INTERVAL_MS = 60000;
/** 연속 실패 시 지연 증가 배수(base→×1.5씩). */
const BACKOFF_FACTOR = 1.5;
/** 백오프 지연 상한(무한 폭주 방지 · VN 불안정망 감쇠). */
const BACKOFF_MAX_MS = 20000;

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
 *   onError?: (err:any, failCount:number)=>void,
 *   immediate?: boolean,
 *   pauseWhenHidden?: boolean
 * }} [opts]
 * @returns {{ stop: () => void, isRunning: () => boolean }} 폴링 핸들
 */
export function startPolling(fn, opts = {}) {
  const baseInterval = opts.intervalMs ?? DEFAULT_INTERVAL_MS;
  const onUpdate = typeof opts.onUpdate === 'function' ? opts.onUpdate : null;
  const onError = typeof opts.onError === 'function' ? opts.onError : null;
  const immediate = opts.immediate !== false; // 기본: 시작 즉시 1회
  const pauseWhenHidden = opts.pauseWhenHidden !== false; // 기본: hidden 시 정지

  let timerId = null;
  let stopped = false;
  let inFlight = false;
  // 다음 tick 지연: 매 성공 tick 이 서버 nextPollMs 로 갱신(기본 baseInterval).
  let currentDelay = baseInterval;
  // 연속 실패 횟수(성공 시 0 리셋). onError 로 노출 + 백오프 지연 산출에 사용.
  let failCount = 0;

  const hasDoc =
    typeof document !== 'undefined' && typeof document.addEventListener === 'function';

  /**
   * tick 결과에서 다음 지연을 산출. numeric result.nextPollMs 만 채택하고
   * [MIN, MAX] 로 클램프. 그 외(누락/NaN/비객체)면 baseInterval 유지(하위호환).
   * @param {any} result
   * @returns {number}
   */
  function nextDelayFrom(result) {
    if (result && typeof result === 'object') {
      const raw = result.nextPollMs;
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        return Math.min(MAX_INTERVAL_MS, Math.max(MIN_INTERVAL_MS, raw));
      }
    }
    return baseInterval;
  }

  /**
   * 연속 실패 n 회에 대한 백오프 지연: baseInterval × 1.5^(n-1), [baseInterval, BACKOFF_MAX_MS] 클램프.
   * @param {number} n 연속 실패 횟수(≥1)
   * @returns {number}
   */
  function backoffDelay(n) {
    const raw = baseInterval * Math.pow(BACKOFF_FACTOR, Math.max(0, n - 1));
    return Math.min(BACKOFF_MAX_MS, Math.max(baseInterval, raw));
  }

  async function tick() {
    if (stopped || inFlight) return; // 중첩 방지
    // 백그라운드면 tick skip(visible 복귀에서 재개). 타이머는 onVisibility 가 이미 멈춤.
    if (pauseWhenHidden && hasDoc && document.hidden) return;
    inFlight = true;
    try {
      const result = await fn();
      if (!stopped) {
        // 성공: 실패 카운트 리셋 + 서버 지시형/baseInterval 로 지연 복원(백오프 해제·자동 재개).
        failCount = 0;
        // 서버 지시형 간격 갱신: 결과가 객체이고 numeric nextPollMs 면 채택.
        currentDelay = nextDelayFrom(result);
        if (onUpdate) onUpdate(result);
      }
    } catch (err) {
      if (!stopped) {
        // 실패: 연속 실패 횟수 증가 → 백오프로 지연 증가(상한 감쇠). onError 로 횟수 노출.
        failCount += 1;
        currentDelay = backoffDelay(failCount);
        if (onError) onError(err, failCount);
      }
    } finally {
      inFlight = false;
      // self-scheduling: tick 완료 후 (갱신된) currentDelay 로 다음 tick 예약.
      schedule();
    }
  }

  /** 현재 currentDelay 로 다음 tick 1회 예약(중복/정지/백그라운드 방지). */
  function schedule() {
    if (stopped || timerId !== null) return;
    if (pauseWhenHidden && hasDoc && document.hidden) return; // 백그라운드: 예약 안 함
    timerId = setTimeout(() => {
      timerId = null;
      tick();
    }, currentDelay);
  }

  /** 대기 중인 타이머 취소(자원 절약 — 백그라운드/stop). */
  function clearPending() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function onVisibility() {
    if (stopped) return;
    if (document.hidden) {
      clearPending(); // 백그라운드: 대기 타이머를 멈춰 자원 절약
    } else {
      tick(); // 복귀 즉시 1회 갱신(finally 에서 다음 tick 재예약)
    }
  }

  // 이벤트 리스너 등록(클린업에서 반드시 해제 — 누수 0).
  if (pauseWhenHidden && hasDoc) {
    document.addEventListener('visibilitychange', onVisibility);
  }

  // 시작: 즉시 1회(옵션) 후 self-scheduling. 즉시 tick 이 없으면 첫 tick 을 예약.
  if (!(pauseWhenHidden && hasDoc && document.hidden)) {
    if (immediate) tick(); // finally 에서 다음 tick 을 스스로 예약
    else schedule();
  }

  return {
    /** 폴링 확실히 중단: 대기 타이머 clear + 리스너 해제(누수 0). 멱등. */
    stop() {
      if (stopped) return;
      stopped = true;
      clearPending();
      if (pauseWhenHidden && hasDoc) {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    },
    /** @returns {boolean} 아직 활성(stop 전) 여부 */
    isRunning() {
      return !stopped;
    },
    /**
     * 즉시 1회 재시도(수동 "다시 시도" 버튼용): 대기 타이머 취소 후 곧바로 tick.
     * inFlight 면 무시(진행 중 tick 의 finally 가 재예약). 이후 self-scheduling 재개.
     */
    poke() {
      if (stopped) return;
      if (pauseWhenHidden && hasDoc && document.hidden) return; // 백그라운드면 복귀 시 재개
      clearPending();
      tick();
    },
  };
}
