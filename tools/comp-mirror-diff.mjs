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
 *
 * ⚠️ **이 검사가 원리적으로 못 보는 것:** `PAIRS` 에 **하드코딩된 3쌍만** 순회한다
 *   (`6c`·`6d`·`6b`). `lumi-comp-mirror-map.md` 에 등재된 다른 미러(예 `1d ↔ today.static.js`)는
 *   **이 도구의 관측 창 밖**이다 — 그 아트보드가 통째로 바뀌어도 `불일치 0` 이 나온다(2026-08-07 실측).
 *   그리고 **선언 축만** 본다(텍스트 축은 `comp-mirror-gen --check`).
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractMarkupBlocks } from './markup-wellformed.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';
import { ART_MIRROR } from './comp-block-coverage.mjs';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');
const TOKENS = join(ROOT, 'public', 'assets', 'tokens.css');

/**
 * 아트보드 배지 id 의 **문법**. 여기 한 곳에서만 정의한다.
 *
 * ★ 2026-08-06 실사고 — 원래 `\d+[a-z]` 였고, 그래서 `id="8c2"`(배지 표시 `8c·2` ·
 *   "친구 · 친구와 친구 모드")가 **어느 표에도 나타나지 않았다.** 이 아트보드는 최소 07-11
 *   스냅샷부터 있었으니 **26일 동안 전 축에서 보이지 않은 것**이다(미러 매핑·커버리지·프레임 가드 전부).
 *   커버리지 매트릭스를 만들 때 잡으려던 결함의 최신판이 매트릭스 **자신의 정규식**에 있었다.
 *   → 문법을 넓히고(끝자리 숫자 허용) **정의를 한 곳으로 모은다.** 파일마다 따로 쓰면 다시 갈린다.
 *
 * 판정 근거(추측 아님): 배지 스팬(`ui-monospace…border-radius:999px`)을 전수로 뽑으면 **71개**이고
 *   `<span id=…>` 전체도 **71개**다 — 즉 span id 는 전부 배지다. 그중 옛 문법에 안 걸린 것이 8c2 하나.
 */
/* ★★**두 번째로 문법이 좁았다**(2026-08-22 · 지시 0076 조건 1ⓒ 를 재다 나왔다).
 *   앞 판은 `8c2` 의 **끝자리 숫자**를 못 봐서 넓혔다. 이번엔 **하이픈 파생 id** 다 —
 *   `5b-2`(RC13 ③ 예측 자리)와 **`14c-2`(예측 밖)** 둘이 도착했는데 **문법이 못 봤다.**
 *   실측: 배지 span id **73** 인데 옛 문법 매치 **71** — ★**항등이 깨진 자리에 새 아트보드가 있었다.**
 *   ⚠️ 도구는 「`5b-2` 가 새 스냅샷에 없다」고 **단정**했다 — 있는 것을 없다고 말한 것이다
 *   (`0075` 의 `comp snapshot` 과 **같은 형태**: 「없다」와 「못 봤다」를 안 갈랐다).
 *   → `<span id=` 로 한정돼 있으므로 `<section id="turn-16">` 은 여전히 안 걸린다(확인함). */
export const ARTBOARD_ID_RE = /<span id="(\d+[a-z]\d*(?:-\d+)?)"/g;
/**
 * ★**id 부분만** 떼어 낸 문법(2026-08-22 · 지시 0078 조건 2ⓑ).
 *   `request-probe` 가 `<span id=` 없이 `id="…"` 만 보는 자리가 있어 **같은 문법을 따로 들고 있었고**,
 *   `0077` 에서 `ARTBOARD_ID_RE` 만 넓혔더니 **그쪽은 여전히 좁은 채 조용했다.**
 *   ★**같은 문법이 두 곳에 있으면 한쪽만 고쳐진다** — 그래서 **한 곳에서 판다.**
 */
export const ARTBOARD_ID_BODY = '\\d+[a-z]\\d*(?:-\\d+)?';
/** 라이브에서 아트보드 배지 id 전수(등장 순서). */
export function artboardIds(live) {
  return [...live.matchAll(new RegExp(ARTBOARD_ID_RE.source, 'g'))].map((m) => m[1]);
}

/**
 * ★ 항등 검사 — **문법 밖으로 나가는 것**을 잡는다(M9 는 문법을 도로 **좁히는 것**을 잡는다).
 *
 * 8c2 를 규명할 때 문법을 실측으로 정한 근거가 이 항등이었다:
 *   배지 스팬 전수 **71** = `<span id=…>` 전수 **71** = 문법 일치 **71**.
 *   세 계수가 같아야 "span id 는 전부 배지이고 배지는 전부 문법에 걸린다"가 선다.
 *
 * 이 항등이 깨지면 **어느 쪽이 큰지가 처방을 가른다** — 그래서 방향을 같이 낸다:
 *   · spanIds > badges  → 배지가 아닌 `<span id>` 가 생겼다(무관한 요소에 id 가 붙음)
 *   · badges  > spanIds → 배지를 **다른 컨테이너**로 그리기 시작했다(`<div id>` 등) → 수집기를 넓혀야 한다
 *   · spanIds > matched → **문법이 좁다**(8c2 형태의 재발)
 *
 * 배지 서명은 스타일로 잡는다(태그를 안 가린다) — `ui-monospace` + `border-radius:999px`.
 * ★ 첫 구현은 이 서명만 썼다가 **72 ≠ 71** 로 터졌다. 범인은 결함이 아니라 **하위 상태 칩**
 *   (`상태` — 14i 의 "빈 상태" 프레임 라벨)이었다. 배지형이지만 `id` 가 없다.
 *   → `id` 유무로 가르고, **id 없는 배지형은 세되 목록으로 등재**한다(예외는 세고 적는다).
 *     등재 안 된 것이 나오면 FAIL — 새 배지 방식이 들어온 것일 수 있으니 사람이 본다.
 */
const BADGE_RE = /<([a-z]+) ([^>]*style="[^"]*ui-monospace[^"]*border-radius:999px[^"]*")[^>]*>([^<]*)</g;
/** id 없는 배지형 요소 — 아트보드 배지가 아니라고 **확인된** 것들. 라벨로 등재한다. */
export const BADGE_NO_ID_KNOWN = [
  ['상태', '14i 빈 상태 프레임 라벨 — 아트보드가 아니라 한 아트보드 안의 하위 상태 칩'],
];
/**
 * 등재 상한 — 예외는 **줄어야 하는 부채**이지 늘어나는 서랍이 아니다(판정불가 12 상한과 같은 처리).
 * 늘리려면 사유를 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에 적고 숫자를 올려라.
 */
export const BADGE_NO_ID_MAX = 1;
export function badgeIdentity(live) {
  const spanIds = (live.match(/<span id="[^"]*"/g) || []).length;
  const matched = artboardIds(live).length;
  let withId = 0;
  const noId = [];
  for (const m of live.matchAll(new RegExp(BADGE_RE.source, 'g'))) {
    if (/\bid="/.test(m[2]) || /\bid="/.test(m[0])) withId += 1;
    else noId.push(m[3].trim());
  }
  const problems = [];
  if (spanIds !== withId) {
    problems.push(spanIds > withId
      ? `배지 아닌 <span id> 가 있다 — span id ${spanIds} > id 있는 배지 ${withId}`
      : `배지를 <span id> 밖에서 그린 것이 있다 — 배지 ${withId} > span id ${spanIds}(수집기를 넓혀라)`);
  }
  if (spanIds !== matched) {
    problems.push(`아트보드 id 문법이 좁다 — span id ${spanIds} > 문법 일치 ${matched}(8c2 형태 재발)`);
  }
  if (BADGE_NO_ID_KNOWN.length > BADGE_NO_ID_MAX) {
    problems.push(`배지형 예외 등재 ${BADGE_NO_ID_KNOWN.length} > 상한 ${BADGE_NO_ID_MAX}`
      + ' — 예외 서랍이 커지면 이 게이트가 무력해진다');
  }
  const known = new Set(BADGE_NO_ID_KNOWN.map(([t]) => t));
  for (const t of new Set(noId.filter((t) => !known.has(t)))) {
    problems.push(`미등재 배지형 요소 "${t}" — 아트보드 배지인지 하위 칩인지 사람이 판정해 등재해라`);
  }
  return { spanIds, withId, matched, noId, problems };
}

/** 등록된 (아트보드 id → 미러 경로) 쌍. 화면을 재정렬할 때마다 여기에 추가한다. */
export const PAIRS = [
  ['6c', 'web/screens/room-solo.static.js'],
  ['6d', 'web/screens/room-unlock.static.js'],
  ['6b', 'web/screens/room-waiting.static.js'],
];

/**
 * 기계 대조에서 **제외**하는 쌍과 그 사유. 조용히 거르지 않고 여기 적는다.
 *
 * 8a ↔ room-create — 컴프는 해 마스코트를 **CSS div**(절대배치 + repeating-conic-gradient)로
 *   그리고, 구현은 `mascot.js SHAPES.sun` **정식 인라인 SVG** 를 쓴다(미러 헤더에 명시된
 *   의도적 치환 · V6-6 D버킷). 마스코트를 공용 컴포넌트로 두는 편이 옳으므로 컴프 기법을
 *   따라가지 않는다. 선언 대조는 이 차이만으로 34건을 뱉어 진짜 드리프트를 덮는다.
 *   → 색·구조 드리프트는 사람이 별도로 확인한다(2026-08-01 확인: `--color-accent-warm`
 *      → `--party-muted-text` 2건 교정 완료. 나머지 34건은 전부 마스코트 기법 차이).
 */
export const PAIR_EXCEPTIONS = [
  ['8a', 'web/screens/room-create.static.js', '마스코트 렌더 기법 상이(컴프 CSS div ↔ 구현 mascot.js SVG · 의도된 치환)'],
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

/** `start` 에서 시작하는 div 요소의 균형 잡힌 끝 오프셋. */
export function elementEnd(src, start) {
  const TAG = /<(\/?)div\b[^>]*>/g;
  TAG.lastIndex = start;
  let depth = 0, m;
  while ((m = TAG.exec(src))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return src.length;
}

/**
 * 파선 주석 블록(`border:…dashed`)들의 [시작, 끝) 구간. 문서 하나당 한 번만 계산해 캐시한다.
 * 아트보드 **안**의 파선 카드도 포함되지만, 그건 프레임보다 뒤에 있으므로 프레임 탐색에 무해하다.
 */
const _dashedByStr = new Map();
export function dashedSpans(src) {
  if (_dashedByStr.has(src)) return _dashedByStr.get(src);
  const spans = [];
  for (const m of src.matchAll(/<div style="[^"]*dashed[^"]*"/g)) spans.push([m.index, elementEnd(src, m.index)]);
  if (_dashedByStr.size > 8) _dashedByStr.clear();  // 뮤테이션 테스트가 문자열을 많이 만든다
  _dashedByStr.set(src, spans);
  return spans;
}

/** 라이브에서 아트보드 하나(프레임 div 부터 균형 닫힘까지)를 잘라낸다. */
export function extractArtboard(live, id) {
  const anchor = live.indexOf(`id="${id}"`);
  if (anchor < 0) throw new Error(`아트보드 ${id} 없음`);
  // ★ 폭을 430 으로 못박으면 안 된다 — 진입 화면(8a~8e)은 `width:410px` 이라 프레임을 못 찾고
  //   **다음 아트보드의 프레임까지 27,908자를 건너뛰어** 엉뚱한 마크업을 반환했다. 그 상태로도
  //   예외 없이 결과가 나와서(=조용한 오답) 8x 대상 측정이 전부 무효였다.
  // ★ 파선 주석 블록을 걸러야 한다 — RC4-2 처럼 아트보드 옆에 붙는 설명 카드도
  //   `width:430px;flex:none;` 이라, 6h(아카이브)는 **프레임 대신 주석 블록**이 먼저 잡혔다.
  //   그 상태로도 예외 없이 결과가 나와 6h 대조가 통째로 무의미했다(세 번째 조용한 오답).
  // ★ "매치된 요소에 dashed 가 있으면 건너뛴다"로는 못 막는다(뮤테이션 테스트로 발견).
  //   파선은 **부모**에 있고, FRAME 정규식은 그 안쪽의 비파선 `width:56px;…flex:none;` 자식을
  //   직접 문다 — 14f 파선 카드를 프레임 앞에 두자 그 자식이 프레임으로 잡혔다.
  //   → **파선 요소의 span 안에 들어가는 후보를 통째로 배제**한다. 서명(overflow:hidden 등)을
  //     추측하지 않는 이유: 340px 계열(10a~12b)에는 overflow 가 없어 58/68 로 떨어진다.
  //   주석 블록은 요청을 보낼 때마다 늘어나므로(RC3·RC4·RC5 전부 이 형태) 구멍을 열어두면 안 된다.
  const spans = dashedSpans(live);
  const FRAME = /<div style="width:\d+px;[^"]*?flex:none;/g;  // 4a 는 width 와 flex 사이에 height 가 낀다
  FRAME.lastIndex = anchor;
  let hit = FRAME.exec(live);
  while (hit && spans.some(([s, e]) => hit.index >= s && hit.index < e)) hit = FRAME.exec(live);
  const start = hit ? hit.index : -1;
  if (start < 0) throw new Error(`${id} 프레임 div 없음`);
  // 가드: 프레임보다 **다음 아트보드 배지가 먼저** 나오면 이 id 엔 프레임이 없는 것이다.
  //   조용히 남의 프레임을 집는 대신 실패시킨다.
  const nextBadge = live.slice(anchor + 1).search(new RegExp(ARTBOARD_ID_RE.source));
  if (nextBadge >= 0 && anchor + 1 + nextBadge < start) throw new Error(`${id} 프레임 없음(다음 아트보드 침범)`);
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

/**
 * 미러 소스에서 템플릿 리터럴 본문만.
 *
 * ★ `indexOf('`') … lastIndexOf('`')` 로 잡으면 안 된다(실사고): 미러 헤더 주석에 백틱이
 *   들어가자(`SOURCE: … `lumi-comp-mirror-map.md``) **주석 텍스트가 미러 HTML 로 섞여** 들어가
 *   32개 미러의 유사도 점수가 전부 오염됐다. 매핑표를 그 상태로 한 번 커밋했다.
 *   → `return \`` 이후부터 잡는다. 주석·import 에 백틱이 몇 개 있든 무관하다.
 */
export function mirrorHtml(src) {
  const r = src.indexOf('return `');
  const a = r >= 0 ? r + 'return '.length : src.indexOf('`');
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

/**
 * ★ 축의 성질을 못박아 둔다(2026-08-02 · 내가 한 번 오해했다):
 *   `diffDecls` 는 **집합이 아니라 멀티셋** 비교다(출현 횟수까지 뺀다). 따라서
 *   `|라이브| ≠ |미러|` 이면 불일치는 **수학적으로 반드시 0 이 아니다** —
 *   "블록이 통째로 빠졌는데 기존 스타일 재사용이라 집합이 안 변해 통과한다"는 맹점은
 *   이 함수에 **없다**(합성 뮤테이션으로도 재현 실패: 중복 선언 블록을 잘라도 50 불일치).
 *   ⚠️ 반대로 `compareBind` 는 `uniq()` 로 **집합** 비교를 쓴다(미러는 5축을 5번 쓰고 바인드는
 *      `axisRow()` 로 한 번 쓰므로 멀티셋으로 재면 반복분이 전부 유실로 둔갑) — 축이 다르다.
 *
 * 여전히 사실인 것 — **이 축은 텍스트를 안 본다.** 미러가 컴프 문구를 담고 있는지는
 *   `comp-mirror-gen.mjs --check`(텍스트 축)가 판정한다. 두 축은 서로를 대체하지 않는다.
 */
export function comparePair(id, mirrorPath, { live, tokens }) {
  const art = stripFrameStyle(extractArtboard(live, id));
  const mir = mirrorHtml(readFileSync(join(ROOT, mirrorPath), 'utf8'));
  const liveDecls = declarations(art, tokens);
  const mirrorDecls = declarations(mir, tokens);
  return {
    id, mirrorPath, ...diffDecls(liveDecls, mirrorDecls),
    liveCount: liveDecls.length, mirrorCount: mirrorDecls.length,
    countGap: liveDecls.length - mirrorDecls.length,
  };
}

/**
 * 미러 ↔ 바인드 모듈 대조 (③).
 *
 * 미러(`*.static.js`)는 **제품에서 import 0건**이다 — 컴프 픽셀 진실을 재는 자일 뿐이라
 * 미러를 고쳐도 화면은 안 고쳐진다. 실제 결함은 바인드 모듈(`*.js`)에 있고, 그걸 재는 게 이 모드다.
 *
 * 바인드는 값을 `${…}` 로 주입하므로 **보간이 든 선언은 양쪽에서 뺀다**(비교 불가).
 * 남는 것 = 리터럴 선언이고, 보더·overflow·flex 같은 유실은 전부 여기에 있다.
 */
const INTERP = /\$\{[^}]*\}/g;
/**
 * ★ 미러가 **컴프 전체**가 되면서 생긴 필연 — 미러엔 `app.js` 가 그리는 블록도 들어 있다.
 *   그대로 바인드와 대조하면 그 블록의 스타일이 전부 "제품 유실"로 둔갑한다
 *   (실측: `dating` 델타가 재생성 후 4 → 16 으로 불었고 늘어난 12 가 전부 §E app 소유 블록이었다).
 *   → 소유 매니페스트로 **bind 소유 구간만** 남긴다. 매니페스트를 만든 이유가 이것이다.
 *
 * 구간 경계는 앵커 텍스트 위치에서 **직전 `<` 로 스냅**한다 — 그래야 앵커 엘리먼트 자신의
 * `style` 이 자기 구간에 들어온다(스냅 없이 자르면 자기 스타일은 빠지고 다음 형제 것이 들어와
 * **한 칸 밀린 귀속**이 된다 — 이 웨이브에서 이미 한 번 밟은 오프바이원이다).
 * 조각난 HTML 이어도 `declarations()` 는 `style="…"` 를 정규식으로 훑을 뿐이라 파서가 필요 없다.
 *
 * @param {string} html 미러 HTML
 * ★ owner 가 `bind` 인 것만으로는 부족하다 — **어느 bind 모듈이냐**까지 봐야 한다.
 *   `저장해두면 매일 흐름을 볼 수 있어요` 는 owner=bind 지만 `src` 가 `ui/SaveRowCard.js` 다.
 *   그걸 `dating.js` 와 대조하면 SaveRowCard 의 캡션 스타일이 `dating.js` 의 유실로 둔갑한다
 *   (실측으로 잡았다 — 원래 "dating 캡션 층 2건"으로 세던 것 중 하나가 이 오귀속이었다).
 *
 * @param {string} html 미러 HTML
 * @param {Array<{anchor:string, owner:string, src?:string, supersededBy?:string}>} anchors 이 아트보드의 매니페스트 엔트리
 * @param {string} bindPath 지금 대조 중인 바인드 모듈 — 이 모듈 소유 구간만 남긴다
 * @returns {string|null} 해당 모듈 소유 구간만 이은 HTML · 앵커를 하나도 못 찾으면 null(스코프 포기)
 */
export function bindOwnedHtml(html, anchors, bindPath) {
  for (const a of anchors) {
    if (!Object.hasOwn(a, 'supersededBy')) continue;
    if (a.owner !== 'bind' || typeof a.supersededBy !== 'string' || !a.supersededBy
      || !existsSync(join(ROOT, a.supersededBy))) {
      throw new Error(`supersededBy 정본 부재/잘못된 선언: ${a.anchor}`);
    }
  }
  const found = anchors
    .map((a) => {
      const i = html.indexOf(`>${a.anchor}`) >= 0 ? html.indexOf(`>${a.anchor}`) : html.indexOf(a.anchor);
      if (i < 0) return null;
      // ★ 텍스트 바로 앞의 `<` 하나만 되짚으면 **컨테이너가 앞 블록에 붙는다.**
      //   `<div …border-radius:18px…><div>먼저 다가가기…` 처럼 카드 컨테이너는 첫 텍스트보다
      //   앞서 열리므로, 그 카드 스타일이 직전 블록 소유로 잘못 귀속된다(실측 3건).
      //   → 사이에 텍스트가 없는 **연속된 여는 태그**를 따라 끝까지 되짚는다.
      //   닫는 태그를 만나면 멈춘다(거기부터는 앞 형제라 내 것이 아니다).
      let at = html.lastIndexOf('<', i);                            // 앵커 텍스트를 감싼 태그
      if (at < 0) at = i;
      for (let guard = 0; guard < 40; guard += 1) {                 // 상한 = 폭주 방지(무한 되짚기 실측)
        const lt = html.lastIndexOf('<', at - 1);
        if (lt < 0 || html[lt + 1] === '/') break;                  // 앞 형제의 닫힘 → 정지
        const gt = html.indexOf('>', lt);
        if (gt < 0 || gt >= at) break;
        let onlyWs = true;                                          // 사이가 공백뿐일 때만 '연속된 여는 태그'
        for (let k = gt + 1; k < at; k += 1) {
          const c = html[k];
          if (c !== ' ' && c !== '\n' && c !== '\r' && c !== '\t') { onlyWs = false; break; }
        }
        if (!onlyWs) break;
        at = lt;
      }
      return { ...a, at };
    })
    .filter(Boolean)
    .sort((x, y) => x.at - y.at);
  if (!found.length) return null;
  const parts = [];
  const norm = (p) => String(p).split('\\').join('/');
  const mine = (a) => a.owner === 'bind' && !a.supersededBy
    && (!bindPath || !a.src || norm(a.src) === norm(bindPath));
  for (let k = 0; k < found.length; k += 1) {
    if (!mine(found[k])) continue;
    parts.push(html.slice(found[k].at, k + 1 < found.length ? found[k + 1].at : html.length));
  }
  // 첫 앵커 앞(문서 셸 · 배경 래퍼)은 어느 블록도 아니지만 **bind 가 그리는 껍데기**다 → 포함.
  parts.unshift(html.slice(0, found[0].at));
  return parts.join('');
}

export function compareBind(mirrorPath, bindPath, tokens, anchors) {
  // ★ 템플릿 리터럴을 **전부** 합친다. 가장 긴 블록 하나만 뽑았더니 바인드가 본문을 별도
  //   템플릿으로 조립하는 화면(6d)에서 본문 전체가 "제품 유실"로 잡혀 진짜 유실이 묻혔다.
  // ★ 템플릿 리터럴을 파싱하려던 시도를 **버렸다.** 세 번 연속 틀렸다:
  //     (1) 가장 긴 블록 하나만 → 별도 템플릿으로 조립되는 본문이 통째로 "유실"
  //     (2) 백틱 홀짝 split → `${cond ? `A` : `B`}` 중첩에서 파리티가 어긋남
  //     (3) depth 스캐너 + `${…}` 재귀 → 겹치는 구간을 반복 훑어 중복 계수(398건)
  //   `style="…"` 는 이 모듈들에서 **언제나 템플릿 안의 리터럴 속성**이라 소스 전체를 그냥
  //   훑으면 된다. 파싱이 필요 없는 문제에 파서를 붙이면 파서의 버그만 늘어난다.
  const pick = (p) => readFileSync(join(ROOT, p), 'utf8');
  // 버튼 리셋 = span→button 키보드 어포던스 전환의 산물(의도된 델타). 컴프 이탈이 아니다.
  const BTN_RESET = new Set(['background:none', 'border:none', 'padding:0', 'margin:0',
    'font:inherit', 'color:inherit', 'text-align:inherit', 'cursor:pointer']);
  // ★ `${…}` 를 소스 전역에서 치환하면 안 된다 — `${cond ? `A` : `B`}` 안에 `${t('…')}` 가 있어
  //   `[^}]*` 가 첫 `}` 에서 끊기고, 그 사이 마크업(6d 5축 카드 여는 태그들)이 통째로 지워졌다.
  //   보간 판정은 **style 값 하나 안**에서만 한다(declarations 가 이미 값 단위로 잘라 준다).
  const strip = (html) => declarations(html, tokens)
    // transition = 인터랙션 폴리시. 정적 목업인 컴프엔 **원리적으로** 없으므로 이탈이 아니다.
    .filter((d) => !d.startsWith('@data-') && !BTN_RESET.has(d) && !d.startsWith('transition:'))
    .map((d) => (d.includes('${') ? `${d.slice(0, d.indexOf(':'))}:⟦⟧` : d));
  const mirrorSrc = pick(mirrorPath);
  const scoped = anchors && anchors.length ? bindOwnedHtml(mirrorHtml(mirrorSrc), anchors, bindPath) : null;
  const mirror = strip(scoped == null ? mirrorSrc : scoped);
  const bindRaw = strip(pick(bindPath));
  // 값이 보간된 속성(예 `background:${head.grad}`)은 비교 불가 — 그 **속성 이름**을 양쪽에서 뺀다.
  // 한쪽만 빼면 미러의 리터럴이 "제품 유실"로 둔갑한다(그라데이션 오탐으로 실제 관측).
  const interpProps = new Set(bindRaw.filter((d) => d.includes('⟦')).map((d) => d.slice(0, d.indexOf(':'))));
  const keep = (d) => !d.includes('⟦') && !interpProps.has(d.slice(0, d.indexOf(':')));
  // ★ 개수가 아니라 **집합**으로 비교한다. 미러는 5축 행을 5번 써 놓지만 바인드는 `axisRow()`
  //   로 생성해 소스에 한 번만 나온다 — 멀티셋으로 재면 반복분 76건이 전부 "제품 유실"로
  //   둔갑한다(실측). 반복 횟수는 정적 소스로 알 수 없으니 애초에 재지 않는다.
  //   (개수 축은 라이브↔미러 대조에서만 유효하다 — 양쪽 다 펼쳐 쓴 정적 마크업이므로.)
  const uniq = (a) => [...new Set(a.filter(keep))];
  // The one 6b exception (summon caption colour) left with the summon box (REC_BUILD_1224 B4): no exceptions now.
  return diffDecls(uniq(mirror), uniq(bindRaw));
}

/**
 * Differences between an old comp and the product that a later approved mock asked for, one exact line each.
 * 6b: product side = the peach top tint (dc56f9eb) and the flame's two fills (bd2c17eb), both approved mock-group
 * frames 167/168. Comp side = the plain background, the code label (13px, muted), then the summon box and its sun,
 * removed by REC_BUILD_1224 B4 (e6a3c241).
 */
export const BIND_APPROVED = {
  'web/screens/room-waiting.js': {
    onlyLive: ['background:#FBFAF7', 'font-size:13px', 'color:#6E6A63',
      'background:#F9E8D6', 'padding:15px 18px', 'gap:12px', 'width:32px', 'height:32px', 'display:inline-block',
      'stroke:#E3A878', 'fill:#EBB585', 'fill:#8A5A34', 'fill:none', 'stroke:#8A5A34'],
    onlyMirror: ['background:linear-gradient(180deg,#F9E8D6 0,transparent 200px),#FBFAF7', 'fill:#E39A6A', 'fill:#E9C99A'], // --wood is in tokens.css, so it resolves
  },
};

/** What is left of a compareBind result after BIND_APPROVED. `stale` = approved lines that no longer differ (remove them). */
export function unapprovedBind(bindPath, diff, approved = BIND_APPROVED) {
  const ok = approved[bindPath] || { onlyLive: [], onlyMirror: [] };
  const left = (side) => diff[side].filter((d) => !ok[side].includes(d));
  const stale = ['onlyLive', 'onlyMirror'].flatMap((side) => ok[side].filter((d) => !diff[side].includes(d)));
  return { onlyLive: left('onlyLive'), onlyMirror: left('onlyMirror'), stale };
}

/**
 * 미러 ↔ 아트보드 **매핑 산출** (`--map`).
 *
 * ★왜 필요한가 — 권위 있는 매핑이 없다. 미러 헤더의 `SOURCE(... L37-65 · 8a ...)` 주석은
 *   32개 중 7개에만 있고, **라인 범위는 재임포트마다 썩는다**(라이브가 262KB→423KB 로 자랐다).
 *   그 결과 `room-create.static.js` 를 6a 로 짐작해 대조했다가 전면 불일치가 나왔는데,
 *   실제로는 **8a** 전사본이었다(컴프에 6a·8a 가 둘 다 있고 비슷한 화면이다).
 *   짐작으로 대조하면 "미러가 통째로 틀렸다"는 가짜 결론이 난다.
 *
 * 방식: 선언 **집합** Jaccard 유사도로 전 아트보드를 채점해 최고점을 고른다.
 *   토큰은 해소 후 비교하므로 hex↔토큰 치환에 영향받지 않는다.
 *   2위와의 격차가 작으면(<0.05) 모호 표시 — 사람이 확인할 자리다.
 */
export function mapMirrors(live, tokens, mirrorPaths) {
  const ids = artboardIds(live);
  const artSets = new Map();
  for (const id of ids) {
    try { artSets.set(id, new Set(declarations(stripFrameStyle(extractArtboard(live, id)), tokens))); }
    catch { /* 프레임 없는 아트보드(주석 블록 등) 는 건너뛴다 */ }
  }
  const jac = (a, b) => {
    let inter = 0;
    for (const x of a) if (b.has(x)) inter += 1;
    return inter / (a.size + b.size - inter || 1);
  };
  // ★ 스타일만으로는 **근접 중복 아트보드**를 못 가른다(실사고): 6a(방 만들기)와 8a(방 만들기 진입)는
  //   레이아웃이 거의 같아 room-create 미러가 6a 0.688 / 8a 0.621 로 갈렸고, 그대로 믿었으면
  //   "미러가 통째로 구세대"라는 오판을 했을 것이다. 실제로는 8a 가 신세대였다 — 방 TTL 6시간
  //   고지(정책 문구)·수정 링크가 8a 에만 있다. **텍스트가 세대를 가르므로 텍스트 축을 같이 잰다.**
  const words = (html) => new Set((html.replace(/<[^>]*>/g, ' ').match(/[가-힣]{2,}/g) || []));
  const artWords = new Map();
  for (const id of artSets.keys()) {
    try { artWords.set(id, words(extractArtboard(live, id))); } catch { artWords.set(id, new Set()); }
  }
  return mirrorPaths.map((p) => {
    const html = mirrorHtml(readFileSync(join(ROOT, p), 'utf8'));
    const set = new Set(declarations(html, tokens));
    const w = words(html);
    const scored = [...artSets]
      .map(([id, s]) => [id, 0.6 * jac(set, s) + 0.4 * jac(w, artWords.get(id) || new Set())])
      .sort((x, y) => y[1] - x[1]);
    const [best, bs] = scored[0] || ['-', 0];
    const gap = bs - (scored[1] ? scored[1][1] : 0);
    return { path: p, best, score: bs, runnerUp: scored[1] ? scored[1][0] : '-', gap };
  });
}

/** 마진 임계값 — 이보다 좁으면 "짐작하면 틀릴 수 있는 쌍"이다(6a/8a 는 스타일만으로 0.067 이었다). */
export const MARGIN_WARN = 0.20;
export const SCORE_WARN = 0.60;

export function mapRows() {
  const live = readFileSync(LIVE, 'utf8');
  const tokens = loadTokens(readFileSync(TOKENS, 'utf8'));
  const files = readdirSync(join(ROOT, 'web', 'screens')).filter((f) => f.endsWith('.static.js'));
  return mapMirrors(live, tokens, files.map((f) => `web/screens/${f}`)).sort((a, b) => b.score - a.score);
}

if (process.argv[2] === '--map') {
  const rows = mapRows();
  const flagOf = (r) => (r.score < SCORE_WARN ? '낮음(대응 아트보드 없음?)'
    : r.gap < MARGIN_WARN ? '모호(2위와 근접 · 짐작 금지)' : '');
  if (process.argv[3] === '--write') {
    const liveSrc = readFileSync(LIVE, 'utf8');
    const dashCount = (liveSrc.match(/border:[^;"]*dashed/g) || []).length;
    const dashDiv = (liveSrc.match(/<div style="[^"]*dashed[^"]*"/g) || []).length;
    const artCount = artboardIds(liveSrc).length;
    const out = [
      '# 미러 ↔ 컴프 아트보드 매핑표 (기계 산출)',
      '',
      '> **이 표가 단일 출처다.** 미러 헤더의 `SOURCE(... L37-65 ...)` 라인 범위 주석은 쓰지 마라 —',
      '> 라이브가 커질 때마다 썩는다(262KB→423KB 로 자라 기존 범위는 이미 딴 곳을 가리킨다).',
      '> 갱신: `node tools/comp-mirror-diff.mjs --map --write` (라이브 재임포트 직후 반드시 재생성).',
      '> ⚠️ 이 파일은 **생성물**이다 — 손으로 쓴 내용을 여기 적으면 다음 생성 때 지워진다(실제로 한 번 지웠다).',
      '> 사고·판정 기록은 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에.',
      '',
      '> **방향이 반대인 표가 하나 더 있다** — `lumi-comp-coverage-matrix.md`(아트보드 → 구현).',
      '> 이 표는 행이 **미러**라 코드가 없으면 행 자체가 없다 — 라이브에 도착한 미구현 아트보드는',
      '> 여기서 **원리적으로 안 보인다**(2026-08-05 사고). 미구현 개수는 저쪽 표에서 본다.',
      '',
      `**파선 주석 블록 ${dashCount}개**(div ${dashDiv}개 · 그 외 태그 ${dashCount - dashDiv}개) · 아트보드 ${artCount}개.`,
      `> ★이 수는 **재생성 시점의 라이브 기준**이다(현 임포트 ${(liveSrc.length / 1024).toFixed(0)}KB). 근거 시점 없는 수는 낡는다 —`,
      '> 실제로 헤더의 `68` 이 재생성 전 값이라 신규 아트보드 2개가 안 보였다(2026-08-06 정정).',
      '> 주석 블록은 요청(RC3·RC4·RC5…)을 보낼 때마다 는다. **이 수가 늘면 위험군도 는다** —',
      '> 추출기가 주석 블록을 아트보드로 오인하지 않는다는 것은 `tools/comp-mirror-diff.test.mjs` 가 잠근다',
      '> (전 블록을 프레임 바로 앞으로 옮겨 보는 뮤테이션).',
      '',
      '점수 = 선언 집합 Jaccard 0.6 + 한글 텍스트 집합 Jaccard 0.4.',
      `**마진**(2위와의 격차)이 핵심이다. ${MARGIN_WARN} 미만이면 짐작으로 고르면 틀린다 —`,
      '실제로 `room-create` 는 스타일만으로 6a 0.688 / 8a 0.621(마진 0.067)이라 6a 로 짚었고, 정본은 8a 였다.',
      '',
      '| 미러 | 아트보드 | 점수 | 2위 | 마진 | 플래그 |',
      '|---|---|---|---|---|---|',
      ...rows.map((r) => `| \`${r.path.replace('web/screens/', '')}\` | **${r.best}** | ${r.score.toFixed(3)} | ${r.runnerUp} | ${r.gap.toFixed(3)} | ${flagOf(r) || '—'} |`),
      '',
    ].join('\n');
    const dest = join(ROOT, '.Lumi_doc', 'lumi-comp-mirror-map.md');
    writeFileSync(dest, out, 'utf8');
    console.log(`매핑표 기록 → ${dest} (${rows.length} 미러)`);
    process.exit(0);
  }
  console.log('미러'.padEnd(30), '최적', '점수', '2위', '마진');
  for (const r of rows) {
    const f = flagOf(r);
    console.log(`${r.path.replace('web/screens/', '').padEnd(30)} ${r.best.padEnd(5)} ${r.score.toFixed(3)}  ${r.runnerUp.padEnd(5)} ${r.gap.toFixed(3)}${f ? `  ← ${f}` : ''}`);
  }
  process.exit(0);
}

/**
 * `--bind-all` — 등록 3쌍이 아니라 **매니페스트 전 범위**로 미러↔바인드를 잰다.
 *
 * 왜: "미러를 컴프 전체로 두면 미러↔바인드가 구조적으로 깨지므로 소유로 스코프한다"가
 *   제3안(A + 소유 매니페스트)을 고른 **핵심 전제**인데, 등록 3쌍만으로는 검증되지 않는다
 *   (그 셋은 결손 0 이라 재생성 대상이 아니었고 축이 움직일 수가 없었다).
 *   여기서 **스코프 없음 ↔ 스코프**를 나란히 찍어 전제를 실측한다.
 *
 * 바인드 경로 = 그 아트보드에서 bind 소유 앵커들이 가리키는 `src`(최빈) · 없으면 규약 경로.
 * bind 소유 앵커가 0 이면(4a 스플래시·7e 스켈레톤 = 전부 app.js) **조용히 건너뛰지 않고** 사유를 찍는다.
 */
function bindTargets() {
  const out = [];
  for (const [art, mirrorPath] of Object.entries(ART_MIRROR)) {
    const anchors = BLOCKS.filter((b) => appliesTo(b, art));
    const binds = anchors.filter((b) => b.owner === 'bind');
    if (!binds.length) { out.push({ art, mirrorPath, anchors, skip: 'bind 소유 앵커 0 — 화면 전체를 app.js 가 그린다' }); continue; }
    const tally = new Map();
    for (const b of binds) {
      const p = b.src || mirrorPath.replace('.static.js', '.js');
      tally.set(p, (tally.get(p) || 0) + 1);
    }
    const bindPath = [...tally].sort((a, b) => b[1] - a[1])[0][0];
    out.push({ art, mirrorPath, bindPath, anchors });
  }
  return out;
}

if (process.argv[2] === '--bind-all') {
  const tokens = loadTokens(readFileSync(TOKENS, 'utf8'));
  let rawSum = 0, scopedSum = 0, skipped = 0;
  console.log('아트보드  바인드 모듈                        스코프없음   스코프   차이');
  for (const t of bindTargets()) {
    if (t.skip) { skipped += 1; console.log(`  ${t.art.padEnd(4)} — SKIP: ${t.skip}`); continue; }
    if (!existsSync(join(ROOT, t.bindPath))) { skipped += 1; console.log(`  ${t.art.padEnd(4)} — SKIP: 바인드 소스 부재 ${t.bindPath}`); continue; }
    const raw = compareBind(t.mirrorPath, t.bindPath, tokens);
    const sc = compareBind(t.mirrorPath, t.bindPath, tokens, t.anchors);
    const rn = raw.onlyLive.length + raw.onlyMirror.length;
    const sn = sc.onlyLive.length + sc.onlyMirror.length;
    rawSum += rn; scopedSum += sn;
    console.log(`  ${t.art.padEnd(4)} ${t.bindPath.replace('web/', '').padEnd(30)} ${String(rn).padStart(8)} ${String(sn).padStart(8)} ${String(sn - rn).padStart(7)}`);
  }
  console.log(`\n합계 — 스코프없음 ${rawSum} · 스코프 ${scopedSum} · 감소 ${rawSum - scopedSum}`
    + ` (${rawSum ? (100 * (rawSum - scopedSum) / rawSum).toFixed(1) : 0}%) · SKIP ${skipped}`);
  process.exit(0);
}

if (process.argv[2] === '--bind') {
  const tokens = loadTokens(readFileSync(TOKENS, 'utf8'));
  let bad = 0;
  for (const [art, mirrorPath] of PAIRS) {
    const bindPath = mirrorPath.replace('.static.js', '.js');
    // 미러가 컴프 전체가 된 뒤로는 **소유 매니페스트로 스코프**해야 의미가 있다(app 소유 블록 제외).
    const r = compareBind(mirrorPath, bindPath, tokens, BLOCKS.filter((b) => appliesTo(b, art)));
    const n = r.onlyLive.length + r.onlyMirror.length;
    bad += n;
    console.log(`\n── ${mirrorPath} (컴프 진실) ↔ ${bindPath} (제품)`);
    if (!n) { console.log('  일치 ✓'); continue; }
    for (const d of r.onlyLive) console.log(`  미러에만(= 제품 유실)  ${d}`);
    for (const d of r.onlyMirror) console.log(`  제품에만(= 컴프 이탈)  ${d}`);
  }
  console.log(bad ? `\n${bad} 불일치` : '\n불일치 0 ✓');
  process.exit(bad ? 1 : 0);
}

if (isMain(import.meta.url)) {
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
    // 개수차 경보를 넣었다가 **뺐다**: 멀티셋 비교라 `개수차 ≠ 0 → 불일치 ≠ 0` 이 항상 참이라
    //   그 분기는 도달 불가능하다. 도달 못 하는 가드는 보호처럼 읽히기만 한다.
    if (!n) { console.log('  일치 ✓ (선언 축 · 텍스트 축은 comp-mirror-gen --check)'); continue; }
    for (const d of r.onlyLive) console.log(`  LIVE-ONLY   ${d}`);
    for (const d of r.onlyMirror) console.log(`  MIRROR-ONLY ${d}`);
  }
  console.log(bad ? `\n${bad} 불일치` : '\n불일치 0 ✓');
  process.exit(bad ? 1 : 0);
}
