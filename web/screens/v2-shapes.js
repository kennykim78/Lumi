import { flag, v2ArtStyle } from '../flags.js';
// v2 오늘 면 **부품 그림** — 컴프 `4b`·`4c`·`4d` 의 마크업을 그대로 옮긴 것 (판정 `0305 §2` 2) · 궁합 면 걸음 ① 주사위(7e ④ · 13b)
//
// ★★**짓지 않는다.** 여기 있는 모양은 전부 컴프가 그린 것이고, 이 파일이 하는 일은
//   그 **중첩과 비율을 그대로 옮기는 것**뿐이다. 색·그림자·반경은 `tokens-v2.css`(= 컴프 표의 생성물)로 간다.
//   ⛔새 모양을 더하거나 컴프에 없는 도구에 그림을 지어 주지 않는다.
//   ★주사위 걸음 ② 는 2026-09-28 컴프 8a(incoming RC16-D)가 그렸다 — 그 마크업을 옮겼다(0309 §9-4 c).
//
// ★★**글자가 0 이다.** 부품은 전부 **장식**이라 `aria-hidden` 이고 `textContent` 를 안 쓴다 —
//   그래서 화면 글자 지문(`0297-today-glyphs`)이 **한 자도 안 움직인다**. 그게 이 파일의 계약이다.
//
// ⚠️★**이 파일이 안 하는 것**: 값을 읽는 것(트레이스·팩을 모른다) · 상태(고른 것·열린 것) ·
//   컴프에 없는 부품을 짓는 것.
//
// ⚠️주석에 backtick 을 안 쓴다 — qa 의 screen literal 검사가 backtick 을 문자열 구분자로 읽는다.

/** 자식 하나를 만들어 붙인다 — 클래스만 준다(글자 0). */
function part(parent, cls) {
  const s = document.createElement('span');
  s.className = cls;
  parent.appendChild(s);
  return s;
}

/**
 * ★도구 그림 — 컴프 걸음 ② 프레임(`4b-0`·`4c-0`·`4d-0`)과 반응 프레임(`4b-2`·`4c-2`)의 모양.
 * @param {string} instrument 도구 id
 * @param {'idle'|'acted'} variant 컴프의 두 판 — 걸음 ② 그대로 / 행동 뒤
 * @returns {HTMLElement|null} ⛔컴프에 없는 도구는 **null**(지어 주지 않는다)
 */
export function toolShape(instrument, variant = 'idle') {
  const box = document.createElement('span');
  box.className = `v2-shape v2-shape--${instrument} v2-shape--${variant}`;
  box.setAttribute('aria-hidden', 'true');
  if (instrument === 'pendulum') {
    /* 컴프 4b: 꼭지 원 · 줄(flex:1) · 구슬. 행동 뒤에는 꼭지가 진해지고 구슬이 작아진다. */
    part(box, 'v2-shape__cap');
    part(box, 'v2-shape__cord');
    part(box, 'v2-shape__bob');
    return box;
  }
  if (instrument === 'crystal') {
    /* 컴프 4c: 구 + 겉막 + 빛 두 줄, 그 아래 받침. ⚠️받침은 구 **밖**이다(형제). */
    const orb = part(box, 'v2-shape__orb');
    part(orb, 'v2-shape__film');
    part(orb, 'v2-shape__glare v2-shape__glare--a');
    part(orb, 'v2-shape__glare v2-shape__glare--b');
    part(box, 'v2-shape__stand');
    return box;
  }
  if (instrument === 'almanac') {
    /* 컴프 4d: 넓은 판 하나 + 좁은 기둥 셋(마지막 기둥만 바깥 반경). */
    part(box, 'v2-shape__leaf');
    part(box, 'v2-shape__rib');
    part(box, 'v2-shape__rib');
    part(box, 'v2-shape__rib v2-shape__rib--last');
    return box;
  }
  if (instrument === 'dice') {
    /* ★★컴프 8a(2026-09-28 · incoming RC16-D): 3×3 격자 판 + 눈.
       굴리기 전 = 눈 셋(대각선 · 연한 색) · 굴린 뒤 = 눈 다섯(네 모서리 + 가운데 · 앰버).
       ⚠️눈의 수는 **그림**이다 — 값({flow} 지지 12)과 짝이 없다(값은 반응 카드가 든다 · 글자 0). */
    const cells = variant === 'acted' ? DICE_PIPS.acted : DICE_PIPS.idle;
    for (const [col, row] of cells) {
      const pip = part(box, 'v2-shape__pip');
      pip.setAttribute('data-cell', `${col}${row}`);
    }
    return box;
  }
  /* ⛔모르는 도구 — 컴프에 그림이 **없다**. 지어 주지 않고 **없다고 돌려준다**. */
  return null;
}

/** ★주사위 눈 자리 — 컴프 8a 의 grid-column / grid-row 그대로(열, 행 · 1..3). */
export const DICE_PIPS = Object.freeze({
  idle: Object.freeze([[1, 1], [2, 2], [3, 3]]),
  acted: Object.freeze([[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]]),
});

/**
 * ★★궁합 면 걸음 ① 끌림의 주사위(2026-10-02 · 판정 0332 §9-1 D3 · §9 네 자리 결정 1).
 *   굴리기 전 = 정본 7e ④ 그림(판 안 마름모 하나) · 굴린 뒤 = 컴프 RC21-I 13b 「멈춤」 그림(눈 다섯 = DICE_PIPS.acted).
 *   ⚠️★눈은 **그림**이다 — 끌림 값과 짝 0. 그래서 이 함수는 **값을 받지 않는다**(받을 자리가 없으면 짝지을 수도 없다).
 *   옷(장밋빛 · 96 판)은 v2-couple.css 의 v2-shape--couple 이 든다. 잠금 web/v2CoupleRoll.test.js R1·R2·R6.
 * @param {'idle'|'acted'} variant
 * @returns {HTMLElement}
 */
export function coupleDiceShape(variant) {
  if (flag('v2Art') && (variant === 'idle' || variant === 'acted')) {
    v2ArtStyle();
    const die = document.createElement('span'); die.className='v2-art-die'; die.setAttribute('aria-hidden','true');
    for(let i=0;i<9;i++) part(die,'v2-art-pip'+((variant === 'acted' ? [0,2,4,6,8] : [0,4,8]).includes(i)?' on':''));
    return die;
  }
  if (variant === 'acted') {
    const box = toolShape('dice', 'acted');
    box.classList.add('v2-shape--couple');
    return box;
  }
  if (variant !== 'idle') throw new Error(`v2-shapes: unknown couple dice variant '${variant}'`);
  const box = document.createElement('span');
  box.className = 'v2-shape v2-shape--dice v2-shape--idle v2-shape--couple';
  box.setAttribute('aria-hidden', 'true');
  part(box, 'v2-shape__gem');
  return box;
}

/** ★궁합 걸음 ④ 이해 구의 세 판 — 컴프 RC21-I 13d 의 ⓐ 누르기 전 · ⓑ 진행 중 · ⓒ 드러난 뒤. */
export const COUPLE_CRYSTAL_VARIANTS = Object.freeze(['idle', 'busy', 'acted']);

/**
 * ★★궁합 면 걸음 ④ 이해의 구(2026-10-06 · 판정 0334 §2-6 · §3 B2 · 컴프 RC21-I 13d ⓐⓑⓒ).
 *   ⓐ idle  = 오늘 면 수정구와 **같은 부품**(구 + 겉막 + 빛 두 줄 + 받침 · 4c) — 옷만 장밋빛(v2-couple.css).
 *   ⓑ busy  = 구 + 겉막 + **고리 둘**(빛 줄 0) + 받침 — 13d ⓑ 의 그림.
 *   ⓒ acted = 오늘 면 수정구 행동 뒤와 같은 부품(112 · 막·빛 숨음 · 4c-2) — 13d ⓒ 의 멈춘 구.
 *   ⚠️★글자 0 · 값 0 — 구 안은 비운다(장 09 §2-e 수정구 「구 안 글자 0」 · 13d 둘째 주석). 진행 글자는 구 **밖**(부르는 쪽이 단다).
 *   옷 = v2-couple.css 의 v2-shape--couple. 잠금 web/v2CoupleReveal.test.js.
 * @param {'idle'|'busy'|'acted'} variant
 * @returns {HTMLElement}
 */
export function coupleCrystalShape(variant) {
  if (!COUPLE_CRYSTAL_VARIANTS.includes(variant)) throw new Error(`v2-shapes: unknown couple crystal variant '${variant}'`);
  if (variant !== 'busy') {
    const box = toolShape('crystal', variant);
    box.classList.add('v2-shape--couple');
    return box;
  }
  const box = document.createElement('span');
  box.className = 'v2-shape v2-shape--crystal v2-shape--busy v2-shape--couple';
  box.setAttribute('aria-hidden', 'true');
  const orb = part(box, 'v2-shape__orb');
  part(orb, 'v2-shape__film');
  part(orb, 'v2-shape__ring v2-shape__ring--a');
  part(orb, 'v2-shape__ring v2-shape__ring--b');
  part(box, 'v2-shape__stand');
  return box;
}

/** ★컴프에 그림이 있는 도구 — 바깥이 값으로 물을 수 있게 내놓는다(⛔목록을 두 곳에 안 적는다). */
export const SHAPED = Object.freeze(['dice', 'pendulum', 'crystal', 'almanac']);
