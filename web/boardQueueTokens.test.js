/**
 * 보드 큐 컴포넌트 토큰(LB · design.md §2.16) 잠금 — 낭독 · 플립 · Echo 의 리터럴이 토큰으로 갔고, 그 값이 **컴프 원문과 같다**.
 *
 * 관측 범위(출력 대신 여기 적는다):
 *   · 본다 — ⓐ tokens.css `:root` 의 `--board-*` 22 개(DS-1 +5)가 컴프 원문(RC32-V 반입본 · live 14b)에서 **정규식으로 다시 뽑은 값**과 같은가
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
/** DS-1: 반입본 RC36-Z r3 의 `14b`(back-glow) 구간 — 뒷면 그라데이션 · 링 글로우의 출처. 구간을 못 찾으면 터진다(빈 문자열 통과 0). */
const R3_14B = (() => {
  const c = read('_comp-import/incoming/RC36-Z-codex-r3.dc.html');
  const a = c.indexOf('data-screen-label="14b"');
  assert.ok(a > 0, 'RC36-Z r3 14b 구간을 못 찾았다');
  return c.slice(a, a + 6000);
})();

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
  // DS-1(0432 §4 ⑥ · 14b 정본 값) — 카드 뒷면 면 · 링 글로우. 출처 = RC36-Z r3 14b `back-glow`(뒷면 일러스트의 얼굴 색은 기존 마스코트 토큰 값과 같다 — LB-6).
  '--board-flip-back-from': [R3_14B, /linear-gradient\(160deg,(#[0-9A-Fa-f]{6}),(#[0-9A-Fa-f]{6})\);border:1px solid (#[0-9A-Fa-f]{6});display:flex;align-items:center;justify-content:center;transform:scale\(1\.06\)/],
  '--board-flip-back-to': [R3_14B, /linear-gradient\(160deg,(#[0-9A-Fa-f]{6}),(#[0-9A-Fa-f]{6})\);border:1px solid (#[0-9A-Fa-f]{6});display:flex;align-items:center;justify-content:center;transform:scale\(1\.06\)/, '', 2],
  '--board-flip-back-border': [R3_14B, /linear-gradient\(160deg,(#[0-9A-Fa-f]{6}),(#[0-9A-Fa-f]{6})\);border:1px solid (#[0-9A-Fa-f]{6});display:flex;align-items:center;justify-content:center;transform:scale\(1\.06\)/, '', 3],
  '--board-flip-ring': [R3_14B, /transform:scale\(1\.06\);box-shadow:(0 0 0 8px rgba\(201,132,63,\.10\)),0 10px 20px rgba/],
  '--board-flip-glow': [R3_14B, /transform:scale\(1\.06\);box-shadow:0 0 0 8px rgba\(201,132,63,\.10\),(0 10px 20px rgba\(201,132,63,\.18\));/],
};

const rootBlock = () => { const m = /:root\s*\{([\s\S]*?)\n\}/.exec(TOK); assert.ok(m, ':root 블록 없음'); return m[1]; };
const decl = (block, name) => { const m = new RegExp(`(?<![\\w-])${name}\\s*:\\s*([^;]+);`).exec(block); return m ? m[1].trim() : null; };

test('LB-1 ★토큰 22 개가 컴프 원문에서 정규식으로 뽑은 값과 같다(출처 없는 토큰 0)', () => {
  const names = Object.keys(FROM_COMP);
  assert.equal(names.length, 22);
  const root = rootBlock();
  for (const n of names) {
    const [src, re, unit = '', group = 1] = FROM_COMP[n];
    const m = re.exec(src);
    assert.ok(m, `${n}: 컴프 원문에서 값을 못 찾았다(정규식 ${re})`);
    assert.equal(decl(root, n)?.toLowerCase(), (m[group] + unit).toLowerCase(), `${n} 값이 컴프와 다르다`);
  }
  // 거꾸로: tokens.css 의 --board-* 가 위 22 개 밖에 없다(등재 없는 값 0)
  const all = [...root.matchAll(/(--board-[\w-]+)\s*:/g)].map((x) => x[1]);
  assert.deepEqual(all.sort(), names.slice().sort());
});

test('LB-2 ★다크 테마 고정 — 다크 두 블록에 --board-* 재선언 0 → 낭독 면 계산값 = 라이트', () => {
  const dark1 = /@media \(prefers-color-scheme: dark\)\s*\{[\s\S]*?\n\}\n/.exec(TOK);
  const dark2 = /\[data-theme="dark"\]\s*\{[\s\S]*?\n\}/.exec(TOK);
  assert.ok(dark1 && dark2, '다크 블록을 못 찾았다(이 시험이 공허해진다)');
  for (const b of [dark1[0], dark2[0]]) assert.equal(/--board-[\w-]+\s*:/.test(b), false, '다크 블록이 --board-* 를 재선언한다');
  // 정의대로 캐스케이드: 다크 값 = (:root 값을 다크 선언이 덮은 것) — 덮는 선언이 없으니 22 개 전부 라이트와 같다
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

/* ── LB-4 ★셀렉터 ↔ 토큰 배선(FX-C · qa-C G-3) ──────────────────────────────────
   LB-1~3 은 값 · 리터럴 부재 · 다크 재선언 0 만 본다 — 「어느 셀렉터가 어느 토큰을 쓰는가」는 안 봐서, 낭독 막대 todo 가 seg-done 토큰을 써도(뮤턴트 LB-f) 초록이었다.
   여기서는 base.css(주석 제거)의 모든 `속성: …var(--board-*)…` 사용을 「셀렉터 | 속성 | 토큰」 한 줄씩 뽑아 아래 기대 목록과 **정확히 같은지**(순서 무관 · 개수 24) 본다.
   관측 한계: ★한 선언 **안**의 토큰 순서는 안 본다(DS-1 실측: 뒷면 그라데이션 from ↔ to 를 뒤바꾸는 뮤턴트가 이 시험엔 초록 — 쌍의 집합이 같다. 순서는 `boardFlip.test.js` F8 의 정규식이 본다). 정적 텍스트 —캐스케이드 우선순위 · 같은 셀렉터를 덮는 뒤 규칙 · 실제 계산 스타일은 안 본다. 값 대신 이름만 본다. */
const WIRING = [
  '.board-queue__act--current[data-act="open"] .board-queue__fill | width | --board-queue-fill',
  '.board-queue__item[data-flip="tension"] | transform | --board-flip-scale',
  '.board-queue__item[data-flip="tension"] | background | --board-flip-back-from',
  '.board-queue__item[data-flip="tension"] | background | --board-flip-back-to',
  '.board-queue__item[data-flip="tension"] | box-shadow | --board-flip-ring',
  '.board-queue__item[data-flip="tension"] | box-shadow | --board-flip-glow',
  '.board-queue__item[data-flip="tension"] | box-shadow | --board-flip-back-border',
  // S-1(0434 SEAL-TOP) 마지막 카드는 14b 뒷면의 그라데이션 · 외곽 토큰을 **재사용**한다(새 토큰 · 새 hex 0) — 소비처가 셋 늘었다(값 변경 0).
  '.board-seal__last | background | --board-flip-back-from',
  '.board-seal__last | background | --board-flip-back-to',
  '.board-seal__last | border | --board-flip-back-border',
  'from | transform | --board-flip-turn',
  '.board-flip__dot:nth-child(1) | background | --board-flip-confetti-yellow',
  '.board-flip__dot:nth-child(2) | background | --board-flip-confetti-red',
  '.board-queue__item[data-flip="cheer"] > :not(.board-flip__confetti) | animation | --board-flip-fade',
  '.board-echo__dot | background | --board-echo-dot',
  '.board-echo__hint | font-size | --board-echo-hint-size',
  '.board-recital | background | --board-recital-bg',
  '.board-recital | color | --board-recital-ink',
  '.board-recital__top | color | --board-recital-soft',
  '.board-recital__label | font-size | --board-recital-label-size',
  '.board-recital__label | color | --board-recital-accent',
  '.board-recital__title | font-size | --board-recital-title-size',
  '.board-recital__line | font-size | --board-recital-line-size',
  '.board-recital__line | color | --board-recital-soft',
  '.board-recital__end | color | --board-recital-soft',
  '.board-recital__close, .board-recital__back | color | --board-recital-soft',
  '.board-recital__close, .board-recital__back | border | --board-recital-soft',
];

test('LB-4 ★셀렉터 ↔ 토큰 배선 27쌍이 정확히 같다(어느 셀렉터가 어느 토큰을 쓰는가 · LB-f 대응)', () => {
  const css = stripComments(BASE);
  const got = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    for (const d of m[2].split(';')) {
      // DS-1: 한 선언에 --board-* 가 둘 이상이면(그라데이션 from/to · 겹 그림자) 전부 센다 — 앞 판은 마지막 하나만 잡아 둘째 토큰이 배선에서 안 보였다.
      const mm = d.match(/^\s*([\w-]+)\s*:(.*)$/);
      if (mm) for (const v of mm[2].matchAll(/var\((--board-[\w-]+)\)/g)) got.push(`${sel} | ${mm[1]} | ${v[1]}`);
    }
  }
  assert.equal(WIRING.length, 27);
  assert.deepEqual(got.slice().sort(), WIRING.slice().sort(), '셀렉터 ↔ 토큰 배선이 기대와 다르다');
  // 대조군: 낭독 끝 안내 · 라벨의 토큰이 서로 바뀌면 이 비교가 빨개진다(비교가 이름을 실제로 본다는 증거). DS-1: 쪽 막대 셋(seg-*)과 muted 는 소비 0 이 되어 배선에서 빠졌다.
  const swapped = got.map((x) => (x.includes('__end |') ? x.replace('recital-soft', 'recital-accent') : x)).sort();
  assert.notDeepEqual(swapped, WIRING.slice().sort());
});

/* ── LB-5 ★DS-1 미소비 등재(0432 §4 ①) ────────────────────────────────────────
   낭독이 한 장이 되며(쪽 번호 · 진행 막대 · 「다음 카드」 안내 삭제) 아래 셋은 소비처가 0 이다. 값은 컴프 원문에 그대로 남아 있어(LB-1 이 대조) 토큰은 지우지 않는다 —
   「값 변경 0 · 사유 한 줄」. 이 셋 말고 소비 0 인 --board-* 가 생기면 빨개진다.
   ★관측 범위: `tools/token-usage.mjs` 는 tokens.css 의 첫 `@media` 앞 :root 만 정의로 읽어 `--board-*` 22 개를 **원리적으로 못 본다**(그래서 거기에 등재하지 않고 여기서 센다).
   ★여기서도 안 보는 것: base.css 밖(web/ JS · 인라인 style)의 `var()` 참조. */
const UNUSED_BOARD_TOKENS = Object.freeze({
  '--board-recital-muted': '22c 개정 — 하단 안내 줄(「화면 아무 데나 탭」)이 없어졌다 · 끝 안내는 soft',
  '--board-recital-seg-done': '22c 개정 — 진행 막대(쪽 번호) 삭제',
  '--board-recital-seg-todo': '22c 개정 — 진행 막대(쪽 번호) 삭제',
});
test('LB-5 ★소비 0 인 --board-* 토큰 = 등재 3 개뿐(base.css 의 var() 참조를 센다)', () => {
  const unused = Object.keys(FROM_COMP).filter((n) => !stripComments(BASE).includes(`var(${n})`));
  assert.deepEqual(unused.sort(), Object.keys(UNUSED_BOARD_TOKENS).sort(), '소비 0 토큰이 등재와 다르다');
});

/* ── LB-6 ★DS-1 뒷면 일러스트 = 기존 마스코트 토큰(새 hex 0) ───────────────────────────────────────────────
   RC36-Z r3 14b 뒷면의 얼굴(원 · 눈 둘 · 웃음)이 쓰는 두 색이 마스코트 토큰 값과 **같다** — 그래서 새 토큰을 안 만들고 `--mascot-sun-body` · `--mascot-sun-ink` 를 쓴다.
   ⛔안 본다: 얼굴 기하(40px · 눈 4px · 웃음 10×6 — 컴프 값을 CSS 에 옮겼을 뿐 시험은 소스 정규식으로만 본다 · 실렌더는 캡처). */
test('LB-6 ★뒷면 얼굴 색 둘 = 마스코트 토큰 값(컴프 14b 에서 다시 뽑은 값)', () => {
  const root = rootBlock();
  const body = /inset:0;border-radius:50%;background:(#[0-9A-Fa-f]{6})/.exec(R3_14B);
  const ink = /width:4px;height:4px;border-radius:50%;background:(#[0-9A-Fa-f]{6})/.exec(R3_14B);
  assert.ok(body && ink, '컴프 14b 얼굴 색을 못 찾았다');
  assert.equal(decl(root, '--mascot-sun-body')?.toLowerCase(), body[1].toLowerCase());
  assert.equal(decl(root, '--mascot-sun-ink')?.toLowerCase(), ink[1].toLowerCase());
});
