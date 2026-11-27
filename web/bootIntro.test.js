/**
 * C-1b 첫 인트로 A안 — 정적 `#app` 달 96px(글자 0 · 정지 그림) + fonts.css 비차단 · 정적·단위 시험.
 * 설계 근거 = `_workspace/design/C1b-intro/NOTES.md`(A 권고 · 「구현 때 바꿀 파일」) · `a.html`(기하).
 *
 *   I1 ★`public/index.html` 의 `#app` 안 = 장식 한 덩어리(`.c1b-intro` · aria-hidden) · 글자 0 · 그 안 SVG =
 *      `Mascot({ kind: 'moon', size: 96 })` 가 만드는 것과 **같은 속성 · 같은 도형 문자열**(사본 표류 0 · 새 그림 0).
 *   I2 ★RC39 4a-r1: on*=·style= 금지 유지. 생성물 #boot-guard-style 하나만 허용·생성기와 바이트 대조.
 *   I3 ★fonts.css 는 렌더를 막지 않는다 — 그 링크 하나 · `media="print"` · id 로 집힘 · `onload` 없음.
 *   I4 ★base.css 의 인트로 규칙 = A 기하(82vh 상자 · 앵커 top `41vh - 94px` · 96px) · hex 0 · 이 규칙을 담은
 *      base.css 의 `?v=` 가 옛 값(20261115c)이 아니다(캐시 무효화 규율 — index.html 주석 :46-50).
 *   U1 splashRemainingMs — 1.2초는 **그림이 처음 보인 때부터** 센다(겹쳐 다시 기다리지 않는다).
 *   U2 introVisibleMs — FCP 항목이 있으면 now − FCP · 아직 없으면 0(첫 칠 전 = 안 보였다) · API 없으면 NaN.
 *   U3 takeStaticIntro — `#app` 의 유일한 자식이 `.c1b-intro` 일 때만 그것 · 아니면 null.
 *   U4 enableDeferredFonts — 이미 적재 = 즉시 `media=all` · 적재 전 = load 때 · 링크 없음 = 조용히 0.
 *
 * ⚠️이 시험이 못 보는 것: 실제 칠 시각 · 인계 때 위치/페이드(→ `web/bootIntroRender.test.js` 실렌더) ·
 *   배포 응답 CSP 헤더(저장소에 선언 0 · 서버 미확인) · 실기기.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { splashRemainingMs, introVisibleMs, takeStaticIntro, enableDeferredFonts, FONTS_LINK_ID } from './bootIntro.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HTML = readFileSync(join(ROOT, 'public/index.html'), 'utf8');
const BASE = readFileSync(join(ROOT, 'public/assets/base.css'), 'utf8');
/** HTML 주석을 벗긴 본문(주석 속 예시 마크업이 판정에 끼지 않게). */
const HTML_CODE = HTML.replace(/<!--[\s\S]*?-->/g, '');

/** `#app` 안쪽 — 정확히 한 번 나와야 한다(모르면 터진다). */
function appInner() {
  const all = [...HTML_CODE.matchAll(/<main id="app"[^>]*>([\s\S]*?)<\/main>/g)];
  if (all.length !== 1) throw new Error(`#app main 이 ${all.length} 개 — 1 이어야 한다`);
  return all[0][1];
}

/** Mascot() 를 스텁 문서로 돌려 속성·도형을 받는다(구현을 베끼지 않고 실물 함수를 부른다). */
async function mascotMoon96() {
  const attrs = {};
  const node = { setAttribute: (k, v) => { attrs[k] = String(v); }, innerHTML: '' };
  const prev = globalThis.document;
  globalThis.document = { createElementNS: () => node, createElement: () => node };
  try {
    const { Mascot } = await import('./ui/mascot.js');
    Mascot({ kind: 'moon', size: 96 });
  } finally {
    globalThis.document = prev;
  }
  return { attrs, inner: node.innerHTML };
}

test('I1 ★#app 안 = 장식 하나 · 글자 0 · SVG = Mascot(moon, 96) 와 같은 속성·도형', async () => {
  const inner = appInner();
  const m = inner.match(/^<div class="c1b-intro" aria-hidden="true"><div class="c1b-intro__anchor"><svg ([^>]*)>([\s\S]*)<\/svg><\/div><\/div>$/);
  assert.ok(m, '★#app 안이 정해진 한 덩어리 꼴이 아니다(공백·다른 자식 포함 금지): ' + JSON.stringify(inner.slice(0, 120)));
  const textOutsideTags = inner.replace(/<[^>]*>/g, '');
  assert.equal(textOutsideTags, '', '★#app 안에 글자가 있다(t() 이전 구간 · 하드코딩 0)');
  const got = Object.fromEntries([...m[1].matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
  const want = await mascotMoon96();
  assert.ok(Object.keys(want.attrs).length >= 5, '스텁이 Mascot 속성을 못 받았다(공허 비교 방지)');
  for (const [k, v] of Object.entries(want.attrs)) assert.equal(got[k], v, `SVG 속성 ${k} 이 Mascot 과 다르다`);
  const extra = Object.keys(got).filter((k) => !(k in want.attrs));
  assert.deepEqual(extra, ['focusable'], '★Mascot 에 없는 SVG 속성은 focusable 하나만 허용(장식 · 탭 0)');
  assert.equal(got.focusable, 'false');
  assert.ok(want.inner.length > 200, '스텁이 Mascot 도형을 못 받았다');
  assert.equal(m[2], want.inner, '★정적 달 도형이 web/ui/mascot.js moon 과 다르다(새 그림 0 · 사본 표류 0)');
});

test('I2 ★RC39 — 인라인 이벤트·style 속성 0 · 생성 style 하나만 허용 · #app 안 hex 0', async () => {
  const tags = HTML_CODE.match(/<[a-zA-Z][^>]*>/g) || [];
  assert.ok(tags.length > 20, '태그 모집단이 비었다');
  const onAttr = tags.filter((t) => /\son[a-z]+\s*=/i.test(t));
  assert.deepEqual(onAttr, [], '★인라인 on*= 속성이 있다(엄격 CSP 에서 죽는다)');
  const styleAttr = tags.filter((t) => /\sstyle\s*=/i.test(t));
  assert.deepEqual(styleAttr, [], '★style= 속성이 있다');
  const styles = HTML_CODE.match(/<style\b[^>]*>[\s\S]*?<\/style>/gi) || [];
  assert.equal(styles.length, 1, 'RC39 생성 style 하나만 허용');
  const { generate } = await import('../tools/boot-guard-gen.mjs');
  const expected = generate().head.match(/<style\b[^>]*>[\s\S]*?<\/style>/)[0];
  assert.equal(styles[0].replace(/\r\n/g, '\n'), expected.replace(/\r\n/g, '\n'));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(appInner()), '★#app 안에 hex 색이 있다(토큰만)');
});

test('I3 ★fonts.css 비차단 — 링크 하나 · media=print · id · onload 없음', () => {
  const links = (HTML_CODE.match(/<link[^>]*fonts\.css[^>]*>/g) || []);
  assert.equal(links.length, 1, 'fonts.css 링크가 정확히 하나가 아니다');
  const l = links[0];
  assert.match(l, /rel="stylesheet"/);
  assert.match(l, /\smedia="print"/, '★fonts.css 가 렌더 차단 stylesheet 다(media 없음)');
  assert.match(l, new RegExp(`\\sid="${FONTS_LINK_ID}"`), '★스위치가 집을 id 가 없다');
  assert.ok(!/onload/i.test(l), '★onload 에 기대고 있다');
});

test('I4 ★base.css 인트로 규칙 = A 기하 · hex 0 · ?v= 갱신', () => {
  const rule = (sel) => {
    const re = new RegExp(`(^|\\n)${sel.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`, 'g');
    const all = [...BASE.matchAll(re)];
    if (all.length !== 1) throw new Error(`${sel} 규칙이 ${all.length} 개 — 1 이어야 한다`);
    return all[0][2];
  };
  const box = rule('.c1b-intro');
  assert.match(box, /position:\s*relative/);
  assert.match(box, /min-height:\s*82vh/, '★상자 높이가 스플래시(82vh)와 다르다');
  const anchor = rule('.c1b-intro__anchor');
  assert.match(anchor, /top:\s*calc\(41vh - 94px\)/, '★앵커 top 이 A(a.html:16)와 다르다');
  assert.match(anchor, /width:\s*96px/);
  assert.match(anchor, /height:\s*96px/);
  const copy = rule('.c1b-intro__copy');
  assert.match(copy, /top:\s*calc\(41vh - 94px \+ 96px \+ var\(--space-md\)\)/, '★인계 글자 자리가 스플래시 흐름(달 + 간격 md)과 다르다');
  for (const r of [box, anchor, copy]) assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(r), '★인트로 규칙에 hex');
  const v = (HTML_CODE.match(/assets\/base\.css\?v=([0-9a-z]+)/) || [])[1];
  assert.ok(v, 'base.css ?v= 를 못 찾았다');
  assert.notEqual(v, '20261115c', '★base.css 를 바꿨는데 ?v= 가 그대로다(캐시 무효화 규율)');
});

test('U1 splashRemainingMs — 1.2초는 그림이 보인 때부터 센다', () => {
  assert.equal(splashRemainingMs(1200, 0), 1200);
  assert.equal(splashRemainingMs(1200, 500), 700);
  assert.equal(splashRemainingMs(1200, 1200), 0);
  assert.equal(splashRemainingMs(1200, 61000), 0, '★느린 회선에서 다시 1.2초를 기다린다');
  assert.equal(splashRemainingMs(1200, NaN), 1200, '모르는 값 = 옛 동작(전량)');
  assert.equal(splashRemainingMs(1200, -5), 1200, '음수 = 모르는 값');
});

test('U2 introVisibleMs — FCP 있으면 now−FCP · 아직 안 칠했으면 0 · API 없으면 모름', () => {
  const perf = (now, fcp) => ({ now: () => now, getEntriesByName: (n) => (n === 'first-contentful-paint' && fcp != null ? [{ startTime: fcp }] : []) });
  assert.equal(introVisibleMs(perf(1000, 300)), 700);
  assert.equal(introVisibleMs(perf(1000, null)), 0, '★아직 첫 칠 전인데 이미 보였다고 센다(찬 캐시: 글자가 첫 칠 직후 갈린다)');
  assert.ok(Number.isNaN(introVisibleMs({ now: () => 50 })), 'getEntriesByName 없는 환경 = 모름');
  assert.ok(Number.isNaN(introVisibleMs(null)), 'performance 없음 = 모름(NaN)');
});

test('U3 takeStaticIntro — 유일한 자식이 .c1b-intro 일 때만', () => {
  const kid = (cls) => ({ classList: { contains: (c) => c === cls } });
  const root = (kids) => ({ childElementCount: kids.length, firstElementChild: kids[0] || null, childNodes: kids });
  const intro = kid('c1b-intro');
  assert.equal(takeStaticIntro(root([intro])), intro);
  assert.equal(takeStaticIntro(root([])), null);
  assert.equal(takeStaticIntro(root([kid('onboarding-splash')])), null);
  assert.equal(takeStaticIntro(root([intro, kid('x')])), null);
  assert.equal(takeStaticIntro(null), null);
});

test('U4 enableDeferredFonts — 적재됨=즉시 · 적재 전=load 때 · 링크 없음=0', () => {
  const mk = (sheet) => {
    const ls = {};
    return { media: 'print', sheet, addEventListener: (ev, fn) => { ls[ev] = fn; }, fire: (ev) => ls[ev] && ls[ev]() };
  };
  const doc = (l) => ({ getElementById: (id) => (id === FONTS_LINK_ID ? l : null) });
  const a = mk({});
  enableDeferredFonts(doc(a));
  assert.equal(a.media, 'all', '이미 적재된 시트를 안 켰다');
  const b = mk(null);
  enableDeferredFonts(doc(b));
  assert.equal(b.media, 'print', '적재 전에 켰다');
  b.fire('error');
  assert.equal(b.media, 'print', '실패했는데 켰다');
  b.fire('load');
  assert.equal(b.media, 'all', 'load 때 안 켰다');
  assert.doesNotThrow(() => enableDeferredFonts(doc(null)));
  assert.doesNotThrow(() => enableDeferredFonts(null));
});
