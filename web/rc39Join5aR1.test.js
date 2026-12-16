/** RC39 JOIN 5a-r1: 실제 Chrome, 로컬 파일/고정 API 응답만(외부 접속 0).
 * A/B/C/D, ko/vi, 360/390/1280. 날짜·anonId·방·언어 고정, 원자료 3회 비교.
 * 미관측: 실서버/DB, 네이티브 키보드, 번역 검수. PNG는 치수/동반 원자료만 비교.
 */
import test from 'node:test';
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = process.env.RC40_SETTINGS_OUT ? resolve(ROOT, process.env.RC40_SETTINGS_OUT, 'existing-join') : resolve(ROOT, '_workspace/design/RC39', process.env.JOIN_PHASE === 'red' ? 'join-red' : 'join-green');
const dict = lang => JSON.parse(readFileSync(resolve(ROOT, `i18n/${lang}.json`), 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });

async function session(t, lang, state) {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ headless: true, downloadsPath: OUT }); }
  finally { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }));
  await fixClock(context);
  const requests = [], errors = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://yeona.test') return route.abort();
    if (url.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
    if (url.pathname.startsWith('/api/')) {
      requests.push(url.pathname + url.search);
      if (url.pathname.endsWith('/room.php')) return route.fulfill({ json: state === 'link'
        ? { id: 'join-fixed', code: '482619', kind: 'party', hostId: 'host', members: [], closeFriends: false }
        : { error: state === 'expired' ? 'room_expired' : 'room_not_found' } });
      return route.fulfill({ json: {} });
    }
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    try { return route.fulfill({ body: readFileSync(file), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(lang => { localStorage.setItem('lumi:lang', lang); localStorage.setItem('lumi:anonId', 'join-fixed'); }, lang);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, [], 'pageerror 0'));
  await page.goto('http://yeona.test/public/join.html' + (state === 'nocode' ? '' : '?room=join-fixed'));
  await page.locator(state === 'nocode' || state === 'link' ? '.join-form' : '#app h1').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return { page, requests };
}

test('JOIN-1 정본 신규 키 둘과 기존 복구 버튼 문구를 ko/vi 그대로 잠금', () => {
  for (const [lang, device, ttl] of [
    ['ko', '내 기기에서 합류하기', '방은 만든 뒤 6시간이 지나면 사라져요.'],
    ['vi', '[VI-TODO] Tham gia trên thiết bị của tôi', '[VI-TODO] Phòng sẽ hết hạn sau 6 giờ kể từ khi tạo.'],
  ]) {
    const d = beforeViFill(`i18n/${lang}.json`, dict(lang));
    assert.equal(d.join.mode.device, device);
    assert.equal(d.join.ttlGeneral, ttl);
    assert.equal(d.join.mode.code, lang === 'ko' ? '코드로 들어가기' : 'Vào bằng mã');
  }
});

test('JOIN-2 B 빈칸/입력/오류 교체·접근성·홈 복구·잘못된 입력 요청 0', async t => {
  for (const lang of ['ko', 'vi']) {
    const { page, requests } = await session(t, lang, 'nocode'), d = dict(lang);
    const input = page.locator('[data-role="code"]'), hint = page.locator('[data-role="codeHint"]');
    assert.equal(await input.getAttribute('placeholder'), '');
    assert.equal(await hint.textContent(), d.join.codeHint);
    assert.equal(await input.getAttribute('aria-describedby'), await hint.getAttribute('id'));
    assert.equal(await page.locator('[data-role="modes"]').count(), 0);
    assert.equal(await page.locator('.join-form__ttl').textContent(), d.join.ttlGeneral);
    const home = page.getByRole('link', { name: d.common.goHome, exact: true });
    assert.ok((await home.boundingBox()).height >= 48);
    const before = requests.length;
    await page.locator('[data-act="join"]').click();
    const error = page.locator('.feedback-field-error');
    assert.equal(await error.textContent(), '!' + d.join.needCode);
    assert.equal(await hint.isHidden(), true);
    assert.equal(await input.getAttribute('aria-invalid'), 'true');
    assert.equal(await input.getAttribute('aria-describedby'), await error.getAttribute('id'));
    assert.equal(await page.locator('[data-role="note"]').isHidden(), true);
    assert.equal(await input.evaluate(el => el === document.activeElement), true);
    await page.screenshot({ path: resolve(OUT, `nocode-error-${lang}.png`) });
    await input.fill('4826');
    assert.equal(await error.count(), 0);
    assert.equal(await hint.isVisible(), true);
    assert.equal(await input.getAttribute('aria-invalid'), null);
    assert.equal(await input.getAttribute('aria-describedby'), await hint.getAttribute('id'));
    await input.fill('482619');
    await page.locator('[data-act="join"]').click();
    assert.equal(await page.locator('.feedback-field-error__msg').textContent(), d.birth.fillAll);
    assert.equal(requests.length, before, '빈 코드/생일은 요청 0');
    assert.match(await home.getAttribute('href'), /index\.html#\/$/);
    await home.click();
    assert.equal(new URL(page.url()).pathname, '/public/index.html');
  }
});

test('JOIN-3 A/D 및 B: 360/390/1280 ko/vi, 3회 전체 원자료 동일·TTL 첫 줄·세그먼트·64px 코드·PC 빈 띠 0', async t => {
  const raw = [];
  for (const state of ['link', 'nocode']) for (const lang of ['ko', 'vi']) {
    const { page, requests } = await session(t, lang, state), d = dict(lang), runs = [];
    for (let run = 0; run < 3; run++) {
      const rows = [];
      for (const width of [360, 390, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate(() => scrollTo(0, 0));
        const row = await page.evaluate(() => {
          const css = el => { const s = getComputedStyle(el), r = el.getBoundingClientRect(); return { x:r.x,y:r.y,w:r.width,h:r.height, size:s.fontSize,line:s.lineHeight,color:s.color,align:s.textAlign,border:s.borderColor,shadow:s.boxShadow }; };
          const ttl = document.querySelector('.join-form__ttl'), modes = [...document.querySelectorAll('[data-act="mode"]')];
          return { overflow: document.documentElement.scrollWidth > innerWidth, header:css(document.querySelector('.join-form__header')), app:css(document.querySelector('#app')),
            ttl: ttl && css(ttl), dot:ttl && css(ttl.firstElementChild), code:css(document.querySelector('.join-form__code')),
            modes:modes.map(el=>({ box:css(el), label:css(el.children[0]), hint:css(el.children[1]), text:el.textContent.trim() })),
            small:[...document.querySelectorAll('.join-form button,.join-form a,.join-form label')].filter(el=>el.getBoundingClientRect().height < 48).map(el=>el.outerHTML) };
        });
        rows.push({ width, ...row });
        assert.equal(row.overflow, false);
        assert.deepEqual(row.small, []);
        assert.ok(row.ttl, 'TTL 줄 존재');
        assert.equal(row.ttl.size, '13px'); assert.equal(row.ttl.line, '18px'); assert.equal(row.ttl.align, 'left');
        assert.equal(row.dot.y - row.ttl.y, 6.5);
        assert.equal(row.code.h, 64);
        if (width === 1280) { assert.equal(row.header.y, 0); assert.equal(row.app.w, 430); }
        if (state === 'link') {
          assert.equal(row.modes.length, 2); assert.equal(row.modes[0].box.h, row.modes[1].box.h);
          for (const m of row.modes) { assert.ok(m.box.h >= 56); assert.equal(m.label.size, '14px'); assert.equal(m.label.line, '18px'); assert.equal(m.hint.size, '13px'); assert.equal(m.hint.line, '18px'); assert.equal(m.box.shadow, 'none'); }
          assert.ok(row.modes[0].text.startsWith(d.join.mode.device));
          assert.equal(await page.locator('.join-form__code').textContent().then(s=>s.trim()), '482619');
          assert.equal(await page.locator('.join-form__ttl').textContent(), d.party.ttlNotice);
        } else assert.equal(row.modes.length, 0);
        if (run === 0) await page.screenshot({ path: resolve(OUT, `${state}-${lang}-${width}.png`) });
      }
      runs.push(rows);
    }
    assert.deepEqual(runs[1], runs[0]); assert.deepEqual(runs[2], runs[0]);
    assert.equal(requests.filter(s=>s.includes('/room.php')).length, state === 'link' ? 1 : 0, '방 확인 요청 증가 0');
    raw.push({ state, lang, runs });
  }
  writeFileSync(resolve(OUT, 'measurements.json'), JSON.stringify(raw, null, 2) + '\n');
});

test('JOIN-4 C 없는 방/만료: 일반 TTL + 본문 + 코드 복구/홈, 폼 교체 후 코드 입력으로 복구', async t => {
  for (const lang of ['ko', 'vi']) for (const state of ['gone', 'expired']) {
    const { page } = await session(t, lang, state), d = dict(lang);
    const paragraphs = await page.locator('#app p').allTextContents();
    assert.deepEqual(paragraphs, [d.join.ttlGeneral, d.join.gone.body]);
    assert.equal(await page.locator('.join-form').count(), 0);
    assert.equal(await page.locator('#app h1').textContent(), state === 'gone' ? d.join.error.notFound : d.join.error.expired);
    await page.screenshot({ path: resolve(OUT, `${state}-${lang}.png`) });
    await page.getByRole('button', { name: d.join.mode.code, exact: true }).click();
    await page.locator('[data-role="code"]').waitFor();
    assert.equal(new URL(page.url()).searchParams.has('room'), false);
    assert.equal(await page.locator('[data-role="modes"]').count(), 0);
    assert.equal(await page.locator('.join-form__ttl').textContent(), d.join.ttlGeneral);
  }
});
