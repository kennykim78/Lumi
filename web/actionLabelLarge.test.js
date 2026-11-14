/**
 * DS-2a(0432 §3-2 · §4-3 · 행 6 「DS 반영」 1부) — ② 파스텔 행동 배경 위 흰 글자 = 「큰 글자」(19/700) + 두 버튼 행 규칙 + 앱 22d 치수.
 *
 * ★규칙(0431 §3-3 · 0432 §3-2): 파스텔 행동 배경(앰버 · 로즈 · 그린) 위 흰 글자는 font-size 19px · font-weight 700(WCAG 1.4.3 큰 글자 3:1).
 *   대상 4곳 = 22d 「이 멤버 저장」 · 22f 「계속하기」 · 2a 「방 만들기」 · 7e 「걸음 시작」. 대상 밖(15/600 유지) = 흰 면 버튼 「지금은 괜찮아요」 · 「이 결과 저장」.
 *   행 규칙 = 버튼 안 글자 줄바꿈 0 · 한 줄에 안 들어가면 행이 세로 두 줄(DOM 순서 그대로) — flex-wrap + 버튼 min-width:max-content(Codex 22d · 22f 판 방식).
 *
 * 관측 범위(적는다): base.css · tokens.css · v2-couple.css · home.js 를 **텍스트로 읽는 정적 시험**이다 — 렌더 · 줄바꿈 · 글자 폭은 안 본다
 *   (실렌더 8 프레임 · 360 · 390 은 `_workspace/0432/ds2a/` 하네스가 따로 잰다). 컴프 값(19 · 700 · 20 · 10)은 컴프 원문에서 정규식으로 **다시 뽑아** 대조하고
 *   (뽑은 수를 절대수로 단언 — 0 매치로 조용히 통과 금지), 캐스케이드는 셀렉터 목록에 그 클래스가 정확히 든 규칙을 순서대로 접어 구한다.
 * ★초록을 안전으로 읽지 마라 — 못 보는 것: JS 가 다른 클래스를 붙이는 경우 · 합성 배경 대비 · 다크.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const TOK = strip(read('public/assets/tokens.css'));
const BASE = strip(read('public/assets/base.css'));
const V2C = strip(read('public/assets/v2-couple.css'));
const HOME = read('web/screens/home.js');
const DESIGN = read('.Lumi_doc/design.md');
const COMP_PATH = '_comp-import/incoming/RC36-Z-codex-r3.dc.html';

/** 셀렉터 목록에 `sel` 이 정확히 든 규칙들의 선언을 순서대로 접는다(뒤가 이김). */
const cascade = (css, sel) => {
  const out = new Map();
  let rules = 0;
  for (const m of css.matchAll(/([^{}@][^{}]*)\{([^{}]*)\}/g)) {
    if (!m[1].split(',').map((s) => s.trim()).includes(sel)) continue;
    rules++;
    for (const d of m[2].matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;]+);?/g)) out.set(d[1], d[2].trim());
  }
  return { decl: out, rules };
};

/* ── 컴프 원문에서 값을 다시 뽑는다 ── */
const COMP = existsSync(join(ROOT, COMP_PATH)) ? read(COMP_PATH) : '';
const sectionOf = (id) => {
  const i = COMP.indexOf(`<div id="${id}"`);
  assert.ok(i > 0, `컴프에 ${id} 판이 없다`);
  const j = COMP.indexOf('<!-- ', i + 10);
  return COMP.slice(i, j > 0 ? j : i + 60000);
};

test('D0 컴프 반입본이 있다 · 22d 와 22f 판을 읽는다(0 매치 금지)', () => {
  assert.ok(COMP.length > 1000, `${COMP_PATH} 없음`);
  assert.ok(sectionOf('22d').includes('data-button-pair="22d"'));
  assert.ok(sectionOf('22f').includes('data-button-pair="22f"'));
});

const compSize = /--action-label-on-pastel-size:\s*(\d+)px/.exec(COMP);
const compWeight = /--action-label-on-pastel-weight:\s*(\d+)/.exec(COMP);

test('D1 토큰 --action-label-on-pastel-size/weight 가 tokens.css :root 에 있고 값 = 컴프(19 · 700)', () => {
  assert.ok(compSize && compWeight, '컴프에서 토큰 값을 못 뽑았다');
  const root = TOK.split(':root {')[1].split('@media')[0];
  const s = /--action-label-on-pastel-size:\s*(\d+)px/.exec(root);
  const w = /--action-label-on-pastel-weight:\s*(\d+)/.exec(root);
  assert.ok(s && w, 'tokens.css :root 에 두 토큰이 없다');
  assert.equal(s[1], compSize[1]);
  assert.equal(w[1], compWeight[1]);
  assert.equal(s[1], '19');
  assert.equal(w[1], '700');
  assert.ok(/--action-label-on-pastel-size/.test(DESIGN) && /--action-label-on-pastel-weight/.test(DESIGN), 'design.md 에 두 토큰 행이 없다');
});

const BIG_SIZE = 'var(--action-label-on-pastel-size)';
const BIG_WEIGHT = 'var(--action-label-on-pastel-weight)';

test('D2 22d 「이 멤버 저장」 · 22f 「계속하기」 = 큰 글자 토큰(최종 캐스케이드)', () => {
  for (const sel of ['.board-replay__save', '.board-event__continue']) {
    const { decl, rules } = cascade(BASE, sel);
    assert.ok(rules >= 1, `${sel} 규칙 0`);
    assert.equal(decl.get('font-size'), BIG_SIZE, `${sel} font-size`);
    assert.equal(decl.get('font-weight'), BIG_WEIGHT, `${sel} font-weight`);
  }
});

test('D3 대상 밖 흰 면 버튼 둘 = 15/600 유지(「지금은 괜찮아요」 · 「이 결과 저장」)', () => {
  for (const sel of ['.board-replay__later', '.board-event__save']) {
    const { decl, rules } = cascade(BASE, sel);
    assert.ok(rules >= 1, `${sel} 규칙 0`);
    assert.equal(decl.get('font-size'), 'var(--type-body-size)', `${sel} font-size`);
    assert.equal(decl.get('font-weight'), '600', `${sel} font-weight`);
  }
});

test('D4 행 규칙 — flex-wrap · 버튼 min-width:max-content · flex-basis (100% - 10px)/2 · nowrap 0 · order 0 · 역순 0 (두 행)', () => {
  const compBasis = /\.actions\[data-button-pair\]>\.btn\{flex:1 1 calc\(\(100% - (\d+)px\)\/2\);min-width:max-content\}/.exec(COMP);
  const compGap = /\.actions\{display:flex;gap:(\d+)px\}/.exec(COMP);
  assert.ok(compBasis && compGap, '컴프에서 행 규칙을 못 뽑았다');
  assert.equal(compBasis[1], compGap[1]);
  const gap = compGap[1]; // 10
  const rows = [['.board-replay__actions', ['.board-replay__later', '.board-replay__save']], ['.board-event__actions', ['.board-event__save', '.board-event__continue']]];
  for (const [row, btns] of rows) {
    const r = cascade(BASE, row).decl;
    assert.equal(r.get('display'), 'flex', `${row} display`);
    assert.equal(r.get('flex-wrap'), 'wrap', `${row} flex-wrap`);
    assert.equal(r.get('gap'), `${gap}px`, `${row} gap`);
    assert.ok(!/reverse/.test(r.get('flex-direction') || ''), `${row} 역순`);
    for (const b of btns) {
      const d = cascade(BASE, b).decl;
      assert.equal(d.get('flex'), `1 1 calc((100% - ${gap}px) / 2)`, `${b} flex`);
      // min-width:max-content 는 `.tap`(min-width 48 · 파일 뒤쪽 · 특이도 1 클래스)을 이겨야 한다 → 행 > 버튼(특이도 2 클래스) 규칙에 있어야 한다(실브라우저 첫 실측이 이 오류를 잡았다)
      const wide = cascade(BASE, `${row} > ${b}`).decl;
      assert.equal(wide.get('min-width'), 'max-content', `${row} > ${b} min-width`);
      assert.notEqual(d.get('min-width'), 'max-content', `${b} 낮은 특이도 min-width(.tap 에 진다)`);
      assert.ok(/\.tap\s*\{[^}]*min-width:\s*48px/.test(BASE), '.tap 의 min-width 가 바뀌었다 — 특이도 근거를 다시 본다');
      assert.ok(!/nowrap/.test(d.get('white-space') || '') && !/nowrap/.test(wide.get('white-space') || ''), `${b} nowrap`);
      assert.ok(!d.has('order'), `${b} order`);
    }
  }
});

test('D5 앱 22d 치수 = 컴프(카드 안쪽 좌우 20 · 버튼 간격 10) — 24 · 12 는 미일치 결함이었다', () => {
  const card = /<section class="stack" style="[^"]*?padding:(\d+)px (\d+)px;gap:(\d+)px"/.exec(sectionOf('22d'));
  assert.ok(card, '컴프 22d 카드 padding 을 못 뽑았다');
  const side = card[2];
  assert.equal(side, '20');
  const d = cascade(BASE, '.board-replay').decl;
  const pad = (d.get('padding') || '').split(/\s+/);
  assert.equal(pad[1] ?? pad[0], `${side}px`, `.board-replay 좌우 padding = ${d.get('padding')}`);
  assert.equal(cascade(BASE, '.board-replay__actions').decl.get('gap'), '10px');
});
