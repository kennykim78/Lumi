import { browserTodayDriver, walkTodayCards } from '../tools/_today-walk.mjs';
/** RC39 BOOT/SHARE: 파일 응답만 사용. 날짜·anonId 고정, 실측 원자료 3회 동일.
 * 실서버/DB/CSP 응답·실기기 공유 시트·90px 초과 토스트는 미관측.
 */
import test from 'node:test';
import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';
import { stillPage } from './stillHarness.js';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = process.env.RC40_SETTINGS_OUT ? resolve(ROOT, process.env.RC40_SETTINGS_OUT, 'existing-bootshare') : resolve(ROOT, '_workspace/design/RC39/bootshare');
const dict = lang => JSON.parse(readFileSync(resolve(ROOT, `i18n/${lang}.json`), 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });

async function session(t, { lang = 'ko', path = '/public/index.html', width = 390, js = true, intercept = async () => false, holdEntry = false, timed = false, shareOn = false } = {}) {
  const prior = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ headless: true, downloadsPath: OUT }); }
  finally { for (const [k, v] of Object.entries(prior)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width, height: 844 }, locale: `${lang}-${lang === 'vi' ? 'VN' : 'KR'}`, serviceWorkers: 'block', javaScriptEnabled: js }));
  await stillPage(context);
  await fixClock(context);
  let release;
  const held = new Promise(ok => { release = ok; });
  t.after(release);
  await context.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin !== 'http://yeona.test') return route.abort();
    if (await intercept(route, u)) return;
    if (u.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
    if (u.pathname.startsWith('/api/')) return route.fulfill({ json: { people: [] } });
    if (holdEntry && /^\/web\/(app|join)\.js$/.test(u.pathname)) await held;
    const file = resolve(ROOT, '.' + decodeURIComponent(u.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    try { return route.fulfill({ body: earlierTodayConfig(file, readFileSync(file)), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(({ lang, shareOn, oldVn }) => {
    localStorage.setItem('lumi:lang', lang); localStorage.setItem('lumi:anonId', 'rc39-bootshare-fixed');
    localStorage.setItem('lumi:ageConfirmed', '1'); localStorage.setItem('lumi:selfBirth', '1990-05-17');
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2EntryScreens: false, ageOneTap: false, ...(lang === 'vi' ? oldVn : {}), ...(shareOn ? { v2Share: true } : {}) }));
    // 해당 신호가 실제로 타이머·리스너를 해제했는지 관측한다(구현 상태를 수입하지 않는다).
    window.__guardTimers = new Set(); window.__guardErrors = new Set(); window.__guardDcl = new Set();
    const later = window.setTimeout, cancel = window.clearTimeout;
    window.setTimeout = function (f, ms, ...args) {
      let id; const guard = !window.__boot && ms > 1000 && ms <= 20000;
      id = later(() => { __guardTimers.delete(id); f(...args); }, ms);
      if (guard) __guardTimers.add(id); return id;
    };
    window.clearTimeout = function (id) { __guardTimers.delete(id); return cancel(id); };
    const add = window.addEventListener, rem = window.removeEventListener;
    window.addEventListener = function (type, fn, opts) { if (type === 'error' && opts === true) __guardErrors.add(fn); return add.call(this, type, fn, opts); };
    window.removeEventListener = function (type, fn, opts) { __guardErrors.delete(fn); return rem.call(this, type, fn, opts); };
    const da = document.addEventListener, dr = document.removeEventListener;
    document.addEventListener = function (type, fn, opts) { if (type === 'DOMContentLoaded') __guardDcl.add(fn); return da.call(this, type, fn, opts); };
    document.removeEventListener = function (type, fn, opts) { __guardDcl.delete(fn); return dr.call(this, type, fn, opts); };
  }, { lang, shareOn, oldVn: OLD_VN_FLAGS });
  const page = await context.newPage();
  if (timed) {
    await page.clock.install({ time: new Date('2026-08-05T00:00:00Z') });
    await page.clock.pauseAt(new Date('2026-08-05T00:00:01Z'));
  }
  page.setDefaultTimeout(12000);
  await page.goto('http://yeona.test' + path, { waitUntil: holdEntry ? 'commit' : 'load' });
  return { page, context, release };
}

test('RC39 G1 생성물 최신성·입력 누락/중복/변조는 실패', async () => {
  assert.ok(existsSync(resolve(ROOT, 'tools/boot-guard-gen.mjs')), '무의존 생성기가 없다');
  const { generate, replaceBlock } = await import('../tools/boot-guard-gen.mjs');
  const generated = generate();
  for (const file of ['public/index.html', 'public/join.html']) {
    const html = readFileSync(resolve(ROOT, file), 'utf8');
    assert.equal(replaceBlock(html, 'head', generated.head), html);
    assert.equal(replaceBlock(html, 'body', generated.body), html);
    assert.ok(html.indexOf('id="boot-guard-script"') < html.indexOf('href="./assets/tokens.css'));
    assert.match(html, /<noscript>[\s\S]*lang="ko"[\s\S]*lang="vi"[\s\S]*<\/noscript>/);
    const stale = html.replace('id="boot-guard"', 'id="stale-guard"');
    assert.notEqual(replaceBlock(stale, 'body', generated.body), stale, '낡은 생성물을 놓친다');
    assert.throws(() => replaceBlock(html.replace('boot-guard:head:begin', 'missing'), 'head', generated.head));
    assert.throws(() => replaceBlock(html + '<!-- boot-guard:head:begin -->', 'head', generated.head));
  }
  const source = readFileSync(resolve(ROOT, '_workspace/design/RC39/src/RC39-boot-states.dc.html'), 'utf8');
  assert.throws(() => generate({ design: source.replace('data-role="frag-head"', 'data-role="missing"') }));
  const tokens = readFileSync(resolve(ROOT, 'public/assets/tokens.css'), 'utf8');
  assert.notEqual(generate({ tokens: tokens.replace('--color-bg: #FBFAF7', '--color-bg: #FFFFFF') }).head, generated.head);
  const ko = dict('ko'); ko.common.retry += '!';
  assert.notEqual(generate({ ko }).head, generated.head);
});

test('RC39 B1 모듈/CSS/빈 사전/boot 거부 → 즉시 실패, 접근성·재시도·join 달 0', async t => {
  for (const kind of ['module', 'base', 'tokens', 'dict', 'reject']) for (const path of ['/public/index.html', '/public/join.html']) {
    const lang = kind === 'dict' ? 'vi' : 'ko';
    const { page } = await session(t, { lang, path, width: kind === 'base' ? 1280 : 390, intercept: async (r, u) => {
      if (kind === 'module' && /^\/web\/(app|join)\.js$/.test(u.pathname)) { await r.abort(); return true; }
      if (['base', 'tokens'].includes(kind) && u.pathname === `/public/assets/${kind}.css`) { await r.abort(); return true; }
      if (kind === 'dict' && u.pathname.startsWith('/i18n/')) { await r.fulfill({ json: {} }); return true; }
      if (kind === 'reject' && /^\/web\/(app|join)\.js$/.test(u.pathname)) {
        const body = readFileSync(resolve(ROOT, '.' + u.pathname), 'utf8').replace('const i18nReady = initI18n();', "const i18nReady = Promise.reject(new Error('forced boot rejection')); initI18n();");
        await r.fulfill({ contentType: MIME['.js'], body }); return true;
      }
      return false;
    } });
    const box = page.locator('#boot-guard');
    await box.waitFor({ state: 'visible' });
    assert.equal(await box.getAttribute('role'), 'alert', `${kind} ${path}`);
    const d = dict(lang);
    assert.equal(await box.locator('h1').textContent(), d.boot.loadFailed);
    assert.equal(await box.locator('button').textContent(), d.common.retry);
    assert.ok((await box.locator('button').boundingBox()).height >= 48);
    assert.equal(await box.locator('button').evaluate(n => n.closest('[aria-hidden="true"]') === null && getComputedStyle(n).pointerEvents !== 'none'), true);
    assert.equal(await page.evaluate(() => __boot.ready()), false, '오류 뒤 앱 렌더 금지');
    assert.equal(await page.evaluate(() => __guardTimers.size), 0);
    assert.equal(await page.evaluate(() => __guardErrors.size), 0);
    assert.equal(await page.locator('#app > :not(.c1b-intro)').count(), 0, '실패 뒤 앱 화면을 그리지 않는다');
    assert.equal(await page.locator('.viewport-notice').count(), 0, 'PC 안내도 그리지 않는다');
    if (kind === 'tokens') for (const target of [box, box.locator('button')]) assert.ok((await target.evaluate(n => getComputedStyle(n).fontFamily)).startsWith('-apple-system'));
    if (path.includes('join')) assert.equal(await page.locator('.mascot--moon').count(), 0);
    if (kind === 'module' && path.includes('index')) {
      await box.locator('button').focus(); assert.equal(await box.locator('button').evaluate(n => n === document.activeElement), true);
      const navigation = page.waitForEvent('framenavigated'); await page.keyboard.press('Enter'); await navigation;
    }
    await page.screenshot({ path: resolve(OUT, `${kind}-${path.includes('join') ? 'join' : 'index'}.png`) });
    await page.context().browser().close();
  }
});

test('RC39 B2 8/20초·늦은 실제 부팅 회복·타이머 해제·준비 뒤 오류 무시', async t => {
  for (const path of ['/public/index.html', '/public/join.html']) {
    const { page, release } = await session(t, { path, holdEntry: true, timed: true });
    await page.waitForFunction(() => window.__boot);
    assert.equal(await page.evaluate(() => __guardTimers.size), 2, '8/20초 타이머 둘 관측');
    const since = await page.evaluate(() => performance.now());
    await page.clock.runFor(Math.max(0, 7990 - since));
    assert.equal(await page.locator('#boot-guard').isVisible(), false);
    await page.clock.runFor(20);
    assert.equal(await page.locator('#boot-guard').getAttribute('role'), 'status');
    assert.equal(await page.locator('#boot-guard p').textContent(), dict('ko').common.loading);
    await page.clock.runFor(11990);
    assert.equal(await page.locator('#boot-guard').getAttribute('role'), 'alert');
    assert.equal(await page.locator('#boot-guard h1').textContent(), dict('ko').boot.loadFailed);
    assert.equal(await page.evaluate(() => __guardTimers.size), 0);
    assert.equal(await page.evaluate(() => __guardErrors.size), 1, '시간 실패 뒤 늦은 실제 오류는 계속 감시');
    release();
    await page.locator('#boot-guard').waitFor({ state: 'detached' });
    if (path.includes('join')) await page.locator('.join-form input[data-role="birth"]').waitFor();
    else await page.locator('[data-act="enterCode"]').waitFor();
    assert.equal(await page.evaluate(() => __guardDcl.size), 0);
    assert.equal(await page.evaluate(() => __guardErrors.size), 0);
    assert.equal(await page.locator('.onboarding-profile').count(), 0);
    await page.evaluate(() => { const n = document.createElement('script'); n.src = '/web/app.js'; n.dispatchEvent(new Event('error')); __boot.fail(); });
    await page.clock.runFor(25000);
    assert.equal(await page.locator('#boot-guard').count(), 0);
    await page.context().browser().close();
  }
});

test('RC39 B3 사전 KO 폴백 허용·정상 완료는 8초 전에 해제', async t => {
  const { page } = await session(t, { lang: 'vi', intercept: async (r, u) => {
    if (u.pathname === '/i18n/vi.json') { await r.fulfill({ json: {} }); return true; } return false;
  } });
  assert.equal(await page.evaluate(() => typeof window.__boot), 'object', '실제 준비 신호가 없다');
  await page.locator('#boot-guard').waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => __guardTimers.size), 0);
  assert.equal(await page.evaluate(() => __guardErrors.size), 0);
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute('data-boot')), false);
});

test('RC39 B4 실제 noscript 양국 문구·독립 렌더(외부 자산 전부 실패)', async t => {
  for (const js of [false, true]) for (const path of ['/public/index.html', '/public/join.html']) {
    const { page } = await session(t, { js, path, width: 360, intercept: async (r, u) => {
      if (u.pathname !== path) { await r.abort(); return true; } return false;
    } });
    if (!js) {
      for (const lang of ['ko', 'vi']) assert.equal(await page.locator(`noscript p[lang="${lang}"]`).innerText(), dict(lang).boot.jsRequired);
    } else {
      await page.locator('#boot-guard').waitFor({ state: 'visible' });
      assert.equal(await page.locator('#boot-guard h1').textContent(), dict('ko').boot.loadFailed);
    }
    const sample = () => page.evaluate(() => ({ overflow: document.documentElement.scrollWidth > innerWidth, bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily, moon: [...document.querySelectorAll('.mascot--moon')].map(n => ({ w: n.getBoundingClientRect().width, h: n.getBoundingClientRect().height })) }));
    const samples = [await sample(), await sample(), await sample()];
    assert.deepEqual(samples[1], samples[0]); assert.deepEqual(samples[2], samples[0]);
    assert.equal(samples[0].overflow, false); assert.equal(samples[0].bg, 'rgb(251, 250, 247)');
    assert.equal(samples[0].font.includes('Noto'), false);
    assert.equal(samples[0].moon.length, path.includes('join') ? 0 : 1);
    await page.screenshot({ path: resolve(OUT, `independent-${js}-${path.includes('join') ? 'join' : 'index'}.png`) });
    await page.context().browser().close();
  }
});

async function todayEnd(page) {
  await page.locator('[data-instrument]').first().waitFor();
  await page.locator('.v2-step__next').first().click();
  await page.locator('.v2-step--2 .v2-step__act').first().click();
  await page.locator('.v2-step__to3').first().click();
  await walkTodayCards(browserTodayDriver(page));
  await page.locator('.v2-step__to4:visible').first().click();
  await page.locator('.v2-step--4').waitFor({ state: 'visible' });
}

test('RC39 S1 실제 스크롤 끝·ko/vi·360/390/PC·115%·48px 전체 노출·설정 링크 제외', async t => {
  for (const lang of ['ko', 'vi']) for (const width of [360, 390, 1280]) for (const scale of [1, 1.15]) {
    const { page } = await session(t, { lang, width, path: '/public/index.html#/v2/today', shareOn: true });
    await todayEnd(page);
    assert.equal(await page.locator('[data-role="share"]').count(), 1);
    await page.evaluate(async scale => {
      const { toast } = await import('/web/ui/feedback/toast.js'); const { t } = await import('/web/i18nClient.js');
      toast(t('feedback.imageDownloaded'), { duration: 30000 });
      if (scale !== 1) {
        const msg = document.querySelector('.feedback-toast__msg');
        const css = getComputedStyle(msg); msg.style.fontSize = `${parseFloat(css.fontSize) * scale}px`; msg.style.lineHeight = `${parseFloat(css.lineHeight) * scale}px`;
      }
      window.scrollTo(0, document.scrollingElement.scrollHeight);
    }, scale);
    await page.locator('.feedback-toast.is-open').waitFor();
    const samples = [];
    for (let n = 0; n < 3; n++) samples.push(await page.evaluate(() => {
      const home = document.querySelector('[data-role="goHome"]'), toast = document.querySelector('.feedback-toast'), msg = toast.querySelector('.feedback-toast__msg');
      const h = home.getBoundingClientRect(), b = toast.getBoundingClientRect();
      const setting = document.createElement('a'); setting.className = 'v2-step__home-link'; setting.href = '#/settings'; home.parentNode.append(setting);
      const reserved = getComputedStyle(setting).marginBottom; setting.remove();
      return { height: h.height, top: h.top, bottom: h.bottom, toastTop: b.top, toastHeight: b.height, reserve: getComputedStyle(home).marginBottom, reserved, remaining: document.scrollingElement.scrollHeight - innerHeight - scrollY, lines: Math.round(msg.getBoundingClientRect().height / parseFloat(getComputedStyle(msg).lineHeight)), clipped: msg.scrollHeight > msg.clientHeight + 1, pointer: getComputedStyle(toast).pointerEvents };
    }));
    assert.deepEqual(samples[1], samples[0]); assert.deepEqual(samples[2], samples[0]);
    const g = samples[0];
    writeFileSync(resolve(OUT, `share-${lang}-${width}-${scale}.json`), JSON.stringify(samples, null, 2));
    assert.ok(Math.abs(g.remaining) <= 1, '실제 스크롤 끝');
    assert.ok(g.height >= 48 && g.top >= 0 && g.bottom <= g.toastTop, JSON.stringify(g));
    assert.ok(g.toastHeight <= 90); assert.equal(g.reserve, '48px'); assert.equal(g.reserved, '0px');
    assert.equal(g.clipped, false); assert.equal(g.pointer, 'none');
    await page.screenshot({ path: resolve(OUT, `share-${lang}-${width}-${scale}.png`) });
    await page.context().browser().close();
  }
});

test('RC39 S2 메시지 두 줄=4초·한 줄=2.5초·명시 duration 우선·큐·액션', async t => {
  const { page } = await session(t, { width: 360, lang: 'vi', path: '/public/index.html#/settings', timed: true });
  await page.locator('#boot-guard').waitFor({ state: 'detached' });
  await page.addStyleTag({ content: '.feedback-toast__msg { font-size:calc(var(--type-body-size) * 1.15); line-height:calc(var(--type-body-line) * 1.15); }' });
  await page.evaluate(async () => {
    const later = window.setTimeout; window.__toastDelays = [];
    window.setTimeout = (fn, ms, ...args) => { __toastDelays.push(ms); return later(fn, ms, ...args); };
    const { toast } = await import('/web/ui/feedback/toast.js'); const { t } = await import('/web/i18nClient.js'); toast(t('feedback.imageDownloaded')); toast(t('feedback.saved'));
  });
  assert.equal(await page.locator('.feedback-toast__msg').evaluate(n => Math.round(n.getBoundingClientRect().height / parseFloat(getComputedStyle(n).lineHeight))), 2);
  assert.equal(await page.evaluate(() => __toastDelays[0]), 4000, '두 줄 기본 시간');
  await page.clock.runFor(2600);
  assert.equal(await page.locator('.feedback-toast__msg').textContent(), dict('vi').feedback.imageDownloaded);
  await page.clock.runFor(1601);
  assert.equal(await page.locator('.feedback-toast__msg').textContent(), dict('vi').feedback.saved);
  assert.equal(await page.evaluate(() => __toastDelays.at(-1)), 2500, '한 줄 기본 시간');
  await page.clock.runFor(2701); assert.equal(await page.locator('.feedback-toast').count(), 0);
  await page.evaluate(async () => { const { toast } = await import('/web/ui/feedback/toast.js'); const { t } = await import('/web/i18nClient.js'); toast(t('feedback.imageDownloaded'), { duration: 6000, action: { label: t('common.retry'), onAct: () => { window.__retried = true; } } }); });
  assert.equal(await page.evaluate(() => __toastDelays.at(-1)), 6000, '명시 시간 우선');
  await page.clock.runFor(4200); assert.equal(await page.locator('.feedback-toast').count(), 1);
  assert.equal(await page.locator('.feedback-toast').evaluate(n => getComputedStyle(n).pointerEvents), 'auto');
  assert.ok((await page.locator('.feedback-toast__action').boundingBox()).height >= 48);
  await page.locator('.feedback-toast__action').click(); assert.equal(await page.evaluate(() => __retried), true);
  await page.clock.runFor(201); assert.equal(await page.locator('.feedback-toast').count(), 0);
});

test('RC39 P1 오늘 팩 실패: alert·48px 재시도·홈·실제 재시도 회복', async t => {
  let fail = true;
  const { page } = await session(t, { path: '/public/index.html#/v2/today', intercept: async (r, u) => {
    if (fail && /\/content\/.*\/_v2\/.*\.json$/.test(u.pathname)) { await r.fulfill({ status: 503, json: {} }); return true; } return false;
  } });
  const retry = page.locator('[data-act="v2-pack-retry"]'); await retry.waitFor();
  assert.equal(await page.locator('.v2-steps__body [role="alert"]').textContent(), dict('ko').v2steps.packMissing);
  for (const target of [retry, page.locator('[data-role="pack-home"]')]) assert.ok((await target.boundingBox()).height >= 48);
  assert.equal(await page.locator('[data-role="pack-home"]').getAttribute('href'), '#/');
  assert.equal(await retry.evaluate(n => getComputedStyle(n).borderTopColor), 'rgb(140, 135, 127)');
  fail = false; await retry.click(); await page.locator('[data-step="1"]').waitFor();
  assert.equal(await retry.count(), 0); assert.equal(await page.locator('[data-role="pack-home"]').count(), 0);
});
