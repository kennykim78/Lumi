/**
 * Mascot — 카테고리 마스코트 캐릭터 라이브러리 (Phase 1 리디자인 · 2b 캐릭터 시트).
 * 이모지 → 부드러운 파스텔 캐릭터. 각 마스코트는 viewBox 0 0 54 54 의 단일 인라인 SVG로,
 * width/height 로 임의 크기에 스케일된다(콤프의 절대배치 <span> 스택을 SVG 도형으로 이식).
 *
 * ★ 불변: 채색은 전부 var(--mascot-*) (인라인 hex 0 · qa-gate 통과). tokens.css §2.8 참조.
 * ★ 역할 격리(design.md §9): 마스코트 톤은 band(데이터)·situation(배경) 어디에도 쓰지 않는 제3 역할.
 * ★ 노출 텍스트 0: aria-label 은 호출부에서 t() 로 주입(label 옵션). 하드코딩 한글/영문 없음.
 */

const NS = 'http://www.w3.org/2000/svg';

/** 지원 마스코트 종류(SSOT). */
export const MASCOT_KINDS = ['moon', 'cloud', 'heart', 'block', 'sun'];

/** situation(상황) → 마스코트 종류 매핑(홈 상황 카드가 상황명으로 조회). */
const SITUATION_TO_KIND = {
  bored: 'moon',
  bond: 'cloud',
  date: 'heart',
  work: 'block',
  party: 'sun',
};

/**
 * 상황명 → 마스코트 종류. 미지의 상황이면 안전 폴백(moon).
 * @param {string} situation
 * @returns {string}
 */
export function mascotForSituation(situation) {
  return SITUATION_TO_KIND[situation] || 'moon';
}

/* ── 해(sun) 광선: repeating-conic-gradient 근사 = 8방향 짧은 방사선(순수·결정론) ── */
function sunRays() {
  const cx = 27;
  const cy = 27;
  const rIn = 16.5; // 본체(r16) 바로 바깥
  const rOut = 24;
  let out = '';
  for (let k = 0; k < 8; k++) {
    const th = (k * 45 * Math.PI) / 180; // 위(12시)에서 시계방향
    const sx = (cx + rIn * Math.sin(th)).toFixed(2);
    const sy = (cy - rIn * Math.cos(th)).toFixed(2);
    const ex = (cx + rOut * Math.sin(th)).toFixed(2);
    const ey = (cy - rOut * Math.cos(th)).toFixed(2);
    out +=
      `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" ` +
      'stroke="var(--mascot-sun-ray)" stroke-width="2.6" stroke-linecap="round"/>';
  }
  return out;
}

/* ── 각 마스코트의 SVG 도형 문자열(모든 fill/stroke = var(--mascot-*)) ── */
const SHAPES = {
  // 오늘·달: 라벤더 본체 + 우상단 gold diamond 별 + 졸린 감은 눈(아래로 굽은 획) + 볼 + 미소.
  moon:
    '<rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/>' +
    '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>' +
    '<path d="M16 25 Q20 30 24 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M30 25 Q34 30 38 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cx="15.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/>' +
    '<ellipse cx="38.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/>' +
    '<path d="M22 33 Q26 38 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>',

  // 친구·구름: 세이지 3엽 구름 본체 + 점 눈 + 미소 + 은은한 볼.
  cloud:
    '<rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/>' +
    '<circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/>' +
    '<circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/>' +
    '<circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/>' +
    '<circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/>' +
    '<path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>' +
    '<ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/>' +
    '<ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/>',

  // 소개팅·하트: 로즈 얼굴 + 상단 하트 안테나(점 2 + 회전 사각) + 점 눈 + 볼 + 미소.
  heart:
    '<circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
    '<circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
    '<rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/>' +
    '<circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/>' +
    '<circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/>' +
    '<circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/>' +
    '<ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/>' +
    '<ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/>' +
    '<path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>',

  // 회사·블록: 슬레이트 라운드 사각 본체 + 안테나(선 + gold 점) + 점 눈 + 평평한 입.
  block:
    '<rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/>' +
    '<circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/>' +
    '<rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/>' +
    '<circle cx="20.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/>' +
    '<circle cx="33.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/>' +
    '<rect x="22" y="35" width="10" height="2" rx="1" fill="var(--mascot-block-ink)"/>',

  // 모임·해: 방사 광선(conic 근사) + 앰버 본체 + 점 눈 + 볼 + 미소.
  sun:
    sunRays() +
    '<circle cx="27" cy="27" r="16" fill="var(--mascot-sun-body)"/>' +
    '<circle cx="21.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/>' +
    '<circle cx="32.25" cy="24.25" r="2.25" fill="var(--mascot-sun-ink)"/>' +
    '<ellipse cx="19" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/>' +
    '<ellipse cx="35" cy="30" rx="3" ry="2" fill="var(--mascot-sun-cheek)"/>' +
    '<path d="M22 27 Q27 33 32 27" fill="none" stroke="var(--mascot-sun-ink)" stroke-width="2" stroke-linecap="round"/>',
};

/* Result faces (good / normal / caution), copied from approved mock 2026-12-23_art-characters.html.
 * Not placed on any screen yet. The heart keeps its position in all three. */
const FACE_SHAPES = {
  moon: {
    good:
      '<rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/>' +
      '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>' +
      '<path d="M15 26.5 Q19 20.5 23 26.5" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M29 26.5 Q33 20.5 37 26.5" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="14" cy="32" rx="3.8" ry="2.2" fill="var(--mascot-moon-cheek)"/>' +
      '<ellipse cx="38" cy="32" rx="3.8" ry="2.2" fill="var(--mascot-moon-cheek)"/>' +
      '<path d="M21 32.5 L31 32.5 C31 39.5 21 39.5 21 32.5 Z" fill="var(--mascot-moon-ink)" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    normal:
      '<rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/>' +
      '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>' +
      '<path d="M15 25 Q19 30 23 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M29 25 Q33 30 37 25" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="14.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/>' +
      '<ellipse cx="37.5" cy="33" rx="3.5" ry="2" fill="var(--mascot-moon-cheek)"/>' +
      '<path d="M22 33 Q26 37.5 30 33" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>',
    caution:
      '<rect x="46" y="0" width="8" height="8" rx="1.5" transform="rotate(45 50 4)" fill="var(--mascot-star)"/>' +
      '<circle cx="26" cy="28" r="21" fill="var(--mascot-moon-body)"/>' +
      '<path d="M15 22.5 Q18.5 22 21.5 19.5" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M37 22.5 Q33.5 22 30.5 19.5" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="19" cy="27.5" r="2.3" fill="var(--mascot-moon-ink)"/>' +
      '<circle cx="33" cy="27.5" r="2.3" fill="var(--mascot-moon-ink)"/>' +
      '<ellipse cx="14.5" cy="34" rx="3.2" ry="1.8" fill="var(--mascot-moon-cheek)" opacity="0.6"/>' +
      '<ellipse cx="37.5" cy="34" rx="3.2" ry="1.8" fill="var(--mascot-moon-cheek)" opacity="0.6"/>' +
      '<path d="M22.5 36 C23.8 36 24.4 34.2 26 34.2 C27.6 34.2 28.2 36 29.5 36" fill="none" stroke="var(--mascot-moon-ink)" stroke-width="2" stroke-linecap="round"/>',
  },
  cloud: {
    good:
      '<rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/>' +
      '<path d="M17 29.5 Q20.5 23.5 24 29.5" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M31 29.5 Q34.5 23.5 38 29.5" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="16" cy="33" rx="3.3" ry="2.1" fill="var(--mascot-cloud-cheek)" opacity="0.85"/>' +
      '<ellipse cx="39" cy="33" rx="3.3" ry="2.1" fill="var(--mascot-cloud-cheek)" opacity="0.85"/>' +
      '<path d="M22.5 32.5 L32.5 32.5 C32.5 39 22.5 39 22.5 32.5 Z" fill="var(--mascot-cloud-ink)" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    normal:
      '<rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="20.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/>' +
      '<circle cx="34.5" cy="28.5" r="2.5" fill="var(--mascot-cloud-ink)"/>' +
      '<ellipse cx="17" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/>' +
      '<ellipse cx="38" cy="33" rx="3" ry="2" fill="var(--mascot-cloud-cheek)" opacity="0.7"/>' +
      '<path d="M23 31 Q27.5 36 32 31" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>',
    caution:
      '<rect x="4" y="20" width="46" height="24" rx="12" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="19" cy="23" r="11" fill="var(--mascot-cloud-body)"/>' +
      '<circle cx="38" cy="21" r="12" fill="var(--mascot-cloud-body)"/>' +
      '<path d="M16.5 24.5 Q20 24 23 21.5" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M38.5 24.5 Q35 24 32 21.5" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="20.5" cy="29.5" r="2.4" fill="var(--mascot-cloud-ink)"/>' +
      '<circle cx="34.5" cy="29.5" r="2.4" fill="var(--mascot-cloud-ink)"/>' +
      '<ellipse cx="16.5" cy="35" rx="2.8" ry="1.7" fill="var(--mascot-cloud-cheek)" opacity="0.45"/>' +
      '<ellipse cx="38.5" cy="35" rx="2.8" ry="1.7" fill="var(--mascot-cloud-cheek)" opacity="0.45"/>' +
      '<path d="M24 36.5 C25.3 36.5 25.9 34.7 27.5 34.7 C29.1 34.7 29.7 36.5 31 36.5" fill="none" stroke="var(--mascot-cloud-ink)" stroke-width="2" stroke-linecap="round"/>',
  },
  heart: {
    good:
      '<circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
      '<rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/>' +
      '<path d="M16 31.5 Q19.5 25.5 23 31.5" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M31 31.5 Q34.5 25.5 38 31.5" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="14.5" cy="35" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/>' +
      '<ellipse cx="39.5" cy="35" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/>' +
      '<path d="M22 35.5 L32 35.5 C32 42.5 22 42.5 22 35.5 Z" fill="var(--mascot-heart-ink)" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    normal:
      '<circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
      '<rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="19.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/>' +
      '<circle cx="34.5" cy="30.5" r="2.5" fill="var(--mascot-heart-ink)"/>' +
      '<ellipse cx="15" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/>' +
      '<ellipse cx="39" cy="35.5" rx="4" ry="2.5" fill="var(--mascot-heart-cheek)"/>' +
      '<path d="M23 36 Q27 40 31 36" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>',
    caution:
      '<circle cx="25" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="29" cy="4" r="3" fill="var(--mascot-heart-body)"/>' +
      '<rect x="24" y="4" width="6" height="6" rx="1" transform="rotate(45 27 7)" fill="var(--mascot-heart-body)"/>' +
      '<circle cx="27" cy="32" r="20" fill="var(--mascot-heart-body)"/>' +
      '<path d="M15.5 26.5 Q19 26 22 23.5" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M38.5 26.5 Q35 26 32 23.5" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="19.5" cy="31.5" r="2.4" fill="var(--mascot-heart-ink)"/>' +
      '<circle cx="34.5" cy="31.5" r="2.4" fill="var(--mascot-heart-ink)"/>' +
      '<ellipse cx="15" cy="37" rx="3.5" ry="2" fill="var(--mascot-heart-cheek)" opacity="0.6"/>' +
      '<ellipse cx="39" cy="37" rx="3.5" ry="2" fill="var(--mascot-heart-cheek)" opacity="0.6"/>' +
      '<path d="M23.5 39 C24.8 39 25.4 37.2 27 37.2 C28.6 37.2 29.2 39 30.5 39" fill="none" stroke="var(--mascot-heart-ink)" stroke-width="2" stroke-linecap="round"/>',
  },
  block: {
    good:
      '<rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/>' +
      '<circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/>' +
      '<rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/>' +
      '<path d="M17 28.5 Q20.5 22.5 24 28.5" fill="none" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M30 28.5 Q33.5 22.5 37 28.5" fill="none" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M22 33.5 L32 33.5 C32 40.5 22 40.5 22 33.5 Z" fill="var(--mascot-block-ink)" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    normal:
      '<rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/>' +
      '<circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/>' +
      '<rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/>' +
      '<circle cx="20.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/>' +
      '<circle cx="33.5" cy="27.5" r="2.5" fill="var(--mascot-block-ink)"/>' +
      '<rect x="22" y="35" width="10" height="2" rx="1" fill="var(--mascot-block-ink)"/>',
    caution:
      '<rect x="26" y="2" width="2" height="8" fill="var(--mascot-block-body)"/>' +
      '<circle cx="27" cy="4" r="4" fill="var(--mascot-star)"/>' +
      '<rect x="8" y="11" width="38" height="38" rx="13" fill="var(--mascot-block-body)"/>' +
      '<path d="M16.5 23.5 Q20 23 23 20.5" fill="none" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M37.5 23.5 Q34 23 31 20.5" fill="none" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="20.5" cy="28.5" r="2.4" fill="var(--mascot-block-ink)"/>' +
      '<circle cx="33.5" cy="28.5" r="2.4" fill="var(--mascot-block-ink)"/>' +
      '<path d="M23.5 36.5 C24.8 36.5 25.4 34.7 27 34.7 C28.6 34.7 29.2 36.5 30.5 36.5" fill="none" stroke="var(--mascot-block-ink)" stroke-width="2" stroke-linecap="round"/>',
  },
};

/**
 * 카테고리 마스코트 SVG 엘리먼트 생성.
 * @param {object} opts
 * @param {string} opts.kind   MASCOT_KINDS 중 하나(미지 → moon 폴백)
 * @param {number} [opts.size] 픽셀 크기(정사각, 기본 54)
 * @param {string} [opts.label] t() 로 주입된 aria-label(없으면 장식 → aria-hidden)
 * @param {'good'|'normal'|'caution'} [opts.face] result face for moon, cloud, heart, block; omitted = the usual face
 * @returns {SVGElement|HTMLElement}
 */
export function Mascot({ kind, size = 54, label = '', face } = {}) {
  const k = SHAPES[kind] ? kind : 'moon';
  // 브라우저: SVG 네임스페이스 엘리먼트(실렌더). 테스트 스텁: createElementNS 부재 → createElement 폴백.
  const svg =
    typeof document.createElementNS === 'function'
      ? document.createElementNS(NS, 'svg')
      : document.createElement('svg');
  svg.setAttribute('viewBox', '0 0 54 54');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('class', 'mascot mascot--' + k);
  svg.setAttribute('role', 'img');
  if (label) {
    svg.setAttribute('aria-label', label);
  } else {
    // 장식(옆 텍스트가 의미 전달) — 접근성 트리에서 숨김.
    svg.setAttribute('aria-hidden', 'true');
  }
  svg.innerHTML = FACE_SHAPES[k]?.[face] || SHAPES[k];
  return svg;
}
