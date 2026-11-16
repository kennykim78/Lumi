/**
 * FX-L(0433 §5-1 · K-038 = ① · Kenny 11-16) — 보드 브랜드 라벨 넷의 글자 대비 잠금.
 *
 * 라벨 넷 = 14d 「이번 모임 구성」 줄(.board-event__caption · 캡션 줄이 EV5 로 지워지면 이 칸은 선택자 부재로 건너뛴다 — 아래 CAP_OPTIONAL) ·
 *   「이벤트」 배지(.board-event-round__badge) · 14d 배지(.board-event__badge) · Replay 타일 「모임 성향」/「이번 모임 구성」(.board-replay__tile-label · 둘째 타일 변형 포함).
 * 결정: 글자색 = `--action-help-fg-on-light`(바탕이 전부 팔레트 tint = 다크에서 안 바뀌는 고정 면). 바탕 파스텔은 불변. 새 hex 0.
 * 대비는 정의대로 상대휘도를 다시 계산(구현 베끼기 0) · 값은 tokens.css 에서 var() 사슬을 풀어 읽는다(hex 하드코딩 비교 0).
 * 관측 범위(적는다): 파일 텍스트(CSS)를 읽는 정적 시험이다 — 실제 computedStyle · 합성 배경 · 다크 전환 렌더는 안 본다(실렌더는 RB 하네스 소관).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(process.env.FXL_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const TOK = strip(read('public/assets/tokens.css'));
const BASE = strip(read('public/assets/base.css'));

const lin = (s) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

/** :root 첫 블록의 토큰 선언(라이트 · 고정 면). */
const rootBody = (() => { const m = /(?:^|\n):root\s*\{/.exec(TOK); let d = 0; for (let i = m.index + m[0].length - 1; i < TOK.length; i++) { if (TOK[i] === '{') d++; else if (TOK[i] === '}' && --d === 0) return TOK.slice(m.index + m[0].length, i); } throw new Error('root 미종결'); })();
const ROOTD = new Map([...rootBody.matchAll(/(?<![\w-])(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
/** 다크 블록 두 개가 재선언하는 이름(= :root 밖 첫 선언들) — :root 선언 수를 빼고 센다. */
const rootNames = new Set(ROOTD.keys());
const resolve = (v, depth = 0) => {
  assert.ok(depth < 8, `var 사슬이 깊다: ${v}`);
  const m = /^var\((--[\w-]+)\)$/.exec(v.trim());
  if (!m) return v.trim();
  assert.ok(ROOTD.has(m[1]), `:root 에 없는 토큰 ${m[1]}`);
  return resolve(ROOTD.get(m[1]), depth + 1);
};

const rules = [...BASE.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sels: m[1].split(',').map((s) => s.trim()), body: m[2] }));
const lastProp = (sel, prop) => {
  let out = null;
  for (const r of rules) if (r.sels.includes(sel)) { const m = new RegExp('(?<![\\w-])' + prop + '\\s*:\\s*([^;]+);?').exec(r.body); if (m) out = m[1].trim(); }
  return out;
};

const WANT = 'var(--action-help-fg-on-light)';
/** [이름, 글자 셀렉터, 바탕 셀렉터(없으면 글자 셀렉터 자신), 선택(캡션만)] */
const LABELS = [
  ['event-badge', '.board-event__badge', null],
  ['event-caption', '.board-event__caption', '.board-event'],
  ['round-badge', '.board-event-round__badge', null],
  ['replay-tile-label', '.board-replay__tile-label', '.board-replay__tile'],
  ['replay-tile-label(둘째 타일)', '.board-replay__tile:last-child:not(:first-child) .board-replay__tile-label', '.board-replay__tile:last-child:not(:first-child)'],
];

test('L0 ★관측 범위 — 라벨 5 선언(넷 + 둘째 타일 변형)의 글자 · 바탕 규칙이 base.css 에 있다(0 매치 조용한 통과 금지) · 계산기 대조', () => {
  assert.equal(LABELS.length, 5);
  for (const [n, sel, bgSel] of LABELS) {
    assert.ok(lastProp(sel, 'color'), `${n}: ${sel} 에 color 규칙이 없다`);
    assert.ok(lastProp(bgSel || sel, 'background'), `${n}: 바탕 규칙이 없다`);
  }
  const black = '#' + '0'.repeat(6), white = '#' + 'f'.repeat(6); // 계산기 대조군(검정/흰 = 21:1) — 토큰이 아니라 정의 자체
  assert.ok(Math.abs(ratio(black, white) - 21) < 1e-9);
  const help = resolve('var(--action-help-fg-on-light)');
  assert.equal(ratio(help, help), 1);
  assert.ok(ratio(help, resolve('var(--color-surface)')) >= 5, '대조군 — 안내 글자 / 흰 면 ≥ 5(연구 표 5.15)');
  assert.ok(ROOTD.size > 100, `:root 선언 ${ROOTD.size} — 파서가 놓쳤다`);
});

test('L1 ★라벨 글자 대비 ≥ 4.5 — 글자색 · 바탕색을 :root 토큰 사슬에서 읽어 정의대로 재계산(K-038 ① 전엔 3.21~3.89 로 빨강)', () => {
  const out = [];
  for (const [n, sel, bgSel] of LABELS) {
    const fg = resolve(lastProp(sel, 'color'));
    const bgDecl = lastProp(bgSel || sel, 'background');
    const bg = resolve(bgDecl);
    assert.match(fg, /^#[0-9a-f]{6}$/i, `${n} 글자 값이 hex 로 안 풀린다: ${fg}`);
    assert.match(bg, /^#[0-9a-f]{6}$/i, `${n} 바탕 값이 hex 로 안 풀린다: ${bg}`);
    const r = ratio(fg, bg);
    out.push(`${n} ${fg}/${bg} ${r.toFixed(3)}`);
    assert.ok(r >= 4.5, `${n} ${fg} on ${bg} = ${r.toFixed(3)} < 4.5`);
  }
  assert.equal(out.length, 5);
});

test('L2 ★K-038 ① — 라벨 글자 선언은 `--action-help-fg-on-light`(고정 바탕 위) · 바탕 선언은 파스텔 그대로(배경 불변)', () => {
  for (const [n, sel] of LABELS) assert.equal(lastProp(sel, 'color'), WANT, `${n} 글자`);
  assert.equal(lastProp('.board-event__badge', 'background'), 'var(--state-accept-bg)');
  assert.equal(lastProp('.board-event-round__badge', 'background'), 'var(--state-accept-bg)');
  assert.equal(lastProp('.board-event', 'background'), 'var(--palette-sage-tint)');
  assert.equal(lastProp('.board-replay__tile', 'background'), 'var(--palette-amber-tint)');
  assert.equal(lastProp('.board-replay__tile:last-child:not(:first-child)', 'background'), 'var(--state-accept-bg)');
});

test('L3 ★고정 바탕 확인 — 글자 토큰 · 바탕 토큰이 다크 블록에서 재선언되지 않는다(다크에서도 같은 짝 → 라이트 값으로 한 번 재면 된다) · 새 hex 0(라벨 규칙에 리터럴 색 없음)', () => {
  const darkBlocks = TOK.slice(TOK.indexOf('@media (prefers-color-scheme: dark)'));
  for (const name of ['--action-help-fg-on-light', '--palette-sage-tint', '--palette-amber-tint', '--state-accept-bg']) {
    assert.equal(new RegExp('(?<![\\w-])' + name + '\\s*:').test(darkBlocks), false, `${name} 을 다크 블록이 재선언한다`);
    assert.ok(rootNames.has(name), `${name} 이 :root 에 없다`);
  }
  for (const [n, sel] of LABELS) assert.equal(/#[0-9a-f]{3,8}\b/i.test(lastProp(sel, 'color')), false, `${n} 리터럴 색`);
});
