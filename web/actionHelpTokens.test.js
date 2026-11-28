/**
 * CT-1 잠금 — 「행동 안내 글자 · 삭제 글자」 대비 (Kenny 2026-11-14 18:16 결정 · Codex 1회차 CT 시안).
 *
 * ★원칙: **역할 분리.** 글자 역할 토큰 둘만 새로 둔다 — `--action-help-fg`(#6E6A63) · `--action-destructive-fg`(#795475).
 *   장식·데이터 색(`--token-caution-fg` · band · `--color-text-faint` 자체 값)은 그대로다(전역 값 변경 0).
 *   **앰버·로즈 버튼 배경은 손대지 않는다**(`--v2-cta-bg` #C9843F · `--v2-compat-accent` #A9647A · 파스텔 그대로 · 별도 검토).
 * ★대비는 정의대로 상대휘도를 다시 계산한다(구현 베끼기 0): s≤0.04045 → s/12.92, 나머지 ((s+0.055)/1.055)^2.4 · L=0.2126R+0.7152G+0.0722B · (L밝+0.05)/(L어두+0.05).
 * 관측 범위(출력 아닌 여기 명시): **파일 텍스트(CSS·design.md)를 읽는 정적 시험이다.** 실제 렌더 computedStyle·겹친 배경 색·
 *   브라우저 다크 전환은 안 본다(실측은 `_workspace/0430/ct1/` 캡처 하네스). 적용 자리는 CSS 선택자 단위이며 JS 가 만드는 클래스는
 *   `t-faint` 사용처가 CSS 규칙을 통해 받는다는 데까지만 본다.
 *   인라인 style 의 `var(--color-text-faint)`(web/screens/*.js 컴프 미러)는 의도적으로 건드리지 않는다(컴프 미러 정합 시험 소관).
 * ★T3 의 관측 범위(FX-C 에서 명시): **T3 은 다크 글자를 다크 바탕(`--color-bg`·`--color-surface`)에만 댄다.** 「소비처 바탕이 다크를 따르는가」는 안 본다.
 *   v2 면(`.v2-steps` · `.v2-report`)은 바탕이 다크 없이 늘 밝다(`tokens-v2.css` 다크 블록 0) — 그 위에서 다크 글자(#9A958C)는 2.85:1 이다(D-C1 · qa-C).
 *   그 축은 T8 이 본다: 다크 미디어에서 v2 면 안의 글자색 = 면 범위 재선언의 해결 값을 **v2 면 실제 바탕**에 대 ≥4.5.
 *   T8 도 정적 계산이다 — 실제 브라우저 OS 다크 렌더(computedStyle)는 안 본다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(process.env.CT1_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

const TOKENS = strip(read('public/assets/tokens.css'));
const BASE = strip(read('public/assets/base.css'));
const V2COUPLE = strip(read('public/assets/v2-couple.css'));
const V2 = strip(read('public/assets/tokens-v2.css'));
const DESIGN = read('.Lumi_doc/design.md');

/* ── 정의대로의 대비 ─────────────────────────────────────────────── */
const lin = (s) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
test('C0 대비 계산기 자체 — 검정/흰 21:1 · 같은 색 1:1 · 연구 표의 안내 5.15 · 삭제 6.29', () => {
  assert.ok(Math.abs(ratio('#000000', '#FFFFFF') - 21) < 1e-9);
  assert.equal(ratio('#6E6A63', '#6E6A63'), 1);
  assert.ok(Math.abs(ratio('#6E6A63', '#FBFAF7') - 5.1524) < 0.001);
  assert.ok(Math.abs(ratio('#795475', '#FFFFFF') - 6.2912) < 0.001);
});

/* ── 선언 읽기 ─────────────────────────────────────────────────── */
/** css 안의 `{...}` 블록 중 selector 머리가 정확히 sel 인 것의 몸통들. */
function blocks(css, sel) {
  const out = [];
  const re = new RegExp('(?:^|[}\\s;])' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}', 'g');
  for (const m of css.matchAll(re)) out.push(m[1]);
  return out;
}
const decl = (body, name) => {
  const m = body.match(new RegExp('(?<![\\w-])' + name.replace(/-/g, '\\-') + '\\s*:\\s*([^;]+);'));
  return m ? m[1].trim() : null;
};
/** tokens.css 안 한 이름의 선언 값들(라이트 :root · 다크 미디어 · 다크 data-theme 순). */
const declsOf = (name) => [...TOKENS.matchAll(new RegExp('(?<![\\w-])' + name.replace(/-/g, '\\-') + '\\s*:\\s*([^;]+);', 'g'))].map((m) => m[1].trim());

const HELP = '--action-help-fg';
const DEST = '--action-destructive-fg';

test('T1 ★두 토큰 값 — 라이트 정의 값 그대로(#6E6A63 · #795475) · 선언 개수 — help 4(라이트 1 + 다크 2 + v2 면 고정 1) · destructive 3', () => {
  const h = declsOf(HELP);
  const d = declsOf(DEST);
  assert.equal(h.length, 4, `${HELP} 선언 수 ${h.length}`);
  assert.equal(d.length, 3, `${DEST} 선언 수 ${d.length}`);
  assert.equal(h[0].toUpperCase(), '#6E6A63');
  assert.equal(d[0].toUpperCase(), '#795475');
});

test('T2 ★라이트 대비 ≥ 4.5 (정의대로 재계산) — 안내 vs bg/surface/surface-alt · 삭제 vs surface/bg', () => {
  const bg = '#FBFAF7', surface = '#FFFFFF', alt = '#F3F1EC';
  for (const [n, v, on] of [['help/bg', '#6E6A63', bg], ['help/surface', '#6E6A63', surface], ['help/alt', '#6E6A63', alt], ['dest/surface', '#795475', surface], ['dest/bg', '#795475', bg]]) {
    const r = ratio(v, on);
    assert.ok(r >= 4.5, `${n} ${r.toFixed(3)} < 4.5`);
  }
  // 토큰 파일의 값이 위 상수와 같다(상수만 맞고 파일이 다른 경우 방지).
  assert.equal(declsOf(HELP)[0].toUpperCase(), '#6E6A63');
  assert.equal(declsOf(DEST)[0].toUpperCase(), '#795475');
  assert.equal((declsOf('--color-bg')[0]).toUpperCase(), bg);
  assert.equal((declsOf('--color-surface')[0]).toUpperCase(), surface);
});

test('T3 ★다크 — 두 다크 블록이 같은 역할의 기존 다크 토큰으로 재선언(새 색 0) · 그 해결 값 대비 ≥ 4.5', () => {
  const h = declsOf(HELP), d = declsOf(DEST);
  assert.deepEqual(h.slice(1, 3), ['var(--color-text-muted)', 'var(--color-text-muted)']);
  assert.deepEqual(d.slice(1), ['var(--token-caution-fg)', 'var(--token-caution-fg)']);
  // 다크 해결 값 = tokens.css 두 다크 블록의 선언(index 1,2).
  const mutedDark = declsOf('--color-text-muted').slice(1);
  assert.equal(declsOf(HELP + '-on-light').length, 1, '고정 토큰은 :root 에만(다크 재선언 0)');
  const cautionDark = declsOf('--token-caution-fg').slice(1);
  const bgDark = declsOf('--color-bg').slice(1);
  const surfDark = declsOf('--color-surface').slice(1);
  assert.equal(mutedDark.length, 2); assert.equal(cautionDark.length, 2);
  for (let i = 0; i < 2; i += 1) {
    for (const on of [bgDark[i], surfDark[i]]) {
      assert.ok(ratio(mutedDark[i], on) >= 4.5, `다크 안내 ${mutedDark[i]}/${on} ${ratio(mutedDark[i], on).toFixed(3)}`);
      assert.ok(ratio(cautionDark[i], on) >= 4.5, `다크 삭제 ${cautionDark[i]}/${on} ${ratio(cautionDark[i], on).toFixed(3)}`);
    }
  }
});

/* ── T8 ★바탕이 다크를 따르지 않는 면(v2) 위의 안내 글자 ───────────────────
   적용 9자리 점검표(audit): 자리 → 실제 바탕이 다크 테마를 따르는가. 목록은 `_workspace/0430/fxc/audit.txt` 와 같다. */
const AUDIT = {
  '.t-faint': 'mixed', // v1 면(다크 추종) + v2 면 안 OptionalFold(고정 라이트) 둘 다 받는다 → 면 범위 고정이 필요
  '.room-code__hint': 'follows',
  '.toggle-row__hint': 'follows',
  '.settings-row__hint': 'follows',
  '.date-temp__caption': 'follows',
  '.lead-pool__caption': 'follows',
  '.lead-badge-suffix': 'follows',
  '.v2-steps__face-note': 'fixed-light',
  '.settings-row--danger .settings-row__label': 'follows',
};
/** 값 해결: hex 면 그대로, var(--x) 면 tokens.css 의 그 이름 idx 번째 선언(0 라이트 · 1/2 다크)을 따라간다. */
function resolveHex(v, idx) {
  let cur = v;
  for (let n = 0; n < 6; n += 1) {
    if (/^#[0-9a-f]{6}$/i.test(cur)) return cur;
    const m = cur.match(/^var\((--[\w-]+)\)$/);
    assert.ok(m, `해결 못 하는 값 ${cur}`);
    const ds = declsOf(m[1]);
    cur = ds[Math.min(idx, ds.length - 1)];
  }
  assert.fail(`var 체인이 길다 ${v}`);
}
/** tokens.css 안 「면 범위 재선언」: 선택자 머리에 face 클래스가 들어 있고 몸통에 name 을 선언하는 규칙의 값. */
function faceScopedDecl(face, name) {
  for (const m of TOKENS.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const heads = m[1].split(',').map((s) => s.trim());
    if (!heads.includes(face)) continue;
    const v = decl(m[2], name);
    if (v) return v;
  }
  return null;
}

test('T8 ★v2 면(다크 없는 바탕) 위 안내 글자는 다크 미디어에서도 라이트 값 — 해결 값을 v2 실제 바탕에 대 ≥ 4.5 + 점검표 9자리 분류', () => {
  // 전제: v2 면 바탕은 다크를 안 따른다. (전제가 깨지면 이 시험이 먼저 운다.)
  for (const [n, css] of [['tokens-v2', V2], ['v2-couple', V2COUPLE], ['v2-today', strip(read('public/assets/v2-today.css'))], ['v2-report', strip(read('public/assets/v2-report.css'))], ['v2-board', strip(read('public/assets/v2-board.css'))]]) {
    assert.equal(/prefers-color-scheme|data-theme/.test(css), false, `${n}.css 에 다크 블록이 생겼다 — 전제 변경, T8 재검토`);
  }
  // RC39 개정 — 생성된 부팅 style 의 토큰 선택자(`[data-theme="dark"]`)는 속성을 세우지 않는다. 그 블록 하나만 빼고 본다(내용 = bootIntro I2 가 생성기와 대조).
  const page = read('public/index.html').replace(/<style id="boot-guard-style">[\s\S]*?<\/style>/, '');
  assert.equal(/data-theme/.test(page), false, 'index.html 에 data-theme 이 생겼다');
  assert.equal(Object.keys(AUDIT).length, 9, '점검표 9자리');
  assert.ok(Object.values(AUDIT).some((k) => k === 'fixed-light') && Object.values(AUDIT).some((k) => k === 'mixed'));
  const pageBg = decl(blocks(V2, ':root')[0], '--v2-surface-page');
  const bgs = [pageBg, decl(blocks(V2, ':root')[0], '--v2-surface-card'), decl(blocks(V2, ':root')[0], '--v2-surface-sunken')];
  for (const face of ['.v2-steps', '.v2-report']) {
    const scoped = faceScopedDecl(face, HELP);
    // 다크 미디어(idx 1)에서의 v2 면 안 글자색: 면 범위 재선언이 있으면 그 해결 값, 없으면 :root 다크 값 그대로.
    const darkEff = resolveHex(scoped || declsOf(HELP)[1], 1);
    for (const on of bgs) {
      const r = ratio(darkEff, on);
      assert.ok(r >= 4.5, `${face} 다크 안내 글자 ${darkEff} on ${on} = ${r.toFixed(3)} < 4.5 (면 범위 재선언 ${scoped})`);
    }
    // 라이트 쪽과 같은 값(고정) — 면이 테마를 안 따르니 글자도 안 따른다.
    assert.equal(darkEff.toUpperCase(), '#6E6A63', `${face} 다크 글자는 라이트 값에 고정`);
  }
});

test('T4 ★적용 자리가 토큰을 참조한다 — 안내 8선택자(base 7 + v2-couple 1) · 삭제 1선택자', () => {
  const helpSel = ['.t-faint', '.room-code__hint', '.toggle-row__hint', '.settings-row__hint', '.date-temp__caption', '.lead-pool__caption', '.lead-badge-suffix'];
  for (const s of helpSel) {
    const bs = blocks(BASE, s);
    assert.equal(bs.length, 1, `base.css ${s} 규칙 수 ${bs.length}`);
    assert.equal(decl(bs[0], 'color'), `var(${HELP})`, `${s} 글자색`);
  }
  const fn = blocks(V2COUPLE, '.v2-steps__face-note');
  assert.equal(fn.length, 1);
  assert.equal(decl(fn[0], 'color'), `var(${HELP})`, '.v2-steps__face-note 글자색(궁합 「고른 관계에 따라 첫 질문이 달라져요」)');
  const del = blocks(BASE, '.settings-row--danger .settings-row__label');
  assert.equal(del.length, 1);
  assert.equal(decl(del[0], 'color'), `var(${DEST})`, '설정 「내 데이터 삭제」 라벨');
});

test('T5 ★제외 자리는 faint 그대로 — 로딩 캡션 · 에이브로우 · 플레이스홀더 · 비활성 · 꺾쇠 · 그룹 제목 · 사람 상세 삭제(caution); 탭바는 muted', () => {
  const keepFaint = ['.skeleton__caption', '.mood-header__eyebrow'];
  for (const s of keepFaint) {
    const bs = blocks(BASE, s).map((b) => decl(b, 'color')).filter(Boolean);
    assert.deepEqual(bs, ['var(--color-text-faint)'], `${s} 는 faint 로 남아야 한다`);
  }
  for (const s of ['.input::placeholder', '.people-search::placeholder', '.birth-picker__day:disabled', '.settings-row__chevron', '.settings-row__value--unset', '.settings-group__title', '.profile-row__chevron', '.ad-slot__label', '.roster__waiting']) {
    const bs = blocks(BASE, s);
    assert.ok(bs.length >= 1, `${s} 규칙이 없다`);
    assert.ok(bs.every((b) => decl(b, 'color') !== `var(${HELP})`), `${s} 가 안내 토큰을 쓰면 안 된다(제외 자리)`);
  }
  // RC39 QA2-HOME-TYPE 감독 승인: 탭만 목록에서 이동. 안내 토큰 금지는 유지하고 muted 를 명시 잠금.
  const tab = blocks(BASE, '.tabbar__item');
  assert.equal(tab.length, 1);
  assert.equal(decl(tab[0], 'color'), 'var(--color-text-muted)', '탭바 미선택 글자');
  assert.ok(tab.every(b => !/--action-help[\w-]*/.test(b)), '탭바는 안내 토큰을 쓰지 않는다');
  const pd = blocks(BASE, '.person-delete-btn');
  assert.equal(decl(pd[0], 'color'), 'var(--token-caution-fg)', '사람 상세 삭제는 이번 범위 밖(caution 그대로)');
});

test('T6 ★전역 값 불변 — 장식·데이터 색과 faint 자체 값 · 버튼 배경 토큰(앰버·로즈) · 버튼 배경 토큰을 새로 만들지 않았다', () => {
  assert.deepEqual(declsOf('--color-text-faint'), ['#A6A199', '#6C6962', '#6C6962']);
  assert.deepEqual(declsOf('--token-caution-fg'), ['#B98BB0', '#D8AFD0', '#D8AFD0']);
  assert.deepEqual(declsOf('--color-text-muted').slice(0, 1), ['#6E6A63']);
  assert.equal(decl(blocks(V2, ':root')[0], '--v2-cta-bg').toUpperCase(), '#C9843F', '앰버 버튼 배경');
  assert.equal(decl(blocks(V2, ':root')[0], '--v2-compat-accent').toUpperCase(), '#A9647A', '로즈 버튼 배경');
  const all = [TOKENS, V2, BASE, V2COUPLE].join('\n');
  const actionNames = new Set([...all.matchAll(/(?<![\w-])(--action-[\w-]+)\s*:/g)].map((m) => m[1]));
  // 기존 `--action-btn-border`(3b 복사 버튼 보더 · CT-1 이전부터 있음)만 허용 — 이번에 새로 생긴 이름은 글자 둘뿐.
  // DS-2a(0432 §3-2) 가 글자 크기 · 굵기 둘(`--action-label-on-pastel-size` · `-weight`)을 더했다 — 이름은 지시서가 정했고 값은 design.md 2.20 · web/actionLabelLarge.test.js 가 잠근다. 배경 토큰이 아니라 글자 토큰이다.
  const DS2A = ['--action-label-on-pastel-size', '--action-label-on-pastel-weight'];
  assert.deepEqual([...actionNames].sort(), [DEST, HELP, HELP + '-on-light', '--action-btn-border', ...DS2A].sort(), `--action-* 토큰 — ${[...actionNames]}`);
  assert.equal(/--action-[\w-]*-bg/.test(all), false, '버튼 배경 토큰(--action-*-bg)을 만들지 않는다');
});

test('T7 ★design.md 정본 등재 — 이름 · 값 · 적용 역할 · 대비 · 출처 · 「버튼 배경 제외」', () => {
  const i = DESIGN.indexOf('### 2.17');
  assert.ok(i > 0, '§2.17 절이 없다');
  const sec = DESIGN.slice(i, DESIGN.indexOf('\n### ', i + 5) > 0 ? DESIGN.indexOf('\n### ', i + 5) : undefined);
  for (const needle of [HELP, DEST, '#6E6A63', '#795475', '5.15', '6.29', 'Codex', '재계산', '버튼 배경', '다크', '--token-caution-fg']) {
    assert.ok(sec.includes(needle), `§2.17 에 「${needle}」가 없다`);
  }
});
