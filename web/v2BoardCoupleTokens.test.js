/**
 * 보드 · 궁합 면 **맨 값 → 이름** 잠금 — 판정 `0313 §11-3 2`·`§11-4` · `0315 §5` 3(이월 셋 · 한 커밋 한 축).
 *
 * ★왜: 7i·7j 표가 이름을 세웠는데 쓰는 쪽(board/couple CSS)은 맨 값으로 남아 있었다 — 바꿔도 아무것도 안 울던 자리라
 *   잣대를 먼저 세운다(규칙 선언이 이름을 부르는가). ⛔이 파일에 길이 값을 적지 않는다(이름만).
 * ⚠️안 보는 것: 계산된 길이(브라우저 · 7f 전후는 캡처 `_workspace/0315/cap-7f-{before,after}.png` 가 든다) ·
 *   토큰 값이 컴프와 같은가(`tools/measure/0301-tokens-v2-gen.test.mjs` T5 몫) · 오늘 면 CSS(`0315 §5` 3 ⛔무접촉).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** 규칙 몸통 — 선택자 목록에 `sel` 이 단독 항목으로 든 규칙(쉼표 묶음 포함 · `v2BandSoft.test.js` 와 같은 꼴). */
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
/** 한 선택자의 한 속성 선언값 전부(규칙이 여럿이면 다 모은다 · 0 이면 던진다 — 조용한 0 금지). */
function declsOf(file, sel, prop) {
  const bodies = rulesFor(read(file), sel);
  assert.ok(bodies.length >= 1, `★${file} 에 「${sel}」 규칙이 없다(선택자가 바뀌었나)`);
  const re = new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([^;]+);`, 'g');
  return bodies.flatMap((b) => [...b.matchAll(re)].map((x) => x[1].trim()));
}
/** 토큰이 생성물에 한 줄로 서 있나. */
function tokenDeclared(name) {
  const n = read('public/assets/tokens-v2.css').split('\n').filter((l) => l.trim().startsWith(`${name}:`)).length;
  assert.equal(n, 1, `★tokens-v2.css 에 ${name} 가 한 줄이 아니다(${n})`);
}

test('K1 ★7f 「궁합 걸음으로」 안쪽 = var(--v2-space-cta)(7i 「16px 안쪽 → 17 모음」 · 새 이름 0)', () => {
  tokenDeclared('--v2-space-cta');
  const got = declsOf('public/assets/v2-couple.css', '.v2-curious__to-couple', 'padding');
  assert.deepEqual(got, ['var(--v2-space-cta)'], `★7f 안쪽이 이름이 아니다 — ${got.join(' | ')}`);
});

/** 점 부품 셋 — 보드 라벨 점 · 궁합 점수 줄 점 · 그 사람 카드 라벨 점(`0315 §5` 3 · 10b · 7j `size-dot` 세 자리). */
const DOTS = Object.freeze([
  ['public/assets/v2-board.css', '.v2-board__label::before'],
  ['public/assets/v2-couple.css', '.v2-step__score-row::before'],
  ['public/assets/v2-couple.css', '.v2-steps--curious .v2-step__card-label::before'],
]);

test('K2 ★점 부품 셋의 폭·높이 = var(--v2-size-dot)(값 무변경 이름 교체)', () => {
  tokenDeclared('--v2-size-dot');
  const bad = [];
  for (const [file, sel] of DOTS) {
    for (const prop of ['width', 'height']) {
      const got = declsOf(file, sel, prop);
      if (got.length !== 1 || got[0] !== 'var(--v2-size-dot)') bad.push(`${sel} ${prop}: ${got.join(' | ') || '(없음)'}`);
    }
  }
  assert.deepEqual(bad, [], `★점 부품이 이름을 안 부른다 ${bad.length}/6`);
});

test('K3 ★보드 결과 카드 안쪽 = var(--v2-space-board-result) · 확정 문장 한 장 = var(--v2-space-board-result-solo)', () => {
  tokenDeclared('--v2-space-board-result');
  tokenDeclared('--v2-space-board-result-solo');
  const file = 'public/assets/v2-board.css';
  const lens = declsOf(file, '.v2-steps--board .v2-board__result', 'padding');
  const solo = declsOf(file, '.v2-steps--board .v2-board__result:not([data-band])', 'padding');
  const bad = [];
  if (lens.join('|') !== 'var(--v2-space-board-result)') bad.push(`렌즈 결과 카드 안쪽: ${lens.join(' | ')}`);
  if (solo.join('|') !== 'var(--v2-space-board-result-solo)') bad.push(`확정 문장 카드 안쪽: ${solo.join(' | ')}`);
  assert.deepEqual(bad, [], `★보드 결과 카드 안쪽이 이름을 안 부른다 ${bad.length}/2`);
});
