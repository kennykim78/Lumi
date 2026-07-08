/**
 * navIcon — 하단 탭바 라인아트 아이콘 (충실 재현 F1 · 2026-07-08).
 * 컴프 `_comp-import/Yeona Redesign.dc.html` 4c/4e 네비 도형(html 99-101)을 인라인 SVG로 이식.
 * 이모지(🏠👥⚙️) → 라인아트. mascot.js 선례처럼 순수 함수·SVG 문자열·인라인 hex 0.
 *
 * ★ 채색: 전부 currentColor(탭 항목의 color 를 따름 → 활성 ink / 비활성 faint 는 base.css 가 결정)
 *   + 겹침 마스킹만 var(--color-surface). 인라인 hex 0(qa-gate 통과).
 * ★ 노출 텍스트 0: aria-label 은 라벨(<span>)이 전달 → 아이콘은 aria-hidden(장식).
 * ★ 표시 계층만: 라우팅/route/match 로직 무관(app.js TABS 가 표시 아이콘만 이 헬퍼로 교체).
 */

const NS = 'http://www.w3.org/2000/svg';

/* 컴프 도형(html 99-101) → viewBox 정규화 SVG 문자열.
 * home: 원 + 우측 inset 그림자(보름달) = 원 outline + 우측 lune 채움.
 * people: 겹친 두 원(왼쪽 outline · 오른쪽 surface 채움으로 마스킹 overlap).
 * settings: 햄버거 3줄(가운데 짧음). */
const SHAPES = {
  home: {
    box: '0 0 22 22',
    svg:
      '<circle cx="11" cy="11" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<path d="M11 2.6 A8.4 8.4 0 0 1 11 19.4 A5.4 5.4 0 0 0 11 2.6 Z" fill="currentColor"/>',
  },
  people: {
    box: '0 0 22 18',
    svg:
      '<circle cx="8" cy="9" r="5.4" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
      '<circle cx="14" cy="9" r="5.4" fill="var(--color-surface)" stroke="currentColor" stroke-width="1.6"/>',
  },
  settings: {
    box: '0 0 20 14',
    svg:
      '<line x1="1" y1="2" x2="19" y2="2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<line x1="1" y1="7" x2="13" y2="7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
      '<line x1="1" y1="12" x2="19" y2="12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  },
};

/**
 * 하단 탭 라인아트 아이콘 SVG 엘리먼트.
 * @param {string} key   'home' | 'people' | 'settings' (미지 → home 폴백)
 * @param {boolean} [active] 활성 여부(색은 base.css .is-active 가 currentColor 로 처리 → 표시 shape 동일).
 * @returns {SVGElement|HTMLElement}
 */
export function navIcon(key, active = false) {
  const shape = SHAPES[key] || SHAPES.home;
  const svg =
    typeof document.createElementNS === 'function'
      ? document.createElementNS(NS, 'svg')
      : document.createElement('svg');
  svg.setAttribute('viewBox', shape.box);
  svg.setAttribute('class', 'tabbar__glyph' + (active ? ' is-active' : ''));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.innerHTML = shape.svg;
  return svg;
}
