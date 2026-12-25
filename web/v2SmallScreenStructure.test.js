/**
 * T-SS — 작은 화면 묶음·접힘 **소스 구조 잠금**(판정 `0395 §2-4 · §2-2 · §2-6` · 행 T). 브라우저 0 · DOM 0 · node 만.
 *
 * 죽이는 뮤턴트(이름 → 시험):
 *   MU-QA1  `.onboarding-profile:has(.onb-dock)` 의 padding-bottom 140 제거/축소 → SA1 빨강
 *           (묶음은 position:fixed 라 흐름 자리가 0 — 여백이 없으면 마지막 줄 「개인정보처리방침」이 묶음에 가린다)
 *   MU-QA2  `.onb-dock` 바탕이 투명/없음/다른 값 → SB1 빨강 (뒤 내용이 묶음 사이로 비친다)
 *   MU-SS7  접힘 그릇 간격(couple 그릇 사이 16 · 온보딩 22) · 행 hairline · 행 틀(settings-row) 이탈 → SC1~SC4 빨강
 *   MU-RE1  RoomEntry 아래 요소 수 `=== 3` 을 `>=` 로 완화 → SD1 빨강 (그 시험 파일의 단언을 소스에서 잠근다)
 *   (194) 판 왔다 → 값 보임(RC31-U 20c · 20d · 판정 0396 §2-3 · SS-r2) — 앞 판의 KNOWN-DEFECT 잠금(SE1·SE2 「외부가 접힘을 안 건드린다」)을 뒤집었다.
 *           ⚠️앞 잠금은 이 구현에 **안 울었다**(값은 호출부가 value 함수로 넘기고 접힘이 스스로 다시 칠한다 → optRow · FOLD_* 가져오기 0 ·
 *           .open 호출 0 그대로) — 관측 대상(접점)이 결함(값이 안 보임)보다 좁았다. 그래서 「값이 행에 보인다」를 DOM 으로 직접 잰다.
 *   MU-SS7(0396)  접힌 행 값 표시를 지움(값 칸 안 붙임) → SE1 · SE2 · SE3 빨강
 *   MU-SS8(0396)  시 모름 값에 onboarding.hourUnknownValue(「몰라요」 = 칸 단추 대답) → 상대 칸 SE2 · 온보딩 SE2 · SE4 빨강
 *   MU-SS9(0396)  손 안 댄 빈 시 칸에 「모름」 → 상대 칸 SE1 · SE2 · 온보딩 SE2 빨강
 *   (실측 2026-11-02 · 사본 C:/tmp/lumi-ssr2-mut · 다섯 뮤턴트 각각 fail 수 = 이름 수 · 기준선 13/13 · 되돌린 뒤 13/13)
 *   ⚠️머리의 MU-SS7(그릇 간격)과 0396 의 MU-SS7(값 지움)은 **이름이 겹친다**(판정서가 같은 번호를 다시 썼다) — 「(0396)」 꼬리로 가른다.
 *
 * ⚠️★이 자가 **안 보는 것**(먼저 적는다 — 초록을 「화면이 맞다」로 읽지 마라):
 *   · 렌더된 높이/위치 전부 — 「360×640 최악 판 맨 아래 줄 아래 끝 ≤ 묶음 위」「행 실높이 52」는 **브라우저 층**이다
 *     → 실행 보류(브라우저): 기존 `web/v2SmallScreenFold.test.js` F5 + SS-r1/EN-B 가 쓴다. 여기는 그 전제(CSS·소스 구조)만 잠근다.
 *   · 판 값과 코드 값의 **이름 붙은 차이**(SC1 이 찍는다): 행 min-height 코드 48 ↔ 판 52 · 행 위아래 padding 코드 14 ↔ 판 15 —
 *     렌더 행 높이가 52 가 되는지는 브라우저로만 안다(글자 줄 높이가 보탠다). 여기는 **현재 CSS 값**을 잠그고 차이를 출력에 찍는다.
 *   · 다크 모드 · 인앱 웹뷰 · 키보드(SS-r1).
 *   · SE(값 보임)는 **가짜 DOM**(이 파일 안 · 브라우저 0)에서 접힘 + 상대 시 칸(hourCell) + 이름 다시 채움(wireNameRefill)을 돌린다 —
 *     온보딩 화면 전체(innerHTML 마크업)는 안 돌리고 온보딩 값 함수(onbFoldValue)만 잰다. 긴 이름(20자)이 360 폭에서 줄을 넘기는지(행 높이)는 못 본다.
 *   · 이름 붙은 차이 D-20d(판정 0396 §2-2): 360×640 음력 + 윤달 몰라요 온보딩에서 「태어난 시」 행은 첫 화면에서 하단 묶음 뒤 ·
 *     스크롤하면 보인다(판 그대로 · 고치지 않는다). 여기는 그 배치를 재지 않는다(브라우저 층 · qa-SS′).
 * 환경: 기본 루트 = 저장소. 뮤턴트 대조는 `LUMI_T_ROOT` 로 사본 루트를 지정한다(`C:\tmp\lumi-` 접두 사본).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, relative } from 'node:path';
import { stripComments } from '../tools/strip-strings.mjs';

const ROOT = process.env.LUMI_T_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const note = (s) => process.stdout.write(`${s}\n`);   // TAP 주석 줄(진단 수치)
const rd = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const cssNoComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

/** 모든 `선택자 { 선언 }` 블록(@media 안 포함) → [{sel, decl:{prop:value}}]. */
function cssRules(raw) {
  const css = cssNoComments(raw);
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const decl = {};
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':');
      if (i > 0) decl[d.slice(0, i).trim()] = d.slice(i + 1).trim();
    }
    for (const sel of m[1].split(',')) out.push({ sel: sel.trim().replace(/\s+/g, ' '), decl });
  }
  return out;
}
// Kenny 12/25 item 4: the one block under 240px wide (200% zoom), where the dock scrolls with the page. Checked in SA3.
const NARROW_HEAD = '@media (max-width: 240px) {';
const narrowBlocks = (raw) => cssNoComments(raw).split(NARROW_HEAD).slice(1).map((part) => {
  const end = part.search(/\}\s*\}/);
  assert.ok(end >= 0, 'narrow block end');
  return part.slice(0, end + 1);
});
const normalWidth = (raw) => narrowBlocks(raw).reduce((css, block) => css.replace(block, ''), cssNoComments(raw));
const rulesFor = (raw, sel) => cssRules(raw).filter((r) => r.sel === sel);
const px = (v) => { const m = /^(-?\d+(?:\.\d+)?)px$/.exec(String(v || '')); return m ? Number(m[1]) : null; };

function walkJs(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) { if (n !== 'node_modules') out.push(...walkJs(p)); } else if (n.endsWith('.js')) out.push(p);
  }
  return out;
}
const NON_TEST_WEB = () => walkJs(join(ROOT, 'web')).filter((f) => !/\.test\.js$/.test(f) && !/OptionalFold\.js$/.test(f));

const BASE = rd('public/assets/base.css');
const TOKENS = rd('public/assets/tokens.css');
const TOKENS_V2 = rd('public/assets/tokens-v2.css');
const COUPLE = rd('public/assets/v2-couple.css');
const FOLD_SRC = stripComments(rd('web/ui/OptionalFold.js'), 'OptionalFold.js');

/* ──────────────── SA — ① 마지막 내용 줄은 묶음 위(여백 140) ──────────────── */
test('SA1 ★MU-QA1 — 온보딩 호스트가 묶음 높이만큼 아래 여백을 비운다(140 · 판 20b .scr)', () => {
  const host = rulesFor(normalWidth(BASE), '.onboarding-profile:has(.onb-dock)');
  assert.equal(host.length, 1, `호스트 규칙 개수 ${host.length} (정확히 1)`);
  /* RC39 17c-r2: 여백 = 140 + 안전 영역. 정확히 이 꼴만 허용한다(바탕 140 이 줄면 빨강). */
  const raw = host[0].decl['padding-bottom'];
  const m = /^calc\((\d+px) \+ env\(safe-area-inset-bottom\)\)$/.exec(String(raw || ''));
  assert.ok(m, `padding-bottom 이 calc(Npx + 안전 영역) 꼴이어야 한다: ${raw}`);
  const pb = px(m[1]);
  assert.equal(pb, 140, `여백 = 판 20b .scr 140 (MU-QA1: 제거/축소하면 빨강): ${pb}`);
  /* 하한 근거(구현을 베끼지 않는다): 묶음 안 여백 위 12 + 아래 20 + 사이 14 + 버튼 안 여백 17×2 = 80 — 이보다 작은 여백이면 어떤 글자 높이에서도 가린다. */
  assert.ok(pb >= 12 + 20 + 14 + 34, `여백 ${pb} < 묶음 고정 높이 하한 80`);
  note(`# SA1 호스트 규칙 ${host.length}/1 · padding-bottom ${pb}px`);
});

test('SA2 ★묶음은 position:fixed(흐름 자리 0) ∧ 호스트 여백을 덮는 다른 규칙 0 ∧ 개인정보처리방침은 묶음 밖·같은 호스트 안 마지막 자식', () => {
  const dock = rulesFor(normalWidth(BASE), '.onb-dock').filter((r) => r.decl.position);
  assert.equal(dock.length, 1, `.onb-dock position 선언 규칙 ${dock.length}/1`);
  assert.equal(dock[0].decl.position, 'fixed');
  assert.equal(dock[0].decl.bottom, '0');
  const hostLike = cssRules(normalWidth(BASE)).concat(cssRules(COUPLE)).filter((r) => /\.onboarding-profile\b/.test(r.sel) && (r.decl['padding-bottom'] || r.decl.padding));
  // Kenny 12/23 (frozen page): only the later form carries the link inside the dock, with its own taller padding.
  assert.deepEqual(hostLike.map((r) => r.sel), ['.onboarding-profile:has(.onb-dock)', '.onboarding-profile:has(.onb-dock > a)']);
  assert.equal(px(/^calc\((\d+px) /.exec(hostLike[1].decl['padding-bottom'])[1]), 180);
  const app = stripComments(rd('web/app.js'), 'app.js');
  const i = app.indexOf("el('section', 'onboarding-profile");
  assert.ok(i > 0, '호스트 section.onboarding-profile 생성 줄');
  const seg = app.slice(i, i + 4000);
  const iMod = seg.indexOf('wrap.appendChild(moduleEl)');
  const iPriv = seg.indexOf('wrap.appendChild(privacy)');
  assert.ok(iMod > 0 && iPriv > iMod, '묶음을 품은 모듈 뒤에 개인정보처리방침 링크가 호스트 자식으로 붙는다');
  assert.match(seg, /privacy\.href = '#\/legal\/privacy'/);
  const after = seg.slice(iPriv + 'wrap.appendChild(privacy)'.length);
  assert.ok(!/wrap\.appendChild\(/.test(after.slice(0, after.indexOf('return') > 0 ? after.indexOf('return') : 400)), '링크 뒤에 호스트 자식이 더 붙지 않는다(마지막 자식)');
  const onb = stripComments(rd('web/screens/onboarding.js'), 'onboarding.js');
  const dockOpen = onb.indexOf('class="onb-dock"');
  assert.ok(dockOpen > 0, '묶음 마크업');
  assert.ok(!onb.slice(dockOpen).includes('legal/privacy'), '개인정보처리방침 링크는 묶음 안에 없다');
  assert.ok(app.includes('if (edit) moduleEl.querySelector(\'[data-role="dock"]\').appendChild(privacy);'), 'only the later form moves the link into the dock');
  note(`# SA2 position:fixed 1/1 · 호스트 여백 선언 ${hostLike.length}/2 · 링크 순서 모듈 ${iMod} < 링크 ${iPriv}`);
});

test('SA3 only under 240px wide the dock scrolls with the page and its reserved space goes', () => {
  const blocks = narrowBlocks(BASE).filter((block) => block.includes('.onb-dock'));
  assert.equal(blocks.length, 1);
  assert.deepEqual(rulesFor(blocks[0], '.onb-dock').map((r) => r.decl), [{ position: 'static' }]);
  for (const sel of ['.onboarding-profile:has(.onb-dock)', '.onboarding-profile:has(.onb-dock > a)']) {
    assert.deepEqual(rulesFor(blocks[0], sel).map((r) => r.decl), [{ 'padding-bottom': 'env(safe-area-inset-bottom)' }]);
  }
  assert.deepEqual(rulesFor(blocks[0], 'html:has(.onboarding-profile .onb-dock)').map((r) => r.decl), [{ 'scroll-padding-bottom': '0' }]);
});

/* ──────────────── SB — ② 묶음 바탕 = --color-bg ──────────────── */
test('SB1 ★MU-QA2 — .onb-dock 바탕 = var(--color-bg) · 다른 규칙이 투명/없음으로 덮지 않는다', () => {
  const rules = rulesFor(BASE, '.onb-dock');
  const withBg = rules.filter((r) => r.decl['background-color'] || r.decl.background);
  assert.equal(withBg.length, 1, `.onb-dock 바탕 선언 규칙 ${withBg.length}/1 (@media 포함 전수 ${rules.length})`);
  const v = withBg[0].decl['background-color'] || withBg[0].decl.background;
  assert.equal(v, 'var(--color-bg)', `바탕: ${v}`);
  note(`# SB1 .onb-dock 규칙 ${rules.length}개 중 바탕 선언 ${withBg.length}/1 = ${v}`);
});

test('SB2 ★--color-bg 정의 전수(라이트 1 · 다크 2)가 불투명 6자리 hex — 투명 0', () => {
  const defs = [...cssNoComments(TOKENS).matchAll(/--color-bg:\s*([^;]+);/g)].map((m) => m[1].trim());
  assert.equal(defs.length, 3, `--color-bg 정의 ${defs.length}/3`);
  for (const d of defs) assert.match(d, /^#[0-9A-Fa-f]{6}$/, `불투명 hex 아님: ${d}`);
  const v2 = [...cssNoComments(TOKENS_V2).matchAll(/--color-bg:\s*([^;]+);/g)].length;
  assert.equal(v2, 0, 'tokens-v2.css 가 --color-bg 를 다시 정의');
  note(`# SB2 --color-bg 정의 ${defs.length}/3 = ${defs.join(' ')} · v2 재정의 ${v2}`);
});

/* ──────────────── SC — ③ 기본 접힘 상태의 간격 값 ──────────────── */
test('SC1 접힌 행 틀 = 4e 설정 행(settings-row) · 이어진 접힌 행은 settings-card 한 장', () => {
  assert.match(FOLD_SRC, /row\.className = 'settings-row settings-row--tap tap'/);
  assert.match(FOLD_SRC, /card\.className = 'settings-card'/);
  assert.equal((FOLD_SRC.match(/card = document\.createElement\('div'\)/g) || []).length, 1, '카드 생성 지점 1');
  const row = rulesFor(BASE, '.settings-row');
  assert.equal(row.length, 1);
  assert.equal(px(row[0].decl['min-height']), 48, `행 min-height(현재 코드): ${row[0].decl['min-height']}`);
  assert.equal(row[0].decl.padding, '14px 18px', `행 안 여백(현재 코드): ${row[0].decl.padding}`);
  note('# SC1 이름 붙은 차이(판 20a .rw ↔ 코드): min-height 52↔48 · 안 여백 위아래 15↔14 (좌우 18=18) — 렌더 행 높이 52 확인 = 실행 보류(브라우저)');
});

test('SC2 행 사이 hairline 1px(첫 행 0) · 카드 테두리 1px', () => {
  const sep = rulesFor(BASE, '.settings-card > .settings-row + .settings-row');
  assert.equal(sep.length, 1);
  assert.equal(sep[0].decl['border-top'], '1px solid var(--color-border)');
  const card = rulesFor(BASE, '.settings-card');
  assert.equal(card.length, 1);
  assert.equal(card[0].decl.border, '1px solid var(--color-border)');
});

test('SC3 그릇 사이 간격 — couple: .opt-fold gap = 폼 사이 토큰(16) · 온보딩: 인라인 22(판 20b .scr · 등재 (198))', () => {
  const fold = rulesFor(COUPLE, '.v2-steps--couple .opt-fold');
  assert.equal(fold.length, 1);
  assert.equal(fold[0].decl.gap, 'var(--v2-space-screen-gap)');
  const tok = /--v2-space-screen-gap:\s*(\d+)px/.exec(cssNoComments(TOKENS_V2));
  assert.ok(tok && Number(tok[1]) === 16, `--v2-space-screen-gap = ${tok && tok[1]}`);
  const form = rulesFor(COUPLE, '.v2-steps--couple .v2-skeleton__target');
  assert.equal(form.length, 1);
  assert.equal(form[0].decl.gap, 'var(--v2-space-screen-gap)', '폼 사이 = 같은 토큰(그릇 사이 = 폼 묶음 사이)');
  const onb = rd('web/screens/onboarding.js');
  const inl = onb.match(/fold\.el\.style\.cssText = 'display:flex;flex-direction:column;gap:(\d+)px;'/);
  assert.ok(inl && inl[1] === '22', `온보딩 그릇 인라인 gap ${inl && inl[1]}`);
  /* RC39 17c-r2: 내용 여백은 인라인에서 .onb-content 로 옮겼다(360 변형이 필요) — 사이 22 는 인라인 그대로. */
  assert.match(onb, /class="onb-content" style="display:flex;flex-direction:column;gap:22px;"/, '온보딩 내용 사이 22(판 20b .scr)');
  assert.deepEqual(rulesFor(BASE, '.onb-content').map((r) => r.decl.padding), ['28px 24px 24px', '22px 20px 24px'], '판 17c-r2 .ob 여백(기본 · 360)');
  note('# SC3 couple 그릇 사이 16(=폼 사이) · 온보딩 22 · 인라인 gap:22px 두 곳 = 등재 (198)');
});

test('SC4 접힘 기본 = 모두 접힘(hidden) · 펼침 지점 1 · 호출부 정확히 둘', () => {
  assert.match(FOLD_SRC, /s\.field\.hidden = true/);
  assert.match(FOLD_SRC, /row\.setAttribute\('aria-expanded', 'false'\)/);
  assert.equal((FOLD_SRC.match(/\.hidden = false/g) || []).length, 1, '펼침 지점 1(arrange 안)');
  const callers = NON_TEST_WEB().filter((f) => /\bfoldOptional\(/.test(stripComments(readFileSync(f, 'utf8'), f)));
  assert.deepEqual(callers.map((f) => relative(ROOT, f).replace(/\\/g, '/')).sort(), ['web/screens/onboarding.js', 'web/screens/v2-couple-steps.js']);
});

/* ──────────────── SD — ⑤ RoomEntry 아래 요소 수는 정확한 수 ──────────────── */
test('SD1 ★MU-RE1 — v2CoupleRoomEntry 의 「아래 요소 수」 단언은 `=== 0` 정확한 수(0451③ F4 — 손잡이가 「다음」 아래) + 이유 주석(`>=` 완화 0)', () => {
  const src = rd('web/v2CoupleRoomEntry.test.js');
  const code = stripComments(src, 'RoomEntry.test');
  assert.ok(!/s\.below\.length\s*>=/.test(code), '`>=` 완화가 남아 있다');
  const eq = code.match(/s\.below\.length\s*===\s*\d+/g) || [];
  assert.equal(eq.length, 1, `정확한 수 단언 ${eq.length}/1`);
  assert.match(eq[0], /===\s*0$/);
  assert.match(src, /옛 3 = 접힘 그릇 · 저장 안내 · 「다음」/, '0 의 이유 주석(옛 3 의 유래)');
});

/* ──────────────── SE — ④ (194) 판 왔다 → 값 보임(RC31-U 20c · 20d · 판정 0396 §2-3) ──────────────── */
/* 가짜 DOM — 접힘(OptionalFold) · 상대 시 칸(hourCell) · 이름 다시 채움(wireNameRefill)이 쓰는 만큼만. 사건은 부모로 거품 오른다(대상 먼저 · 조상 차례). */
class FakeEl {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.childNodes = [];
    this.parentNode = null;
    this.attrs = new Map();
    this.listeners = new Map();
    this.className = '';
    this.hidden = false;
    this.value = '';
    this.style = { cssText: '' };
    this._text = null;
  }
  get children() { return this.childNodes.filter((n) => n instanceof FakeEl); }
  get nextElementSibling() {
    if (!this.parentNode) return null;
    const sib = this.parentNode.children;
    return sib[sib.indexOf(this) + 1] || null;
  }
  get textContent() { return this._text != null ? this._text : this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(v) { for (const c of this.childNodes) c.parentNode = null; this.childNodes = []; this._text = String(v); }
  _detach(n) { if (n.parentNode) { const a = n.parentNode.childNodes; a.splice(a.indexOf(n), 1); n.parentNode = null; } }
  appendChild(n) { this._detach(n); this._text = null; this.childNodes.push(n); n.parentNode = this; return n; }
  append(...ns) { for (const n of ns) this.appendChild(n); }
  insertBefore(n, ref) {
    if (!ref) return this.appendChild(n);
    this._detach(n);
    this._text = null;
    const i = this.childNodes.indexOf(ref);
    if (i < 0) throw new Error('insertBefore: ref not a child');
    this.childNodes.splice(i, 0, n);
    n.parentNode = this;
    return n;
  }
  replaceChildren(...ns) { for (const c of this.childNodes) c.parentNode = null; this.childNodes = []; this._text = null; this.append(...ns); }
  remove() { this._detach(this); }
  after(n) { const p = this.parentNode; const nx = p.childNodes[p.childNodes.indexOf(this) + 1]; if (nx) p.insertBefore(n, nx); else p.appendChild(n); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(fn); }
  dispatchEvent(ev) { let n = this; while (n) { for (const fn of n.listeners.get(ev.type) || []) fn(ev); n = n.parentNode; } return true; }
  click() { this.dispatchEvent({ type: 'click', target: this }); }
  focus() {}
  /** 쓰는 꼴만: 'input, select' · 'button, textarea' · '.클래스' · '[이름="값"]'. */
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const alts = sel.split(',').map((x) => x.trim());
    const hit = (e) => alts.some((a) => {
      if (a.startsWith('.')) return e.className.split(' ').includes(a.slice(1));
      if (a.startsWith('[')) { const m = /^\[([^=]+)="([^"]*)"\]$/.exec(a); return !!m && e.getAttribute(m[1]) === m[2]; }
      return e.tagName === a.toUpperCase();
    });
    const out = [];
    const walk = (e) => { for (const c of e.children) { if (hit(c)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
}
class FakeText { constructor(s) { this.data = String(s); this.parentNode = null; } get textContent() { return this.data; } }

let FAKE_READY = null;
const KO = JSON.parse(rd('i18n/ko.json'));
/** 가짜 DOM + ko 사전(fetch 를 디스크 읽기로) — 한 번. 모듈은 ROOT 기준으로 가져온다(LUMI_T_ROOT 사본 = 뮤턴트). */
async function fake() {
  if (!FAKE_READY) {
    FAKE_READY = (async () => {
      globalThis.document = { createElement: (tag) => new FakeEl(tag), createTextNode: (s) => new FakeText(s), activeElement: null };
      globalThis.Event = class { constructor(type, o) { this.type = type; this.bubbles = !!(o && o.bubbles); } };
      const prevFetch = globalThis.fetch;
      globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) });
      const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
      const i18n = await imp('web/i18nClient.js');
      await i18n.initI18n('ko');
      globalThis.fetch = prevFetch;
      const fold = await imp('web/ui/OptionalFold.js');
      const couple = await imp('web/screens/v2-couple-steps.js');
      const bits = await imp('web/screens/v2-skeleton-bits.js');
      const names = await imp('web/callName.js');
      const onb = await imp('web/screens/onboarding.js');
      return { t: i18n.t, fold, couple, bits, names, onb };
    })();
  }
  return FAKE_READY;
}
/** 접힌 행 하나의 값 칸(없으면 null) · 행의 자식 차례(라벨 · 값 · ›). */
const rowOf = (f, key) => f.el.querySelector(`[data-row="${key}"]`);
const valueOf = (row) => row.children.find((c) => c.className.split(' ').includes('settings-row__value')) || null;
const order = (row) => row.children.map((c) => c.className.split(' ')[0]);
const HOUR_FMT = (h) => KO.v2steps.hourValue.replace('{h}', String(h));

/** 상대 칸 꼴(판 20c) 하나를 가짜 DOM 에 세운다 — 생일 칸 · 이름 묶음 · 시 칸(hourCell) · 접힘. 다시 채움 손 = 실제 코드 둘(wireNameRefill · hour.refill). */
async function coupleLike() {
  const m = await fake();
  const form = new FakeEl('div');
  const birth = new FakeEl('input');
  form.appendChild(birth);
  const nameGroup = new FakeEl('div');
  const name = new FakeEl('input');
  nameGroup.appendChild(name);
  form.appendChild(nameGroup);
  const hour = m.couple.hourCell('se');
  form.appendChild(hour.el);
  const refreshName = m.bits.wireNameRefill(birth, name);
  const savedHour = new Map();
  birth.addEventListener('input', () => { hour.refill(savedHour.get(birth.value) ?? null); });   // 실제 refillHour 와 같은 차례(칸 사건 → 다시 채움)
  const f = m.fold.foldOptional([
    { key: 'name', label: m.t('onboarding.nameRow'), optional: m.t('common.optional'), field: nameGroup, value: () => m.fold.textFieldValue(name) },
    { key: 'hour', label: m.t('onboarding.hourRow'), optional: m.t('common.optional'), field: hour.el, value: hour.foldValue },
  ]);
  const typeBirth = (v) => { birth.value = v; birth.dispatchEvent(new Event('input', { bubbles: true })); };
  return { m, form, birth, name, hour, f, savedHour, typeBirth, refreshName };
}

test('SE1 ★(194) 판 왔다 → 값 보임 — 다시 채움(저장된 이름 SY · 시 9)이 접힌 행 › 앞에 흐린 값으로 선다 · 행은 접힌 채 · 판 20c 차례(라벨 · 값 · ›)', async () => {
  const c = await coupleLike();
  const store = new Map();
  globalThis.localStorage = { get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null, getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  c.m.names._resetMemory();
  try {
    c.m.names.saveCallName('1997-07-15', 'SY');
    c.savedHour.set('19970715', 9);
    /* 대조군 — 생일 전: 값 칸 0(빈 상태 = 앞 판 바이트 꼴 · 라벨 · › 둘). */
    for (const k of ['name', 'hour']) {
      assert.equal(valueOf(rowOf(c.f, k)), null, `${k}: 손 안 댄 칸에 값 칸이 섰다`);
      assert.deepEqual(order(rowOf(c.f, k)), ['settings-row__label', 'settings-row__chevron']);
    }
    c.typeBirth('19970715');
    assert.equal(c.name.value, 'SY', '대조군 — 실제 다시 채움이 이름 칸을 채웠다(안 채우면 이 시험은 아무것도 안 잰다)');
    assert.equal(c.hour.value(), 9, '대조군 — 시 칸이 9');
    const nv = valueOf(rowOf(c.f, 'name'));
    const hv = valueOf(rowOf(c.f, 'hour'));
    assert.ok(nv, 'MU-SS7(0396) — 이름 행에 값이 안 보인다');
    assert.ok(hv, 'MU-SS7(0396) — 시 행에 값이 안 보인다');
    assert.equal(nv.textContent, 'SY', '이름 값 = 사용자 값 그대로');
    assert.equal(hv.textContent, HOUR_FMT(9), `시 값 = 펼친 칸의 기존 표기 v2steps.hourValue(「${HOUR_FMT(9)}」)`);
    assert.equal(hv.className, 'settings-row__value', '값 = 흐린 글씨(muted) · unset 아님');
    for (const k of ['name', 'hour']) {
      assert.deepEqual(order(rowOf(c.f, k)), ['settings-row__label', 'settings-row__value', 'settings-row__chevron'], `${k}: 판 20c 차례 = 라벨 · 값 · ›`);
      assert.equal(rowOf(c.f, k).getAttribute('aria-expanded'), 'false', `${k}: 값이 들어와도 행은 접힌 채(ⓐ)`);
    }
    assert.equal(c.name.parentNode.hidden, true, '이름 칸은 접힌 채 hidden');
    /* 갱신 — 다른 생일(저장 값 없음) → 다시 채운 값이 걷히면 행 값도 걷힌다. */
    c.typeBirth('19880203');
    assert.equal(valueOf(rowOf(c.f, 'name')), null, '다시 채운 이름이 걷혔는데 행 값이 남았다');
    assert.equal(valueOf(rowOf(c.f, 'hour')), null, '다시 채운 시가 걷혔는데 행 값이 남았다');
    c.typeBirth('19970715');
    assert.equal(valueOf(rowOf(c.f, 'name')).textContent, 'SY', '같은 생일 다시 → 값 다시 섬');
    /* 행을 누르면 지금처럼 그 자리에 펼침(값은 칸 안) · 편 행의 값 칸은 행과 함께 빠진다. */
    rowOf(c.f, 'name').click();
    assert.equal(c.f.isOpen('name'), true);
    assert.equal(c.name.parentNode.hidden, false);
    assert.equal(rowOf(c.f, 'name'), null, '편 행은 카드에서 빠진다');
    assert.equal(valueOf(rowOf(c.f, 'hour')).textContent, HOUR_FMT(9), '다른 행은 접힌 채 값 그대로');
    note(`# SE1 다시 채움 → 행 값 이름 「SY」 · 시 「${HOUR_FMT(9)}」 · 걷힘/다시 섬 · 펼침 그대로`);
  } finally {
    delete globalThis.localStorage;
    c.m.names._resetMemory();
  }
});

test('SE2 ★시 모름 = saju.hourUnknown(흐린 unset) · 손 안 댄 빈 칸 = 값 0 — 상대 칸(hourCell) · 온보딩(onbFoldValue) 둘 다', async () => {
  const c = await coupleLike();
  const unknownText = c.m.t('saju.hourUnknown');
  assert.equal(unknownText, KO.saju.hourUnknown);
  /* ★2026-11-23(RC38-UX 글자 표) — saju.hourUnknown 「모름」 → 「몰라요」 로 칸 단추 대답(onboarding.hourUnknownValue)과 **같은 글자**가 됐다.
   *   옛 대조군(「두 글자가 달라야 키 오용을 가른다」)은 ko 에서 더는 못 선다 → 같다는 사실을 단언으로 바꾸고, 아래 MU-SS8 의
   *   글자 비교는 ko 에서 **키 오용을 못 가른다**(실측: 상대 칸 값 함수 키를 바꿔 써도 SE2 는 초록) → 키 구분 대조군은 SE2b(정적 · 소스 키 이름)로 옮겼다. */
  assert.equal(unknownText, KO.onboarding.hourUnknownValue, '대조군 — RC38-UX 뒤 두 「몰라요」 는 같은 글자다(달라지면 이 주석과 옛 대조군을 되살려라)');
  /* 빈 칸(손 안 댐) — 값 0(MU-SS9(0396)). */
  assert.equal(c.hour.foldValue(), null, 'MU-SS9(0396) — 손 안 댄 빈 시 칸에 값을 냈다');
  assert.equal(valueOf(rowOf(c.f, 'hour')), null, 'MU-SS9(0396) — 빈 칸 행에 값이 섰다');
  /* 「몰라요」 단추(명시적 모름) → 행 값 = saju.hourUnknown · unset. */
  c.hour.el.querySelector('.v2-couple__hour-unknown').click();
  const hv = valueOf(rowOf(c.f, 'hour'));
  assert.ok(hv, 'MU-SS7(0396) — 명시적 모름인데 행에 값이 없다');
  assert.equal(hv.textContent, unknownText, `MU-SS8(0396) — 시 모름 값 = saju.hourUnknown(「${unknownText}」) · 칸 단추 대답(「${KO.onboarding.hourUnknownValue}」) 아님: ${hv.textContent}`);
  assert.equal(hv.className, 'settings-row__value settings-row__value--unset', '시 모름 = 더 흐린 글씨(판 .rv.un = faint)');
  /* 온보딩 — 시 칸 값 3상태('' · 'unknown' · 시진). */
  const ov = c.m.onb.onbFoldValue;
  assert.equal(typeof ov, 'function');
  assert.equal(ov('hour', { value: '' }), null, 'MU-SS9(0396) — 온보딩 빈 시 칸에 값');
  assert.deepEqual(ov('hour', { value: 'unknown' }), { text: KO.saju.hourUnknown, unset: true }, 'MU-SS8(0396) — 온보딩 시 모름 키');
  assert.equal(ov('hour', { value: '8' }), null, '온보딩 시진 값 표기 = 멈춤(0396 §2-3 — 칸 표기 「진시 (07–09시)」 ≠ 「9시」 꼴 · 감독 판정 전 0)');
  assert.deepEqual(ov('name', { value: '  SY ' }), { text: 'SY' }, '온보딩 이름 = 사용자 값 그대로(앞뒤 공백만 뺌)');
  assert.equal(ov('name', { value: '' }), null);
  note(`# SE2 모름 = 「${unknownText}」(saju.hourUnknown · unset) · 빈 칸 값 0 · 온보딩 3상태 · 시진 표기 멈춤`);
});

/**
 * SE2b ★(qa d · 2026-11-23) SE2 대조군 복원 — 글자가 같아져(둘 다 「몰라요」) 렌더 글자로는 키 오용을 못 가른다.
 *   그래서 **소스에서 키 이름**을 단언한다: 두 화면 각각 ① 접힌 행 값 함수 = saju.hourUnknown 만 · onboarding.hourUnknownValue 0
 *   ② 칸 단추 대답 = onboarding.hourUnknownValue 만 · saju.hourUnknown 0. 주석은 빼고 본다(말하는 줄 ≠ 하는 줄).
 *   뮤테이션 자가 대조: 값 함수의 키를 바꿔 쓴 소스(두 화면 각각)를 같은 검사기에 넣으면 빨강이어야 한다 — 검사기가 안 울면 이 시험이 실패한다.
 *   ★못 보는 축: 키를 변수로 조립해 부르면(t(k)) 이 검사는 못 본다 — 그때는 「키 0 개」로 빨강이 나니 조용히 통과하지는 않는다.
 */
test('SE2b ★시 모름 키 구분(정적) — 값 함수 = saju.hourUnknown · 칸 단추 = onboarding.hourUnknownValue · 두 화면 · 바꿔 쓰면 빨강', () => {
  const onb = stripComments(rd('web/screens/onboarding.js'), 'onboarding.js');
  const cs = stripComments(rd('web/screens/v2-couple-steps.js'), 'v2-couple-steps.js');
  const VAL = "t('saju.hourUnknown')";
  const BTN = "t('onboarding.hourUnknownValue')";
  const count = (s, n) => s.split(n).length - 1;
  /** [시작 표지, 끝 표지] 사이 — 둘 다 정확히 찾아야 한다(못 찾으면 던짐 · 조용한 빈 구간 금지). */
  const between = (src, from, to) => {
    const i = src.indexOf(from);
    assert.ok(i >= 0, `구간 시작 없음: ${from}`);
    assert.equal(src.indexOf(from, i + 1), -1, `구간 시작이 둘 이상: ${from}`);
    const j = src.indexOf(to, i);
    assert.ok(j > i, `구간 끝 없음: ${to}`);
    return src.slice(i, j);
  };
  const regions = (o, c) => ({
    'onboarding 값 함수(onbFoldValue)': [between(o, 'export function onbFoldValue', '\n}\n'), 'value'],
    'onboarding 칸 단추(시 select 「몰라요」 보기)': [between(o, "{ value: 'unknown', label:", '}'), 'button'],
    '상대 칸 값 함수(hourCell foldValue)': [between(c, 'const foldValue = () => {', '\n  };'), 'value'],
    '상대 칸 단추(.v2-couple__hour-unknown)': [between(c, 'unknown.textContent =', ';'), 'button'],
  });
  const check = (o, c) => {
    const bad = [];
    for (const [name, [body, kind]] of Object.entries(regions(o, c))) {
      const [want, never] = kind === 'value' ? [VAL, BTN] : [BTN, VAL];
      if (count(body, want) !== 1) bad.push(`${name}: ${want} ${count(body, want)}/1`);
      if (count(body, never) !== 0) bad.push(`${name}: ${never} ${count(body, never)}/0`);
    }
    return bad;
  };
  assert.deepEqual(check(onb, cs), [], '현행 소스가 키를 바꿔 쓴다');
  /* 뮤테이션 자가 대조 — 값 함수 안의 키를 칸 단추 키로(화면마다 정확히 1 곳) 바꾸면 그 화면이 빨개져야 한다. */
  const swapIn = (src, from, to) => {
    const i = src.indexOf(from); const j = src.indexOf(to, i);
    const body = src.slice(i, j);
    assert.equal(count(body, VAL), 1, `뮤턴트 치환 대상이 정확히 1 곳이 아니다: ${from}`);
    return src.slice(0, i) + body.replace(VAL, BTN) + src.slice(j);
  };
  const mOnb = check(swapIn(onb, 'export function onbFoldValue', '\n}\n'), cs);
  const mCs = check(onb, swapIn(cs, 'const foldValue = () => {', '\n  };'));
  assert.ok(mOnb.length >= 1 && mOnb.every((b) => b.startsWith('onboarding 값 함수')), `뮤턴트(온보딩)를 못 잡았다: ${JSON.stringify(mOnb)}`);
  assert.ok(mCs.length >= 1 && mCs.every((b) => b.startsWith('상대 칸 값 함수')), `뮤턴트(상대 칸)를 못 잡았다: ${JSON.stringify(mCs)}`);
  note(`# SE2b 키 구분 4 구간 · 현행 위반 0 · 뮤턴트 온보딩 ${mOnb.length} · 상대 칸 ${mCs.length} 빨강`);
});

test('SE3 ★값 색 = 판 .rv · .rv.un 선언과 같다(정본에서 다시 읽음) · 행 높이를 늘리는 선언 0 · 값 칸은 행 안(새 행 · 새 묶음 0)', async () => {
  const comp = cssRules(rd('_comp-import/incoming/RC31-U-folded-value.dc.html').replace(/<[^>]*>/g, ''));
  const rv = comp.filter((r) => r.sel === '.rv');
  const un = comp.filter((r) => r.sel === '.rv.un');
  assert.equal(rv.length, 1, `판 .rv 규칙 ${rv.length}/1`);
  assert.equal(un.length, 1, `판 .rv.un 규칙 ${un.length}/1`);
  const val = rulesFor(BASE, '.settings-row__value');
  const unset = rulesFor(BASE, '.settings-row__value--unset');
  assert.equal(val.length, 1);
  assert.equal(unset.length, 1);
  assert.equal(val[0].decl.color, rv[0].decl.color, `값 색 ${val[0].decl.color} ↔ 판 ${rv[0].decl.color}`);
  assert.equal(unset[0].decl.color, un[0].decl.color, `모름 색 ${unset[0].decl.color} ↔ 판 ${un[0].decl.color}`);
  for (const tok of [rv[0].decl.color, un[0].decl.color]) {
    const name = /var\((--[\w-]+)\)/.exec(tok);
    assert.ok(name && new RegExp(`${name[1]}:`).test(cssNoComments(TOKENS)), `토큰 정의 없음: ${tok}`);
  }
  /* 높이: 값 칸 = 행 안 인라인 글자 하나(글꼴 · 줄 높이 상속) ⇒ 행 줄 상자 = 라벨 줄 상자 · 행 높이 = max(48, 14+14+줄) 그대로
     ⇒ 20a 「다음」 B(코드 680.69 · 판 678.98) · D-20a B_L(805.69 · 803.98)은 값이 들어와도 같은 식으로 선다(실측은 qa-SS′ · 브라우저). */
  for (const r of [...val, ...unset]) {
    for (const p of ['font-size', 'line-height', 'font', 'padding', 'padding-top', 'padding-bottom', 'margin-top', 'margin-bottom', 'display', 'height', 'min-height']) {
      assert.equal(r.decl[p], undefined, `${r.sel} 가 높이를 바꿀 수 있는 선언 ${p}: ${r.decl[p]}`);
    }
  }
  const c = await coupleLike();
  const cardsBefore = c.f.el.children.length;
  const rowsBefore = c.f.el.querySelectorAll('[data-act="optRow"]').length;
  c.hour.el.querySelector('.v2-couple__hour-unknown').click();
  c.name.value = 'SY';
  c.birth.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(c.f.el.children.length, cardsBefore, '값이 그릇 자식 수를 바꿨다');
  assert.equal(c.f.el.querySelectorAll('[data-act="optRow"]').length, rowsBefore, '값이 행 수를 바꿨다');
  assert.equal(c.f.el.querySelectorAll('.settings-row__value').length, 2, 'MU-SS7(0396) — 값 칸 2(행마다 하나 · 행 안)');
  for (const v of c.f.el.querySelectorAll('.settings-row__value')) assert.equal(v.tagName, 'SPAN', '값 칸 = 인라인 span');
  note(`# SE3 값 색 ${val[0].decl.color} · 모름 ${unset[0].decl.color} = 판 .rv · .rv.un · 높이 선언 0 · 그릇 자식 ${cardsBefore}=${c.f.el.children.length} · 행 ${rowsBefore}`);
});

test('SE4 ★호출부 둘이 값 함수를 넘긴다 · 새 글자 0(호출부 · 접힘 모듈에 새 t 키 0 · 리터럴 0)', () => {
  const onb = stripComments(rd('web/screens/onboarding.js'), 'onboarding.js');
  const cs = stripComments(rd('web/screens/v2-couple-steps.js'), 'v2-couple-steps.js');
  const callOf = (src) => { const i = src.indexOf('foldOptional(['); assert.ok(i >= 0); return src.slice(i, src.indexOf(']);', i)); };
  const oc = callOf(onb);
  const cc = callOf(cs);
  assert.equal((oc.match(/value:/g) || []).length, 2, `온보딩 접힘 두 행 모두 value: ${oc}`);
  assert.equal((cc.match(/value:/g) || []).length, 2, `상대 칸 접힘 두 행 모두 value: ${cc}`);
  assert.ok(cc.includes('hour.foldValue'), '상대 시 행 = hourCell.foldValue');
  /* 「createElement('」 도 t(' 로 끝난다 — 앞 글자가 식별자 · 점이 아닌 t( 만 센다(대조군: 같은 식이 호출부의 t( 는 센다). */
  const tCalls = (src) => (src.match(/(^|[^A-Za-z0-9_$.])t\(/g) || []).length;
  assert.ok(tCalls(cs) > 0, '대조군 — 호출부 t( 를 못 센다');
  assert.equal(tCalls(FOLD_SRC), 0, '접힘 모듈이 글자를 직접 고른다(호출부 몫)');
  for (const k of ['saju.hourUnknown', 'v2steps.hourValue']) {
    const parts = k.split('.');
    assert.equal(typeof KO[parts[0]][parts[1]], 'string', `기존 키 ${k}`);
  }
  assert.ok(!/t\('onboarding\.hourUnknownValue'\)/.test(onb.slice(onb.indexOf('export function onbFoldValue'), onb.indexOf('export function onbFoldValue') + 900)), 'MU-SS8(0396) — 온보딩 값 함수가 칸 단추 대답 키를 쓴다');
  note('# SE4 호출부 value 2+2 · 접힘 모듈 t() 0 · 기존 키 2');
});
