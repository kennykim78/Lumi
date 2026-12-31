/**
 * `web/screens/v2-share-button.js` 잠금 — 판정 `0352 §10-5 D4-3` · `D4-4`(노드 · 가짜 DOM · 빠름).
 *
 *   S1 ★플래그 — 국가 설정 kr = true(0354 F · K-018 ①) · vn = false · 코드 기본(폴백) false · 꺼지면 버튼 null(DOM 0) · 켜면 하나.
 *   S2 꼴 — `<button type="button" class="v2-share-btn[ v2-share-btn--couple]" data-role="share" data-subject="meta">` · 글자 = t('common.share') · 인라인 스타일 0.
 *   S3 ★흐름 — build → render → share(canvas, {fileName}) · shared = 토스트 feedback.shared · downloaded = feedback.imageDownloaded · cancelled = 토스트 0 ·
 *      share 두 번째 인자 열쇠 = fileName 하나(⛔shareTitle · shareText 0).
 *   S4 ★일하는 동안 disabled + aria-busy · 두 번째 누름은 무시(조립 1 회) · 끝나면 둘 다 풀림.
 *   S5 ★실패 — 렌더/공유가 던져도 토스트 0 · 버튼 글자 그대로 · 버튼 다시 살아남 · 문서에 글자 0 추가.
 *   S6 ★조립 인자 = 오늘 {final, date} · 궁합 {story, date} 두 칸뿐 · date = 버튼을 지을 때 받은 날(누른 시각의 시계와 무관 · 자정 넘김).
 *   S7 ★계측 0(D4-4) — 버튼 경로 모듈(버튼 · 카드 · 조립)과 그 상대 import 닫힘 전체에 `analytics.js` 0 ·
 *      `today_share` · `trackCardShareTap` · `gtag` · `dataLayer` 글자 0(문자열 · 주석 제외하고 import 문만 보는 게 아니라 소스 전체 — 말하는 줄도 0 이어야 통과).
 *
 * ⚠️★이 잠금이 안 보는 것: 진짜 화면에 버튼이 서는 자리 · 프라이버시(화면 결과 → 인자 · fillText) · 실렌더 옷 —
 *   그 축은 `web/v2ShareFlow.test.js`(브라우저)가 든다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, resolve } from 'node:path';

import { stripStrings, stripComments } from '../tools/strip-strings.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 가짜 DOM — 버튼 모듈이 쓰는 만큼만. */
function el(tag) {
  const attrs = new Map();
  const listeners = [];
  let disabled = false;
  return {
    tagName: tag.toUpperCase(), type: '', className: '', textContent: '', hidden: false,
    /* 브라우저처럼 — 포커스된 버튼이 disabled 되면 포커스를 잃는다(0355 qa-flow a11y 실측) · disabled 면 focus() 무시. */
    get disabled() { return disabled; },
    set disabled(v) { disabled = !!v; if (disabled && globalThis.document.activeElement === this) globalThis.document.activeElement = null; },
    focus() { if (!disabled) globalThis.document.activeElement = this; },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    hasAttribute(k) { return attrs.has(k); },
    removeAttribute(k) { attrs.delete(k); },
    addEventListener(type, fn) { if (type === 'click') listeners.push(fn); },
    attrs,
    click() { return Promise.all(listeners.map((fn) => fn())); },
  };
}
const created = [];
globalThis.document = { activeElement: null, createElement: (tag) => { const e = el(tag); created.push(e); return e; } };

const { v2ShareButton, _setV2ShareDepsForTest, V2_SHARE_FLAG } = await import('./screens/v2-share-button.js');
const { _setFlagsForTest, _resetFlags, parseFeatures } = await import('./flags.js');

const DATE = '2026-10-12';
const on = () => _setFlagsForTest({ [V2_SHARE_FLAG]: true });

function spies(shareResult = 'downloaded') {
  const log = { build: [], render: [], share: [], toast: [] };
  const deps = {
    buildToday: (arg, ...rest) => { log.build.push({ kind: 'today', arg, rest: rest.length }); return Object.freeze({ kind: 'today', labelKey: 'v2steps.finalLabel', sentence: arg.final, date: arg.date }); },
    buildCouple: (arg, ...rest) => { log.build.push({ kind: 'couple', arg, rest: rest.length }); return Object.freeze({ kind: 'couple', labelKey: 'v2steps.coupleShareLabel', sentence: arg.story, date: arg.date }); },
    render: (canvas, built, labels) => { log.render.push({ built, labels }); },
    share: (canvas, opts) => { log.share.push(opts); return typeof shareResult === 'function' ? shareResult() : Promise.resolve(shareResult); },
    toast: (m) => { log.toast.push(m); },
    canvas: () => ({ fake: 'canvas' }),
  };
  _setV2ShareDepsForTest(deps);
  return log;
}

test('S1 플래그 — kr, vn 설정 true · 코드 기본 false · KR, VN 설정으로 버튼 각 1 · 폴백 0', () => {
  const cfgOf = (c) => JSON.parse(readFileSync(join(ROOT, `locale/${c}/config.json`), 'utf8'));
  assert.equal(cfgOf('kr').features.v2Share, true, 'kr 설정이 true 가 아니다(0354 F · K-018 ①)');
  assert.equal(cfgOf('vn').features.v2Share, true, 'vn 설정이 true 가 아니다(Kenny 2027-01-01)');
  assert.equal(parseFeatures(null).v2Share, false, '코드 기본(폴백)이 false 가 아니다');
  /* ⓐ 국가 설정을 실제 파일에서 읽어 앉힌다(베낀 값 0) — 오늘 · 궁합 각 1 / VN · 폴백 각 0. */
  _resetFlags();
  _setFlagsForTest(cfgOf('kr').features);
  assert.ok(v2ShareButton('today', '문장', DATE), 'KR 설정에서 오늘 버튼이 없다');
  assert.ok(v2ShareButton('couple', '문장', DATE), 'KR 설정에서 궁합 버튼이 없다');
  _setFlagsForTest(cfgOf('vn').features);
  assert.ok(v2ShareButton('today', '문장', DATE), 'VN 설정에서 오늘 버튼이 없다');
  assert.ok(v2ShareButton('couple', '문장', DATE), 'VN 설정에서 궁합 버튼이 없다');
  _resetFlags();                       // 폴백(설정 미로드)
  assert.equal(v2ShareButton('today', '문장', DATE), null);
  assert.equal(v2ShareButton('couple', '문장', DATE), null);
  _setFlagsForTest({ v2Share: false });
  assert.equal(v2ShareButton('today', '문장', DATE), null);
  on();
  assert.ok(v2ShareButton('today', '문장', DATE));
  assert.throws(() => v2ShareButton('friend', '문장', DATE));
  _resetFlags();
});

test('S2 꼴 — 버튼 · 클래스 하나(+궁합 수식) · data-role · data-subject meta · 글자 t(common.share) · 인라인 스타일 0', () => {
  on();
  const a = v2ShareButton('today', '문장', DATE);
  const b = v2ShareButton('couple', '문장', DATE);
  assert.equal(a.tagName, 'BUTTON');
  assert.equal(a.type, 'button');
  assert.equal(a.className, 'v2-share-btn');
  assert.equal(b.className, 'v2-share-btn v2-share-btn--couple');
  for (const x of [a, b]) {
    assert.equal(x.getAttribute('data-role'), 'share');
    assert.equal(x.getAttribute('data-subject'), 'meta');
    assert.equal(x.textContent, 'common.share');
    assert.equal(x.hasAttribute('style'), false);
  }
  _resetFlags();
});

test('S3 흐름 — shared / downloaded / cancelled 토스트 · share 인자 = fileName 하나', async () => {
  on();
  for (const [result, toastWant] of [['shared', ['feedback.shared']], ['downloaded', ['feedback.imageDownloaded']], ['cancelled', []]]) {
    for (const kind of ['today', 'couple']) {
      const log = spies(result);
      const btn = v2ShareButton(kind, '그날의 한 문장', DATE);
      await btn.click();
      assert.equal(log.build.length, 1);
      assert.equal(log.render.length, 1);
      assert.deepEqual(log.render[0].labels.label, kind === 'today' ? 'v2steps.finalLabel' : 'v2steps.coupleShareLabel');
      assert.equal(log.render[0].labels.cta, 'share.sheet.cardCtaAction');
      assert.equal(log.share.length, 1);
      assert.deepEqual(Object.keys(log.share[0]), ['fileName'], 'share 에 fileName 밖의 열쇠가 간다(shareTitle · shareText 금지)');
      assert.deepEqual(log.toast, toastWant, `${kind} ${result}`);
    }
  }
  _setV2ShareDepsForTest();
  _resetFlags();
});

test('S4 일하는 동안 disabled + aria-busy · 두 번째 누름 무시 · 끝나면 풀림', async () => {
  on();
  let release;
  const gate = new Promise((r) => { release = r; });
  const log = spies(() => gate.then(() => 'downloaded'));
  const btn = v2ShareButton('today', '문장', DATE);
  const first = btn.click();
  await Promise.resolve();
  assert.equal(btn.disabled, true);
  assert.equal(btn.getAttribute('aria-busy'), 'true');
  /* 일하는 중 두 번째 누름 — ⛔기다리지 않는다(가드가 없으면 두 번째도 같은 문에 걸려 서로 기다린다 · 0352 D4 뮤테이션 M3c 가 그렇게 멈췄다). */
  const second = btn.click();
  await Promise.resolve();
  assert.equal(log.build.length, 1, '두 번째 누름이 조립을 한 번 더 탔다');
  release();
  await Promise.all([first, second]);
  assert.equal(btn.disabled, false);
  assert.equal(btn.hasAttribute('aria-busy'), false);
  assert.equal(log.share.length, 1);
  _setV2ShareDepsForTest();
  _resetFlags();
});

test('S5 failure: one toast that says to retry (never the thrown text), same label, button alive again, no new element', async () => {
  on();
  for (const where of ['render', 'share', 'build']) {
    const log = spies('downloaded');
    const boom = () => { throw new Error('터짐 — 화면에 나가면 안 되는 글자'); };
    _setV2ShareDepsForTest({
      buildToday: where === 'build' ? boom : (a) => ({ kind: 'today', labelKey: 'k', sentence: a.final, date: a.date }),
      render: where === 'render' ? boom : () => {},
      share: where === 'share' ? () => Promise.reject(new Error('터짐')) : () => Promise.resolve('downloaded'),
      toast: (m) => log.toast.push(m),
      canvas: () => ({}),
    });
    const btn = v2ShareButton('today', '문장', DATE);
    const before = created.length;
    await btn.click();
    assert.deepEqual(log.toast, ['share.failed'], `${where}: a silent failure leaves no next step`);
    assert.equal(btn.textContent, 'common.share');
    assert.equal(btn.disabled, false);
    assert.equal(btn.hasAttribute('aria-busy'), false);
    assert.equal(created.length, before, `${where} 실패에 요소가 새로 생겼다`);
  }
  _setV2ShareDepsForTest();
  _resetFlags();
});

test('S8 포커스 — 키보드로 누른 뒤(포커스 있음) 끝나면 버튼으로 돌아온다 · 성공·실패 둘 다 · 포커스 없던 누름은 안 끌어온다(0355 qa-flow a11y)', async () => {
  on();
  for (const result of ['downloaded', 'fail']) {
    spies(result === 'fail' ? () => Promise.reject(new Error('x')) : 'downloaded');
    const btn = v2ShareButton('today', '문장', DATE);
    btn.focus();
    assert.equal(document.activeElement, btn, '가짜 DOM 자기 시험 — focus() 가 안 먹는다');
    await btn.click();
    assert.equal(document.activeElement, btn, `${result}: 끝난 뒤 포커스가 버튼으로 안 돌아왔다`);
  }
  /* 대조 — 포커스가 다른 데 있던 누름(포인터)은 끝나도 포커스를 가져오지 않는다. */
  spies('downloaded');
  const btn = v2ShareButton('today', '문장', DATE);
  const other = { name: 'other' };
  document.activeElement = other;
  await btn.click();
  assert.equal(document.activeElement, other, '포커스 없던 누름이 포커스를 끌어왔다');
  document.activeElement = null;
  _setV2ShareDepsForTest();
  _resetFlags();
});

test('S9 끝난 직후 누름 무시(쿨다운) — 작업이 메인 스레드를 막는 동안 쌓인 두 번째 Enter 가 끝나자마자 한 번 더 돌던 길 0 · 쿨다운 지나면 다시 돈다(0355 qa-fix)', async () => {
  on();
  let clock = 1000;
  const log = spies('downloaded');
  _setV2ShareDepsForTest({ ...{ buildToday: (a) => { log.build.push(a); return { kind: 'today', labelKey: 'k', sentence: a.final, date: a.date }; } },
    render: () => {}, share: (c, o) => { log.share.push(o); return Promise.resolve('downloaded'); }, toast: () => {}, canvas: () => ({}), now: () => clock });
  const { SHARE_COOLDOWN_MS } = await import('./screens/v2-share-button.js');
  assert.ok(Number.isFinite(SHARE_COOLDOWN_MS) && SHARE_COOLDOWN_MS > 0, '쿨다운 상수가 없다');
  const btn = v2ShareButton('today', '문장', DATE);
  await btn.click();
  assert.equal(log.share.length, 1);
  clock += 1;                                  // 끝난 직후(쌓여 있던 키)
  await btn.click();
  assert.equal(log.share.length, 1, '끝난 직후 누름이 한 번 더 돌았다');
  clock += SHARE_COOLDOWN_MS - 2;              // 아직 안
  await btn.click();
  assert.equal(log.share.length, 1, '쿨다운 안 누름이 돌았다');
  clock += 1;                                  // 끝난 뒤 정확히 쿨다운 = 다시 돈다
  await btn.click();
  assert.equal(log.share.length, 2, '쿨다운 지난 누름이 막혔다(버튼이 죽었다)');
  _setV2ShareDepsForTest();
  _resetFlags();
});

test('S6 조립 인자 = 두 칸뿐 · date = 지을 때 받은 날(누를 때 자정을 넘겨도)', async () => {
  on();
  const RealDate = globalThis.Date;
  for (const kind of ['today', 'couple']) {
    const log = spies('downloaded');
    const btn = v2ShareButton(kind, '그날의 한 문장', DATE);
    /* 누르는 순간의 시계를 다음 날 자정 넘김으로 옮긴다 — 날짜는 그대로여야 한다. */
    globalThis.Date = class extends RealDate {
      constructor(...a) { super(...(a.length ? a : ['2026-10-13T00:05:00+09:00'])); }
      static now() { return new RealDate('2026-10-13T00:05:00+09:00').getTime(); }
    };
    try { await btn.click(); } finally { globalThis.Date = RealDate; }
    const want = kind === 'today' ? { final: '그날의 한 문장', date: DATE } : { story: '그날의 한 문장', date: DATE };
    assert.deepEqual(log.build[0].arg, want);
    assert.equal(log.build[0].rest, 0, '조립에 인자를 둘 이상 넘긴다');
    assert.equal(log.render[0].built.date, DATE);
  }
  _setV2ShareDepsForTest();
  _resetFlags();
});

/** 상대 import 를 따라 닫힘을 만든다(정적 import · export-from · 동적 import 글자). 못 읽는 파일은 던진다. */
function importClosure(entryRel) {
  const IMPORT_RES = [
    /(?:^|[;\s])import\s[^;]*?from\s*['"]([^'"]+)['"]/g,
    /(?:^|[;\s])export\s[^;]*?from\s*['"]([^'"]+)['"]/g,
    /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /(?:^|[;\s])import\s*['"]([^'"]+)['"]/g,
  ];
  const seen = new Set();
  const stack = [resolve(ROOT, entryRel)];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const src = stripComments(readFileSync(f, 'utf8'), f);   // JSDoc 안 import('./types') 같은 말하는 줄은 뺀다
    for (const re of IMPORT_RES) {
      re.lastIndex = 0;
      for (const m of src.matchAll(re)) {
        if (!m[1].startsWith('.')) continue;
        stack.push(resolve(dirname(f), m[1]));
      }
    }
  }
  return [...seen].map((p) => p.slice(ROOT.length + 1).split('\\').join('/')).sort();
}

test('S7 계측 0(D4-4) — 버튼 경로 import 닫힘에 analytics.js 0 · 계측 글자 0', (t) => {
  const closure = importClosure('web/screens/v2-share-button.js');
  t.diagnostic(`[S7] 닫힘 ${closure.length} 파일: ${closure.join(' · ')}`);
  assert.ok(closure.includes('web/v2Share.js') && closure.includes('web/v2ShareCard.js') && closure.includes('web/share.js'), '닫힘 걷기가 틀렸다');
  assert.equal(closure.filter((f) => /analytics/.test(f)).length, 0, 'analytics 가 닫힘에 들어왔다');
  /* 「하는 줄」만 본다 — 주석(stripComments) · 문자열(stripStrings)을 지운 코드에서 낱말을 찾는다(말하는 줄은 안 센다). */
  const NEW = ['web/screens/v2-share-button.js', 'web/v2ShareCard.js', 'web/v2Share.js'];
  const words = ['analytics', 'today_share', 'trackCardShareTap', 'gtag', 'dataLayer'];
  const hits = [];
  for (const f of NEW) {
    const code = stripStrings(stripComments(readFileSync(join(ROOT, f), 'utf8'), f));
    for (const w of words) if (code.includes(w)) hits.push(`${f}: ${w}`);
  }
  t.diagnostic(`[S7] 새 경로 ${NEW.length} 파일(주석·문자열 뺀 코드) × 낱말 ${words.length} · 걸린 것 ${hits.length}`);
  assert.deepEqual(hits, []);
  /* 잣대 자기 시험 — 하는 줄은 잡고 말하는 줄은 안 잡는다. */
  const probe = (s) => words.some((w) => stripStrings(stripComments(s, 'probe')).includes(w));
  assert.equal(probe("import { trackCardShareTap } from '../analytics.js';\ntrackCardShareTap('x');"), true);
  assert.equal(probe("window.gtag('event', 'x');"), true);
  assert.equal(probe("// gtag 0 · analytics 0\nconst a = 'today_share';"), false);
});
