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
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard, loadTokens } from './comp-mirror-diff.mjs';
import { ART_MIRROR } from './comp-block-coverage.mjs';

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

export function generate(art, mirrorRel, { live, inv }) {
  const path = join(ROOT, mirrorRel);
  const prior = readFileSync(path, 'utf8');
  const { header, name } = shellOf(prior);
  const artHtml = stripFrameStyle(extractArtboard(live, art));
  const { out, left } = tokenize(artHtml, inv, prior);
  const body = `${header}\nexport function ${name}() {\n  return \`${forTemplate(out)}\`;\n}\n`;
  const before = txt(artHtml).filter((x) => !prior.includes(x)).length;
  const after = txt(artHtml).filter((x) => !body.includes(x)).length;
  return { body, path, left, before, after, changed: body !== prior };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const live = readFileSync(LIVE, 'utf8');
  const inv = inverseTokens(loadTokens(readFileSync(join(ROOT, 'public/assets/tokens.css'), 'utf8')));
  const check = process.argv.includes('--check');
  const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  let deficit = 0, wrote = 0, hexLeft = 0;
  for (const [art, rel] of Object.entries(ART_MIRROR)) {
    if (only.length && !only.includes(art)) continue;
    const r = generate(art, rel, { live, inv });
    deficit += r.before;
    if (!r.before && !check) continue;                   // 결손 0 이면 손대지 않는다(무의미한 diff 방지)
    if (check) { if (r.before) console.log(`  ${art.padEnd(3)} ${rel.replace('web/screens/', '').padEnd(28)} 결손 ${r.before}`); continue; }
    writeFileSync(r.path, r.body);
    wrote += 1; hexLeft += r.left;
    console.log(`  ${art.padEnd(3)} ${rel.replace('web/screens/', '').padEnd(28)} 결손 ${r.before} → ${r.after} · 남긴 hex ${r.left}`);
  }
  console.log(check ? `\n결손 합 ${deficit}` : `\n재생성 ${wrote}개 · 결손 합 ${deficit} → 0 · 남긴 hex ${hexLeft}(추측 대신 원문 유지)`);
  process.exit(check && deficit ? 1 : 0);
}
