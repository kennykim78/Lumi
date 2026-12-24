// 두 사람 방(v2) 「카드 같이 열기」 — 공개 문 하나(판 RC34-X 24a~24g · 12-M · 장 09 §2-f · 설계 R3v2-design §2-4)
//
// ★이 파일은 DOM 0 · 글자 0 · 분석 0 이다(그래서 시험이 바로 잰다). 화면은 v2-room-reveal-view.js 가 든다.
// ★한 비트(골랐다 여부)만 서버를 지나 상대 화면에 선다 — 무엇을 · 언제 골랐는지는 0. 서버 시각을 안 쓴다(시작 = 이 기기가 둘 다를 처음 본 순간).
// ★저장 0 — 상대 비트 · phase 는 메모리뿐이다(localStorage · sessionStorage 에 아무것도 안 쓴다 · MK7 · CL4).
//   「이 방의 이 사람은 이미 열었다」 한 줄만 이 모듈 메모리(Set)에 남고 페이지가 닫히면 사라진다(상대 보기 왕복 · 다시 마운트가 닫힌 문을 또 닫지 않게).
// ★헌법 115 — 상대 비트는 내 카드 공개의 조건이 아니다: 혼자 먼저 열기가 waiting 에 상시 서고, 상대가 오래 안 와도 시간으로 끊는 규칙은 두지 않는다.
// ★플래그 v2PairReveal 꺼짐 = 늘 unknown(요청 0 · 폴러 0). 서버가 비트를 모르면(옛 서버 · 파티 방) 지금 동작 그대로.
//
// ⚠️이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.

import { revealPhase, canOpenAlone } from './v2-room.js';

/** 대기 폴러 간격(방 화면 · 호스트 반쪽 폴링과 같은 2.5 s · 서버 nextPollMs 가 있으면 폴러가 그쪽을 쓴다). */
export const REVEAL_POLL_MS = 2500;
/** 3 · 2 · 1 — 이 기기 안의 숫자 셋(서버 왕복 0). */
export const COUNTDOWN_FROM = 3;
export const COUNTDOWN_STEP_MS = 1000;
/** 연결 배너 문턱(방 화면과 같은 3). */
export const OFFLINE_FAIL_THRESHOLD = 3;
/** 「골랐다」 요청이 망에서 사라졌을 때 다시 보내는 횟수(간격은 대기 폴러와 같다). */
export const PICK_RETRY_MAX = 3;

const ROOM_GONE = new Set(['room_not_found', 'room_expired']);
const isErr = (r) => r != null && typeof r.error === 'string';

/** 이 페이지 수명 동안 이미 문을 연 (방 · 나) — 메모리뿐. */
const openedMemory = new Set();
export function resetRevealMemory() { openedMemory.clear(); }

/**
 * 공개 문을 만든다. 모든 바깥 손(요청 · 폴러 · 타이머)은 주입이다 — 시험이 대역으로 센다.
 * @param {{
 *   roomId:string, meId:string, room:object, enabled:boolean,
 *   pick:(body:{roomId:string, memberId:string})=>Promise<object>,
 *   fetchRoom:(roomId:string)=>Promise<object>,
 *   poll:(fn:Function, opts:object)=>{stop:()=>void},
 *   onGone?:()=>void, onNet?:(failCount:number)=>void, onPickLost?:(lost:boolean)=>void,
 *   timer?:{set:Function, clear:Function}
 * }} deps
 */
export function createRevealGate(deps) {
  const { roomId, meId, enabled = false, pick, fetchRoom, poll } = deps;
  const onGone = typeof deps.onGone === 'function' ? deps.onGone : () => {};
  const onNet = typeof deps.onNet === 'function' ? deps.onNet : () => {};
  const onPickLost = typeof deps.onPickLost === 'function' ? deps.onPickLost : () => {};
  const timer = deps.timer || { set: (f, ms) => setTimeout(f, ms), clear: (id) => clearTimeout(id) };
  const memoryKey = `${roomId}|${meId}`;

  /* 방 꼴의 복사본 — 호출부 객체를 건드리지 않는다. picked 키가 없으면 복사본에도 없다(키 부재 = unknown). */
  const snap = {
    kind: deps.room && deps.room.kind,
    members: (deps.room && Array.isArray(deps.room.members) ? deps.room.members : []).map((m) => {
      const c = { id: m && m.id };
      if (m && Object.prototype.hasOwnProperty.call(m, 'picked')) c.picked = m.picked;
      return c;
    }),
  };
  let forcedUnknown = false;
  let sent = false;
  let opened = openedMemory.has(memoryKey);
  let counting = false;
  let disposed = false;
  let handle = null;
  let timerId = null;
  let retryId = null;
  let last = null;
  const listeners = new Set();

  const compute = () => (!enabled || forcedUnknown ? 'unknown' : revealPhase(snap, meId));
  const phase = () => compute();
  last = compute();

  const notify = () => {
    const now = compute();
    if (now === last) return;
    last = now;
    for (const fn of [...listeners]) fn(now);
  };
  const stopPoll = () => { if (handle) { const h = handle; handle = null; h.stop(); } };
  const clearTimer = () => { if (timerId !== null) { timer.clear(timerId); timerId = null; } };
  const gone = () => { stopPoll(); clearTimer(); counting = false; if (!disposed) onGone(); };
  const clearRetry = () => { if (retryId !== null) { timer.clear(retryId); retryId = null; } };
  /* 망 실패는 서버가 비트를 모른다는 뜻이 아니다 — 안 닿으면 상대가 계속 기다린다. 뒤에서 다시 보낸다(이 화면은 안 기다린다).
     다 실패하면 알린다(onPickLost) — 안 알리면 고른 사람은 전해진 줄 안다. */
  let lost = false;
  const setLost = (v) => { if (lost !== v) { lost = v; onPickLost(v); } };
  const send = (left) => {
    Promise.resolve()
      .then(() => pick({ roomId, memberId: meId }))
      .then((res) => {
        if (disposed) return;
        if (res && ROOM_GONE.has(res.error)) gone();
        else if (res && res.error === 'db_error') resend(left - 1);
      }, () => resend(left - 1));
  };
  const resend = (left) => {
    if (disposed) return;
    if (left <= 0) { setLost(true); return; }
    retryId = timer.set(() => { retryId = null; send(left); }, REVEAL_POLL_MS);
  };
  const setOpened = () => { opened = true; openedMemory.add(memoryKey); };

  /* waiting 인 동안만 대기 폴러가 돈다 — 시작 = waiting 이 된 순간 · 멈춤 = 그 밖 전부(both · unknown · 혼자 열기 · 이탈 · 사라짐). */
  const sync = () => {
    if (disposed) return;
    const p = compute();
    if (p === 'waiting' && !opened) {
      if (!handle) {
        handle = poll(() => fetchRoom(roomId), {
          intervalMs: REVEAL_POLL_MS,
          immediate: false,
          onUpdate: onPollResult,
          onError: (_e, failCount) => onNet(failCount),
        });
      }
    } else {
      stopPoll();
    }
    notify();
  };

  const takeMembers = (members) => {
    if (!Array.isArray(members)) { forcedUnknown = true; return; }
    for (const m of snap.members) {
      const r = members.find((x) => x && x.id === m.id);
      if (!r || typeof r.picked !== 'boolean') { forcedUnknown = true; return; }   // 비트가 안 오면 서버가 모른다 — 기다릴 이유가 아니다
      m.picked = r.picked;
    }
  };

  function onPollResult(res) {
    if (disposed) return;
    onNet(0);
    if (isErr(res)) {
      if (ROOM_GONE.has(res.error)) gone();
      return;                                                  // 그 밖 오류 = 다음 틱(일시)
    }
    takeMembers(res && res.members);
    sync();
  }

  return {
    phase,
    isOpen: () => opened,
    /** 이 기기가 지금 폴러를 돌리나(시험 · 점검용). */
    isPolling: () => handle !== null,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    /**
     * ★고른 순간(면 고르기 확정 · D1) — 한 번만. 꺼짐 · unknown 이면 요청 0.
     * @returns {Promise<string>} 응답을 먹은 뒤 phase
     */
    markPicked() {
      if (disposed || sent || !enabled || compute() === 'unknown') return Promise.resolve(compute());
      sent = true;
      return Promise.resolve()
        .then(() => pick({ roomId, memberId: meId }))
        .then((res) => {
          if (disposed) return compute();
          if (isErr(res)) {
            if (ROOM_GONE.has(res.error)) { gone(); return compute(); }
            forcedUnknown = true;                              // unknown_action · not_pair · 그 밖 = 서버가 비트를 모른다
            if (res.error === 'db_error') resend(PICK_RETRY_MAX);   // 저장만 실패 — 망 실패처럼 다시 보낸다
          } else {
            takeMembers(res && res.members);
          }
          sync();
          return compute();
        }, () => {
          if (disposed) return compute();
          forcedUnknown = true;                                // 망 실패 — 기다림 없이 지금 동작 그대로
          sync();
          resend(PICK_RETRY_MAX);
          return compute();
        });
    },

    /** ★혼자 먼저 열기 — waiting 에서만 선다(canOpenAlone). 폴러를 끄고 문을 연다. */
    openAlone() {
      if (disposed || opened || !canOpenAlone(compute())) return false;
      stopPoll();
      setOpened();
      notify();
      return true;
    },

    /**
     * ★3 · 2 · 1 — both 일 때만 · 한 번만. 숫자는 이 기기 타이머(서버 시각 0). 끝나면 문이 열린다.
     * @param {{onTick:(n:number)=>void, onDone:()=>void}} cb
     */
    startCountdown({ onTick, onDone }) {
      if (disposed || opened || counting || compute() !== 'both') return false;
      counting = true;
      stopPoll();
      let n = COUNTDOWN_FROM;
      const step = () => {
        timerId = null;
        if (disposed) return;
        onTick(n);
        if (n > 1) {
          n -= 1;
          timerId = timer.set(step, COUNTDOWN_STEP_MS);
        } else {
          timerId = timer.set(() => {
            timerId = null;
            counting = false;
            if (disposed) return;
            setOpened();
            onDone();
          }, COUNTDOWN_STEP_MS);
        }
      };
      step();
      return true;
    },

    /** 연결 배너 「다시 시도」 — 돌고 있는 대기 폴러를 지금 한 번 읽게 한다(폴러가 poke 를 들고 있을 때만). */
    poke() { if (handle && typeof handle.poke === 'function') handle.poke(); },

    /** 「다 실패」 알림의 「다시 시도」 — 한 번 더 보낸다. 또 실패하면 다시 알린다. */
    resendPick() {
      if (disposed || !lost) return;
      setLost(false);
      send(1);
    },

    /** 화면 이탈 · 방 이동 — 폴러 · 타이머 · 구독을 전부 놓는다(누수 0). */
    dispose() {
      disposed = true;
      stopPoll();
      clearTimer();
      clearRetry();
      listeners.clear();
    },
  };
}
