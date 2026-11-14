/**
 * 보드 큐 컴포넌트 토큰(LB · design.md §2.16) 잠금 — 낭독 · 플립 · Echo 의 리터럴이 토큰으로 갔고, 그 값이 **컴프 원문과 같다**.
 *
 * 관측 범위(출력 대신 여기 적는다):
 *   · 본다 — ⓐ tokens.css `:root` 의 `--board-*` 17 개가 컴프 원문(RC32-V 반입본 · live 14b)에서 **정규식으로 다시 뽑은 값**과 같은가
 *     (구현을 베끼지 않고 컴프 글자를 직접 읽는다) ⓑ 다크 두 블록(`@media dark` · `[data-theme=dark]`)에 `--board-` 재선언이 0 인가
 *     = 다크에서 낭독 면 계산값이 라이트와 같다(캐스케이드를 정의대로 계산) ⓒ base.css 의 낭독 · 플립 · Echo 블록에 46/24/20/12px · 1.06 · 62deg · 180ms · hex 리터럴이 0 인가.
 *   · ⛔안 본다 — 브라우저 계산 스타일(실제 다크 캡처는 `_workspace/0430/cap` 하네스) · 낭독 레이아웃 간격(26/30/32px · 통 B 이월) · 플립 박자 400/600/500ms ·
 *     Echo 지연 3/4/5s(컴프는 「3~5초」 범위만 있다 = 통 B).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const TOK = stripComments(read('public/assets/tokens.css'));
const BASE = read('public/assets/base.css');
const V = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
const LIVE = read('_comp-import/live-Yeona-Redesign.dc.html');

/** 컴프 원문에서 값을 뽑는 정의(토큰 → [소스 본문, 정규식]) — 1번 캡처가 값. 못 찾으면 터진다. */
const FROM_COMP = {
  '--board-recital-bg': [V, /background:(#[0-9A-Fa-f]{6});border:1px solid #1D1C1A/],
  '--board-recital-ink': [V, /flex-direction:column;color:(#[0-9A-Fa-f]{6});min-height:620px/],
  '--board-recital-accent': [V, /font-size:20px;color:(#[0-9A-Fa-f]{6});font-weight:700/],
  '--board-recital-soft': [V, /font-size:24px;color:(#[0-9A-Fa-f]{6});line-height:1\.55/],
  '--board-recital-muted': [V, /font-size:17px;color:(#[0-9A-Fa-f]{6});text-align:center/],
  '--board-recital-seg-done': [V, /height:5px;border-radius:99px;background:(#5E5A54)/],
  '--board-recital-seg-todo': [V, /height:5px;border-radius:99px;background:(#413F3B)/],
  '--board-recital-label-size': [V, /font-size:(\d+)px;color:#E8B77E;font-weight:700/, 'px'],
  '--board-recital-title-size': [V, /font-size:(\d+)px;font-weight:600;line-height:1\.3;letter-spacing:-0\.03em/, 'px'],
  '--board-recital-line-size': [V, /font-size:(\d+)px;color:#C4BFB6;line-height:1\.55/, 'px'],
  '--board-flip-scale': [LIVE, /transform:scale\(([\d.]+)\);box-shadow:0 0 0 8px rgba\(201,132,63/],
  '--board-flip-turn': [LIVE, /transform:rotateY\((\d+)deg\)/, 'deg'],
  '--board-flip-fade': [V, /<b>(\d+)ms 크로스페이드<\/b>/, 'ms'],
  '--board-flip-confetti-yellow': [V, /width:6px;height:6px;border-radius:50%;background:(#E4C55E)/],
  '--board-flip-confetti-red': [V, /width:5px;height:5px;border-radius:50%;background:(#D9564C)/],
  '--board-echo-dot': [V, /\.ecd\{[^}]*background:(#[0-9A-Fa-f]{6})/],
  '--board-echo-hint-size': [V, /\.ech\{font-size:(\d+)px/, 'px'],
};

const rootBlock = () => { const m = /:root\s*\{([\s\S]*?)\n\}/.exec(TOK); assert.ok(m, ':root 블록 없음'); return m[1]; };
const decl = (block, name) => { const m = new RegExp(`(?<![\\w-])${name}\\s*:\\s*([^;]+);`).exec(block); return m ? m[1].trim() : null; };

test('LB-1 ★토큰 17 개가 컴프 원문에서 정규식으로 뽑은 값과 같다(출처 없는 토큰 0)', () => {
  const names = Object.keys(FROM_COMP);
  assert.equal(names.length, 17);
  const root = rootBlock();
  for (const n of names) {
    const [src, re, unit = ''] = FROM_COMP[n];
    const m = re.exec(src);
    assert.ok(m, `${n}: 컴프 원문에서 값을 못 찾았다(정규식 ${re})`);
    assert.equal(decl(root, n)?.toLowerCase(), (m[1] + unit).toLowerCase(), `${n} 값이 컴프와 다르다`);
  }
  // 거꾸로: tokens.css 의 --board-* 가 위 17 개 밖에 없다(등재 없는 값 0)
  const all = [...root.matchAll(/(--board-[\w-]+)\s*:/g)].map((x) => x[1]);
  assert.deepEqual(all.sort(), names.slice().sort());
});

test('LB-2 ★다크 테마 고정 — 다크 두 블록에 --board-* 재선언 0 → 낭독 면 계산값 = 라이트', () => {
  const dark1 = /@media \(prefers-color-scheme: dark\)\s*\{[\s\S]*?\n\}\n/.exec(TOK);
  const dark2 = /\[data-theme="dark"\]\s*\{[\s\S]*?\n\}/.exec(TOK);
  assert.ok(dark1 && dark2, '다크 블록을 못 찾았다(이 시험이 공허해진다)');
  for (const b of [dark1[0], dark2[0]]) assert.equal(/--board-[\w-]+\s*:/.test(b), false, '다크 블록이 --board-* 를 재선언한다');
  // 정의대로 캐스케이드: 다크 값 = (:root 값을 다크 선언이 덮은 것) — 덮는 선언이 없으니 17 개 전부 라이트와 같다
  const root = rootBlock();
  for (const n of Object.keys(FROM_COMP)) assert.ok(decl(root, n), `${n} 라이트 정의 없음`);
  // 낭독 CSS 가 테마 토큰(--color-*)을 면 · 글자에 직접 쓰지 않는다(쓰면 다크에서 밝아진다)
  const a = BASE.indexOf('R4-14g 낭독 시작'); const b = BASE.indexOf('R4-14g 낭독 끝');
  const blk = BASE.slice(a, b);
  const bad = [...stripComments(blk).matchAll(/(?:background|color)\s*:\s*var\((--(?:color|token)-[\w-]+)\)/g)].map((x) => x[1]);
  assert.deepEqual(bad, [], `낭독 블록이 테마 토큰으로 칠한다: ${bad.join(', ')}`);
});

test('LB-3 ★낭독 · 플립 · Echo 블록에 컴프 리터럴(46/24/20/12px · 1.06 · 62deg · 180ms · hex) 0', () => {
  const blocks = [['R4-14g 낭독 시작', 'R4-14g 낭독 끝'], ['/* R4-14c 에코 시작 */', '/* R4-14c 에코 끝 */'], ['/* R4-14b 플립 시작 */', '/* R4-14b 플립 끝 */']];
  let n = 0;
  for (const [s, e] of blocks) {
    const a = BASE.indexOf(s); const b = BASE.indexOf(e);
    assert.ok(a >= 0 && b > a, `${s} 표지 없음`);
    const blk = stripComments(BASE.slice(a, b));
    for (const re of [/\b(?:46|24|20|12)px/, /scale\(1\.06\)/, /rotateY\(62deg\)/, /\b180ms/, /#[0-9a-fA-F]{3,8}\b/]) {
      assert.equal(re.test(blk), false, `${s}: 리터럴 ${re} 남음`);
      n += 1;
    }
  }
  assert.equal(n, 15);
});
