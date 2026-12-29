/**
 * LUMI — 공유카드 9:16 Canvas 렌더러 (빌드리스 ESM · 의존성 0)
 *
 * design.md §5 S3: 변형 금지 9:16 구조 · 중앙 정렬 · 넓은 여백 · 다이어리 감성.
 * html2canvas 류 미사용(경량·CDN 의존 0·emoji 제어). Canvas 2D 로 직접 draw.
 *
 * 색/타입은 tokens.css CSS 변수를 getComputedStyle 로 읽어 사용(인라인 hex 금지, 불변).
 * 모든 노출 문자열은 호출부가 t()/콘텐츠로 넘긴다(하드코딩 0). 이 모듈은 레이아웃/렌더만.
 *
 * API:
 *   renderShareCard(canvas, data) → canvas (동기 draw)
 *   toBlob(canvas) / toDataURL(canvas) → 공유·다운로드용 이미지
 *
 * @module web/capture
 */

import { mascotForSituation } from './ui/mascot.js';

/** 9:16 논리 해상도(레티나 대비 2x). */
const CARD_W = 1080;
const CARD_H = 1920;

/** :root 에서 토큰 값 읽기. el 없으면 documentElement 기준. */
function readTokens(refEl) {
  const el =
    refEl ||
    (typeof document !== 'undefined' ? document.documentElement : null);
  const cs = el && typeof getComputedStyle !== 'undefined' ? getComputedStyle(el) : null;
  const v = (name, fallback) => {
    const val = cs && cs.getPropertyValue(name).trim();
    return val || fallback;
  };
  // fallback 은 값 없음('')으로 — hex 발명 금지. 브라우저에서는 tokens.css 가 채운다.
  return {
    bg: v('--color-bg', ''),
    surface: v('--color-surface', ''),
    border: v('--color-border', ''),
    text: v('--color-text', ''),
    textMuted: v('--color-text-muted', ''),
    primary: v('--color-primary', ''),
    onPrimary: v('--color-on-primary', ''),
    goodFg: v('--token-good-fg', ''),
    midFg: v('--token-mid-fg', ''),
    cautionFg: v('--token-caution-fg', ''),
    fontFamily: v('--font-family', 'sans-serif'),
    // 마스코트 채색 토큰(tokens.css §2.8 · 인라인 hex 0 · getComputedStyle 가 var 체인 해석).
    // 역할 격리(design.md §9): band(데이터)·situation(배경)과 무관한 제3 역할.
    mascot: {
      moon:  { body: v('--mascot-moon-body', ''),  ink: v('--mascot-moon-ink', ''),  cheek: v('--mascot-moon-cheek', '') },
      cloud: { body: v('--mascot-cloud-body', ''), ink: v('--mascot-cloud-ink', ''), cheek: v('--mascot-cloud-cheek', '') },
      heart: { body: v('--mascot-heart-body', ''), ink: v('--mascot-heart-ink', ''), cheek: v('--mascot-heart-cheek', '') },
      block: { body: v('--mascot-block-body', ''), ink: v('--mascot-block-ink', '') },
      sun:   { body: v('--mascot-sun-body', ''),   ink: v('--mascot-sun-ink', ''),   cheek: v('--mascot-sun-cheek', ''), ray: v('--mascot-sun-ray', '') },
      star:  v('--mascot-star', ''),
    },
  };
}

/** band → fg 토큰 매핑(색+숫자 병행은 호출부 텍스트가 담당). */
function bandColor(tk, band) {
  if (band === 'good') return tk.goodFg;
  if (band === 'caution') return tk.cautionFg;
  return tk.midFg;
}

/**
 * 상황(카테고리) 공간색 토큰 조회 — `--situation-<situation>`(design.md §2.7·§9).
 * ★ 역할 = 공간(카드 외곽 프레임/배경 무드) 전용. 데이터(점수·band)에는 미사용.
 * 유효 상황(bored/bond/party/date/work) 외이거나 미제공이면 '' → 호출부가 기존 bg 폴백(회귀 0).
 * @param {HTMLElement|undefined} refEl 토큰 참조 엘리먼트
 * @param {string|undefined} situation 상황 키
 * @returns {string} 토큰 색 문자열 또는 ''(인라인 hex 발명 0 · tokens.css 가 채움)
 */
const VALID_SITUATIONS = new Set(['bored', 'bond', 'party', 'date', 'work']);
function situationColor(refEl, situation) {
  if (!situation || !VALID_SITUATIONS.has(situation)) return '';
  const el =
    refEl || (typeof document !== 'undefined' ? document.documentElement : null);
  const cs = el && typeof getComputedStyle !== 'undefined' ? getComputedStyle(el) : null;
  if (!cs) return '';
  return cs.getPropertyValue(`--situation-${situation}`).trim();
}

/** 중앙 정렬 텍스트를 폭 maxW 로 워드랩. 반환: 라인 배열. */
function wrapLines(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * 9:16 공유카드 렌더.
 * @param {HTMLCanvasElement} canvas 대상 canvas(9:16 로 리사이즈됨)
 * @param {{
 *   brand?: string,        // 로고/브랜드(t())
 *   title?: string,        // 상단 제목(t())
 *   score?: number|string, // 큰 점수(tabular)
 *   band?: 'good'|'mid'|'caution', // 점수색(band fg 토큰) — comp 4f 는 band 라벨 텍스트 미노출(점수·headline 이 의미 전달)
 *   bandLabel?: string,    // (contract 유지 · comp 4f 레이아웃에선 미렌더)
 *   headline?: string,     // 결과 라인(bestMatch 등 · 콘텐츠)
 *   sub?: string,          // 한 줄(보조 라인 · 콘텐츠)
 *   cta?: string,          // "우리도 해보기"(t())
 *   situation?: string,    // 카테고리 공간색·마스코트 선택(W5-1 · bored/bond/party/date/work) → 풀블리드 파스텔 + 히어로 마스코트
 *   qrMatrix?: boolean[][], // qr.js toMatrix 결과(재초대 딥링크)
 *   tokenRef?: HTMLElement  // 토큰 참조 엘리먼트(기본 documentElement)
 * }} data 렌더 데이터(전부 호출부 제공 — 하드코딩 0)
 * @returns {HTMLCanvasElement} 그려진 canvas
 */
export function renderShareCard(canvas, data = {}) {
  const tk = readTokens(data.tokenRef);
  const accent = situationColor(data.tokenRef, data.situation); // W5-1 공간색(카테고리 식별)
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  const ff = tk.fontFamily;

  const pad = 96; // 넓은 여백
  const cx = CARD_W / 2;
  const contentW = CARD_W - pad * 2;

  // comp 4f: 카테고리 파스텔 풀블리드(내부 흰 표면 카드 없음). 상황색 없으면 기존 중립 bg 폴백(회귀 0).
  ctx.fillStyle = accent || tk.bg || tk.surface;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 히어로 마스코트 종류(상황 → 마스코트 · 상황 부재면 moon 폴백).
  const kind = mascotForSituation(data.situation);

  // ── 중앙 컬럼 조립(마스코트 · 라벨 · 큰 점수 · 결과 라인 · 한 줄) — comp 리듬 ──
  const mascotSize = 240;
  const labelSize = 46, scoreSize = 210, headSize = 58, subSize = 42;
  const headLH = 74, subLH = 54;
  const GAP = 40; // 블록 간 균일 간격

  const hasLabel = !!data.title;
  const hasScore = data.score !== undefined && data.score !== null && data.score !== '';
  ctx.font = `600 ${headSize}px ${ff}`;
  const headLines = data.headline ? wrapLines(ctx, data.headline, contentW) : [];
  ctx.font = `400 ${subSize}px ${ff}`;
  const subLines = data.sub ? wrapLines(ctx, data.sub, contentW) : [];

  const items = [{ type: 'mascot', h: mascotSize }];
  if (hasLabel) items.push({ type: 'label', h: labelSize });
  if (hasScore) items.push({ type: 'score', h: scoreSize });
  if (headLines.length) items.push({ type: 'head', h: headLines.length * headLH });
  if (subLines.length) items.push({ type: 'sub', h: subLines.length * subLH });
  const total = items.reduce((a, it) => a + it.h, 0) + GAP * (items.length - 1);

  // 푸터를 피해 상단 영역에 블록을 수직 중앙 정렬. QR 있으면 푸터가 높아 영역이 짧아진다.
  const regionTop = pad;
  const regionBottom = (Array.isArray(data.qrMatrix) && data.qrMatrix.length) ? 1340 : 1640;
  let cursor = Math.max(regionTop, regionTop + (regionBottom - regionTop - total) / 2);

  for (const it of items) {
    if (it.type === 'mascot') {
      drawMascot(ctx, tk, kind, cx, cursor + mascotSize / 2, mascotSize);
    } else if (it.type === 'label') {
      ctx.fillStyle = tk.textMuted || tk.text;
      ctx.font = `400 ${labelSize}px ${ff}`;
      ctx.fillText(data.title, cx, cursor + labelSize * 0.78);
    } else if (it.type === 'score') {
      // 큰 점수(얇게 · comp 66px weight300). canvas 는 tabular-nums 미지원이나 단일 점수라 무관.
      ctx.fillStyle = bandColor(tk, data.band) || tk.text;
      ctx.font = `200 ${scoreSize}px ${ff}`;
      ctx.fillText(String(data.score), cx, cursor + scoreSize * 0.78);
    } else if (it.type === 'head') {
      ctx.fillStyle = tk.text;
      ctx.font = `600 ${headSize}px ${ff}`;
      // 공백 없는 긴 표시명 한 줄은 좌우 여백 안으로 좁혀 그린다(짧은 줄은 그대로).
      headLines.forEach((ln, i) => ctx.fillText(ln, cx, cursor + i * headLH + headSize * 0.75, contentW));
    } else if (it.type === 'sub') {
      ctx.fillStyle = tk.textMuted || tk.text;
      ctx.font = `400 ${subSize}px ${ff}`;
      subLines.forEach((ln, i) => ctx.fillText(ln, cx, cursor + i * subLH + subSize * 0.75));
    }
    cursor += it.h + GAP;
  }

  // 하단 고정: yeona 워드마크 서명 + QR(재초대) + CTA(drawFooter · 풀블리드 → 카드 전체 기준).
  drawFooter(ctx, tk, data, { cx, pad, cardY: 0, cardH: CARD_H - 48 });

  return canvas;
}

/** A seat name that does not fit on one line goes on two, split in half. */
function seatNameLines(ctx, text, maxW) {
  const chars = [...String(text)];
  if (ctx.measureText(chars.join('')).width <= maxW) return [chars.join('')];
  const half = Math.ceil(chars.length / 2);
  return [chars.slice(0, half), chars.slice(half)].map((part) => truncateToWidth(ctx, part.join(''), maxW));
}

/** 폭 maxW 를 넘으면 말줄임(…) — 좌석 표시명 truncate(원형 노드 라벨). */
function truncateToWidth(ctx, text, maxW) {
  const s = String(text);
  if (ctx.measureText(s).width <= maxW) return s;
  const ell = '…';
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(s.slice(0, mid) + ell).width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? s.slice(0, lo) + ell : ell;
}

/**
 * FP-V1 좌석맵 9:16 카드 렌더 — 원형 좌석 링(궁합 기반 인접 순서)을 스크린샷용으로.
 * 좌석 좌표는 등각 배치(결정론 · Math.random 미사용). 색/타입 전부 tokens(readTokens · 인라인 hex 0).
 * 노출 문자열은 전부 호출부 주입(하드코딩 0). names 2 미만이면 링 없이 브랜드/타이틀/푸터만.
 * @param {HTMLCanvasElement} canvas 대상 canvas(9:16 로 리사이즈됨)
 * @param {{
 *   brand?: string,          // 브랜드(t('share.brand'))
 *   title?: string,          // 상단 제목(t('seat.title'))
 *   headline?: string,       // 하단 핵심 라인(t('seat.shareHeadline'))
 *   names?: string[],        // 좌석 순서 표시명(닉네임/익명 폴백만 · 내부 id·생일 유입 0)
 *   cta?: string,            // 재초대 CTA(t('share.cta'))
 *   situation?: string,      // 카테고리 공간색(W5-1 · 좌석맵=모임 전속 → 보통 'party')
 *   qrMatrix?: boolean[][],  // qr.js toMatrix 결과(재초대 딥링크)
 *   tokenRef?: HTMLElement   // 토큰 참조 엘리먼트(기본 documentElement)
 * }} data 렌더 데이터(전부 호출부 제공 — 하드코딩 0)
 * @returns {HTMLCanvasElement} 그려진 canvas
 */
export function renderSeatingCard(canvas, data = {}) {
  const tk = readTokens(data.tokenRef);
  const accent = situationColor(data.tokenRef, data.situation); // W5-1 공간색(카테고리 식별)
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');

  const pad = 96;
  const cx = CARD_W / 2;
  const contentW = CARD_W - pad * 2;

  // comp 4f 모임: 카테고리 파스텔 풀블리드(renderShareCard 와 동일 · 내부 흰 표면 카드 없음).
  ctx.fillStyle = accent || tk.bg || tk.surface;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.textAlign = 'center';
  // P6: 브랜드 = 하단 워드마크 서명(drawFooter). 상단은 제목부터.
  let y = pad + 72;

  if (data.title) {
    ctx.fillStyle = tk.text;
    ctx.font = `600 56px ${tk.fontFamily}`;
    for (const ln of wrapLines(ctx, data.title, contentW)) {
      ctx.fillText(ln, cx, y);
      y += 72;
    }
    y += 40;
  }

  // 원형 좌석 링(등각 배치 · 결정론). names 2+ 일 때만 링을 그린다(호출부가 2+ 보장 · 방어).
  const names = Array.isArray(data.names) ? data.names : [];
  const ringCy = 820;
  const R = Math.min(contentW / 2 - 120, 340);
  if (names.length >= 2) {
    const n = names.length;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i * 2 * Math.PI) / n; // 12시 시작 · 시계방향(결정론)
      pts.push({ x: cx + R * Math.cos(ang), y: ringCy + R * Math.sin(ang) });
    }
    // 인접선(원형 · 마지막↔첫번째 포함) — border 토큰 얇은 선으로 "옆자리" 시각화.
    if (tk.border) {
      ctx.strokeStyle = tk.border;
      ctx.lineWidth = 3;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.stroke();
    }
    const rB = 46;
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      // 좌석 번호 배지(primary 원).
      ctx.beginPath();
      ctx.arc(p.x, p.y, rB, 0, 2 * Math.PI);
      ctx.fillStyle = tk.primary;
      ctx.fill();
      ctx.fillStyle = tk.onPrimary || tk.surface;
      ctx.font = `600 40px ${tk.fontFamily}`;
      ctx.fillText(String(i + 1), p.x, p.y);
      // 표시명(배지 아래 · 길면 두 줄 · 둘째 줄도 넘치면 말줄임).
      ctx.fillStyle = tk.text;
      ctx.font = `400 30px ${tk.fontFamily}`;
      seatNameLines(ctx, names[i], 240).forEach((ln, j) => ctx.fillText(ln, p.x, p.y + rB + 34 + j * 36));
    }
    ctx.textBaseline = 'alphabetic';
  }

  // 핵심 라인(headline) — 링 아래.
  if (data.headline) {
    let hy = ringCy + R + 150;
    ctx.fillStyle = tk.text;
    ctx.font = `400 42px ${tk.fontFamily}`;
    for (const ln of wrapLines(ctx, data.headline, contentW)) {
      ctx.fillText(ln, cx, hy);
      hy += 60;
    }
  }

  // 하단 고정: yeona 워드마크 + QR(재초대) + CTA(drawFooter · 풀블리드 → 카드 전체 기준).
  drawFooter(ctx, tk, data, { cx, pad, cardY: 0, cardH: CARD_H - 48 });

  return canvas;
}

/**
 * 카테고리 마스코트를 canvas 2D 로 그린다(공유카드 히어로 · comp 4f).
 * mascot.js 의 SVG 도형(viewBox 0 0 54 54)을 arc/ellipse/quadraticCurveTo/roundRect 로 이식.
 * 이미지 로드 없이 동기 draw(renderShareCard 동기 계약 유지). 채색은 전부 tk.mascot 토큰(인라인 hex 0).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} tk readTokens 결과(tk.mascot 보유)
 * @param {string} kind MASCOT_KINDS(moon/cloud/heart/block/sun · 미지 → moon 폴백)
 * @param {number} cx 중심 x
 * @param {number} cy 중심 y
 * @param {number} size 정사각 렌더 크기(px · viewBox 54 → 이 크기로 스케일)
 */
function drawMascot(ctx, tk, kind, cx, cy, size) {
  const m = tk.mascot || {};
  const k = m[kind] ? kind : 'moon';
  const c = m[k] || {};
  const s = size / 54; // viewBox 0..54 → size
  // viewBox 좌표 → canvas 좌표(중심 27,27 을 cx,cy 로).
  const X = (px) => cx + (px - 27) * s;
  const Y = (py) => cy + (py - 27) * s;
  const L = (len) => len * s; // 길이/반지름 스케일

  const prevAlign = ctx.textAlign;
  const prevBaseline = ctx.textBaseline;
  const prevCap = ctx.lineCap;
  const prevAlpha = ctx.globalAlpha;
  ctx.lineCap = 'round';

  const disc = (px, py, r, fill) => {
    if (fill) ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(X(px), Y(py), L(r), 0, 2 * Math.PI);
    ctx.fill();
  };
  const oval = (px, py, rx, ry, fill, alpha) => {
    if (fill) ctx.fillStyle = fill;
    if (typeof alpha === 'number') ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.ellipse(X(px), Y(py), L(rx), L(ry), 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = prevAlpha;
  };
  const arcStroke = (x1, y1, cxp, cyp, x2, y2, w, stroke) => {
    if (stroke) ctx.strokeStyle = stroke;
    ctx.lineWidth = L(w);
    ctx.beginPath();
    ctx.moveTo(X(x1), Y(y1));
    ctx.quadraticCurveTo(X(cxp), Y(cyp), X(x2), Y(y2));
    ctx.stroke();
  };
  // 중심(px,py)·한 변 side 의 45° 회전 사각(다이아몬드) — star/heart 안테나.
  const diamond = (px, py, side, fill) => {
    if (fill) ctx.fillStyle = fill;
    ctx.save();
    ctx.translate(X(px), Y(py));
    ctx.rotate(Math.PI / 4);
    const h = L(side);
    ctx.fillRect(-h / 2, -h / 2, h, h);
    ctx.restore();
  };
  // 라운드 사각(viewBox 좌표) — cloud/block 본체.
  const rrect = (px, py, w, h, r, fill) => {
    if (fill) ctx.fillStyle = fill;
    roundRect(ctx, X(px), Y(py), L(w), L(h), L(r));
    ctx.fill();
  };

  if (k === 'moon') {
    diamond(50, 4, 8, m.star);                              // gold 별
    disc(26, 28, 21, c.body);                               // 본체
    arcStroke(16, 25, 20, 30, 24, 25, 2, c.ink);            // 졸린 왼눈
    arcStroke(30, 25, 34, 30, 38, 25, 2, c.ink);            // 졸린 오른눈
    oval(15.5, 33, 3.5, 2, c.cheek);                        // 볼
    oval(38.5, 33, 3.5, 2, c.cheek);
    arcStroke(22, 33, 26, 38, 30, 33, 2, c.ink);            // 미소
  } else if (k === 'cloud') {
    rrect(4, 20, 46, 24, 12, c.body);                       // 본체 바
    disc(19, 23, 11, c.body);                               // 왼 엽
    disc(38, 21, 12, c.body);                               // 오른 엽
    disc(20.5, 28.5, 2.5, c.ink);                           // 점 눈
    disc(34.5, 28.5, 2.5, c.ink);
    arcStroke(23, 31, 27.5, 36, 32, 31, 2, c.ink);          // 미소
    oval(17, 33, 3, 2, c.cheek, 0.7);                       // 은은한 볼
    oval(38, 33, 3, 2, c.cheek, 0.7);
  } else if (k === 'heart') {
    disc(25, 4, 3, c.body);                                 // 하트 안테나(좌엽)
    disc(29, 4, 3, c.body);                                 // (우엽)
    diamond(27, 7, 6, c.body);                              // (꼬리)
    disc(27, 32, 20, c.body);                               // 얼굴
    disc(19.5, 30.5, 2.5, c.ink);                           // 점 눈
    disc(34.5, 30.5, 2.5, c.ink);
    oval(15, 35.5, 4, 2.5, c.cheek);                        // 볼
    oval(39, 35.5, 4, 2.5, c.cheek);
    arcStroke(23, 36, 27, 40, 31, 36, 2, c.ink);            // 미소
  } else if (k === 'block') {
    if (c.body) { ctx.fillStyle = c.body; ctx.fillRect(X(26), Y(2), L(2), L(8)); } // 안테나 선
    disc(27, 4, 4, m.star);                                 // gold 점
    rrect(8, 11, 38, 38, 13, c.body);                       // 라운드 사각 본체
    disc(20.5, 27.5, 2.5, c.ink);                           // 점 눈
    disc(33.5, 27.5, 2.5, c.ink);
    if (c.ink) { ctx.fillStyle = c.ink; roundRect(ctx, X(22), Y(35), L(10), L(2), L(1)); ctx.fill(); } // 평평한 입
  } else {
    // sun — 8방향 방사 광선 + 앰버 본체.
    if (c.ray) {
      ctx.strokeStyle = c.ray;
      ctx.lineWidth = L(2.6);
      for (let i = 0; i < 8; i++) {
        const th = (i * 45 * Math.PI) / 180;
        const sx = 27 + 16.5 * Math.sin(th);
        const sy = 27 - 16.5 * Math.cos(th);
        const ex = 27 + 24 * Math.sin(th);
        const ey = 27 - 24 * Math.cos(th);
        ctx.beginPath();
        ctx.moveTo(X(sx), Y(sy));
        ctx.lineTo(X(ex), Y(ey));
        ctx.stroke();
      }
    }
    disc(27, 27, 16, c.body);                               // 본체
    disc(21.25, 24.25, 2.25, c.ink);                        // 점 눈
    disc(32.25, 24.25, 2.25, c.ink);
    oval(19, 30, 3, 2, c.cheek);                            // 볼
    oval(35, 30, 3, 2, c.cheek);
    arcStroke(22, 27, 27, 33, 32, 27, 2, c.ink);            // 미소
  }

  ctx.textAlign = prevAlign;
  ctx.textBaseline = prevBaseline;
  ctx.lineCap = prevCap;
  ctx.globalAlpha = prevAlpha;
}

/**
 * yeona 워드마크를 canvas 에 그린다(P6 바이럴 광고판 서명): "ye" + 보름달(primary 원) + "na".
 * HTML 워드마크(.yeona-logo)와 동형 — 'o'=보름달 disc. 색은 tokens(text·primary · 인라인 hex 0).
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} tk readTokens 결과
 * @param {number} cx 중심 x
 * @param {number} baselineY 텍스트 베이스라인 y
 * @param {number} size 폰트 px
 */
export function drawWordmark(ctx, tk, cx, baselineY, size) {
  const prevAlign = ctx.textAlign;
  ctx.font = `600 ${size}px ${tk.fontFamily}`;
  ctx.textAlign = 'left';
  const gap = size * 0.08;
  const moonR = size * 0.28; // 지름 0.56em — HTML 워드마크와 동일 비율
  const wYe = ctx.measureText('ye').width;
  const wNa = ctx.measureText('na').width;
  const total = wYe + gap + moonR * 2 + gap + wNa;
  let x = cx - total / 2;
  // 색은 tokens 만(인라인 hex 0). 토큰 부재('')면 canvas 가 직전 fillStyle 유지(기존 폴백 관례).
  if (tk.text) ctx.fillStyle = tk.text;
  ctx.fillText('ye', x, baselineY);
  x += wYe + gap;
  ctx.beginPath();
  ctx.arc(x + moonR, baselineY - size * 0.28, moonR, 0, 2 * Math.PI); // x-높이 중앙 근처
  ctx.fillStyle = tk.primary || tk.text || ctx.fillStyle;
  ctx.fill();
  x += moonR * 2 + gap;
  if (tk.text) ctx.fillStyle = tk.text;
  ctx.fillText('na', x, baselineY);
  ctx.textAlign = prevAlign;
}

/** 하단 영역(바닥부터): yeona 워드마크 서명 → QR 딥링크 → CTA(바이럴 재초대 루프). */
function drawFooter(ctx, tk, data, geo) {
  const bottom = geo.cardY + geo.cardH;
  // 맨 아래 고정: yeona 워드마크(앱 이름 없이도 식별되는 브랜드 서명 · P6).
  const markBaseline = bottom - 76;
  drawWordmark(ctx, tk, geo.cx, markBaseline, 48);
  let fy = markBaseline - 78; // 워드마크 위

  if (Array.isArray(data.qrMatrix) && data.qrMatrix.length) {
    const modules = data.qrMatrix.length;
    const qrPx = 300;
    const scale = Math.floor(qrPx / (modules + 8)); // margin 4 each side
    const drawn = scale * (modules + 8);
    const qx = geo.cx - drawn / 2;
    const qy = fy - drawn;
    // QR 배경(light) + 모듈(dark) — 토큰 색.
    ctx.fillStyle = tk.surface;
    ctx.fillRect(qx, qy, drawn, drawn);
    ctx.fillStyle = tk.text;
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        if (data.qrMatrix[r][c]) {
          ctx.fillRect(qx + (c + 4) * scale, qy + (r + 4) * scale, scale, scale);
        }
      }
    }
    fy = qy - 24;
  }

  if (data.cta) {
    ctx.textAlign = 'center';
    ctx.fillStyle = tk.primary;
    ctx.font = `600 40px ${tk.fontFamily}`;
    ctx.fillText(data.cta, geo.cx, fy);
  }
}

/** 라운드 사각 경로. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * canvas → Blob(공유/다운로드). navigator.share(files) 또는 <a download>.
 * @param {HTMLCanvasElement} canvas
 * @param {string} [type='image/png']
 * @param {number} [quality]
 * @returns {Promise<Blob|null>}
 */
export function toBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve) => {
    if (typeof canvas.toBlob !== 'function') {
      resolve(null);
      return;
    }
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * canvas → dataURL(폴백 다운로드용).
 * @param {HTMLCanvasElement} canvas
 * @param {string} [type='image/png']
 * @param {number} [quality]
 * @returns {string}
 */
export function toDataURL(canvas, type = 'image/png', quality) {
  return canvas.toDataURL(type, quality);
}
