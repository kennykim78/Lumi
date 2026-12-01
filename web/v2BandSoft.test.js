/**
 * 밴드 배지 바탕 = `--v2-band-soft` 잠금 — 판정 `0313 §11-3 1` · `§12-3 4`.
 *
 * ★왜: 컴프(6a~6e · 8e · 9c)의 밴드 배지 바탕은 한 값인데 코드는 가까운 `--v2-accent-soft` 로 **대신 칠했다**
 *   (갈래 ① 미일치). 7j 이어 10d 가 이름을 세운 뒤 옮긴다 — 바꿔도 아무것도 안 울던 자리라 잣대를 먼저 세운다.
 * ★대조군은 저장소 밖에서 온 글자다: 컴프 판에서 **밴드 글자(팩 `step.score.1~5`)를 든 알약**의 인라인 바탕 값 ·
 *   생성물 `tokens-v2.css` 의 `--v2-band-soft` 값. ⛔이 파일에 색 값을 적지 않는다(값은 두 파일에서 뜬다).
 * ⚠️안 보는 것: 계산된 색(브라우저) · 펜듈럼 기울기 배지(「좋은 쪽」 — 밴드 배지가 아니다 · 컴프도 다른 바탕) ·
 *   궁합 `{score}` 알약(8f 회색 알약).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const STEP = JSON.parse(read('content/ko/_v2/step.json'));
const BANDS = [1, 2, 3, 4, 5].map((i) => STEP[`step.score.${i}`]);
/* 컴프 판은 0451③ 이전 띠 이름을 그대로 쓴다 — 대조는 시안 이름 + 지금 팩 이름. */
const COMP_BANDS = [...BANDS, '아주 좋아요', '조심할 때예요', '버틸 때예요'];

/** 규칙 몸통 — 선택자 목록에 `sel` 이 단독 항목으로 든 규칙(쉼표 묶음 포함). */
function rulesFor(css, sel) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sels = m[1].replace(/\/\*[\s\S]*?\*\//g, '').split(',').map((s) => s.trim());
    if (sels.includes(sel)) out.push(m[2]);
  }
  return out;
}

test('B1 ★★리포트 밴드 배지 바탕 = var(--v2-band-soft) · 그 토큰 값 = 컴프 밴드 알약 바탕(전부 한 값)', () => {
  assert.ok(BANDS.every((b) => typeof b === 'string' && b), '팩에서 밴드 글자 다섯을 못 읽었다');
  const decl = read('public/assets/tokens-v2.css').split('\n').filter((l) => l.trim().startsWith('--v2-band-soft:'));
  assert.equal(decl.length, 1, '★tokens-v2.css 에 --v2-band-soft 가 한 줄이 아니다(생성기 10d 이어 전인가)');
  const val = decl[0].split(':')[1].split(';')[0].trim().toUpperCase();
  const comp = [];
  for (const f of ['_comp-import/live-Lumi-v2.dc.html', '_comp-import/incoming/RC16-D-today-steps.dc.html', '_comp-import/incoming/RC17-E-steps.dc.html']) {
    for (const m of read(f).matchAll(/<span style="[^"]*background:([^;"]+);[^"]*border-radius:999px[^"]*">([^<]+)<\/span>/g)) {
      if (COMP_BANDS.includes(m[2].trim())) comp.push(m[1].trim().toUpperCase());
    }
  }
  assert.ok(comp.length >= 30, `★컴프 밴드 알약을 ${comp.length} 개만 찾았다(자가 좁아졌다)`);
  assert.deepEqual([...new Set(comp)], [val], `★컴프 밴드 알약 바탕 ${[...new Set(comp)].join(',')} ≠ --v2-band-soft ${val}`);
  const bodies = rulesFor(read('public/assets/v2-report.css'), '.v2-report__band');
  assert.ok(bodies.length >= 1, '.v2-report__band 규칙이 없다');
  const bg = bodies.flatMap((b) => [...b.matchAll(/background\s*:\s*([^;]+);/g)].map((x) => x[1].trim()));
  assert.deepEqual(bg, ['var(--v2-band-soft)'], `★밴드 배지 바탕이 --v2-band-soft 가 아니다 — ${bg.join(' | ')}`);
});
