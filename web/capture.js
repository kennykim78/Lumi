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
 *   band?: 'good'|'mid'|'caution',
 *   bandLabel?: string,    // band 라벨(색+텍스트 병행, t())
 *   headline?: string,     // bestMatch 등 핵심 라인(콘텐츠)
 *   sub?: string,          // 보조 라인(게임 등, 콘텐츠)
 *   cta?: string,          // "우리도 해보기"(t())
 *   situation?: string,    // 카테고리 공간색(W5-1 · bored/bond/party/date/work) → 외곽 프레임 무드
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

  const pad = 96; // 넓은 여백
  const cx = CARD_W / 2;
  const contentW = CARD_W - pad * 2;

  // 배경(외곽 프레임) — 상황색 있으면 카테고리 무드로 물들인다(공간 역할 · §9). 없으면 기존 bg.
  ctx.fillStyle = accent || tk.bg || tk.surface;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // 표면 카드(hairline 톤차이 — 그림자 대신). 내부 흰 표면 유지 → 텍스트 대비/점수 band색 불변.
  const cardX = pad / 2;
  const cardY = pad / 2;
  const cardW = CARD_W - pad;
  const cardH = CARD_H - pad;
  roundRect(ctx, cardX, cardY, cardW, cardH, 40);
  ctx.fillStyle = tk.surface;
  ctx.fill();
  if (tk.border) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = tk.border;
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  // P6: 브랜드는 하단 워드마크 서명(drawFooter)으로 고정 — 상단은 콘텐츠에 양보(넓은 여백).
  let y = pad + 72;

  // 제목.
  if (data.title) {
    ctx.fillStyle = tk.text;
    ctx.font = `600 56px ${tk.fontFamily}`;
    for (const ln of wrapLines(ctx, data.title, contentW)) {
      ctx.fillText(ln, cx, y);
      y += 72;
    }
    y += 40;
  }

  // 큰 점수(얇게, tabular).
  if (data.score !== undefined && data.score !== null && data.score !== '') {
    ctx.fillStyle = bandColor(tk, data.band) || tk.text;
    ctx.font = `200 220px ${tk.fontFamily}`;
    // tabular-nums 는 canvas 에서 fontVariant 미지원 → 고정폭 숫자 폰트특성 대신
    // 문자열 그대로 그린다(단일 점수라 자릿수 떨림 문제 없음).
    ctx.fillText(String(data.score), cx, y + 160);
    y += 260;

    if (data.bandLabel) {
      ctx.fillStyle = bandColor(tk, data.band) || tk.textMuted;
      ctx.font = `500 40px ${tk.fontFamily}`;
      ctx.fillText(data.bandLabel, cx, y);
      y += 80;
    }
  }

  // 핵심 라인(headline).
  if (data.headline) {
    ctx.fillStyle = tk.text;
    ctx.font = `400 46px ${tk.fontFamily}`;
    for (const ln of wrapLines(ctx, data.headline, contentW)) {
      ctx.fillText(ln, cx, y);
      y += 66;
    }
    y += 40;
  }

  // 보조 라인.
  if (data.sub) {
    ctx.fillStyle = tk.textMuted;
    ctx.font = `400 38px ${tk.fontFamily}`;
    for (const ln of wrapLines(ctx, data.sub, contentW)) {
      ctx.fillText(ln, cx, y);
      y += 56;
    }
  }

  // 하단 고정: QR(재초대) + CTA.
  drawFooter(ctx, tk, data, { cx, pad, cardY, cardH });

  return canvas;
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

  // 배경(외곽 프레임) + 표면 카드(renderShareCard 와 동일 구조 · 상황색 무드).
  ctx.fillStyle = accent || tk.bg || tk.surface;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const cardY = pad / 2;
  const cardH = CARD_H - pad;
  roundRect(ctx, pad / 2, cardY, CARD_W - pad, cardH, 40);
  ctx.fillStyle = tk.surface;
  ctx.fill();
  if (tk.border) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = tk.border;
    ctx.stroke();
  }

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
      // 표시명(배지 아래 · 길면 말줄임).
      ctx.fillStyle = tk.text;
      ctx.font = `400 30px ${tk.fontFamily}`;
      ctx.fillText(truncateToWidth(ctx, names[i], 240), p.x, p.y + rB + 34);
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

  // 하단 고정: QR(재초대) + CTA(drawFooter 재사용).
  drawFooter(ctx, tk, data, { cx, pad, cardY, cardH });

  return canvas;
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
function drawWordmark(ctx, tk, cx, baselineY, size) {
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
