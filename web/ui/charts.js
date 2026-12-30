/**
 * charts.js — 순수 함수 SVG 시각화 프리미티브(라이브러리 0·DOM 미접근).
 *
 * 규율(작업지시서 W2-1 · design.md §8 차트 스타일 가이드 · lumi-signal-map.md):
 *  - 순수: 입력(숫자·키·라벨) → SVG **문자열** 반환. 문서/노드 생성 0, Math.random/Date.now 0(결정론).
 *  - 불변 #1·#2: 여기엔 한글·t()·엔진 구조 키(samhap 등)를 넣지 않는다. 모든 노출 문자열(라벨·aria)은
 *    호출자가 로케일 해소해 인자로 전달한다. 방향(up/flat/down)만 구조 신호로 받는다.
 *  - 색은 design.md 토큰 CSS 변수만(인라인 hex 금지): var(--token-*-fg/bg)·var(--chart-bar-*)·var(--trend-*-color)·
 *    var(--color-primary)·var(--color-border)·var(--color-text)·var(--color-text-muted).
 *  - 접근성(계약 5): 모든 <svg> role="img" + aria-label(호출자 제공). 색 단독 의미전달 금지 →
 *    값마다 수치 또는 방향 기호(▲■▼)를 <text>로 병기.
 *  - 정적 렌더(애니메이션 없음) → reduced-motion 가드 불필요.
 *  - 최소 크기(design §8.1): 차트 min-height 96, 정렬막대 1행 ≥28, 스파크라인 ≥40×96.
 *
 * 게이지(단일 수치)는 web/ui/ScoreGauge.js 재사용 — 여기서 중복 생성 금지.
 * 좌석맵 in-app 원형 배치=seatingRing(모임 전속 · capture.js 는 공유 캔버스판), elementDiagram은 W3.
 */

const NS = 'http://www.w3.org/2000/svg';

/** XML 이스케이프(호출자 라벨은 임의 문자열일 수 있음). */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/** 좌표 결정론 포맷(부동소수 지터 방지). */
function n(v) {
  const x = Number(v);
  return Number.isFinite(x) ? Number(x.toFixed(2)) : 0;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** 루트 <svg> 래퍼 — role/aria/viewBox 일괄. */
function svgRoot({ w, h, ariaLabel, body, stretch = false }) {
  return (
    `<svg xmlns="${NS}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" `
    + `role="img" aria-label="${esc(ariaLabel)}" class="lumi-chart"`
    + (stretch ? ` preserveAspectRatio="none" style="display:block;width:100%;height:${h}px;"` : '')
    + `>${body}</svg>`
  );
}

/** 극좌표 → "x y"(0°=위, 시계방향). */
function polar(cx, cy, r, angleDeg) {
  const a = (angleDeg - 90) * Math.PI / 180;
  return `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
}

/* ────────────────────────────────────────────────────────────────────────
 * 1) sortedBars — 소개팅·리포트 전속(레이더 대체·W0-1: 5축 범주형→레이더 불가).
 *    방향 강→약 정렬(up→flat→down, 안정정렬). 막대 길이=방향 3계단 고정(수치 아님).
 * ──────────────────────────────────────────────────────────────────────── */

const DIR_RANK = { up: 0, flat: 1, down: 2 };
const DIR_SYMBOL = { up: '▲', flat: '■', down: '▼' };
const DIR_LEN = { up: 1, flat: 0.6, down: 0.35 }; // 방향 3계단 고정 비율
// 채움은 var(…) 전체를 글자 그대로 적는다 — tools/token-usage.mjs 가 조립된 이름은 소비로 못 본다.
const DIR_FILL = { up: 'var(--chart-bar-good)', flat: 'var(--chart-bar-mid)', down: 'var(--chart-bar-caution)' };
const DIR_FG = { up: '--token-good-fg', flat: '--trend-flat-color', down: '--token-caution-fg' };

function normDir(d) {
  return d === 'up' || d === 'down' ? d : 'flat';
}

/**
 * @param {object} o
 * @param {Array<{label:string, direction:'up'|'flat'|'down', keyLabel?:string}>} o.items
 * @param {string} o.ariaLabel  호출자 제공 수치/방향 요약(t()).
 * @param {number} [o.width=320]
 * @returns {string} SVG
 */
export function sortedBars({ items, ariaLabel, width = 320 } = {}) {
  const list = Array.isArray(items) ? items : [];
  const W = Math.max(240, width);
  const P = 12;            // --space-md 내부 패딩
  // Budget one em per code point without depending on DOM/font measurement.
  // Reserve up to six axis ems in the compact rail. Longer axis prose already
  // existed before factor wrapping; it must not change otherwise-fitting tags.
  const compactTrackW = Math.round(W * 0.34);
  const tagSpace = W - (P + compactTrackW + 24) - 6;
  // Rough width in ems: full-width scripts 1, others about half.
  const ems = s => Array.from(String(s || '')).reduce((a, c) => a + (c.codePointAt(0) >= 0x2E80 ? 1 : 0.52), 0);
  const stacked = list.some(it => it && it.keyLabel
    && Array.from(String(it.keyLabel).normalize('NFC')).length * 11
      > tagSpace - Math.min(Array.from(String(it.label || '').normalize('NFC')).length, 6) * 14)
    // Korean keeps the rule above. Other scripts also stack when label and tag cannot share the rail.
    || (!list.some(it => /\p{Script=Hangul}/u.test(it?.label))
      && list.some(it => ems(it?.label) * 14 + ems(it?.keyLabel) * 11 > tagSpace - 10));
  const ROW = stacked ? 72 : 32; // 1행 높이(≥28)
  const H = Math.max(96, P * 2 + list.length * ROW); // 최소 높이 96
  const trackW = stacked ? W - P * 2 : compactTrackW;
  const barH = 16;

  if (list.length === 0) {
    return svgRoot({ w: W, h: H, ariaLabel, body: '' });
  }

  // 방향 강→약 안정정렬(인덱스 타이브레이크).
  const sorted = list
    .map((it, i) => ({ it, i, dir: normDir(it && it.direction) }))
    .sort((a, b) => (DIR_RANK[a.dir] - DIR_RANK[b.dir]) || (a.i - b.i));

  const rows = sorted.map((row, idx) => {
    const dir = row.dir;
    const top = P + idx * ROW;
    const cy = top + (stacked ? 50 : ROW / 2);
    const barY = n(cy - barH / 2);
    const barW = n(trackW * DIR_LEN[dir]);
    const label = (row.it && row.it.label) || '';
    const keyLabel = row.it && row.it.keyLabel;
    const symX = stacked ? P : P + trackW + 8;
    const labX = symX + 16;
    const labelY = stacked ? top + 10 : cy;

    // 트랙(중립 외곽) + 방향 막대(--chart-bar-* 채움: 라이트 band bg · 다크 band fg).
    const track = `<rect x="${P}" y="${barY}" width="${trackW}" height="${barH}" rx="${barH / 2}" `
      + `fill="none" stroke="var(--color-border)" stroke-width="1"/>`;
    const bar = `<rect x="${P}" y="${barY}" width="${barW}" height="${barH}" rx="${barH / 2}" `
      + `fill="${DIR_FILL[dir]}"/>`;
    // 방향 기호(색+기호 병기).
    const sym = `<text x="${symX}" y="${n(labelY)}" font-size="13" dominant-baseline="middle" `
      + `fill="var(${DIR_FG[dir]})">${DIR_SYMBOL[dir]}</text>`;
    // Preserve the original inline tspan bytes when the factor fits its rail.
    const foot = !keyLabel ? '' : stacked
      ? `<text x="${labX}" y="${n(top + 30)}" font-size="11" dominant-baseline="middle" `
        + `fill="var(--color-text-muted)">${esc(keyLabel)}</text>`
      : `<tspan dx="6" font-size="11" fill="var(--color-text-muted)">${esc(keyLabel)}</tspan>`;
    // A label longer than the stacked line is narrowed to fit (long non-Korean sentences).
    const room = W - labX - 4;
    const fit = stacked && !/\p{Script=Hangul}/u.test(label) && ems(label) * 14 > room
      ? ' textLength="' + room + '" lengthAdjust="spacingAndGlyphs"' : '';
    const lab = `<text x="${labX}" y="${n(labelY)}" font-size="14" dominant-baseline="middle" `
      + `fill="var(--color-text)"${fit}>${esc(label)}${stacked ? '' : foot}</text>`;

    return track + bar + sym + lab + (stacked ? foot : '');
  }).join('');

  return svgRoot({ w: W, h: H, ariaLabel, body: rows });
}

/* ────────────────────────────────────────────────────────────────────────
 * 2) elementWheel — 심심(솔로) 전속. 5분할 도넛, 분할 불투명도=보유 비율,
 *    각 분할에 라벨(호출자 제공)+수치 병기. 색=primary(가장 강한 원소 강조).
 * ──────────────────────────────────────────────────────────────────────── */

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

/** 도넛 세그먼트 path(a0→a1, 외/내 반경). 72°<180 → large-arc 0. */
function donutSeg(cx, cy, rO, rI, a0, a1) {
  const large = (a1 - a0) % 360 > 180 ? 1 : 0;
  return (
    `M ${polar(cx, cy, rO, a0)} A ${rO} ${rO} 0 ${large} 1 ${polar(cx, cy, rO, a1)} `
    + `L ${polar(cx, cy, rI, a1)} A ${rI} ${rI} 0 ${large} 0 ${polar(cx, cy, rI, a0)} Z`
  );
}

/**
 * @param {object} o
 * @param {{wood:number,fire:number,earth:number,metal:number,water:number}} o.counts 정수 보유량
 * @param {string} o.ariaLabel
 * @param {{wood?:string,fire?:string,earth?:string,metal?:string,water?:string}} [o.labels] 오행 라벨(t()·기호)
 * @returns {string} SVG
 */
export function elementWheel({ counts, ariaLabel, labels } = {}) {
  const c = counts || {};
  const vals = ELEMENTS.map((k) => {
    const v = Number(c[k]);
    return Number.isFinite(v) && v > 0 ? Math.round(v) : 0;
  });
  const total = vals.reduce((s, v) => s + v, 0);
  const maxV = Math.max(0, ...vals);

  const SIZE = 200;
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const rO = 82;
  const rI = 50;
  const midR = (rO + rI) / 2;
  const seg = 360 / ELEMENTS.length; // 72

  const parts = ELEMENTS.map((key, i) => {
    const a0 = i * seg;
    const a1 = (i + 1) * seg;
    const v = vals[i];
    // 불투명도 = 보유 비율(강한 원소=full primary 강조).
    const op = total > 0 && v > 0 ? n(clamp(0.22 + 0.78 * (v / maxV), 0.22, 1)) : 0.06;
    const path = donutSeg(cx, cy, rO, rI, a0, a1);
    const fill = `<path d="${path}" fill="var(--color-primary)" fill-opacity="${op}" `
      + `stroke="var(--color-surface)" stroke-width="2"/>`;

    // 라벨(호출자) + 수치 병기(라벨 위, 수치 아래). 라벨 없으면 수치만.
    const mid = polar(cx, cy, midR, a0 + seg / 2).split(' ');
    const tx = mid[0];
    const ty = Number(mid[1]);
    const labelText = labels && labels[key] ? esc(labels[key]) : '';
    const labelEl = labelText
      ? `<text x="${tx}" y="${n(ty - (key === 'earth' ? 3 : 5))}" font-size="11" text-anchor="middle" `
        + `dominant-baseline="middle" fill="var(--color-text)">${labelText}</text>`
      : '';
    const numEl = `<text x="${tx}" y="${n(ty + (labelText ? 9 : 0))}" font-size="12" `
      + `text-anchor="middle" dominant-baseline="middle" fill="var(--color-text)" `
      + `style="font-variant-numeric:tabular-nums">${v}</text>`;
    return `<g data-motion="show" data-step="${i}">${fill}${labelEl}${numEl}</g>`;
  }).join('');

  // 중앙 합계(수치 병기·합 반영).
  const center = `<text x="${cx}" y="${cy}" font-size="16" text-anchor="middle" `
    + `dominant-baseline="middle" fill="var(--color-text-muted)" `
    + `style="font-variant-numeric:tabular-nums">${total}</text>`;

  return svgRoot({ w: SIZE, h: SIZE, ariaLabel, body: parts + center });
}

/* ────────────────────────────────────────────────────────────────────────
 * 3) sparkline — People 추이·리포트 forecast·심심 대안. Catmull-Rom→cubic
 *    부드러운 곡선, 현재점(마지막/highlight) primary 노드, 최고/최저만 수치.
 * ──────────────────────────────────────────────────────────────────────── */

/** Catmull-Rom → cubic bezier path 문자열. */
function catmullRomPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${n(pts[0].x)} ${n(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${n(c1x)} ${n(c1y)} ${n(c2x)} ${n(c2y)} ${n(p2.x)} ${n(p2.y)}`;
  }
  return d;
}

/**
 * @param {object} o
 * @param {Array<{value:number, label?:string}>} o.points  value 0~100
 * @param {string} o.ariaLabel
 * @param {boolean} [o.highlightLast=true]  현재점(마지막) primary 노드 강조
 * @param {number|null} [o.highlightIndex=null]  주어지면 그 점에 노드(highlightLast 대신)
 * @param {number} [o.width=240]  ≥96
 * @param {number} [o.height=64]  ≥40
 * @param {boolean} [o.labelRails=false]  RC40 people detail: separate max/min caption rails
 * @returns {string} SVG
 */
export function sparkline({ points, ariaLabel, highlightLast = true, highlightIndex = null, width = 240, height = 64, labelRails = false } = {}) {
  const list = (Array.isArray(points) ? points : [])
    .filter((p) => p && Number.isFinite(Number(p.value)));
  const W = Math.max(96, width);
  const H = Math.max(40, height);
  const padX = 12;
  const padY = 14;
  const plotW = W - padX * 2;
  const plotH = H - padY * 2;

  if (list.length === 0) {
    return svgRoot({ w: W, h: H, ariaLabel, body: '' });
  }

  const nPts = list.length;
  const pts = list.map((p, i) => {
    const v = clamp(Number(p.value), 0, 100);
    const x = nPts === 1 ? W / 2 : padX + plotW * (i / (nPts - 1));
    const y = padY + plotH * (1 - v / 100); // 값↑ → 위
    return { x: n(x), y: n(y), v };
  });

  // 곡선(2점 이상) 또는 단일 노드.
  const line = pts.length >= 2
    ? `<path d="${catmullRomPath(pts)}" fill="none" stroke="var(--color-primary)" `
      + `stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';

  // 최고/최저 인덱스(첫 도달 우선).
  let hiIdx = 0;
  let loIdx = 0;
  pts.forEach((p, i) => {
    if (p.v > pts[hiIdx].v) hiIdx = i;
    if (p.v < pts[loIdx].v) loIdx = i;
  });

  function valueText(idx) {
    const p = pts[idx];
    const above = p.y > H / 2; // 아래쪽 점이면 위에 표기, 위쪽 점이면 아래
    const ty = above ? n(p.y - 6) : n(p.y + 12);
    const anchor = p.x < padX + 12 ? 'start' : p.x > W - padX - 12 ? 'end' : 'middle';
    return `<text x="${p.x}" y="${ty}" font-size="11" text-anchor="${anchor}" `
      + `fill="var(--color-text-muted)" style="font-variant-numeric:tabular-nums">${p.v}</text>`;
  }
  // 최고/최저만 수치(동일 인덱스면 1개).
  const labels = hiIdx === loIdx ? valueText(hiIdx) : valueText(hiIdx) + valueText(loIdx);

  // 현재점(기본 = 마지막 · highlightIndex 우선) primary 노드.
  const cur = pts[highlightIndex == null ? pts.length - 1 : highlightIndex];
  const node = cur && (highlightIndex != null || highlightLast)
    ?`<circle cx="${cur.x}" cy="${cur.y}" r="3" fill="var(--color-primary)"/>`
    : '';

  if (labelRails) {
    // RC40: keep the plot/curve/node unchanged; DOM fitting belongs to the screen mount.
    const rail = (kind, idx) => {
      const p = idx == null ? null : pts[idx];
      const label = p
        ? `<span data-extreme="${kind}" data-x="${p.x}" style="position:absolute;left:${n(p.x / W * 100)}%;transform:translateX(-50%);font-variant-numeric:tabular-nums;white-space:nowrap;">${p.v}</span>`
        : '';
      return `<div data-rail="${kind}" aria-hidden="true" style="position:relative;height:var(--type-caption-line);font-size:var(--type-caption-size);line-height:var(--type-caption-line);color:var(--color-text-muted);">${label}</div>`;
    };
    const leader = (kind, idx) => {
      const p = pts[idx];
      return `<path data-leader="${kind}" d="M ${p.x} ${n(p.y + (kind === 'max' ? -4 : 4))} V ${kind === 'max' ? 4 : H - 4}" `
        + 'stroke="var(--color-border-strong)" stroke-width="1" fill="none"/>';
    };
    const leaders = leader('max', hiIdx) + (hiIdx === loIdx ? '' : leader('min', loIdx));
    const plot = svgRoot({ w: W, h: H, ariaLabel, body: leaders + line + node, stretch: true });
    return '<div class="sparkline-rails" style="width:100%;">'
      + rail('max', hiIdx) + plot + rail('min', hiIdx === loIdx ? null : loIdx) + '</div>';
  }

  return svgRoot({ w: W, h: H, ariaLabel, body: line + labels + node });
}

/* ────────────────────────────────────────────────────────────────────────
 * 4) seatingRing — 모임(파티) 전속. in-app 원형 좌석 배치(등각 cos/sin·rng0·결정론).
 *    capture.js renderSeatingCard(공유 캔버스)의 원형 로직을 SVG 로 이식 → 화면에 "맵" 렌더.
 *    좌석 순서 = board.seatingPlan(호출자가 표시명만 전달 · raw id/생일 미유입).
 *    인접선(원형 폐곡선 · 마지막↔첫번째 포함) + 번호 배지(primary) + 표시명(배지 아래).
 *    ★ 전속 경계: 소개팅/친목=sortedBars · 심심=elementWheel · 모임=seatingRing(교차 호출 금지).
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * V6-4c 콤프 3d 재구축: 펜타곤(원형) 폴리라인 + 인접 최고페어 강조 간선 + 표시명 첫글자 아바타.
 *   콤프는 좌석 번호가 아니라 "표시명 첫글자" 아바타를 그림(민·지·예·태·수) → 정체성 즉시 인지.
 *   최고 케미 이웃 페어(highlight.seats)만 good 톤 아바타 + 강조 간선으로 부각(캡션과 이중 신호).
 * @param {object} o
 * @param {Array<{label:string}>} o.seats  좌석 순서 표시명(board.seatingPlan 파생 · 내부 id/생일 미유입)
 * @param {string} o.ariaLabel  호출자 제공 좌석 요약(t())
 * @param {number} [o.size=240]  정사각 SVG 변(≥200)
 * @param {{seats:[number,number]}} [o.highlight]  강조할 좌석 인덱스 페어(최고 이웃 페어). 색 단독 아님(캡션 병기).
 * @returns {string} SVG
 */
export function seatingRing({ seats, ariaLabel, size = 240, highlight = null } = {}) {
  const list = (Array.isArray(seats) ? seats : []).filter((s) => s);
  const SIZE = Math.max(200, size);
  const cx = SIZE / 2;
  const cy = SIZE / 2;

  // 2인 미만 graceful(모임 아님 → 빈 셸). boardView 가 <2 를 이미 막지만 방어(빈/1좌석).
  if (list.length < 2) {
    return svgRoot({ w: SIZE, h: SIZE, ariaLabel, body: '' });
  }

  if (list.length >= 7 && list.length <= 10) return wideSeatingRing(list, ariaLabel, highlight);

  const nSeat = list.length;
  // 7석부터는 이름이 이웃 원에 겹쳐 원을 줄이고 반경을 넓힌다(시안 3d 는 5석 — 그대로).
  const crowded = nSeat >= 7;
  const rBadge = crowded ? 15 : 18;
  const R = SIZE / 2 - rBadge - (crowded ? 20 : 30); // 라벨 여백 포함 반경(하단 표시명 오버플로 방지)

  // 등각 좌표(12시 시작·시계방향 = polar 0°=위). 결정론(rng0).
  const pts = list.map((_, i) => {
    const [x, y] = polar(cx, cy, R, (i * 360) / nSeat).split(' ').map(Number);
    return { x, y };
  });

  // 인접선(원형 폐곡선·펜타곤) — 색 단독 아님(캡션·첫글자로도 정보 전달 · 계약 5).
  const poly = pts.map((p) => `${n(p.x)},${n(p.y)}`).join(' ');
  const ring = `<polygon points="${poly}" fill="none" stroke="var(--color-border)" stroke-width="1.5"/>`;

  // 강조 인접 간선(최고 케미 이웃 페어) — highlight.seats=[i,j] 유효 시에만(캡션과 이중 신호).
  const hi = highlight && Array.isArray(highlight.seats) && highlight.seats.length === 2
    ? highlight.seats
    : null;
  const hiSet = new Set(hi || []);
  let edge = '';
  if (hi) {
    const a = pts[hi[0]];
    const b = pts[hi[1]];
    if (a && b) {
      edge = `<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" `
        + `stroke="var(--token-good-fg)" stroke-width="2.5"/>`;
    }
  }

  // Bounded, wrapping labels keep long names inside the SVG at narrow widths.
  const labelWidth = Math.min(96, SIZE / 3);
  let height = SIZE;
  const nodes = list.map((s, i) => {
    const { x, y } = pts[i];
    const on = hiSet.has(i);
    const bg = on ? 'var(--token-good-bg)' : 'var(--color-surface-alt)';
    const fg = on ? 'var(--token-good-fg)' : 'var(--color-text-muted)';
    const badge = `<circle cx="${n(x)}" cy="${n(y)}" r="${rBadge}" fill="${bg}"/>`;
    const label = (s && s.label) || '';
    // 표시명 첫글자(서로게이트 안전) — 콤프 아바타. 내부 id/생일 미유입(라벨만).
    const initial = Array.from(String(label))[0] || '';
    const glyph = initial
      ? `<text x="${n(x)}" y="${n(y)}" font-size="14" text-anchor="middle" `
        + `dominant-baseline="central" fill="${fg}" font-weight="600">${esc(initial)}</text>`
      : '';
    let lab = label
      ? `<text x="${n(x)}" y="${n(y + rBadge + 12)}" font-size="11" text-anchor="middle" `
        + `dominant-baseline="middle" fill="var(--color-text-muted)">${esc(label)}</text>`
      : '';
    // Keep fitting names byte-identical, including the square SVG height.
    // One em per NFC code point is a conservative, font-independent budget.
    const labelLength = Array.from(String(label).normalize('NFC')).length;
    const availableWidth = Math.min(labelWidth, 2 * Math.min(x - 4, SIZE - x - 4));
    if (label && labelLength * 11 > availableWidth) {
      const labelX = clamp(x - labelWidth / 2, 4, SIZE - labelWidth - 4);
      const labelY = y + rBadge + 4;
      // Reserve for wrapping even when words leave half a line unused.
      const charsPerLine = Math.max(1, Math.floor(labelWidth / 22));
      const labelHeight = Math.ceil(labelLength / charsPerLine) * 16;
      height = Math.max(height, Math.ceil(labelY + labelHeight + 4));
      lab = `<foreignObject x="${n(labelX)}" y="${n(labelY)}" width="${n(labelWidth)}" height="${labelHeight}" class="seating-ring__label">`
        + `<div xmlns="http://www.w3.org/1999/xhtml" style="font-size:11px;line-height:16px;text-align:center;color:var(--color-text-muted);overflow-wrap:anywhere;white-space:normal;">${esc(label)}</div></foreignObject>`;
    }
    return badge + glyph + lab;
  }).join('');

  return svgRoot({ w: SIZE, h: height, ariaLabel, body: ring + edge + nodes });
}

/* 7~10석(승인 시안 2026-12-29_seat10-ring): 위아래로 조금 긴 원, 옆자리 이름은 원의 바깥 옆,
 * 맨 위·맨 아래 이름은 원 아래, 네 글자씩 줄바꿈(줄 간격 15). */
function wideSeatingRing(list, ariaLabel, highlight) {
  const W = 280;
  const cx = W / 2;
  const cy = 129;
  const ry = 110;
  const rBadge = 15;
  const turns = list.map((_, i) => (i * 2 * Math.PI) / list.length);
  // 가장 바깥 좌석이 가운데에서 75 떨어지게(네 글자 줄이 그림 폭 안에 남는다).
  const rx = Math.round(75 / Math.max(...turns.map((a) => Math.abs(Math.sin(a)))));
  const pts = turns.map((a) => ({
    x: Number(n(cx + rx * Math.sin(a))),
    y: Number(n(cy - ry * Math.cos(a))),
  }));

  const ring = `<polygon points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" fill="none" stroke="var(--color-border)" stroke-width="1.5"/>`;
  const hi = highlight && Array.isArray(highlight.seats) && highlight.seats.length === 2
    ? highlight.seats
    : [];
  const a = pts[hi[0]];
  const b = pts[hi[1]];
  const edge = a && b
    ? `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="var(--token-good-fg)" stroke-width="2.5"/>`
    : '';

  let height = 0;
  const nodes = list.map((s, i) => {
    const { x, y } = pts[i];
    const on = hi.includes(i);
    const letters = Array.from(String(s.label || '').normalize('NFC'));
    const lines = [];
    for (let k = 0; k < letters.length; k += 4) {
      const line = letters.slice(k, k + 4).join('').trim();
      if (line) lines.push(line);
    }
    const side = Math.sign(Number(Math.sin(turns[i]).toFixed(6)));
    const tx = n(x + side * (rBadge + 4));
    const firstY = side ? y - ((lines.length - 1) * 15) / 2 : y + rBadge + 11.5;
    height = Math.max(height, y + rBadge + 4, lines.length ? firstY + (lines.length - 1) * 15 + 11.5 : 0);
    const anchor = side > 0 ? 'start' : side < 0 ? 'end' : 'middle';
    const badge = `<circle cx="${x}" cy="${y}" r="${rBadge}" fill="var(${on ? '--token-good-bg' : '--color-surface-alt'})"/>`;
    const glyph = letters.length
      ? `<text x="${x}" y="${y}" font-size="14" text-anchor="middle" dominant-baseline="central" `
        + `fill="var(${on ? '--token-good-fg' : '--color-text-muted'})" font-weight="600">${esc(letters[0])}</text>`
      : '';
    const name = lines.length
      ? `<text class="seating-ring__label" font-size="11" text-anchor="${anchor}" dominant-baseline="central" fill="var(--color-text-muted)">`
        + lines.map((line, k) => `<tspan x="${tx}" y="${n(firstY + k * 15)}">${esc(line)}</tspan>`).join('')
        + '</text>'
      : '';
    return badge + glyph + name;
  }).join('');

  return svgRoot({ w: W, h: Math.ceil(height), ariaLabel, body: ring + edge + nodes })
    .replace('class="lumi-chart"', 'class="lumi-chart" style="max-width:280px"');
}

/* ────────────────────────────────────────────────────────────────────────
 * 5) elementDiagram — 유료 리포트 전속(W3-2). 두 사람의 오행 관계 방향 다이어그램.
 *    2노드(A·B 원소) + 상생/상극 방향 화살표 2개(aToB 위·bToA 아래). aToB/bToA 는
 *    engine relation() 결과(generate/control/same/neutral) — 색으로 관계 구분 + 관계 라벨
 *    텍스트 병기(계약 5: 색 단독 의미전달 금지). 노드/관계 라벨은 호출자가 로케일 해소(불변 #2).
 *    ★ 전속 경계: 리포트에서만 사용(카테고리 화면 흩뿌리기 금지 · 시각화 전속 계약 3-②).
 * ──────────────────────────────────────────────────────────────────────── */

/** relation → 색 토큰(생=북돋움 good · 극=밀당 caution · 동=primary · 무=muted). */
const REL_COLOR = {
  generate: '--token-good-fg',
  control: '--token-caution-fg',
  same: '--color-primary',
  neutral: '--color-text-muted',
};

/** relation 정규화(미상 → neutral graceful). */
function normRel(r) {
  return r === 'generate' || r === 'control' || r === 'same' ? r : 'neutral';
}

/**
 * @param {object} o
 * @param {'generate'|'control'|'same'|'neutral'} o.aToB  A→B 오행 관계(engine relation)
 * @param {'generate'|'control'|'same'|'neutral'} o.bToA  B→A 오행 관계
 * @param {{a?:string, b?:string, aToB?:string, bToA?:string}} [o.labels]  노드/관계 라벨(t() 주입)
 * @param {string} o.ariaLabel  호출자 제공 관계 요약(t())
 * @returns {string} SVG
 */
export function elementDiagram({ aToB, bToA, labels = {}, ariaLabel } = {}) {
  const W = 280;
  const H = 160;
  const rNode = 30;
  const ax = 46;
  const bx = W - 46;
  const cy = H / 2;
  const relAB = normRel(aToB);
  const relBA = normRel(bToA);

  // 노드(원소 라벨 중앙). 색 단독 아님 — 라벨 텍스트가 원소를 전달.
  const node = (x, label) => {
    const circle = `<circle cx="${x}" cy="${cy}" r="${rNode}" fill="var(--color-surface)" `
      + `stroke="var(--color-border)" stroke-width="1"/>`;
    const text = `<text x="${x}" y="${cy}" font-size="14" text-anchor="middle" `
      + `dominant-baseline="central" fill="var(--color-text)">${esc(label || '')}</text>`;
    return circle + text;
  };

  // 방향 화살표(dir='ab' 위쪽 A→B · 'ba' 아래쪽 B→A). 색+관계 라벨 텍스트 병기.
  const arrow = (dir, rel, label) => {
    const color = `var(${REL_COLOR[rel]})`;
    const y = dir === 'ab' ? n(cy - 22) : n(cy + 22);
    const x1 = dir === 'ab' ? ax + rNode + 4 : bx - rNode - 4;
    const x2 = dir === 'ab' ? bx - rNode - 4 : ax + rNode + 4;
    const sign = x2 > x1 ? 1 : -1;
    const line = `<line x1="${n(x1)}" y1="${y}" x2="${n(x2)}" y2="${y}" stroke="${color}" stroke-width="2"/>`;
    // 화살촉(삼각형 · 목표 끝점). same/neutral(대칭)도 방향 시각화 유지.
    const head = `<polygon points="${n(x2)},${y} ${n(x2 - sign * 8)},${n(y - 5)} ${n(x2 - sign * 8)},${n(y + 5)}" fill="${color}"/>`;
    const labelY = dir === 'ab' ? n(cy - 34) : n(cy + 44);
    const lab = label
      ? `<text x="${W / 2}" y="${labelY}" font-size="11" text-anchor="middle" fill="${color}">${esc(label)}</text>`
      : '';
    return line + head + lab;
  };

  const body = node(ax, labels.a) + node(bx, labels.b)
    + arrow('ab', relAB, labels.aToB) + arrow('ba', relBA, labels.bToA);
  return svgRoot({ w: W, h: H, ariaLabel, body });
}

/* ── 두 방향 화살표 「서로에게 주는 기운」 ─────────────────────────────────
 * 근거: APPROVED_DESIGNS 12/23(두 사람 사이의 기운 = 화살표) · chart-mock.html 6번 첫째 모양.
 * 아직 어느 화면에도 놓지 않았다. 카드 제목·설명 문장은 놓는 화면이 pack 에서 넣는다. */

const GIVE_FILL = { good: 'var(--token-good-fg)', caution: 'var(--token-caution-fg)' };
const GIVE_LINE = 4; // 이름 칸 폭 54 의 한 줄 글자 수
const GIVE_LINES = 3; // 칸 높이 56 에 드는 줄 수

/** Marks a piece for ui/chartMotion.js; the drawing itself is the end state. */
const motion = (kind, step, body) => (body ? `<g data-motion="${kind}" data-step="${step}">${body}</g>` : '');

function giveArrow(value, cy, toRight, step) {
  const size = clamp(Math.abs(Number(value) || 0), 0, 4);
  if (!size) return ''; // 0·값 없음: 시안에 모양이 없어 화살표를 그리지 않는다
  const fill = GIVE_FILL[value > 0 ? 'good' : 'caution'];
  const h = n(2 + 4 * size), half = n(h / 2 + 6);
  const [x, base, tip] = toRight ? [62, 209, 224] : [76, 77, 62];
  return motion(toRight ? 'grow-right' : 'grow-left', step, `<rect x="${x}" y="${n(cy - h / 2)}" width="148" height="${h}" fill="${fill}"/>`)
    + motion('value', step, `<path d="M${base} ${n(cy - half)}L${tip} ${cy}L${base} ${n(cy + half)}Z" fill="${fill}"/>`);
}

function giveText(x, y, text) {
  return `<text x="${x}" y="${y}" text-anchor="middle" font-size="13" font-weight="600" `
    + `fill="var(--v2-ink-primary)">${esc(text)}</text>`;
}

/** A name as the arrows chart shows it: four letters a line, three lines; only past that an ellipsis. */
export function giveName(name) {
  const chars = [...String(name == null ? '' : name)];
  const max = GIVE_LINE * GIVE_LINES;
  const kept = chars.length > max ? [...chars.slice(0, max - 1), '…'] : chars;
  const lines = [];
  for (let i = 0; i < kept.length; i += GIVE_LINE) lines.push(kept.slice(i, i + GIVE_LINE).join(''));
  return lines.length ? lines : [''];
}

function givePerson(x, name) {
  const lines = giveName(name);
  const top = lines.length > 1 ? 62.5 - (lines.length - 1) * 7.5 : 63;
  return `<rect x="${x}" y="30" width="54" height="56" rx="14" fill="var(--v2-accent-soft)" stroke="var(--v2-accent-line)"/>`
    + lines.map((line, i) => giveText(x + 27, n(top + 15 * i), line)).join('');
}

/**
 * 방향 주의: 엔진의 directional.aToB 는 「B 가 A 에게 주는 것」이다(engine/relation-judgment.js).
 * 왼쪽이 A 면 left.value = directional.bToA.value · right.value = directional.aToB.value.
 *
 * @param {object} o
 * @param {{name:string, value:number|null, label:string}} o.left   왼쪽 사람이 오른쪽에게 주는 값(-4..4)과 그 줄 문구
 * @param {{name:string, value:number|null, label:string}} o.right  오른쪽 사람이 왼쪽에게 주는 값과 그 줄 문구
 * @param {string} o.ariaLabel  호출자 제공 요약(t()).
 * @returns {string} SVG
 */
export function givingArrows({ left, right, ariaLabel } = {}) {
  const body = givePerson(1, left?.name) + givePerson(231, right?.name)
    + motion('value', 0, giveText(143, 20, left?.label)) + giveArrow(left?.value, 42, true, 0)
    + giveArrow(right?.value, 76, false, 5) + motion('value', 5, giveText(143, 106, right?.label));
  return fitSvg(286, 116, ariaLabel, body);
}

/* ── Result charts ─────────────────────────────────────────────────────────
 * Basis: APPROVED_DESIGNS 12/23 ~22:0x · yeona/approved-mocks/2026-12-23-2200_charts.html (1, 4, 5, 7).
 * Words and numbers as text come from the caller. A missing value draws nothing. */

/** A number only: null, '' and booleans are "missing", never 0. */
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** SVG at the mock width that shrinks on a 320 screen. */
function fitSvg(w, h, ariaLabel, body) {
  return svgRoot({ w, h, ariaLabel, body })
    .replace('class="lumi-chart"', 'class="lumi-chart" style="display:block;max-width:100%;height:auto;margin:0 auto;overflow:visible;"');
}

/** SVG for the cell charts (mock 2, 3, 5): the cells run over the whole card, height and letters stay. */
function cellSvg(h, ariaLabel, body) {
  return svgRoot({ w: 286, h, ariaLabel, body })
    .replace(` viewBox="0 0 286 ${h}"`, '')
    .replace('class="lumi-chart"', `class="lumi-chart" style="display:block;width:100%;height:${h}px;margin:0 auto;overflow:visible;"`);
}

/** Cell `col` of `cols` with a fixed gap. `line` = drawn inside by half a pixel. Texts inside use x="50%". */
function gridCell({ cols, col, gap, y = 0, h, rx, fill, line = '', texts = '', step = col }) {
  const cut = n(gap - gap / cols + (line ? 1 : 0));
  const at = line ? 0.5 : 0;
  return `<g transform="translate(${n(gap * col / cols)} ${n(y)})"><svg x="${n(100 * col / cols)}%" width="${n(100 / cols)}%" height="${n(h)}" overflow="visible" data-motion="show" data-step="${step}">`
    + `<rect x="${at}" y="${at}" height="${n(h - 2 * at)}" rx="${rx}" fill="${fill}"${line} style="width:calc(100% - ${cut}px)"/>`
    + `<g transform="translate(${n((gap / cols - gap) / 2)} 0)">${texts}</g></svg></g>`;
}

/** Mock text styles: strong = 13px 600 primary ink · plain = 12px secondary ink. */
function word(x, y, text, { strong = false, anchor = 'middle' } = {}) {
  const look = strong
    ? 'font-size="13" font-weight="600" fill="var(--v2-ink-primary)"'
    : 'font-size="12" fill="var(--v2-ink-secondary)"';
  return `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" ${look}>${esc(text)}</text>`;
}

function box(x, y, w, h, rx, fill, extra = '') {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}"${extra}/>`;
}

function dot(cx, cy, r, fill) {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${r}" fill="${fill}"/>`;
}

const toneFill = (v) => (v > 0 ? 'var(--token-good-fg)' : v < 0 ? 'var(--token-caution-fg)' : 'var(--token-mid-fg)');

/**
 * Mock 1: value bars with 0 in the centre.
 * @param {object} o
 * @param {Array<{label:string, value:number|null, max:2|4, valueText:string}>} o.rows  max = 2 for stem/branch, 4 for day/month/year
 * @param {string} o.cautionLabel  under the left end
 * @param {string} o.goodLabel     under the right end
 * @returns {string} SVG, or '' when no row has a value
 */
export function valueBars({ rows, cautionLabel, goodLabel, ariaLabel } = {}) {
  const list = (rows || []).filter((r) => num(r?.value) !== null && num(r?.max) > 0);
  if (!list.length) return '';
  const body = list.map((r, i) => {
    const y = 4 + 34 * i;
    const v = clamp(r.value, -r.max, r.max);
    const len = (Math.abs(v) / r.max) * 88;
    return word(0, y + 15, r.label, { strong: true, anchor: 'start' })
      + box(72, y, 176, 20, 10, 'var(--v2-surface-sunken)')
      + (v ? motion(v < 0 ? 'grow-left' : 'grow-right', i, box(v < 0 ? 160 - len : 160, y, len, 20, 6, toneFill(v)))
        : motion('pop', i, dot(160, y + 10, 6, toneFill(0))))
      + motion('value', i, word(286, y + 15, r.valueText, { strong: true, anchor: 'end' }));
  }).join('');
  const end = 34 * list.length;
  return fitSvg(286, end + 20, ariaLabel, body
    + `<line x1="160" x2="160" y1="0" y2="${end - 4}" stroke="var(--v2-ink-faint)" stroke-width="1.5"/>`
    + word(72, end + 14, cautionLabel, { anchor: 'start' }) + word(248, end + 14, goodLabel, { anchor: 'end' }));
}

/**
 * Mock 4: seven day columns around a 0 line.
 * @param {object} o
 * @param {Array<{value:number|null, valueText:string, date:string, day:string, today?:boolean}>} o.days  value -4..4
 * @returns {string} SVG, or '' when no day has a value
 */
export function dayColumns({ days, ariaLabel } = {}) {
  const list = (days || []).slice(0, 7);
  if (!list.some((d) => num(d?.value) !== null)) return '';
  const pitch = 286 / 7;
  const zero = '<line x1="0" x2="286" y1="66" y2="66" stroke="var(--v2-ink-faint)" stroke-width="1.5"/>';
  let back = '';
  const body = list.map((d, i) => {
    const cx = pitch * i + pitch / 2;
    if (d?.today) back += box(pitch * i, 0, pitch, 174, 12, 'var(--v2-accent-soft)');
    const v = num(d?.value) === null ? null : clamp(d.value, -4, 4);
    const h = Math.abs(v) * 13;
    let mark = '';
    if (v === 0) mark = motion('pop', i, dot(cx, 66, 5, toneFill(0))) + motion('value', i, word(cx, 54, d.valueText, { strong: true }));
    else if (v !== null) {
      mark = motion(v > 0 ? 'grow-up' : 'grow-down', i, box(cx - 11, v > 0 ? 66 - h : 66, 22, h, 6, toneFill(v)))
        + motion('value', i, word(cx, v > 0 ? 60 - h : 82 + h, d.valueText, { strong: true }));
    }
    return mark + word(cx, 152, d?.date, { strong: !!d?.today }) + word(cx, 168, d?.day);
  }).join('');
  return fitSvg(286, 174, ariaLabel, back + zero + body);
}

const ELEMENT_FILL = {
  wood: 'var(--element-wood-text)',
  fire: 'var(--element-fire-text)',
  earth: 'var(--element-earth-text)',
  metal: 'var(--element-metal-text)',
  water: 'var(--element-water-text)',
};

/**
 * Mock 5: needed-element cells. 6 cells, 8 when the other person's birth hour is known.
 * The two lines above the cells are the caller's HTML.
 * @param {object} o
 * @param {Array<{element:string, label:string}>} o.filled  [] is a real 0; missing is not
 * @param {6|8} o.total
 * @returns {string} SVG, or '' when the value is missing
 */
export function needCells({ filled, total, ariaLabel } = {}) {
  if (!Array.isArray(filled) || (total !== 6 && total !== 8)) return '';
  const body = Array.from({ length: total }, (_, i) => {
    const place = { cols: total, col: i, gap: 5, h: 36, rx: 8 };
    const cell = filled[i];
    if (!cell || !ELEMENT_FILL[cell.element]) {
      return gridCell({ ...place, fill: 'var(--v2-surface-sunken)', line: ' stroke="var(--v2-ink-faint)" stroke-dasharray="3 2"' });
    }
    return gridCell({ ...place, fill: ELEMENT_FILL[cell.element],
      texts: '<text x="50%" y="23" text-anchor="middle" font-size="13" font-weight="600" '
        + `fill="var(--v2-ink-on-accent)">${esc(cell.label)}</text>` });
  }).join('');
  return cellSvg(36, ariaLabel, body);
}

/**
 * Mock 7: five-step stair. Steps are 0..4, lowest first (engine FLOW_BAND_ORDER index).
 * @param {object} o
 * @param {string[]} o.stepLabels  five names, lowest first
 * @param {number|null} o.from     yesterday's step; missing or same as `to` = no arrow
 * @param {number|null} o.to       today's step
 * @param {string} o.moveLabel     the "stays" word sits over the ball, a move name sits top left
 * @returns {string} SVG, or '' when `to` is missing
 */
export function stepStair({ stepLabels, from, to, moveLabel, ariaLabel } = {}) {
  const on = (s) => Number.isInteger(s) && s >= 0 && s <= 4;
  if (!on(to)) return '';
  const mid = (s) => 28.6 + 57.2 * s;
  const ball = (s) => 86 - 13 * s;
  const steps = [0, 1, 2, 3, 4].map((s) => (
    motion('show', s, box(2 + 57.2 * s, 98 - 13 * s, 53.2, 24 + 13 * s, 6, s === to ? 'var(--v2-accent-line-active)' : 'var(--v2-surface-muted)')
      + word(mid(s), 138, stepLabels?.[s], { strong: s === to }))
  )).join('');
  let move = '';
  if (on(from) && from !== to) {
    const dir = to > from ? 1 : -1;
    const ex = mid(to) - 10 * dir;
    const ey = ball(to) - 17;
    move = `<circle cx="${n(mid(from))}" cy="${ball(from)}" r="7" fill="none" stroke="var(--v2-cta-bg)" stroke-width="1.5" stroke-dasharray="3 3"/>`
      + `<path d="M${n(mid(from))} ${ball(from) - 12}Q${n((mid(from) + mid(to)) / 2 - 6 * dir)} ${Math.min(ball(from), ball(to)) - 30} ${n(ex)} ${ey}" fill="none" stroke="var(--v2-accent-ink)" stroke-width="2"/>`
      + `<path d="M${n(ex - 3 * dir)} ${ey - 6}L${n(ex + 8 * dir)} ${ey + 6}L${n(ex - 6 * dir)} ${ey + 7}Z" fill="var(--v2-accent-ink)"/>`
      + word(0, 20, moveLabel, { strong: true, anchor: 'start' });
  } else if (from === to) {
    move = word(mid(to), ball(to) - 16, moveLabel, { strong: true });
  }
  return fitSvg(286, 142, ariaLabel, steps + motion('show', 10.5, move) + motion('drop', 7.2, dot(mid(to), ball(to), 8, 'var(--v2-cta-bg)')));
}

const NINE_FILL = ['var(--v2-accent-ink)', 'var(--v2-board-ink)']; // first person, second person

/**
 * Mock 2: nine number cells for one or two people. Only 1..9 has a cell (11 and 22 are written by the screen).
 * Two people on one number: the first person's colour and both labels stacked (the mock has no such case).
 * @param {object} o
 * @param {Array<{value:number|null, label:string}>} o.people  screen owner first
 * @returns {string} SVG, or '' when nobody has a cell
 */
export function nineCells({ people, ariaLabel } = {}) {
  const list = (people || []).slice(0, 2)
    .map((p, i) => ({ ...p, fill: NINE_FILL[i] }))
    .filter((p) => Number.isInteger(p.value) && p.value >= 1 && p.value <= 9);
  if (!list.length) return '';
  let rows = 1;
  const body = Array.from({ length: 9 }, (_, i) => {
    const on = list.filter((p) => p.value === i + 1);
    rows = Math.max(rows, on.length);
    return gridCell({ cols: 9, col: i, gap: 4, h: 36, rx: 8,
      fill: on.length ? on[0].fill : 'none', line: on.length ? '' : ' stroke="var(--v2-line-default)"',
      texts: `<text x="50%" y="24" text-anchor="middle" font-size="14" font-weight="${on.length ? 700 : 500}" `
        + `fill="${on.length ? 'var(--v2-ink-on-accent)' : 'var(--v2-ink-secondary)'}">${i + 1}</text>`
        + on.map((p, j) => `<text x="50%" y="${54 + 16 * j}" text-anchor="middle" font-size="12" `
          + `font-weight="700" fill="var(--v2-ink-primary)">${esc(p.label)}</text>`).join('') });
  }).join('');
  return cellSvg(40 + 16 * rows, ariaLabel, body);
}

const STAR_ELEMENTS = ['fire', 'earth', 'air', 'water']; // engine/starsign.js signElement
const STAR_FILL = {
  fire: 'var(--element-fire-text)',
  earth: 'var(--element-earth-text)',
  air: 'var(--v2-board-ink)', // wind = the app navy (APPROVED_DESIGNS 12/23 ~20:4x)
  water: 'var(--element-water-text)',
};

/**
 * Mock 3: four star-sign cells.
 * @param {object} o
 * @param {{fire:string, earth:string, air:string, water:string}} o.names  cell titles
 * @param {Array<{element:string|null, lines:string[]}>} o.marks  one per person, e.g. lines [name, sign]
 * @returns {string} SVG, or '' when nobody has a known element
 */
export function starCells({ names, marks, ariaLabel } = {}) {
  const known = (marks || []).filter((m) => STAR_FILL[m?.element]);
  if (!known.length) return '';
  const linesOf = (el) => known.filter((m) => m.element === el).flatMap((m) => m.lines || []);
  const rowH = [0, 2].map((at) => Math.max(76, ...STAR_ELEMENTS.slice(at, at + 2).map((el) => 34.4 + 18.2 * linesOf(el).length)));
  const body = STAR_ELEMENTS.map((el, i) => {
    const row = i < 2 ? 0 : 1;
    const y = row ? rowH[0] + 8 : 0;
    const on = known.some((m) => m.element === el);
    const lines = linesOf(el);
    const top = (rowH[row] - 22.4 - 18.2 * lines.length) / 2;
    const ink = on ? 'var(--v2-ink-on-accent)' : 'var(--v2-ink-secondary)';
    const text = (at, value, size, weight) => `<text x="50%" y="${n(at)}" text-anchor="middle" `
      + `font-size="${size}" font-weight="${weight}" fill="${ink}">${esc(value)}</text>`;
    return gridCell({ cols: 2, col: i % 2, step: i, gap: 8, y, h: rowH[row], rx: 14,
      fill: on ? STAR_FILL[el] : 'none', line: on ? '' : ' stroke="var(--v2-line-default)"',
      texts: text(top + 17, names?.[el], 16, 600)
        + lines.map((line, j) => text(top + 36 + 18.2 * j, line, 13, 400)).join('') });
  }).join('');
  return cellSvg(n(rowH[0] + rowH[1] + 8), ariaLabel, body);
}

/**
 * Mock 8: preparation steps. A part only: no screen shows it (exam and presentation results are not approved).
 * HTML, not SVG, because the sentences must wrap.
 * @param {object} o
 * @param {Array<{title:string, text:string}>} o.steps  a step without title and text is left out
 * @returns {string} HTML, or '' when there is no step
 */
export function prepSteps({ steps, ariaLabel } = {}) {
  const list = (steps || []).filter((s) => s?.title || s?.text);
  if (!list.length) return '';
  const items = list.map((s, i) => {
    const last = i === list.length - 1;
    const rail = last ? '' : '<span aria-hidden="true" style="position:absolute;left:15px;top:32px;bottom:0;width:2px;background:var(--v2-accent-line);"></span>';
    return `<li style="position:relative;display:flex;gap:var(--v2-gap-12);padding-bottom:${last ? '0' : 'var(--v2-gap-16)'};">${rail}`
      + '<i aria-hidden="true" style="flex:0 0 32px;height:32px;border-radius:50%;display:grid;place-items:center;font-style:normal;'
      + `font-weight:700;background:var(--v2-accent-soft);border:1.5px solid var(--v2-cta-bg);color:var(--v2-accent-ink);box-sizing:border-box;">${i + 1}</i>`
      + '<div style="padding-top:3px;min-width:0;">'
      + `<b style="display:block;font-size:var(--v2-text-final-size);font-weight:600;">${esc(s.title)}</b>`
      + `<p style="margin:0;">${esc(s.text)}</p></div></li>`;
  }).join('');
  return `<ol class="lumi-chart" aria-label="${esc(ariaLabel)}" style="list-style:none;margin:0;padding:0;">${items}</ol>`;
}
