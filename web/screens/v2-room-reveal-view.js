// 두 사람 방(v2) 「카드 같이 열기」 — 걸음 ② 입구 화면(판 RC34-X 24b · 24c · 24d · 24f)
//
// ★공개 문(v2-room-reveal.js)의 phase 를 걸음 ② 화면 하나에 입힌다. 새 걸음 0 · 새 카드 0 · 새 값 0.
//   · waiting(24b) — 오른쪽 틀에 뒷면 한 장 · 상태 한 줄 · 「혼자 먼저 열기」(아웃라인 · 전체 폭) · 신호 · 해석 카드와 「다음」은 공개 전 0
//   · both(24c)    — 상태 한 줄(「{이름}님도 골랐어요」) → 그 아래 숫자만 3 · 2 · 1 · 「혼자 먼저 열기」 0 · 숫자 옆 글자 0
//   · 공개(24d · 24f) — 보이는 카드 한 장이 뒷면에서 앞면으로 180ms 크로스페이드(두 길이 같은 그림 · 혼자 연 것과 같이 연 것을 화면이 안 가른다)
//   · unknown · notYet · 이미 열림(24e · 24a) — 아무것도 안 한다(지금 화면 그대로)
// ★걸음 ③ 카드는 걸음 ② 화면에 안 그린다 — 걸음 ③ 노드는 hidden 이고 그 카드는 처음부터 앞면이다(다시 뒤집지 않는다).
// ★글자는 t() 뿐: v2room.revealWait · revealBoth · revealSolo. 숫자는 글자가 아니라 값이다(조율 신호 · 옆 글자 0).
//
// ⚠️이 파일 주석에 backtick 을 안 쓴다 — qa-gate 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.

import { t } from '../i18nClient.js';
import { canOpenAlone } from './v2-room.js';

const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };

/** 뒷면 한 장 — 04 카드 뒷면 그대로(바탕 · 안쪽 점선 · 얼굴 표지). 글자 0 · 장식(aria-hidden). */
function backFace() {
  const back = el('div', 'v2-room__card-back');
  back.setAttribute('data-role', 'cardBack');
  back.setAttribute('aria-hidden', 'true');
  back.appendChild(el('span', 'v2-room__card-back-inner'));
  const mark = el('span', 'v2-room__card-back-mark');
  mark.appendChild(el('span', 'v2-room__card-back-face'));
  mark.appendChild(el('span', 'v2-room__card-back-eye v2-room__card-back-eye--l'));
  mark.appendChild(el('span', 'v2-room__card-back-eye v2-room__card-back-eye--r'));
  mark.appendChild(el('span', 'v2-room__card-back-smile'));
  back.appendChild(mark);
  return back;
}

/**
 * 걸음 ② 노드에 공개 문을 입힌다. 부르는 쪽은 그 걸음이 **보이는 순간** enter() 를 부른다(레일 · 포커스와 같은 손).
 * @param {HTMLElement} stepEl 카드가 처음 서는 걸음 노드(.v2-step)
 * @param {ReturnType<import('./v2-room-reveal.js').createRevealGate>} gate
 * @param {{themName:string}} opts
 * @returns {{enter:()=>void}}
 */
export function mountRevealStep(stepEl, gate, { themName }) {
  const holder = stepEl.querySelector('.v2-step__pair-side[data-holds="1"]');
  const frame = holder ? holder.querySelector('.v2-step__pair-frame') : null;
  const card = stepEl.querySelector(':scope > .v2-couple__card');
  const next = stepEl.querySelector(':scope > .v2-step__next');
  let entered = false;
  let live = null;     // 입혀진 동안의 잔여물(뒷면 · 상태 줄 · 숫자 · 버튼 · 구독)

  /** 뒷면을 걷고 앞면을 선다 — 한 장 180ms 크로스페이드(옷이 든다). 혼자 열기 · 3·2·1 끝 · unknown 으로 떨어짐 모두 이 한 길. */
  const reveal = () => {
    if (!live) return;
    const l = live;
    live = null;
    l.off();
    l.nodes.forEach((n) => n.remove());
    if (frame) { frame.hidden = false; frame.classList.add('v2-room__card-fade'); }
    if (card) card.hidden = false;
    if (next) next.hidden = false;
  };

  /** 공개 문을 세운다 — phase 는 waiting · both 일 때만 부른다. */
  const stand = (phase) => {
    const back = backFace();
    frame.after(back);
    frame.hidden = true;                                        // 앞면은 DOM 에 있되 보이지 않는다(공개 때 같은 자리 · 같은 틀)
    if (card) card.hidden = true;                               // 신호 · 해석 카드 = 공개 전 0
    if (next) next.hidden = true;                               // 「다음」 = 공개를 건너뛰는 길이 된다 — 공개 전 0

    const status = el('p', 'v2-room__reveal-status');
    status.setAttribute('data-role', 'revealStatus');
    status.setAttribute('role', 'status');
    const nodes = [back, status];
    stepEl.insertBefore(status, (card && card.parentNode === stepEl ? card : null));

    let num = null;
    let solo = null;
    const showBoth = () => {
      status.textContent = t('v2room.revealBoth', { name: themName });
      if (solo) { solo.remove(); solo = null; }                 // 3 · 2 · 1 동안 「혼자 먼저 열기」 0(24c)
      num = el('div', 'v2-room__reveal-count');
      num.setAttribute('data-role', 'revealCount');
      num.setAttribute('aria-live', 'off');
      nodes.push(num);
      stepEl.insertBefore(num, status.nextSibling);
      gate.startCountdown({ onTick: (n) => { num.textContent = String(n); }, onDone: reveal });
    };
    const showWait = () => {
      status.textContent = t('v2room.revealWait', { name: themName });
      solo = el('button', 'v2-room__reveal-solo');
      solo.type = 'button';
      solo.setAttribute('data-role', 'revealSolo');
      solo.textContent = t('v2room.revealSolo');
      solo.addEventListener('click', () => { if (gate.openAlone()) reveal(); });
      nodes.push(solo);
      stepEl.appendChild(solo);
    };

    const off = gate.onChange((p) => {
      if (!live) return;
      if (p === 'both') showBoth();
      else if (p === 'unknown') reveal();                       // 서버가 비트를 잃었다 — 기다릴 이유가 없다
    });
    live = { nodes, off };
    if (canOpenAlone(phase)) showWait(); else showBoth();      // 혼자 먼저 열기는 waiting 에만(CL6) — 그 밖(both)은 숫자
  };

  const enter = () => {
    if (entered) return;
    entered = true;
    const phase = gate.phase();
    if (gate.isOpen() || !frame) return;                       // 이미 열림 — 지금 화면 그대로
    if (phase === 'waiting' || phase === 'both') { stand(phase); return; }
    if (phase !== 'notYet') return;                            // 24e unknown — 지금 화면 그대로
    /* D-A1 — 내 pick 응답이 아직이다(24a). 응답이 걸음 ② 가 보이는 동안 오면 공개 문이 선다.
       이미 앞면이 서 버린 뒤(문이 열림 · 다음으로 걸음이 지나감 · unknown)에는 뒷면으로 되돌리지 않는다. */
    const wait = gate.onChange((p) => {
      if (p === 'notYet') return;
      wait();
      if (gate.isOpen() || stepEl.hidden || (p !== 'waiting' && p !== 'both')) return;
      stand(p);
    });
  };

  return { enter };
}
