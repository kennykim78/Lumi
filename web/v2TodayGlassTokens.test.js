/**
 * ★`8c` 토큰 넷의 **배선** — 수정구 겉막·빛 두 줄 · 타로 카드 테두리(2026-09-28 · `0309 §9-4 (c)`).
 *
 * ★왜 — 앞 판은 이 네 자리에 **컴프 날값**을 그대로 썼다(표에 이름이 없었다 · `0305 §3` ① 목록).
 *   designer 가 `8c`(7i 이어 판)에 이름을 적었고 생성기가 `tokens-v2.css` 에 옮겼다(시험 T5).
 *   ⇒ 이 시험은 **쓰는 자리가 그 토큰을 읽는가**만 본다(값은 생성기 시험이 본다 — 두 번 안 잰다).
 *
 * ⚠️안 보는 것: 그 토큰이 **화면에서 보이는가**(수정구 막·빛은 행동 뒤 `display:none` · 캡처가 든다) ·
 *   다른 면 파일(`v2-couple/board/report.css` 에는 이 네 값이 **0** 이다 — 09-28 실측 grep).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const CSS_PATH = new URL('../public/assets/v2-today.css', import.meta.url);
const TOKENS_PATH = new URL('../public/assets/tokens-v2.css', import.meta.url);

/** 선택자 → 기대 토큰(속성 하나). ⛔목록을 두 곳에 안 적는다. */
export const WIRING = Object.freeze([
  { sel: '.v2-shape__film', prop: 'background', token: '--v2-object-glass-shell' },
  { sel: '.v2-shape__glare--a', prop: 'background', token: '--v2-object-glass-streak-a' },
  { sel: '.v2-shape__glare--b', prop: 'background', token: '--v2-object-glass-streak-b' },
  { sel: '.v2-step__face', prop: 'border', token: '--v2-tarot-card-line' },
]);

/** 주석을 지운다 — ⛔주석 속 글자를 규칙으로 읽지 않는다(스캐너 규율). */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/**
 * 한 선택자가 **단독으로** 여는 규칙들의 선언 몸통을 모은다(`,` 묶음·후손 선택자는 제외 — 그 자리는 이 넷이 아니다).
 * @returns {string[]}
 */
function bodiesOf(css, sel) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) if (m[1].trim() === sel) out.push(m[2]);
  return out;
}

/** 배선 판정 — 자리마다 {토큰 참조 수, 날값 선언 수}. */
export function audit(cssText) {
  const css = stripComments(cssText);
  return WIRING.map((w) => {
    const decls = bodiesOf(css, w.sel).flatMap((b) => b.split(';'))
      .map((d) => d.trim()).filter((d) => d.startsWith(w.prop + ':'));
    const viaToken = decls.filter((d) => d.includes('var(' + w.token + ')')).length;
    const raw = decls.filter((d) => /rgba?\(|#[0-9a-fA-F]{3,8}\b|gradient\(/.test(d)).length;
    return { ...w, decls: decls.length, viaToken, raw };
  });
}

test('G1 ★★네 자리가 `8c` 토큰을 읽고 날값이 0 이다', (t) => {
  const rows = audit(readFileSync(CSS_PATH, 'utf8'));
  for (const r of rows) {
    t.diagnostic(r.sel + ' ' + r.prop + ' — 선언 ' + r.decls + ' · 토큰 ' + r.viaToken + ' · 날값 ' + r.raw);
    assert.equal(r.viaToken, 1, r.sel + ' 가 ' + r.token + ' 를 한 번 읽어야 한다');
    assert.equal(r.raw, 0, r.sel + ' 에 날값이 남았다');
  }
  assert.equal(rows.length, 4);
});

test('G2 ★그 토큰이 `tokens-v2.css` 에 **선언돼 있다**(읽는 쪽만 있고 이름이 없는 배선 금지)', () => {
  const tokens = readFileSync(TOKENS_PATH, 'utf8');
  for (const w of WIRING) {
    const n = tokens.split('\n').filter((l) => l.trim().startsWith(w.token + ':')).length;
    assert.equal(n, 1, w.token + ' 선언 ' + n + ' 줄');
  }
});

test('G3 ★뮤테이션 — 앞 판의 날값을 되돌린 사본에서 **운다**(공허한 초록 금지)', () => {
  const now = readFileSync(CSS_PATH, 'utf8');
  /* ★2026-11-23(RC38-UX 25c) — 같은 선언이 `.v2-step__deck--stack .v2-step__slot` 에도 생겨 첫 일치가 그쪽으로 갔다 → **face 규칙 줄을 통째로** 집는다. */
  const back = now.replace('.v2-step__face { border: var(--v2-tarot-card-line); }', '.v2-step__face { border: 1.5px solid rgba(124, 116, 168, 1); }');
  assert.notEqual(back, now, '고착 — 뮤테이션이 입력을 안 바꿨다');
  const face = audit(back).find((r) => r.sel === '.v2-step__face');
  assert.equal(face.viaToken, 0);
  assert.equal(face.raw, 1);
});
