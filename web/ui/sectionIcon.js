/**
 * sectionIcon — 충실 재현 F2 · 리포트 그룹/티저/사다리 구조 글리프 (2026-07-08).
 * 남은 UI 렌더 이모지(🌤🌿🌗💬🗓·🔒·🌸🌱)를 컴프 톤 인라인 SVG로 이식.
 * 컴프 `_comp-import/Yeona Redesign.dc.html`(색원 배경 + 내부 도형·자물쇠·새싹) 참조.
 * 패턴: navIcon.js·mascot.js 선례 — 순수 함수·SVG 문자열·인라인 hex 0.
 *
 * ★ 채색: 글리프 도형 = currentColor(소비 컨텍스트 색을 따름 — 리포트 잉크 / 잠금 라일락 / 사다리 텍스트).
 *   장식 원 배경 = var(--color-surface-alt) (design.md §9 색역할: 장식·톤차이 · band/situation 데이터 아님).
 *   블룸 중심 마스킹만 var(--color-surface). 인라인 hex 0(qa-gate 통과).
 * ★ 노출 텍스트 0: 전부 장식(옆 제목/라벨이 의미 전달) → aria-hidden. 하드코딩 문자열 없음(불변 #2).
 * ★ 표시 계층만: 엔진/시드/퍼널/로직 무관 — 이모지 문자열을 이 헬퍼 노드로 교체할 뿐.
 */

const NS = 'http://www.w3.org/2000/svg';

/* 리포트 그룹 장식 원(surface-alt·톤차이). 리포트 5종만 배경 원을 갖는다. */
const BG = '<circle cx="12" cy="12" r="11" fill="var(--color-surface-alt)"/>';

/* ── 각 아이콘의 SVG 도형 문자열(viewBox 0 0 24 24 · fill/stroke = currentColor/토큰) ── */
const SHAPES = {
  // 총평(overview) = 문서: 페이지 outline + 본문 3줄.
  'report-overview':
    BG +
    '<rect x="8" y="6.5" width="8" height="11" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
    '<line x1="10" y1="9.6" x2="14" y2="9.6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>' +
    '<line x1="10" y1="12" x2="14" y2="12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>' +
    '<line x1="10" y1="14.4" x2="12.6" y2="14.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',

  // 국면 흐름(phases) = 상승하는 점 3개 + 은은한 연결선.
  'report-timeline':
    BG +
    '<polyline points="8,15 12,12.5 16,9.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="8" cy="15" r="1.6" fill="currentColor"/>' +
    '<circle cx="12" cy="12.5" r="1.6" fill="currentColor"/>' +
    '<circle cx="16" cy="9.5" r="1.6" fill="currentColor"/>',

  // 다섯 신호(strengths) = 점 5개(퀸컹크스 성좌).
  'report-signals':
    BG +
    '<circle cx="12" cy="8" r="1.5" fill="currentColor"/>' +
    '<circle cx="8" cy="12" r="1.5" fill="currentColor"/>' +
    '<circle cx="16" cy="12" r="1.5" fill="currentColor"/>' +
    '<circle cx="10" cy="16" r="1.5" fill="currentColor"/>' +
    '<circle cx="14" cy="16" r="1.5" fill="currentColor"/>',

  // 대화 가이드(advice) = 말풍선 + 말줄임 점 3.
  'report-dialog':
    BG +
    '<path d="M7 8.6 h10 a1.6 1.6 0 0 1 1.6 1.6 v3.2 a1.6 1.6 0 0 1 -1.6 1.6 h-4 l-2.4 2.2 v-2.2 h-3.6 a1.6 1.6 0 0 1 -1.6 -1.6 v-3.2 a1.6 1.6 0 0 1 1.6 -1.6 z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>' +
    '<circle cx="9.6" cy="11.8" r="0.9" fill="currentColor"/>' +
    '<circle cx="12" cy="11.8" r="0.9" fill="currentColor"/>' +
    '<circle cx="14.4" cy="11.8" r="0.9" fill="currentColor"/>',

  // 기록/예보(forecast) = 책갈피(북마크 리본).
  'report-record':
    BG +
    '<path d="M9 6.6 h6 a1 1 0 0 1 1 1 v9.8 l-4 -2.6 l-4 2.6 v-9.8 a1 1 0 0 1 1 -1 z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>',

  // 잠금(자물쇠) = shackle 아치 + 본체 + 열쇠구멍. 배경 원 없음(소비처 배지가 감쌈).
  lock:
    '<path d="M8.5 11 v-2.2 a3.5 3.5 0 0 1 7 0 v2.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
    '<rect x="6.5" y="11" width="11" height="8.4" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
    '<circle cx="12" cy="14.6" r="1.15" fill="currentColor"/>' +
    '<line x1="12" y1="15.5" x2="12" y2="17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',

  // 새싹(성장 여지) = 줄기 + 잎 2. bloomed(완료)이면 위에 blossom 링 추가(피었다).
  sprout:
    '<path d="M12 19 v-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M12 14.6 C 9 14.6 7 12.6 7 10 C 10 10 12 12 12 14.6 Z" fill="currentColor"/>' +
    '<path d="M12 13 C 15 13 17 11 17 8.4 C 14 8.4 12 10.4 12 13 Z" fill="currentColor"/>',

  // ── TodayCard 도메인 아이콘(overall/work/money/love/health) — 이모지 🌤💼💰❤🌿 이식 ──
  // 배경 원 없음(도메인 카드 헤더 인라인·currentColor=카드 잉크).
  // 종합(overall) = 해: 원반 + 8방 광선.
  'domain-overall':
    '<circle cx="12" cy="12" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
    '<line x1="12" y1="3.6" x2="12" y2="5.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="12" y1="18.4" x2="12" y2="20.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="3.6" y1="12" x2="5.6" y2="12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="18.4" y1="12" x2="20.4" y2="12" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="16.5" y1="7.5" x2="17.9" y2="6.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="16.5" y1="16.5" x2="17.9" y2="17.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="7.5" y1="16.5" x2="6.1" y2="17.9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>' +
    '<line x1="7.5" y1="7.5" x2="6.1" y2="6.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',

  // 일(work) = 서류가방: 본체 + 손잡이 + 잠금선.
  'domain-work':
    '<rect x="5" y="9" width="14" height="9" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
    '<path d="M9.5 9 v-1.4 a1.2 1.2 0 0 1 1.2 -1.2 h2.6 a1.2 1.2 0 0 1 1.2 1.2 v1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
    '<line x1="5" y1="13" x2="19" y2="13" stroke="currentColor" stroke-width="1.2"/>',

  // 재물(money) = 동전: 외곽 원 + 마름모.
  'domain-money':
    '<circle cx="12" cy="12" r="6.2" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
    '<rect x="9.5" y="9.5" width="5" height="5" rx="0.8" transform="rotate(45 12 12)" fill="none" stroke="currentColor" stroke-width="1.1"/>',

  // 애정(love) = 하트.
  'domain-love':
    '<path d="M12 18 C 5 13.5 6 8 9.5 8 C 11 8 12 9.2 12 9.2 C 12 9.2 13 8 14.5 8 C 18 8 19 13.5 12 18 Z" fill="currentColor"/>',

  // 건강(health) = 잎: 잎 본체 + surface 색 잎맥.
  'domain-health':
    '<path d="M6 18 C 6 10 12 6 18 6 C 18 14 12 18 6 18 Z" fill="currentColor"/>' +
    '<path d="M8 16 C 11 13 14 10 17 7" fill="none" stroke="var(--color-surface)" stroke-width="1.2" stroke-linecap="round"/>',
};

/* sprout bloomed(개화) 시 줄기 위에 얹는 blossom(꽃 링 + surface 중심). */
const SPROUT_BLOOM =
  '<circle cx="12" cy="6.8" r="2.7" fill="currentColor"/>' +
  '<circle cx="12" cy="6.8" r="1" fill="var(--color-surface)"/>';

/**
 * 구조 글리프 SVG 엘리먼트.
 * @param {string} name  SHAPES 키(report-overview·report-timeline·report-signals·report-dialog·report-record·lock·sprout). 미지 → 빈 글리프.
 * @param {object} [opts]
 * @param {number} [opts.size]        픽셀 크기(정사각, 기본 22)
 * @param {boolean} [opts.bloomed]    sprout 전용 — true면 개화(피었다) blossom 추가
 * @param {string} [opts.className]   추가 클래스(소비처 CSS 훅, 예: report-group__icon)
 * @returns {SVGElement|HTMLElement}
 */
export function sectionIcon(name, opts = {}) {
  const { size = 22, bloomed = false, className = '' } = opts;
  let shape = SHAPES[name] || '';
  if (name === 'sprout' && bloomed) shape += SPROUT_BLOOM;

  // 브라우저: SVG 네임스페이스 엘리먼트(실렌더). 테스트/DOM 스텁: createElementNS 부재 → createElement 폴백.
  const svg =
    typeof document.createElementNS === 'function'
      ? document.createElementNS(NS, 'svg')
      : document.createElement('svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('class', ('section-icon section-icon--' + name + ' ' + className).trim());
  svg.setAttribute('aria-hidden', 'true'); // 장식(옆 제목/라벨이 의미 전달)
  svg.setAttribute('fill', 'none');
  svg.innerHTML = shape;
  return svg;
}
