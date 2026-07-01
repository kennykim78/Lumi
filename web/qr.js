/**
 * LUMI — 경량 QR 코드 생성기 (빌드리스 ESM · 의존성 0)
 *
 * URL 딥링크(/join.html?room=…) 용 자체구현 QR. 외부 라이브러리/CDN 금지(오프라인·프라이버시·경량).
 * 지원: byte 모드(UTF-8) · EC 레벨 L · 버전 1~10 자동 선택(모임 방 URL 충분). Numeric 은 byte 로 흡수.
 *
 * API:
 *   toMatrix(text, {ecLevel}) → boolean[][]  (true = dark 모듈)
 *   renderTo(el, text, opts)  → HTMLCanvasElement | null (el 에 canvas 그려넣기)
 *
 * 참고 알고리즘: ISO/IEC 18004(GF(256) Reed-Solomon, 마스크 8종·페널티 평가).
 * @module web/qr
 */

/* ── GF(256) 산술 (다항식 0x11d) ─────────────────────────────────── */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(function initGF() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

/** Reed-Solomon 생성 다항식(차수 = ec 코드워드 수). */
function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], EXP[i]);
    }
    poly = next;
  }
  return poly;
}

/** 데이터 코드워드 → EC 코드워드. */
function rsEncode(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const res = new Array(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

/* ── 버전 용량 테이블 (EC 레벨 L, byte 모드, 버전 1~10) ──────────────
 * 각 항: [ totalDataCodewords, ecCodewordsPerBlock, numBlocks ]
 * (L 은 버전 1~10에서 단일 블록 그룹 — 단순 구조). ISO 표준값.
 */
const VERSION_L = {
  1: [19, 7, 1],
  2: [34, 10, 1],
  3: [55, 15, 1],
  4: [80, 20, 1],
  5: [108, 26, 1],
  6: [136, 18, 2],
  7: [156, 20, 2],
  8: [194, 24, 2],
  9: [232, 30, 2],
  10: [274, 18, 4],
};

/** byte 모드 문자 수 지시자 비트 길이(버전 1~9 = 8, 10~26 = 16). */
function charCountBits(version) {
  return version <= 9 ? 8 : 16;
}

/** 버전 → 모듈 한 변 크기. */
function sizeForVersion(v) {
  return 17 + 4 * v;
}

/** UTF-8 인코딩(TextEncoder 없으면 수동 폴백). */
function utf8Bytes(text) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
  const out = [];
  for (let i = 0; i < text.length; i++) {
    let c = text.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return out;
}

/** text 를 담을 수 있는 최소 버전 선택(1~10). 초과 시 throw. */
function chooseVersion(byteLen) {
  for (let v = 1; v <= 10; v++) {
    const [dataCW] = VERSION_L[v];
    // 모드(4) + charCount + 데이터(8*len) + 종료(4) 를 담을 수 있는가.
    const needBits = 4 + charCountBits(v) + byteLen * 8;
    if (needBits <= dataCW * 8) return v;
  }
  throw new Error('qr: text too long for version<=10');
}

/* ── 비트 버퍼 ───────────────────────────────────────────────────── */
class BitBuffer {
  constructor() {
    this.bits = [];
  }
  put(value, length) {
    for (let i = length - 1; i >= 0; i--) this.bits.push((value >> i) & 1);
  }
  get length() {
    return this.bits.length;
  }
}

/** 데이터 비트스트림 → 최종 코드워드(패딩 포함). */
function buildCodewords(bytes, version) {
  const [dataCW] = VERSION_L[version];
  const capacityBits = dataCW * 8;
  const bb = new BitBuffer();
  bb.put(0b0100, 4); // byte 모드
  bb.put(bytes.length, charCountBits(version));
  for (const b of bytes) bb.put(b, 8);
  // 종료 패턴(최대 4비트).
  const remaining = capacityBits - bb.length;
  bb.put(0, Math.min(4, remaining));
  // 바이트 경계 패딩.
  while (bb.length % 8 !== 0) bb.bits.push(0);
  // 코드워드화.
  const codewords = [];
  for (let i = 0; i < bb.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bb.bits[i + j];
    codewords.push(v);
  }
  // 패드 코드워드(0xEC, 0x11 교대).
  const pads = [0xec, 0x11];
  let pi = 0;
  while (codewords.length < dataCW) codewords.push(pads[pi++ % 2]);
  return codewords;
}

/** 데이터+EC 블록 인터리브 → 최종 코드워드 스트림. */
function interleave(dataCodewords, version) {
  const [dataCW, ecPerBlock, numBlocks] = VERSION_L[version];
  const shortLen = Math.floor(dataCW / numBlocks);
  const longCount = dataCW % numBlocks; // 마지막 blocks 이 1 더 김
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const len = shortLen + (b >= numBlocks - longCount ? 1 : 0);
    const block = dataCodewords.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(block);
    ecBlocks.push(rsEncode(block, ecPerBlock));
  }
  const result = [];
  const maxData = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxData; i++) {
    for (const block of dataBlocks) if (i < block.length) result.push(block[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const block of ecBlocks) result.push(block[i]);
  }
  return result;
}

/* ── 매트릭스 배치 ───────────────────────────────────────────────── */
function newMatrix(size) {
  const m = [];
  for (let r = 0; r < size; r++) m.push(new Array(size).fill(null)); // null=미정
  return m;
}

function placeFinder(m, r, c) {
  for (let i = -1; i <= 7; i++) {
    for (let j = -1; j <= 7; j++) {
      const rr = r + i;
      const cc = c + j;
      if (rr < 0 || cc < 0 || rr >= m.length || cc >= m.length) continue;
      const inRing =
        (i >= 0 && i <= 6 && (j === 0 || j === 6)) ||
        (j >= 0 && j <= 6 && (i === 0 || i === 6));
      const inCore = i >= 2 && i <= 4 && j >= 2 && j <= 4;
      m[rr][cc] = inRing || inCore;
    }
  }
}

const ALIGN_POS = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function placeAlignment(m, version) {
  const pos = ALIGN_POS[version];
  for (const r of pos) {
    for (const c of pos) {
      // finder 겹치는 코너 skip.
      if ((r === 6 && c === 6)) continue;
      if (m[r][c] !== null) continue;
      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          const isDark =
            Math.max(Math.abs(i), Math.abs(j)) !== 1;
          m[r + i][c + j] = isDark;
        }
      }
    }
  }
}

function placeTiming(m) {
  const size = m.length;
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0;
    if (m[6][i] === null) m[6][i] = val;
    if (m[i][6] === null) m[i][6] = val;
  }
}

/** 포맷/기능 예약 영역 표시(마스크·데이터 배치 시 skip 용). */
function reserveFormat(m) {
  const size = m.length;
  const mark = (r, c) => {
    if (m[r][c] === null) m[r][c] = false; // 임시(포맷은 나중에 덮어씀)
  };
  for (let i = 0; i <= 8; i++) {
    mark(8, i);
    mark(i, 8);
  }
  for (let i = 0; i < 8; i++) {
    mark(8, size - 1 - i);
    mark(size - 1 - i, 8);
  }
  m[size - 8][8] = true; // dark 모듈(항상 dark)
}

/** 데이터 비트를 지그재그로 배치(예약/기능 영역 skip). */
function placeData(m, codewords) {
  const size = m.length;
  const bits = [];
  for (const cw of codewords) for (let i = 7; i >= 0; i--) bits.push((cw >> i) & 1);

  // 배치 대상(기능 영역 아님) 추적: 사전에 기능맵 스냅샷.
  const funcMask = m.map((row) => row.map((v) => v !== null));

  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--; // timing 열 skip
    for (let i = 0; i < size; i++) {
      const row = upward ? size - 1 - i : i;
      for (let c = 0; c < 2; c++) {
        const cc = col - c;
        if (funcMask[row][cc]) continue;
        const bit = bitIdx < bits.length ? bits[bitIdx++] : 0;
        m[row][cc] = bit === 1;
      }
    }
    upward = !upward;
  }
  return funcMask;
}

/* ── 마스크 ──────────────────────────────────────────────────────── */
const MASKS = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

function applyMask(m, funcMask, maskFn) {
  const size = m.length;
  const out = m.map((row) => row.slice());
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (funcMask[r][c]) continue;
      if (maskFn(r, c)) out[r][c] = !out[r][c];
    }
  }
  return out;
}

/** 마스크 페널티 점수(낮을수록 좋음, ISO 4개 규칙). */
function penalty(m) {
  const size = m.length;
  let score = 0;
  // 규칙1: 연속 동색 5+.
  for (let r = 0; r < size; r++) {
    for (const horizontal of [true, false]) {
      let run = 1;
      let prev = horizontal ? m[r][0] : m[0][r];
      for (let i = 1; i < size; i++) {
        const cur = horizontal ? m[r][i] : m[i][r];
        if (cur === prev) {
          run++;
        } else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
          prev = cur;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
  }
  // 규칙2: 2x2 동색 블록.
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
  }
  // 규칙3: finder 유사 패턴 1:1:3:1:1.
  const pat1 = [true, false, true, true, true, false, true, false, false, false, false];
  const pat2 = [false, false, false, false, true, false, true, true, true, false, true];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (m[r][c + k] !== pat1[k]) m1 = false;
        if (m[r][c + k] !== pat2[k]) m2 = false;
      }
      if (m1 || m2) score += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - 11; r++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (m[r + k][c] !== pat1[k]) m1 = false;
        if (m[r + k][c] !== pat2[k]) m2 = false;
      }
      if (m1 || m2) score += 40;
    }
  }
  // 규칙4: dark 비율.
  let dark = 0;
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (m[r][c]) dark++;
  const ratio = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(ratio - 50) / 5) * 10;
  return score;
}

/* ── 포맷 정보 (EC=L=01, mask 3비트) → 15비트 BCH ──────────────────── */
function formatBits(maskIdx) {
  const data = (0b01 << 3) | maskIdx; // L=01
  let rem = data << 10;
  const g = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= g << (i - 10);
  }
  let bits = ((data << 10) | (rem & 0x3ff)) ^ 0b101010000010010;
  const arr = [];
  for (let i = 14; i >= 0; i--) arr.push((bits >> i) & 1);
  return arr;
}

function placeFormat(m, maskIdx) {
  const size = m.length;
  const bits = formatBits(maskIdx);
  // 좌상단 세로/가로.
  for (let i = 0; i < 15; i++) {
    const b = bits[i] === 1;
    // 위치 1(좌상단 주변).
    if (i < 6) m[8][i] = b;
    else if (i === 6) m[8][7] = b;
    else if (i === 7) m[8][8] = b;
    else if (i === 8) m[7][8] = b;
    else m[14 - i][8] = b;
    // 위치 2(우상/좌하).
    if (i < 8) m[8][size - 1 - i] = b;
    else m[size - 15 + i][8] = b;
  }
}

/**
 * 텍스트 → QR 매트릭스(boolean[][], true=dark).
 * @param {string} text 인코딩할 문자열(URL 등)
 * @param {{ecLevel?: string}} [opts] ecLevel 은 현재 'L' 고정(호환 인자)
 * @returns {boolean[][]} 정사각 모듈 매트릭스
 */
export function toMatrix(text, opts = {}) {
  void opts;
  const bytes = utf8Bytes(String(text));
  const version = chooseVersion(bytes.length);
  const size = sizeForVersion(version);

  const dataCodewords = buildCodewords(Array.from(bytes), version);
  const finalCodewords = interleave(dataCodewords, version);

  // 기능 패턴 배치.
  const base = newMatrix(size);
  placeFinder(base, 0, 0);
  placeFinder(base, 0, size - 7);
  placeFinder(base, size - 7, 0);
  placeAlignment(base, version);
  placeTiming(base);
  reserveFormat(base);

  const funcMask = placeData(base, finalCodewords);

  // 8개 마스크 평가 → 최저 페널티 선택.
  let best = null;
  let bestScore = Infinity;
  let bestMask = 0;
  for (let mi = 0; mi < MASKS.length; mi++) {
    const masked = applyMask(base, funcMask, MASKS[mi]);
    placeFormat(masked, mi);
    const s = penalty(masked);
    if (s < bestScore) {
      bestScore = s;
      best = masked;
      bestMask = mi;
    }
  }
  void bestMask;
  // null 잔여(미배치) → false 정규화.
  return best.map((row) => row.map((v) => v === true));
}

/**
 * el 에 QR canvas 렌더. 색은 tokens.css 참조(인라인 hex 금지):
 *   dark = var(--color-text), light = var(--color-surface).
 * @param {HTMLElement} el 그려넣을 컨테이너
 * @param {string} text 인코딩할 문자열
 * @param {{size?:number, margin?:number, dark?:string, light?:string}} [opts]
 *        size=픽셀 한 변, margin=quiet zone(모듈 수), dark/light=색 override(기본 토큰)
 * @returns {HTMLCanvasElement|null} 생성된 canvas(브라우저 아니면 null)
 */
export function renderTo(el, text, opts = {}) {
  if (typeof document === 'undefined') return null;
  const matrix = toMatrix(text);
  const modules = matrix.length;
  const margin = opts.margin ?? 4;
  const pxSize = opts.size ?? 232;
  const total = modules + margin * 2;
  const scale = Math.max(1, Math.floor(pxSize / total));
  const canvasSize = scale * total;

  const canvas = document.createElement('canvas');
  canvas.width = canvasSize;
  canvas.height = canvasSize;

  const ctx = canvas.getContext('2d');
  const { light, dark } = resolveColors(el, opts);

  // (1) 캔버스 전체를 밝은색(quiet zone 포함)으로 배경 fill.
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, canvasSize, canvasSize);
  // (2) matrix true 모듈만 어두운색으로. 정수 픽셀 정렬(scale 정수 → 셀 겹침·틈 0).
  ctx.fillStyle = dark;
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (matrix[r][c]) {
        ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
      }
    }
  }

  el.appendChild(canvas);
  return canvas;
}

/* 최후 폴백(CSS 변수 완전 미해석 시에만) — 색 키워드(인라인 hex 금지 규칙 준수).
 * 정상 경로는 tokens.css 의 --color-surface/--color-text 를 그대로 사용. */
const SAFE_DARK = 'black';
const SAFE_LIGHT = 'white';

/**
 * QR dark/light 색 해석. CSS 변수는 :root(document.documentElement)에서 읽는다 —
 * 렌더 시점에 el 이 아직 DOM 미부착이면 getComputedStyle(el) 의 커스텀 속성이 빈
 * 문자열로 나와 배경 fill 이 무효화(→ solid black)되는 문제 회피. 빈 값이면 안전 폴백.
 * @param {HTMLElement} el
 * @param {{dark?:string, light?:string}} opts
 * @returns {{light:string, dark:string}}
 */
function resolveColors(el, opts) {
  const readVar = (name) => {
    if (typeof getComputedStyle === 'undefined') return '';
    // 우선 :root, 없으면 el(테마 오버라이드 대비).
    const roots = [];
    if (typeof document !== 'undefined' && document.documentElement) {
      roots.push(document.documentElement);
    }
    if (el) roots.push(el);
    for (const node of roots) {
      const v = getComputedStyle(node).getPropertyValue(name).trim();
      if (v) return v;
    }
    return '';
  };
  const light =
    opts.light || readVar('--color-surface') || readVar('--color-bg') || SAFE_LIGHT;
  const dark = opts.dark || readVar('--color-text') || SAFE_DARK;
  return { light, dark };
}

/**
 * renderTo 픽셀 sanity(오프스크린). 밝은 배경과 어두운 모듈이 공존하는지 검증 —
 * "solid black(스캔 불가)" 회귀 방지. dark/light 는 명시 색으로 강제(테마 무관).
 * 브라우저/canvas 환경에서만 동작(없으면 null).
 * @param {string} [text] 인코딩할 URL(기본 샘플 딥링크)
 * @param {number} [threshold] dark 판정 임계(0~255 luminance)
 * @returns {{darkRatio:number, lightCount:number, darkCount:number, total:number}|null}
 */
export function sanityRenderPixels(text = 'https://lumi.example/join.html?room=SANITY', threshold = 128) {
  if (typeof document === 'undefined') return null;
  const host = document.createElement('div');
  // 명시 색으로 테마/부착 여부와 무관하게 대비 보장.
  const canvas = renderTo(host, text, { dark: 'black', light: 'white', size: 232, margin: 4 });
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  let darkCount = 0;
  let lightCount = 0;
  const total = width * height;
  for (let i = 0; i < data.length; i += 4) {
    // 알파 0(투명) 은 밝은 배경으로 간주.
    const a = data[i + 3];
    const lum = a === 0 ? 255 : (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
    if (lum < threshold) darkCount++;
    else lightCount++;
  }
  return { darkRatio: darkCount / total, lightCount, darkCount, total };
}
