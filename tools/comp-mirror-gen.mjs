/**
 * 컴프 → 미러 생성기 (2026-08-02 신설).
 *
 * 미러(`web/screens/*.static.js`)는 그동안 **손으로 옮겨 적었다.** 생성기가 없다는 게
 * "미러가 컴프의 일부만 담고 있다"는 문제의 뿌리였고(실측: 5개 미러가 컴프 문구 54개를 누락),
 * 손으로 따라잡으면 다음 재임포트에서 같은 격차가 다시 벌어진다.
 *
 * 하는 일 — 아트보드 추출 → 프레임 style 제거(대조 도구와 동일 규칙) → **hex → 토큰 역치환**
 * → 템플릿 리터럴로 감싸 기존 헤더 주석·export 이름을 보존한 채 파일을 다시 쓴다.
 *
 * ★ 추측으로 채우지 않는다 —
 *   · 값 하나에 토큰이 여럿 걸리면(모호) **기존 미러가 쓰던 토큰**을 따르고, 그것도 없으면
 *     **hex 를 그대로 둔다.** 아무거나 고르면 조용한 오답이 된다.
 *   · 남긴 hex 개수를 항상 출력한다(0 이 아니어도 실패가 아니지만 **보이게** 둔다).
 *
 * ⚠️ 이 도구가 쓰는 파일은 `<x>.static.js` **뿐**이다. 바인드 모듈(`<x>.js`)은 건드리지 않는다 —
 *   미러는 런타임 import 0 이라 미러를 고쳐도 화면은 안 고쳐진다(그게 미러의 정의다).
 *
 *   node tools/comp-mirror-gen.mjs            # 결손 있는 미러만 다시 쓴다
 *   node tools/comp-mirror-gen.mjs --check    # 쓰지 않고 결손만 보고(종료 코드로 판정)
 *   node tools/comp-mirror-gen.mjs 1d 3c      # 지정 아트보드만
 *
 * ⚠️ **이 검사가 원리적으로 못 보는 것:** `--check` 는 **결손(미치환 hex) 축만** 센다.
 *   미러가 컴프와 **다른 값**을 갖고 있어도 결손이 아니면 `결손 합 0` 이다 — 값 일치는 안 본다.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard, loadTokens, mirrorHtml } from './comp-mirror-diff.mjs';
import { ART_MIRROR } from './comp-block-coverage.mjs';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/** 대조 도구와 **같은 규칙**으로 프레임 style 을 벗긴다(아트보드 액자는 화면이 아니다). */
const FRAME_ONLY_PROPS = new Set(['width', 'flex', 'border', 'border-radius', 'overflow']);
const stripFrameStyle = (art) => art.replace(/^<div style="([^"]*)"/, (all, s) => {
  const kept = s.split(';').map((d) => d.trim()).filter(Boolean)
    .filter((d) => !FRAME_ONLY_PROPS.has(d.slice(0, d.indexOf(':')).trim()));
  return `<div style="${kept.join(';')}"`;
});

/** 값 → 토큰 후보들. 같은 값에 여러 토큰이 걸리는 건 흔하다(회색 계열). */
function inverseTokens(tokens) {
  const inv = new Map();
  for (const [name, value] of tokens) {
    const v = String(value).trim().toLowerCase();
    if (!/^#[0-9a-f]{3,8}$/.test(v)) continue;          // hex 만 — rgba/그라데이션은 원문 유지
    if (!inv.has(v)) inv.set(v, []);
    inv.get(v).push(name);
  }
  return inv;
}

/**
 * hex → `var(--token)` 역치환. 모호하면 기존 미러가 쓰던 토큰을 따르고, 없으면 hex 를 남긴다.
 * @returns {{out:string, left:number, guessed:0}}
 */
export function tokenize(html, inv, priorMirror) {
  let left = 0;
  const out = html.replace(/#[0-9a-fA-F]{3,8}\b/g, (hex) => {
    const cands = inv.get(hex.toLowerCase());
    if (!cands || !cands.length) { left += 1; return hex; }
    if (cands.length === 1) return `var(${cands[0]})`;
    const used = cands.filter((c) => priorMirror.includes(`var(${c})`));
    if (used.length === 1) return `var(${used[0]})`;
    left += 1;                                           // 모호 → 추측하지 않고 원문 유지
    return hex;
  });
  return { out, left };
}

/** 템플릿 리터럴 안에서 터지는 두 문자만 이스케이프한다(백틱 · `${`). */
const forTemplate = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');

/** 파일에서 헤더(주석 + export 선언 첫 줄)와 export 함수명을 뽑는다. */
function shellOf(src) {
  const m = src.match(/export function\s+([A-Za-z_$][\w$]*)\s*\(\s*\)\s*\{/);
  if (!m) throw new Error('export function 시그니처를 못 찾았다 — 규약 밖 미러');
  return { header: src.slice(0, m.index).replace(/\s*$/, ''), name: m[1] };
}

const txt = (h) => [...new Set(h.replace(/<[^>]*>/g, '|').split('|')
  .map((x) => x.trim()).filter((x) => /[가-힣]/.test(x)))];

/**
 * 컴프 아트보드의 한글 텍스트 중 **미러에 없는 것**.
 *
 * ★ 부분 문자열 포함으로 재면 안 된다(2026-08-06 실측) — 컴프가 `태어난 시간` → `태어난 시` 로
 *   **짧아지자** 미러의 옛 문구가 새 문구를 포함해 `4b`·`4e` 가 결손 0 으로 통과했다.
 *   **텍스트 노드 집합의 정확 일치**로 잰다. 파일 어딘가에 우연히 들어 있는 것도 안 통한다.
 */
export function missingTexts(artHtml, mirrorSrc) {
  const have = new Set(txt(mirrorHtml(mirrorSrc)));
  return txt(artHtml).filter((x) => !have.has(x));
}

/**
 * ★ **의도된 치환 보호** (2026-08-06 신설 — 실사고 직후).
 *
 * 미러 몇 개는 컴프의 CSS-div 마스코트를 **정식 인라인 SVG**(`mascot.js SHAPES.*`)로 바꿔 담는다.
 * 미러 헤더에 명시된 의도적 치환이고 `PAIR_EXCEPTIONS` 에도 사유가 적혀 있다.
 * 그런데 재생성은 컴프를 그대로 옮기므로 **그 치환을 조용히 되돌린다** — 실제로 `8b` 에서 되돌렸고
 * 공백 무시 diff 를 보고서야 잡았다(텍스트 2줄 고치려다 마스코트가 통째로 바뀔 뻔했다).
 *
 * 판정은 추측이 아니라 **개수 대조**다: 아트보드와 미러의 `<svg` 개수가 다르면 기법이 다른 것이다.
 * 실측 5/32 (`8b`·`8a`·`8e`·`8c`·`3d`) — 그중 문서화돼 있던 건 `8a` 하나뿐이었다.
 * 이 경우 **쓰지 않고 사유를 찍는다.** 카피 동기화는 손으로(그게 이번에 한 일이다).
 *
 * ⚠️ **가드의 관측 대상은 `<svg` 하나뿐이다.** 오늘 걸린 사례의 **형태**로 만든 가드라,
 *   svg 가 아닌 치환(폰트·인라인 이미지·canvas·의도적 단순화)은 **못 본다**.
 *   `보호 SKIP N` 을 "치환 전수"로 읽으면 안 된다 — 8c2 정규식과 같은 실수가 된다.
 *   목록 기반(등재된 치환 구간을 덮으려 하면 차단)으로 넓히는 것이 다음 단계다.
 */
/**
 * 의도적 치환 **등재 목록** — 실측 5/32(2026-08-06). 그중 문서화돼 있던 건 `8a` 하나뿐이었다.
 * 지금은 svg 축이 이 다섯을 전부 덮지만, 축과 목록은 **다른 것**이다(축이 좁아지면 목록이 근거다).
 */
export const INTENTIONAL_SUBSTITUTIONS = [
  ['8a', '마스코트 CSS div → mascot.js SHAPES.sun 정식 SVG'],
  ['8b', '마스코트 CSS div → mascot.js SHAPES.moon 정식 SVG'],
  ['8c', '마스코트 CSS div → mascot.js 정식 SVG'],
  ['8e', '마스코트 CSS div → mascot.js 정식 SVG'],
  ['3d', '마스코트 CSS div → mascot.js 정식 SVG'],
];
export function svgTechniqueGap(artHtml, mirrorSrc) {
  const n = (s) => (s.match(/<svg/g) || []).length;
  const a = n(artHtml), m = n(mirrorHtml(mirrorSrc));
  return a === m ? null : { art: a, mirror: m };
}

/**
 * ★★**이 수가 무엇인지 — 매 실행 말한다**(2026-08-26 · 지시 `0100` 조건 3).
 *
 * ★**감독이 「미러 결손」을 「제품에 없는 것」으로 세 회차 연속 인용했다**(`0095`·`0097`·`0098`).
 *   ★**이름으로 골랐다** — 「미러 **결손**」이 「제품에 **없다**」처럼 들린다.
 *   산문 주의로는 네 번째가 온다. ⇒ **출력에 박는다.**
 *
 * > ★★**두 자가 다른 것을 잰다.**
 * >   · **여기(`comp-mirror-gen`)** — 「**미러가 컴프를 베꼈나**」. 대상은 `prior`(미러 **파일**)다.
 * >     ⇒ **제품에 그려도 이 수는 안 움직인다.** 미러를 재생성해야 움직인다.
 * >   · **`comp-block-coverage`** — 「**제품이 컴프를 그리나**」. 대상은 `web/**` 제품 소스다.
 * >     ⇒ **제품 렌더를 인용하려면 그쪽 수를 써라.**
 */
export const DEFICIT_MEANS = Object.freeze([
  '',
  '  ⚠️★**이 「결손」은 제품 렌더가 아니다** — **컴프 ↔ 미러 파일** 비교다(`missingTexts(artHtml, prior)`).',
  '     제품에 그려도 이 수는 **안 움직인다**. 움직이려면 **미러를 재생성**해야 한다.',
  '  ★**제품이 컴프를 그리나**를 재는 정본 자는 → **`node tools/comp-block-coverage.mjs`** 다.',
  '     (감독 인용 오류 3회 · `0095`·`0097`·`0098` — ★**이름으로 골랐다**: 「결손」이 「제품에 없다」처럼 들린다)',
]);

export function generate(art, mirrorRel, { live, inv }) {
  const path = join(ROOT, mirrorRel);
  const prior = readFileSync(path, 'utf8');
  const { header, name } = shellOf(prior);
  const artHtml = stripFrameStyle(extractArtboard(live, art));
  const { out, left } = tokenize(artHtml, inv, prior);
  const body = `${header}\nexport function ${name}() {\n  return \`${forTemplate(out)}\`;\n}\n`;
  // ★ 부분 문자열 포함으로 재면 **짧아진 문구가 안 잡힌다**(2026-08-06 실측).
  //   컴프가 `태어난 시간` → `태어난 시` 로 바뀌었는데 미러의 옛 문구가 새 문구를 **포함**해서
  //   `prior.includes('태어난 시')` 가 참이 됐다 → 4b·4e 결손 0, 8b 는 보조문 덕에 겨우 1.
  //   → **텍스트 노드 집합의 정확 일치**로 잰다. 실측: 결손 합 1 → 4, 노이즈 0(32개 중 3개만 변함 =
  //     정확히 이번에 바뀐 세 아트보드). 파일 어딘가에 우연히 들어 있는 것도 이제 안 통한다.
  const before = missingTexts(artHtml, prior).length;
  const after = missingTexts(artHtml, body).length;
  return { body, path, left, before, after, changed: body !== prior, svgGap: svgTechniqueGap(artHtml, prior) };
}

if (isMain(import.meta.url)) {
  const live = readFileSync(LIVE, 'utf8');
  const inv = inverseTokens(loadTokens(readFileSync(join(ROOT, 'public/assets/tokens.css'), 'utf8')));
  const check = process.argv.includes('--check');
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  let deficit = 0, wrote = 0, hexLeft = 0, protectedSkips = 0;
  for (const [art, rel] of Object.entries(ART_MIRROR)) {
    if (only.length && !only.includes(art)) continue;
    const r = generate(art, rel, { live, inv });
    deficit += r.before;
    if (!r.before && !check) continue;                   // 결손 0 이면 손대지 않는다(무의미한 diff 방지)
    if (check) { if (r.before) console.log(`  ${art.padEnd(3)} ${rel.replace('web/screens/', '').padEnd(28)} 결손 ${r.before}`); continue; }
    if (r.svgGap) {
      protectedSkips += 1;
      console.log(`  ${art.padEnd(3)} ${rel.replace('web/screens/', '').padEnd(28)} SKIP — 의도된 마스코트 치환`
        + `(컴프 svg ${r.svgGap.art} ↔ 미러 ${r.svgGap.mirror}) · 결손 ${r.before} 은 **손으로** 동기화해라`);
      continue;
    }
    writeFileSync(r.path, r.body);
    wrote += 1; hexLeft += r.left;
    console.log(`  ${art.padEnd(3)} ${rel.replace('web/screens/', '').padEnd(28)} 결손 ${r.before} → ${r.after} · 남긴 hex ${r.left}`);
  }
  console.log(check ? `\n결손 합 ${deficit}` : `\n재생성 ${wrote}개 · 결손 합 ${deficit} → 0 · 남긴 hex ${hexLeft}(추측 대신 원문 유지)`);
  // ★★이 수가 무엇인지 **매 실행** 말한다(지시 `0100` 조건 3ⓐ). 산문 주의로는 네 번째가 온다.
  for (const line of DEFICIT_MEANS) console.log(line);
  process.exit(check && deficit ? 1 : 0);
}
