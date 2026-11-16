/**
 * FX-E(0432 행 4 · 감독 판정 §3 RB-1~3 · RB-6 · RB-8 ①④ · RB-9) — 켜기 전 필수 고침 잠금. 플래그 넷은 꺼짐 유지.
 *
 * ★규칙 「고정 바탕 위 글자는 같이 고정」(§3-1): 바탕이 팔레트 tint · 흰색 등 **다크에서 안 바뀌는** 면 안의 글자 · 테두리 · 안쪽 버튼 면은
 *   다크에서 뒤집히는 토큰을 참조하지 않는다. 값 = 지금 라이트 값 그대로(새 색 0) · 역할 이름 `--fixed-surface-*` · `:root` 에만.
 *
 * 관측 범위(적는다): base.css · tokens.css 를 **텍스트로 읽는 정적 시험**이다 — 렌더 · computedStyle · 줄바꿈 · 다크 전환은 안 본다
 *   (실렌더는 RB 하네스 재실행이 따로 본다 · `_workspace/0432/fxe/rb-r/`). 「뒤집히는 토큰」 은 이름 목록이 아니라 tokens.css 의 두 다크 블록을
 *   **정의대로 파싱**해 구한다(+ `:root` 에서 뒤집히는 토큰을 가리키는 별칭도 뒤집힘으로 센다). 셀렉터 규칙은 `{…}` 단위 정규식 파싱이라 중첩 · @규칙 안은 못 본다 —
 *   그래서 절대수(스캔한 규칙 · 선언 수)를 단언한다(0 매치로 조용히 통과 금지).
 * ★초록을 안전으로 읽지 마라 — 이 시험이 못 보는 것: 면이 실제로 그 셀렉터로 그려지는가(JS 가 다른 클래스를 붙이면) · 합성 배경 대비.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, byClass, makeT } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const TOK = strip(read('public/assets/tokens.css'));
const BASE = strip(read('public/assets/base.css'));
const KO = JSON.parse(read('i18n/ko.json'));
const t = makeT(KO);

/* ── tokens.css 파싱 ── */
const blockOf = (src, headRe) => {
  const m = headRe.exec(src);
  assert.ok(m, `블록을 못 찾았다: ${headRe}`);
  let depth = 0;
  for (let i = m.index + m[0].length - 1; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(m.index + m[0].length, i);
  }
  throw new Error('블록이 안 닫혔다');
};
const declsOf = (body) => new Map([...body.matchAll(/(?<![\w-])(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const ROOT_BODY = blockOf(TOK, /(?:^|\n):root\s*\{/);
const DARK_MEDIA = blockOf(TOK, /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/);
const DARK_ATTR = blockOf(TOK, /\n\[data-theme="dark"\]\s*\{/);
const ROOT_D = declsOf(ROOT_BODY);
const DARK_NAMES = new Set([...declsOf(DARK_MEDIA).keys(), ...declsOf(DARK_ATTR).keys()]);
/** 다크에서 값이 바뀌는 토큰 = 다크 블록이 재선언했거나, :root 에서 그런 토큰을 var() 로 가리킨다(전이). */
const flips = (name, seen = new Set()) => {
  if (DARK_NAMES.has(name)) return true;
  if (seen.has(name)) return false;
  seen.add(name);
  const v = ROOT_D.get(name);
  if (!v) return false;
  return [...v.matchAll(/var\((--[\w-]+)/g)].some((m) => flips(m[1], seen));
};

/* ── 역할 토큰 6 개 ← 라이트 값을 빌려 온 원 토큰(값은 원 토큰 :root 값과 같아야 한다 = 지금 라이트 값 그대로) ── */
const FIXED = Object.freeze({
  '--fixed-surface-ink': '--color-text',
  '--fixed-surface-ink-muted': '--color-text-muted',
  '--fixed-surface-paper': '--color-surface',
  '--fixed-surface-line': '--color-border',
  '--fixed-surface-on-accent': '--color-on-primary',
  '--fixed-surface-label': '--party-muted-text',
});

/* ── base.css 규칙 파서(「셀렉터 | 속성 | 값」 한 줄씩) ── */
const RULES = [...BASE.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sels: m[1].split(',').map((s) => s.trim()), body: m[2] }));
const propsOf = (body) => [...body.matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;]+);?/g)].map((m) => [m[1], m[2].trim()]);
const COLOR_PROPS = /^(color|background|background-color|border|border-color|border-top|border-bottom|border-left|border-right|outline|outline-color)$/;
/** 선택자 → 색 관련 선언 모음(같은 선택자의 모든 규칙) */
const colorDecls = (sel) => {
  const out = [];
  for (const r of RULES) if (r.sels.includes(sel)) for (const [p, v] of propsOf(r.body)) if (COLOR_PROPS.test(p)) out.push([p, v]);
  return out;
};

/** 범위: 바탕이 고정인 면 + 그 안의 글자 · 안쪽 버튼(감독 §3-1). 대상 밖: .board-replay(--color-bg) · .board-seal__done(--color-surface) · .board-event-round(--color-surface). */
const SCOPE = Object.freeze([
  '.board-event', '.board-event__badge', '.board-event__count', '.board-event__title', '.board-event__caption',
  '.board-event__save', '.board-event__save:disabled', '.board-event__continue',
  '.board-replay__tile', '.board-replay__tile:last-child:not(:first-child)', '.board-replay__tile-label',
  '.board-replay__tile:last-child:not(:first-child) .board-replay__tile-label', '.board-replay__tile-text',
  '.board-replay__save',
  '.board-seal__face', '.board-seal__thumb', '.board-seal__title', '.board-seal__caption',
]);

test('FE0 ★관측 범위 — 범위 셀렉터 18 개 전부 base.css 에 규칙이 있다 · 다크 블록이 재선언하는 토큰 수를 찍는다(0 매치 조용한 통과 금지)', () => {
  assert.equal(SCOPE.length, 18);
  const missing = SCOPE.filter((s) => !RULES.some((r) => r.sels.includes(s)));
  assert.deepEqual(missing, [], `규칙이 없는 범위 셀렉터: ${missing}`);
  assert.ok(DARK_NAMES.size > 40, `다크 재선언 수 ${DARK_NAMES.size}`);
  assert.equal(flips('--color-text'), true, '대조군 — --color-text 는 뒤집힌다');
  assert.equal(flips('--palette-sage-tint'), false, '대조군 — 팔레트 tint 는 안 뒤집힌다');
  assert.equal(flips('--state-accept-fg'), false);
});

test('FE1 ★RB-1~3 · RB-8 ④ 범위 셀렉터의 색 선언(글자 · 면 · 테두리)이 다크에서 뒤집히는 토큰을 참조하지 않는다(정의대로 파싱)', () => {
  let seen = 0;
  const bad = [];
  for (const sel of SCOPE) {
    for (const [p, v] of colorDecls(sel)) {
      seen += 1;
      for (const m of v.matchAll(/var\((--[\w-]+)/g)) if (flips(m[1])) bad.push(`${sel} { ${p}: ${v} } ← ${m[1]}`);
    }
  }
  assert.ok(seen >= 24, `스캔한 색 선언이 ${seen} 개뿐 — 파서가 놓쳤다`);
  assert.deepEqual(bad, [], `다크에서 뒤집히는 토큰 참조:\n${bad.join('\n')}`);
});

test('FE2 ★역할 토큰 6 개 — 값 = 원 토큰의 라이트 값 그대로(새 색 0) · :root 에만(두 다크 블록 재선언 0) · 정의 정확히 1 곳씩', () => {
  for (const [name, src] of Object.entries(FIXED)) {
    const defs = [...TOK.matchAll(new RegExp(`(?<![\\w-])${name}\\s*:\\s*([^;]+);`, 'g'))].map((m) => m[1].trim());
    assert.equal(defs.length, 1, `${name} 정의 ${defs.length} 곳(1 곳이어야 한다)`);
    assert.equal(ROOT_D.get(name), defs[0], `${name} 이 :root 에 없다`);
    assert.equal(DARK_NAMES.has(name), false, `${name} 을 다크 블록이 재선언한다`);
    assert.equal(defs[0].toLowerCase(), ROOT_D.get(src).toLowerCase(), `${name} 값이 ${src} 라이트 값과 다르다`);
    assert.equal(flips(name), false);
  }
  assert.equal([...TOK.matchAll(/(?<![\w-])--fixed-surface-[\w-]+\s*:/g)].length, 6, '--fixed-surface-* 정의가 6 개가 아니다');
});

test('FE3 ★출처 — 6 값이 컴프 RC32-V 22d · 22f · 22h 구간에 리터럴로 있다(통 A · 새 색 0) · design.md 에 6 행 등재', () => {
  const c = read('_comp-import/incoming/RC32-V-board-fixes.dc.html');
  const at = (a, b) => c.slice(c.indexOf(`id="${a}"`), c.indexOf(`id="${b}"`));
  const parts = [at('22d', '22e'), at('22f', '22g'), at('22h', '22i')].join('\n').toLowerCase();
  const design = read('.Lumi_doc/design.md');
  for (const name of Object.keys(FIXED)) {
    const v = ROOT_D.get(name).toLowerCase();
    assert.ok(parts.includes(v), `${name} ${v} 가 컴프 22d/22f/22h 에 없다`);
    assert.match(design, new RegExp('`' + name + '`'), `design.md 에 ${name} 등재가 없다`);
  }
});

test('FE4 ★소비 — 6 역할 토큰이 tokens.css 밖 css(base.css)에서 쓰인다(token-usage 가 tokens.css 안 소비를 못 센다)', () => {
  /* FX-L(K-038 ①): 타일 라벨 「모임 성향」 이 `--fixed-surface-label`(대비 3.21) 에서 `--action-help-fg-on-light` 로 옮겨 소비처가 0 이 됐다.
     토큰 정의는 design.md §2.19 등재라 지우지 않고(삭제는 디자인 경로) 소비 단언만 면제한다 — 면제는 이 한 이름뿐(개수 단언). */
  const UNCONSUMED = ['--fixed-surface-label'];
  assert.equal(UNCONSUMED.length, 1);
  for (const name of Object.keys(FIXED).filter((n) => !UNCONSUMED.includes(n))) assert.ok(new RegExp(`var\\(${name}\\)`).test(BASE), `${name} 소비 0`);
  for (const name of UNCONSUMED) assert.equal(new RegExp(`var\\(${name}\\)`).test(BASE), false, `${name} 이 다시 소비된다 — 면제를 풀어라`);
});

test('FE5 ★RB-6 · RB-8 ① 안내 글자 — 완료 상태 글자는 help-fg 계열(바탕이 테마 추종이면 --action-help-fg · 고정이면 -on-light) · 「지난 모임 ›」 · 14j 회차 캡션', () => {
  const colorOf = (sel) => (colorDecls(sel).filter(([p]) => p === 'color').pop() || [])[1];
  assert.equal(colorOf('.board-event__save:disabled'), 'var(--action-help-fg-on-light)', '14d 「남겨 뒀어요」 · 「더 남겨 둘 수 없어요」(흰 고정 면)');
  assert.equal(colorOf('.board-seal__done:disabled'), 'var(--action-help-fg)', '「오늘은 여기까지」 비활성(--color-surface 추종 면)');
  assert.equal(colorOf('.board-event-round__caption'), 'var(--action-help-fg)', '14j 회차 캡션(--color-surface 추종 면)');
  assert.equal(colorOf('.board-replay-entry'), 'var(--action-help-fg)', '「지난 모임 ›」(페이지 바탕)');
  // 대조군: 바탕이 테마를 따르는 면은 고정하지 않았다(대상 밖)
  const bgOf = (sel) => (colorDecls(sel).filter(([p]) => p === 'background').pop() || [])[1];
  assert.equal(bgOf('.board-replay'), 'var(--color-bg)');
  assert.equal(bgOf('.board-seal__done'), 'var(--color-surface)');
  assert.equal(bgOf('.board-event-round'), 'var(--color-surface)');
});

test('FE6 ★RB-3 단일 면 확인 — 범위 면의 바탕은 다크에서 안 바뀌는 토큰(팔레트 tint · state-accept · replay-save-bg · fixed-surface)뿐', () => {
  const faces = ['.board-event', '.board-replay__tile', '.board-replay__tile:last-child:not(:first-child)', '.board-seal__face', '.board-seal__thumb', '.board-event__save', '.board-event__continue', '.board-replay__save'];
  for (const sel of faces) {
    const bg = colorDecls(sel).filter(([p]) => p === 'background').pop();
    assert.ok(bg, `${sel} 바탕 선언이 없다`);
    for (const m of bg[1].matchAll(/var\((--[\w-]+)/g)) assert.equal(flips(m[1]), false, `${sel} 바탕 ${m[1]} 이 다크에서 뒤집힌다`);
  }
});

/* ── RB-9 ── */
installFakeDom();
const R = await import('./boardReplay.js');
const YESTERDAY = '2026-11-13';
const snapOf = (over = {}) => ({ roomId: 'r1', date: YESTERDAY, memberNicknames: ['A', 'B', 'C', 'D'], agg: { traitKey: 'wood', n: 3, total: 4 + 1, majority: true }, ...over });   // FX-G: 합법 판 · 저장 기록은 total · majority 를 든다
const titleOf = (snap) => byClass(R.createReplayList(t, [snap], { dateLabel: (d) => d }), 'board-replay-row__title')[0]._text;

test('RB9 ★행 제목 = 그 판에 14d 가 섰으면 22f Event 제목 · 아니면 집계 제목 · 둘 다 없으면 「{n}명 모임」 (저장된 기록만으로 · 새 키 0)', () => {
  assert.equal(titleOf(snapOf({ agg: { traitKey: 'wood', n: 3, total: 5, majority: true } })), t('board.event.title.wood'),'majority 참 · 합법 판 = 14d 섰다 → Event 제목');
  assert.equal(titleOf(snapOf({ agg: { traitKey: 'wood', n: 2, total: 4, majority: true } })), t('board.event.title.wood'));
  for (const traitKey of ['wood', 'fire', 'earth', 'metal', 'water']) assert.equal(titleOf(snapOf({ agg: { traitKey, n: 3, total: 5, majority: true } })), t(`board.event.title.${traitKey}`), `${traitKey} 판 = 그 원소 Event 제목(EV5 · 옛 = 나무만)`);
  assert.equal(titleOf(snapOf({ agg: undefined })), '4명 모임');
  assert.equal(titleOf(snapOf({ agg: { traitKey: 'wood', n: 99, total: 100, majority: true } })), '4명 모임', '범위 밖 집계는 14d 도 집계도 아니다');
  assert.equal(titleOf(snapOf({ agg: { traitKey: 'wood', n: 1, total: 5, majority: true } })), '4명 모임', 'n<2 = 14d 안 선다');
  // 같은 날 같은 구성의 두 판은 같은 제목(정본대로) — 날짜 · 인원 줄이 가른다
  const rows = byClass(R.createReplayList(t, [snapOf({ roomId: 'a' }), snapOf({ roomId: 'b' })], { dateLabel: (d) => d }), 'board-replay-row__title').map((x) => x._text);
  assert.equal(rows[0], rows[1]);
  const src = read('web/boardReplay.js');
  const listFn = src.slice(src.indexOf('export function createReplayList'), src.indexOf('export function createHistoryEntry'));
  assert.match(listFn, /t\(eventTitleKey\(h\.agg\.traitKey\)\)/, '목록 함수가 14d 제목 키를 안 읽는다');
  assert.match(listFn, /t\('history\.memberCountTitle', \{ count: n \}\)/);
});
