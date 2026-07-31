/**
 * 컴프 ↔ 정적 미러 충실도 대조 (2026-07-31 신설).
 *
 * ★왜 필요한가 — 미러 생성은 **스크립트가 없다.** 라이브 컴프 아트보드를 손으로 옮겨 적으면서
 *   동시에 hex → 토큰으로 치환하는 작업이라 자동 생성이 불가능하다(토큰 선택은 의미 판단이다).
 *   그래서 "생성기를 고친다"는 선택지가 없고, 대신 **옮겨 적은 결과를 기계가 되짚는다.**
 *
 *   실제로 이 검사 없이 다음 유실이 조용히 통과했다(6g·6h 웨이브에서 사후 발견):
 *     · 카드 외곽선 `border:1px solid` 누락 — 아트보드 프레임 보더를 지우면서 함께 지워짐
 *     · 토큰 오매핑 — 컴프 hex 와 다른 값의 토큰에 연결(체크 원형이 베이지로)
 *     · `flex:none` · `overflow:hidden` 같은 **레이아웃 방어 선언** 탈락
 *   전부 "화면은 그려지는데 컴프와 다른" 종류라 pageerror·테스트·qa-gate 어디에도 안 걸린다.
 *
 * 방식: 선언 멀티셋 대조.
 *   라이브 아트보드와 미러에서 모든 `prop:value` 를 뽑고, 미러의 `var(--x)` 는 tokens.css
 *   라이트 모드 값으로 해소한 뒤 양쪽 멀티셋을 뺀다. 순서는 안 본다(=구조 검사가 아니다).
 *   순서/중첩은 markup-wellformed.mjs 와 실렌더 캡처가 본다. 여기서 잡는 건 **값의 유실·드리프트**다.
 *
 * 프레임 선언은 R3 Step1 규약대로 라이브 쪽에서 제외한다(아트보드 액자는 앱 화면이 아니다).
 *
 *   node tools/comp-mirror-diff.mjs 6c web/screens/room-solo.static.js
 *   node tools/comp-mirror-diff.mjs            # 등록된 쌍 전부
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');
const TOKENS = join(ROOT, 'public', 'assets', 'tokens.css');

/** 등록된 (아트보드 id → 미러 경로) 쌍. 화면을 재정렬할 때마다 여기에 추가한다. */
export const PAIRS = [
  ['6c', 'web/screens/room-solo.static.js'],
  ['6d', 'web/screens/room-unlock.static.js'],
];

/**
 * 아트보드 액자 = 앱 화면이 아니다(R3 Step1) → 라이브 쪽에서 뺀다.
 *
 * ★값으로 거르면 안 된다(첫 구현의 오류·뮤테이션으로 검출):
 *   프레임의 `flex:none`·`overflow:hidden` 을 값 기준으로 지우면 **같은 값을 쓰는 내부 요소**까지
 *   함께 지워진다 — 6c 마스코트 `flex:none`(압축 방지) 1건과 6d 5축 트랙 `overflow:hidden`(채움
 *   막대가 라운드 밖으로 새는 것 방지) 5건이 통째로 눈에서 사라졌다. 유실을 찾는 도구가
 *   유실을 숨기는 꼴이라, **프레임 엘리먼트의 style 속성 자체를 제거**하는 방식으로 바꿨다.
 */
const FRAME_ONLY_PROPS = new Set(['width', 'flex', 'border', 'border-radius', 'overflow']);
const stripFrameStyle = (art) => art.replace(/^<div style="([^"]*)"/, (all, s) => {
  const kept = s.split(';').map((d) => d.trim()).filter(Boolean)
    .filter((d) => !FRAME_ONLY_PROPS.has(d.slice(0, d.indexOf(':')).trim()));
  return `<div style="${kept.join(';')}"`;
});

/** tokens.css 라이트 모드(:root 첫 블록) 의 `--x: value` 맵. */
export function loadTokens(css) {
  const light = css.slice(0, (() => {
    const i = css.search(/@media\s*\(prefers-color-scheme:\s*dark\)/);
    return i < 0 ? css.length : i;
  })());
  const map = new Map();
  for (const m of light.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) map.set(m[1], m[2].trim());
  // var(--a) 로 다른 토큰을 가리키는 경우를 한 번 더 펼친다(깊이 4면 충분).
  for (let pass = 0; pass < 4; pass += 1) {
    for (const [k, v] of map) {
      const r = v.replace(/var\((--[\w-]+)\)/g, (all, ref) => (map.has(ref) ? map.get(ref) : all));
      if (r !== v) map.set(k, r);
    }
  }
  return map;
}

const resolve = (v, tokens) =>
  v.replace(/var\((--[\w-]+)\)/g, (all, ref) => (tokens.has(ref) ? tokens.get(ref) : all));

/** hex 표기를 대문자 6자리로 정규화(#fff ≡ #FFFFFF). */
const normHex = (s) => s.replace(/#([0-9a-fA-F]{3,8})\b/g, (all, h) => {
  const x = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return `#${x.toUpperCase()}`;
});

/** style="…" 안의 선언을 전부 뽑아 정규화한 배열로. */
export function declarations(html, tokens) {
  const out = [];
  for (const m of html.matchAll(/style="([^"]*)"/g)) {
    for (const d of m[1].split(';')) {
      const s = d.trim();
      if (!s) continue;
      out.push(normHex(resolve(s, tokens)).replace(/\s+/g, ' '));
    }
  }
  // SVG presentation attribute(fill·stroke)도 색이다 — 마스코트 오매핑이 여기서 난다.
  for (const m of html.matchAll(/\b(fill|stroke)="([^"]*)"/g)) {
    out.push(normHex(resolve(`${m[1]}:${m[2]}`, tokens)));
  }
  // ★ data-* = 컴프가 싣는 **의미 표시**(예: RC4-1 data-heading-level="h2").
  //   style 만 보면 "픽셀 변화 0 요청"으로 들어온 의미 주석이 통째로 눈에 안 보인다 —
  //   0 불일치가 곧 충실이라는 착각이 여기서 난다. 값까지 포함해 센다.
  for (const m of html.matchAll(/\b(data-[\w-]+)="([^"]*)"/g)) out.push(`@${m[1]}=${m[2]}`);
  return out;
}

/** 라이브에서 아트보드 하나(프레임 div 부터 균형 닫힘까지)를 잘라낸다. */
export function extractArtboard(live, id) {
  const anchor = live.indexOf(`id="${id}"`);
  if (anchor < 0) throw new Error(`아트보드 ${id} 없음`);
  const start = live.indexOf('<div style="width:430px', anchor);
  if (start < 0) throw new Error(`${id} 프레임 div 없음`);
  let i = start, depth = 0;
  const TAG = /<(\/?)div\b[^>]*>/g;
  TAG.lastIndex = start;
  let m;
  while ((m = TAG.exec(live))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) { i = m.index + m[0].length; break; }
  }
  return live.slice(start, i);
}

/** 미러 소스에서 템플릿 리터럴 본문만. */
export function mirrorHtml(src) {
  const a = src.indexOf('`');
  const b = src.lastIndexOf('`');
  if (a < 0 || b <= a) throw new Error('템플릿 리터럴 없음');
  return src.slice(a + 1, b);
}

/** 멀티셋 차집합 — [라이브에만, 미러에만]. */
export function diffDecls(liveDecls, mirrorDecls) {
  const count = (arr) => arr.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  const L = count(liveDecls), M = count(mirrorDecls);
  const onlyLive = [], onlyMirror = [];
  for (const [k, n] of L) { const d = n - (M.get(k) || 0); for (let i = 0; i < d; i += 1) onlyLive.push(k); }
  for (const [k, n] of M) { const d = n - (L.get(k) || 0); for (let i = 0; i < d; i += 1) onlyMirror.push(k); }
  return { onlyLive, onlyMirror };
}

export function comparePair(id, mirrorPath, { live, tokens }) {
  const art = stripFrameStyle(extractArtboard(live, id));
  const mir = mirrorHtml(readFileSync(join(ROOT, mirrorPath), 'utf8'));
  const liveDecls = declarations(art, tokens);
  const mirrorDecls = declarations(mir, tokens);
  return { id, mirrorPath, ...diffDecls(liveDecls, mirrorDecls), liveCount: liveDecls.length, mirrorCount: mirrorDecls.length };
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const live = readFileSync(LIVE, 'utf8');
  const tokens = loadTokens(readFileSync(TOKENS, 'utf8'));
  const args = process.argv.slice(2);
  const pairs = args.length >= 2 ? [[args[0], args[1]]] : PAIRS;
  let bad = 0;
  for (const [id, path] of pairs) {
    const r = comparePair(id, path, { live, tokens });
    const n = r.onlyLive.length + r.onlyMirror.length;
    bad += n;
    console.log(`\n── ${id} ↔ ${path}  (라이브 선언 ${r.liveCount} · 미러 ${r.mirrorCount})`);
    if (!n) { console.log('  일치 ✓'); continue; }
    for (const d of r.onlyLive) console.log(`  LIVE-ONLY   ${d}`);
    for (const d of r.onlyMirror) console.log(`  MIRROR-ONLY ${d}`);
  }
  console.log(bad ? `\n${bad} 불일치` : '\n불일치 0 ✓');
  process.exit(bad ? 1 : 0);
}
