/**
 * 디자인 토큰 **소비 커버리지** — "만들었는데 안 쓴다"를 상시 노출(2026-08-07 신설).
 *
 * ★왜 — 오늘 `--element-*-text` 5종·`--engine-*` 8종·`--palette-rose*` 2종·`--state-accept-*` 2종을
 *   **소비처 0으로** 신설했다. 안 찍으면 그 상태가 조용히 영구화된다("토큰은 있는데 안 쓴다").
 *   미소비 자체는 결함이 아니다 — **사유 없는 미소비**가 결함이다.
 *
 * ⚠️ **이 검사가 못 보는 것:** `var(--x)` **문자열 일치**만 본다. 코드가 이름을 조립해
 *    (`var(--element-${el})`) 참조하면 미소비로 잡힌다. 다크 블록·`@media` 안 정의는 `:root` 만 센다.
 * ⚠️ **잘못 셀 수 있는 것:** 주석 안의 `var(--x)` 도 소비로 센다(형태 기반).
 *
 *   node tools/token-usage.mjs          # 요약
 *   node tools/token-usage.mjs --list   # 미소비 목록
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const TOKENS = join(ROOT, 'public', 'assets', 'tokens.css');

/**
 * **의도된 미소비** — 사유를 반드시 적는다. 여기 없는 미소비는 FAIL.
 * 배선이 끝나면 여기서 지운다(줄어들기만 해야 한다).
 */
export const INTENTIONAL_UNUSED = Object.freeze({
  '--element-wood-text': 'R1 뒤 `.saju-compare__el` 배선 대기 · 다크 값 미정',
  '--element-fire-text': '동상', '--element-earth-text': '동상',
  '--element-metal-text': '동상', '--element-water-text': '동상',
  // `--engine-*` 8종은 R1 W3 C2 에서 배선 완료 → **여기서 지웠다**(줄어들기만 해야 한다).
  //   소비처 = `public/assets/base.css` `.lead-badge[data-engine="…"]` 리터럴 4블록.
  '--palette-rose': '카드(타로) **보류(계약 충돌)** — 의미 토큰을 안 만든다(만들면 결정된 것처럼 보인다)',
  '--palette-rose-tint': '동상',
  '--state-accept-fg': 'R5 13h/13i ○ 표시 배선 대기', '--state-accept-bg': '동상',
  // ── 성별 처분(지시 `0164` §3)으로 소비처가 사라진 둘 ──
  //    ★색 이름일 뿐 성별 값이 아니다 — 토큰은 지우지 않고(팔레트 변경은 다른 축) **사유만 등재**한다.
  '--friend-chip-border': '친목 성별 칩 삭제(0164)로 소비처 0 — 칩 외곽선 전용이었다',
  '--friend-gender-female-icon': '성별 배지·칩 삭제(0164)로 소비처 0 — 아이콘 채움 전용이었다',
  // ── 이전부터 미소비(오늘 이전) ──
  '--color-scrim': '레거시 호환 유지 — 실사용은 `--color-scrim-sheet`/`-dialog` 2단(컴프 9b/9c 실측)',
  '--elevation-flat': '기본값 seam(`none`) — 명시 해제용. 선언 자체가 문서다',
  '--radius-card-share': '9:16 공유카드는 **canvas** 렌더라 CSS 를 안 탄다(`web/capture.js`)',
  '--radius-frame': '뷰포트 프레임 가드가 인라인으로 그린다 — 토큰화만 해 둔 상태',
  '--type-body-relaxed-weight': '타입 스케일 3종 세트(size·line·weight) 중 weight 만 미사용 — 세트 완결성',
  '--type-caption-weight': '동상',
  // ── 도구의 관측 범위 한계(0430 FX-C · D-C1) ── 실제로는 **쓰이고 있다**: `tokens.css` §2.17 면 범위 규칙
  //    `.v2-steps, .v2-report { --action-help-fg: var(--action-help-fg-on-light) }` 가 소비처다.
  //    이 도구는 `tokens.css` 자신을 소비처에서 뺀다(`p === TOKENS` 건너뜀) + `:root` 첫 블록 밖의 `var()` 는 안 센다 → 미소비로 잡힌다.
  //    규칙을 다른 파일로 옮기지 않은 이유: v2 면 토큰은 생성물(`tokens-v2.css`)이고 면 범위 규칙은 안내 글자 역할 토큰과 한 곳에 두는 편이 낫다.
  '--action-help-fg-on-light': '소비처 = tokens.css §2.17 면 범위 규칙(.v2-steps · .v2-report) — 이 도구는 tokens.css 안 소비를 못 센다(관측 범위 한계 · 실제 소비 1)',
});

export function analyze() {
  const css = readFileSync(TOKENS, 'utf8');
  const root = css.split(':root {')[1].split('@media')[0];
  const defs = [...new Set([...root.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]))].sort();
  let consumers = '';
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (p === TOKENS) continue;
      if (/\.(js|css|html)$/.test(e)) consumers += readFileSync(p, 'utf8');
    }
  };
  walk(join(ROOT, 'web')); walk(join(ROOT, 'public'));
  const unused = defs.filter((d) => !consumers.includes(`var(${d})`)
    && !root.replace(new RegExp(`${d}\s*:`, 'g'), '').includes(`var(${d})`));
  const unregistered = unused.filter((d) => !(d in INTENTIONAL_UNUSED));
  return { defs, unused, unregistered };
}

if (isMain(import.meta.url)) {
  const { defs, unused, unregistered } = analyze();
  console.log(`토큰 ${defs.length} · 소비 ${defs.length - unused.length} · **미소비 ${unused.length}**`
    + `(등재 ${unused.length - unregistered.length} · 미등재 ${unregistered.length})`);
  if (process.argv.includes('--list')) for (const u of unused) console.log(`  ${u in INTENTIONAL_UNUSED ? '·' : '✗'} ${u}  ${INTENTIONAL_UNUSED[u] || '**사유 미등재**'}`);
  for (const u of unregistered) console.log(`  FAIL 미소비인데 사유가 없다: ${u}`);
  process.exit(unregistered.length ? 1 : 0);
}
