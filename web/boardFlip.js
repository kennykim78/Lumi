import { flag, v2ArtImage } from './flags.js';
import { SOUND_HZ, effect, unlockSound } from './sound.js';
/**
 * LUMI — 옛 파티 보드 「플립 3박자 + 환호」 (web glue · 빌드리스 ESM)
 * 정본 = live 컴프 `14b` + 반입본 `22a`(0429 §4 행 9 · 같은 플래그 `boardQueue` — 큐가 설 때만 불린다).
 *
 * 박자(반입본 숫자 그대로 · 새 값 0): ① 긴장 0.6 s → ② 뒤집힘 0.4 s → ③ 환호 0.5 s(총 1.5 s). 색종이 3 알은 ③ 에만.
 * reduced-motion: 확대 · rotateY · 색종이 전부 없음 → 뒷면에서 앞면으로 180ms 크로스페이드 한 번(CSS) · **박자 타이밍은 유지**(낭독 호흡).
 *
 * 이 모듈이 **하지 않는 것**: 보드 · 시드 · 서버 · 저장에 닿지 않는다(순수 표시 · 대역 가능한 스케줄러 주입) · 노출 글자 0.
 * 모양은 전부 CSS(`[data-flip]` · `.board-flip__*`) — 여기선 박자 상태와 색종이 자리만 만든다.
 * @module web/boardFlip
 */

/** 박자 길이(ms) — 반입본 14b/22a 의 0.6 / 0.4 / 0.5 s. */
export const FLIP_BEAT_MS = Object.freeze({ tension: 600, flip: 400, cheer: 500 });

/** 색종이 알 수 — 컴프 14b 그림의 좌표 3 개(0432 §4 ⑥: 캡션 「6알」보다 그림이 이긴다 · 4~6 번 자리는 컴프에 없다). */
export const FLIP_CONFETTI = 3;

const prefersReduced = () => typeof globalThis.matchMedia === 'function'
  && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * 한 카드에 플립 3박자를 건다.
 * @param {HTMLElement} el 방금 열린 카드 노드
 * @param {{schedule?: (fn: () => void, ms: number) => any, cancel?: (h: any) => void, reduced?: boolean}} [ctx] 시험이 주입
 * @returns {() => void} 도중에 끊는 함수(다음 카드를 열 때 앞 카드를 끝낸다)
 */
export function playFlip(el, ctx = {}) {
  const schedule = ctx.schedule || ((fn, ms) => setTimeout(fn, ms));
  const cancel = ctx.cancel || ((h) => clearTimeout(h));
  const reduced = ctx.reduced != null ? ctx.reduced : prefersReduced();
  let handle = null;
  let box = null;
  let over = false;
  let artBack = null;
  if (flag('v2Art')) {
    artBack = v2ArtImage('card-b.svg',159,'v2-art-board-back');
    el.classList.add('v2-art-board'); el.appendChild(artBack);
  }

  const clearBox = () => {
    if (!box) return;
    if (typeof box.remove === 'function') box.remove(); else box.replaceChildren();
    box = null;
  };
  const finish = () => {
    if (over) return;
    over = true;
    if (handle != null) cancel(handle);
    delete el.dataset.flip;
    clearBox();
    if (artBack) { artBack.remove(); artBack=null; }
  };

  unlockSound();
  el.dataset.flip = 'tension';
  handle = schedule(() => {
    el.dataset.flip = 'flip';
    effect(SOUND_HZ.card);
    if (artBack) { artBack.remove(); artBack=null; }
    handle = schedule(() => {
      el.dataset.flip = 'cheer';
      if (!reduced) {
        box = document.createElement('span');
        box.className = 'board-flip__confetti';
        box.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < FLIP_CONFETTI; i++) box.appendChild(document.createElement('span')).className = 'board-flip__dot';
        el.appendChild(box);
      }
      handle = schedule(finish, FLIP_BEAT_MS.cheer);
    }, FLIP_BEAT_MS.flip);
  }, FLIP_BEAT_MS.tension);
  return finish;
}
