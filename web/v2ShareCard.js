/**
 * v2 공유 카드 9:16 렌더 — 판 RC24-L `16c`(오늘) · `16d`(궁합) (판정 `0352 §10-5 D4-2` · `§10-3 ②③`).
 *
 * 입력은 둘뿐이다.
 *   - `built`  = `web/v2Share.js` 의 `buildV2TodayShare` / `buildV2CoupleShare` 출력(얼린 네 칸 `{kind, labelKey, sentence, date}`).
 *   - `labels` = `{ label, cta, date }` — 부르는 쪽이 미리 `t()` / Intl 로 만든 글자. 이 모듈은 글자를 만들지 않는다(불변 #2).
 *   ⛔사람 · 트레이스 객체를 받을 손이 없다. 카드에 그려지는 글자 = 라벨 · 문장 · 날짜 · CTA · 워드마크 다섯뿐이다.
 *
 * ★기하 = 아래 `CARD` 한 객체(판 `data-card` 인라인 스타일에서 **추출**한 값 · 코드는 디자인을 만들지 않는다).
 *   잠금: `web/v2ShareCard.test.js` 가 재임포트된 판(`_comp-import/incoming/RC24-L-share.dc.html`)의 `data-card` 넷을 읽어
 *   이 상수와 하나씩 댄다. 판 값이 바뀌면 시험이 운다.
 * ★색 = 전부 `getComputedStyle` 로 v2 변수에서(JS hex 0 · v1 `capture.js` 와 같은 길). 변수가 비면 던진다(모르면 터진다).
 *   ⚠️오늘 물들임 시작색은 단색 변수가 없고 `--v2-surface-tint` 그라데이션 글자 안에만 있다 → `parseTintStart` 가 첫 색 정지를
 *   읽는다(문자열 → 구조 · 꼴이 아니면 던진다 · 뮤테이션 대조는 시험 파일).
 * ★문장 줄바꿈 = 어절(keep-all) 단위 `measureText` · **4 줄을 넘으면 던진다**(글자 크기 줄이기 0 · 판 주석 「감독에게 돌린다」).
 * ★날짜 = `shareDateLabel(iso, localeTag)` — Intl 연월일. 실패하면 '' → 날짜 줄을 안 그린다(하드코딩 글자 0).
 *
 * ⛔DOM 0(캔버스만) · 저장 0 · 네트워크 0 · 계측 0(K-016 전 · `web/analytics.js` import 0).
 * ⚠️던지는 글자는 영어다 — 부르는 쪽(버튼)이 잡고 화면에는 안 띄운다(OPEN-1 (113) ⓑ).
 */
import { drawWordmark } from './capture.js';

/**
 * 판 16c · 16d `data-card` 기하(px · 1080×1920 실치수). 출처 줄은 판의 인라인 스타일 그대로.
 *   card     — `width:1080px;height:1920px;padding:200px 96px 140px` · 물들임 `linear-gradient(<색>, <투명> 500px)`
 *   column   — `gap:44px`(인용 카드 ↔ 날짜)
 *   quote    — `border:4px solid` · `border-radius:64px` · `padding:80px 56px` · `gap:40px`(라벨 ↔ 문장)
 *   label    — `font-size:30px;font-weight:700;letter-spacing:.02em`
 *   sentence — `font-size:52px;font-weight:500;line-height:1.7;letter-spacing:-0.02em` · 줄 상한 4(판 주석)
 *   date     — `font-size:30px;font-weight:500;letter-spacing:.01em`
 *   footer   — `gap:28px`(CTA ↔ 워드마크)
 *   cta      — `font-size:32px;font-weight:600`
 *   wordmark — `font-size:48px;font-weight:600;line-height:1`
 */
export const CARD = Object.freeze({
  width: 1080,
  height: 1920,
  padTop: 200,
  padSide: 96,
  padBottom: 140,
  tintLength: 500,
  columnGap: 44,
  quoteBorder: 4,
  quoteRadius: 64,
  quotePadY: 80,
  quotePadX: 56,
  quoteGap: 40,
  labelSize: 30,
  labelWeight: 700,
  labelTracking: 0.02,
  sentenceSize: 52,
  sentenceWeight: 500,
  sentenceLineHeight: 1.7,
  sentenceTracking: -0.02,
  sentenceMaxLines: 4,
  dateSize: 30,
  dateWeight: 500,
  dateTracking: 0.01,
  footerGap: 28,
  ctaSize: 32,
  ctaWeight: 600,
  wordmarkSize: 48,
  wordmarkWeight: 600,
  wordmarkLineHeight: 1,
});

/** 면 → 색 변수 이름(16c · 16d 판 주석 「옷」 줄 · 판정 `0352 §10-5 D4-2`). ⛔값(hex)은 여기 없다. */
const FACE_VARS = Object.freeze({
  today: Object.freeze({ tint: '--v2-surface-tint', tintIsGradient: true, border: '--v2-cta-bg', label: '--v2-signal-label' }),
  couple: Object.freeze({ tint: '--v2-compat-tint', tintIsGradient: false, border: '--v2-compat-accent', label: '--v2-compat-ink' }),
});
const COMMON_VARS = Object.freeze({
  page: '--v2-surface-page',
  card: '--v2-surface-card',
  sentence: '--v2-ink-primary',
  date: '--v2-ink-tertiary',
  cta: '--v2-ink-secondary',
  wordmark: '--v2-ink-primary',
  moon: '--color-primary',
  font: '--font-family',
});

/** 최상위 쉼표로 자른다(괄호 안 쉼표는 안 자른다). 괄호가 안 맞으면 던진다. */
function splitTopLevel(s) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth += 1;
    if (ch === ')') {
      depth -= 1;
      if (depth < 0) throw new Error('parseTintStart: unbalanced parenthesis');
    }
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (depth !== 0) throw new Error('parseTintStart: unbalanced parenthesis');
  out.push(cur.trim());
  return out;
}

const HEX_COLOR = /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
const RGB_FN = /^(rgba?)\(([^()]*)\)$/;
const POSITION = /^(?:0|[0-9]+(?:\.[0-9]+)?(?:px|%))$/;
const NUM = /^[0-9]+(?:\.[0-9]+)?$/;

/**
 * 색 하나가 꼴에 맞나 — `#rgb` · `#rrggbb` · `rgb(r,g,b)`(성분 3) · `rgba(r,g,b,a)`(성분 4) · r,g,b ∈ [0,255] · a ∈ [0,1].
 * 반환 = 알파(0..1). 꼴 밖이면 던진다. (캔버스는 잘못된 fillStyle 을 조용히 무시하고 앞 값을 쓴다 — 그래서 여기서 막는다.)
 */
function colorAlpha(color) {
  if (HEX_COLOR.test(color)) return 1;
  const m = RGB_FN.exec(color);
  if (!m) throw new Error(`parseTintStart: unknown color form '${color}'`);
  const parts = m[2].split(',').map((p) => p.trim());
  if (parts.length !== (m[1] === 'rgba' ? 4 : 3)) throw new Error(`parseTintStart: bad rgb arity '${color}'`);
  for (const p of parts) {
    if (!NUM.test(p)) throw new Error(`parseTintStart: bad rgb component '${color}'`);
  }
  if (parts.slice(0, 3).some((p) => Number(p) > 255)) throw new Error(`parseTintStart: rgb component out of range '${color}'`);
  const alpha = parts.length === 4 ? Number(parts[3]) : 1;
  if (alpha > 1) throw new Error(`parseTintStart: alpha out of range '${color}'`);
  return alpha;
}

/**
 * 글꼴 글자의 공백 정규화 — 모든 공백 연속(줄바꿈 포함)을 공백 하나로 접고 양끝을 자른다.
 * 실브라우저 getPropertyValue('--font-family') 는 tokens.css 가 두 줄로 쓴 값을 줄바꿈째 돌려준다.
 * 캔버스도 공백을 접으므로 렌더는 같다 — 검사 전에 접는다(0352 D4 qa G1 fix).
 */
function normalizeFont(s) {
  return String(s).replace(/\s+/g, ' ').trim();
}

/** 글꼴 속기(`<무게> <크기>px <서체>`)의 최소 꼴 — px 크기와 서체가 있고 선언을 끊는 글자(; { } 줄바꿈)가 없다. 정규화 뒤에 부른다. */
function assertFont(font, where) {
  if (typeof font !== 'string' || !/^[0-9]{3} [0-9]+(?:\.[0-9]+)?px .*[A-Za-z]/.test(font) || /[;{}\n\r]/.test(font)) {
    throw new Error(`v2ShareCard: bad font form (${where}) '${String(font)}'`);
  }
}

/**
 * `--v2-surface-tint` 글자 → 첫 색 정지(물들임 시작색). ★문자열 → 구조 규율: 꼴이 아니면 **던진다**(폴백 0).
 *   받는 꼴 = `linear-gradient(180deg, <색> 0, <색> <위치>[, …])` · 정지 ≥ 2 · 첫 정지 = 불투명 색 · 위치 0.
 * @param {string} value 계산된 변수 값
 * @returns {{start:string, stops:number}} 시작색(변수 글자 그대로) · 읽은 정지 수(커버리지 절대수)
 */
export function parseTintStart(value) {
  if (typeof value !== 'string') throw new Error('parseTintStart: value is not a string');
  const v = value.trim().replace(/\s+/g, ' ');
  const head = 'linear-gradient(';
  if (!v.startsWith(head) || !v.endsWith(')')) throw new Error(`parseTintStart: not a linear-gradient '${v}'`);
  const args = splitTopLevel(v.slice(head.length, -1));
  if (args[0] !== '180deg') throw new Error(`parseTintStart: direction must be 180deg, got '${args[0]}'`);
  const stops = args.slice(1).map((a) => {
    const sp = a.lastIndexOf(' ');
    if (sp < 0) throw new Error(`parseTintStart: stop without position '${a}'`);
    const color = a.slice(0, sp).trim();
    const pos = a.slice(sp + 1).trim();
    if (!POSITION.test(pos)) throw new Error(`parseTintStart: bad stop position '${pos}'`);
    return { color, pos, alpha: colorAlpha(color) };
  });
  if (stops.length < 2) throw new Error(`parseTintStart: need >= 2 stops, got ${stops.length}`);
  if (stops[0].pos !== '0' && stops[0].pos !== '0px' && stops[0].pos !== '0%') {
    throw new Error(`parseTintStart: first stop must sit at 0, got '${stops[0].pos}'`);
  }
  if (stops[0].alpha !== 1) throw new Error('parseTintStart: first stop must be opaque');
  return { start: stops[0].color, stops: stops.length };
}

/**
 * 카드 색을 v2 변수에서 읽는다. 빈 값이면 던진다(hex 발명 0).
 * @param {'today'|'couple'} kind
 * @param {(name:string)=>string} read 변수 읽기(브라우저 = getComputedStyle(documentElement).getPropertyValue)
 */
export function readCardColors(kind, read) {
  const face = FACE_VARS[kind];
  if (!face) throw new Error(`v2ShareCard: unknown kind '${kind}'`);
  const get = (name) => {
    const val = String(read(name) || '').trim();
    if (!val) throw new Error(`v2ShareCard: css variable ${name} is empty`);
    return val;
  };
  const getColor = (name) => {
    const val = get(name);
    colorAlpha(val);
    return val;
  };
  const out = {};
  for (const [k, name] of Object.entries(COMMON_VARS)) out[k] = k === 'font' ? normalizeFont(get(name)) : getColor(name);
  assertFont(`400 16px ${out.font}`, COMMON_VARS.font);
  out.tint = face.tintIsGradient ? parseTintStart(get(face.tint)).start : getColor(face.tint);
  out.border = getColor(face.border);
  out.label = getColor(face.label);
  return out;
}

/**
 * 연월일 글자(판 「2026년 10월 12일」 · `0352 §10-3 ②`). ISO 를 지역 날짜로 세운다(`new Date(y, m-1, d)` — UTC 밀림 0).
 * 실패(형식 밖 · Intl 없음 · 던짐) → '' — 부르는 쪽은 날짜 줄을 안 그린다.
 * @param {string} iso 'YYYY-MM-DD'(plan 의 날짜 · 탭 시각 아님)
 * @param {string} localeTag BCP47(예: 'ko-KR')
 */
export function shareDateLabel(iso, localeTag) {
  const m = typeof iso === 'string' ? /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(iso) : null;
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (Number.isNaN(d.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(localeTag, { year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  } catch {
    return '';
  }
}

/** 글자 하나의 줄 상자(CSS line-height normal ≒ 글꼴 상자) — 없으면 던진다. */
function fontBox(ctx, text) {
  const m = ctx.measureText(text);
  const a = m.fontBoundingBoxAscent;
  const d = m.fontBoundingBoxDescent;
  if (typeof a !== 'number' || typeof d !== 'number' || !Number.isFinite(a + d)) {
    throw new Error('v2ShareCard: measureText has no fontBoundingBox');
  }
  return { ascent: a, descent: d, height: a + d };
}

/** 되읽기 기준 글꼴 — 카드 글자 크기(≥30px)와 겹치지 않는 1px 이라, 받아들여진 값과 같게 읽힐 수 없다. */
const FONT_SENTINEL = '1px serif';

/**
 * 글꼴을 쓰고 **되읽는다**(0354 W1). 캔버스는 틀린 `font` 를 조용히 무시하고 전 값을 둔다 → 꼴 검사를 통과한
 * 서체 글자도(`inherit` · `serif,` · `var(--x)` …) 카드를 다른 글꼴로 내보낼 수 있다. 기준값을 먼저 쓰고 새 값을 쓴 뒤
 * 읽은 값이 기준값 그대로이거나 크기가 없으면 거절로 보고 **던진다**(폴백 0 · 「모르면 터진다」).
 * 정규형은 브라우저마다 다르므로(무게 생략 · 따옴표) 글자 비교 대신 「바뀌었는가 + 크기가 남았는가」로 가른다.
 */
function setFont(ctx, weight, size, family, trackingEm) {
  const font = normalizeFont(`${weight} ${size}px ${family}`);
  assertFont(font, 'setFont');
  ctx.font = FONT_SENTINEL;
  const before = ctx.font;
  ctx.font = font;
  const got = ctx.font;
  if (got === before || !String(got).includes(`${size}px`)) {
    throw new Error(`v2ShareCard: font rejected by canvas '${font}' (read back '${String(got)}')`);
  }
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${size * trackingEm}px`;
}

/**
 * 어절(keep-all) 줄바꿈 — 공백에서만 끊는다. 한 어절이 폭보다 길면 그 어절 홀로 한 줄(쪼개지 않는다).
 * @returns {string[]}
 */
export function wrapKeepAll(ctx, text, maxWidth) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * 자리 계산(그리지 않는다) — 시험이 이 함수를 바로 잰다.
 * @returns {object} 각 글자의 기준선 · 인용 카드 상자 · 문장 줄
 */
export function layoutV2ShareCard(ctx, built, labels, family) {
  const C = CARD;
  const innerW = C.width - C.padSide * 2;
  const quoteTextW = innerW - C.quoteBorder * 2 - C.quotePadX * 2;
  const cx = C.width / 2;

  setFont(ctx, C.sentenceWeight, C.sentenceSize, family, C.sentenceTracking);
  const lines = wrapKeepAll(ctx, built.sentence, quoteTextW);
  if (lines.length > C.sentenceMaxLines) {
    throw new Error(`v2ShareCard: sentence needs ${lines.length} lines (> ${C.sentenceMaxLines})`);
  }
  const lineH = C.sentenceSize * C.sentenceLineHeight;
  const sBox = fontBox(ctx, built.sentence);

  setFont(ctx, C.labelWeight, C.labelSize, family, C.labelTracking);
  const lBox = fontBox(ctx, labels.label);
  const hasDate = typeof labels.date === 'string' && labels.date !== '';
  setFont(ctx, C.dateWeight, C.dateSize, family, C.dateTracking);
  const dBox = hasDate ? fontBox(ctx, labels.date) : { ascent: 0, descent: 0, height: 0 };
  setFont(ctx, C.ctaWeight, C.ctaSize, family, 0);
  const cBox = fontBox(ctx, labels.cta);
  setFont(ctx, C.wordmarkWeight, C.wordmarkSize, family, 0);
  const wBox = fontBox(ctx, 'yena');
  const wLineH = C.wordmarkSize * C.wordmarkLineHeight;

  const quoteH = C.quoteBorder * 2 + C.quotePadY * 2 + lBox.height + C.quoteGap + lines.length * lineH;
  const blockH = quoteH + (hasDate ? C.columnGap + dBox.height : 0);
  const footerH = cBox.height + C.footerGap + wLineH;
  const footerBottom = C.height - C.padBottom;
  const footerTop = footerBottom - footerH;
  const columnTop = C.padTop;
  const blockTop = columnTop + (footerTop - columnTop - blockH) / 2;
  const base = (top, boxH, fb) => top + (boxH - fb.height) / 2 + fb.ascent;

  const quoteTop = blockTop;
  const labelTop = quoteTop + C.quoteBorder + C.quotePadY;
  const sentenceTop = labelTop + lBox.height + C.quoteGap;
  return {
    cx,
    quote: { x: C.padSide, y: quoteTop, w: innerW, h: quoteH },
    labelBaseline: base(labelTop, lBox.height, lBox),
    lines: lines.map((text, i) => ({ text, baseline: base(sentenceTop + i * lineH, lineH, sBox) })),
    dateBaseline: hasDate ? base(quoteTop + quoteH + C.columnGap, dBox.height, dBox) : null,
    ctaBaseline: base(footerTop, cBox.height, cBox),
    wordmarkBaseline: base(footerTop + cBox.height + C.footerGap, wLineH, wBox),
  };
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function defaultRead(name) {
  if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return '';
  return getComputedStyle(document.documentElement).getPropertyValue(name);
}

/**
 * 카드를 그린다(동기).
 * @param {HTMLCanvasElement} canvas
 * @param {{kind:'today'|'couple', sentence:string, date:string}} built `buildV2*Share` 출력
 * @param {{label:string, cta:string, date:string}} labels 미리 만든 글자(date '' = 날짜 줄 없음)
 * @param {{read?:(name:string)=>string}} [opts] 시험용 변수 읽기
 * @returns {HTMLCanvasElement}
 */
export function renderV2ShareCard(canvas, built, labels, opts = {}) {
  if (!built || (built.kind !== 'today' && built.kind !== 'couple')) throw new Error('v2ShareCard: built.kind must be today|couple');
  if (typeof built.sentence !== 'string' || !built.sentence.trim()) throw new Error('v2ShareCard: built.sentence is empty');
  if (!labels || typeof labels.label !== 'string' || !labels.label || typeof labels.cta !== 'string' || !labels.cta) {
    throw new Error('v2ShareCard: labels.label / labels.cta are required');
  }
  const col = readCardColors(built.kind, opts.read || defaultRead);
  const C = CARD;
  canvas.width = C.width;
  canvas.height = C.height;
  const ctx = canvas.getContext('2d');
  const L = layoutV2ShareCard(ctx, built, labels, col.font);

  /* 바탕 + 머리 물들임 — 판 `linear-gradient(<시작색>, <같은 색 투명> 500px), <바탕>`.
     ★투명 쪽 색을 글자로 짓지 않는다: 물들임 색을 칠한 뒤 알파만 깎는다(destination-in) → 바탕을 아래에 깐다(destination-over). */
  ctx.save();
  ctx.fillStyle = col.tint;
  ctx.fillRect(0, 0, C.width, C.tintLength);
  const mask = ctx.createLinearGradient(0, 0, 0, C.tintLength);
  mask.addColorStop(0, col.tint);
  mask.addColorStop(1, 'transparent');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, C.width, C.height);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.fillStyle = col.page;
  ctx.fillRect(0, 0, C.width, C.height);
  ctx.restore();

  /* 인용 카드 — 흰 바탕 · 테두리 4(안쪽으로) · 둥글기 64. */
  const q = L.quote;
  ctx.fillStyle = col.card;
  roundRectPath(ctx, q.x, q.y, q.w, q.h, C.quoteRadius);
  ctx.fill();
  const half = C.quoteBorder / 2;
  ctx.strokeStyle = col.border;
  ctx.lineWidth = C.quoteBorder;
  roundRectPath(ctx, q.x + half, q.y + half, q.w - C.quoteBorder, q.h - C.quoteBorder, C.quoteRadius - half);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  setFont(ctx, C.labelWeight, C.labelSize, col.font, C.labelTracking);
  ctx.fillStyle = col.label;
  ctx.fillText(labels.label, L.cx, L.labelBaseline);

  setFont(ctx, C.sentenceWeight, C.sentenceSize, col.font, C.sentenceTracking);
  ctx.fillStyle = col.sentence;
  for (const ln of L.lines) ctx.fillText(ln.text, L.cx, ln.baseline);

  if (L.dateBaseline != null) {
    setFont(ctx, C.dateWeight, C.dateSize, col.font, C.dateTracking);
    ctx.fillStyle = col.date;
    ctx.fillText(labels.date, L.cx, L.dateBaseline);
  }

  setFont(ctx, C.ctaWeight, C.ctaSize, col.font, 0);
  ctx.fillStyle = col.cta;
  ctx.fillText(labels.cta, L.cx, L.ctaBaseline);

  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  drawWordmark(ctx, { text: col.wordmark, primary: col.moon, fontFamily: col.font }, L.cx, L.wordmarkBaseline, C.wordmarkSize);
  return canvas;
}
