/** RC39 A 5건 회귀: 실제 Chromium + 로컬 파일 응답만 사용(서버 접속 0).
 * 모든 임시 파일/캡처는 RC39 아래. 항목별 독립 컨텍스트, 동시 실행 0.
 * 기존 문구, 저장값, 요청 억제, 오류 위치/접근성, CSS 실측/터치/이동을 검증한다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = process.env.RC40_SETTINGS_OUT ? resolve(ROOT, process.env.RC40_SETTINGS_OUT, 'existing-a') : resolve(ROOT, '_workspace/design/RC39', process.env.A_PHASE === 'red' ? 'a-red' : 'a-green');
const KO = JSON.parse(readFileSync(resolve(ROOT, 'i18n/ko.json'), 'utf8'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });

async function session(t, path = '/public/index.html#/settings') {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true, downloadsPath: OUT }); }
  finally { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }));
  await fixClock(context);
  const api = [], errors = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://yeona.test') return route.abort();
    if (url.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
    if (url.pathname.startsWith('/api/')) {
      api.push(url.pathname + url.search);
      return route.fulfill({ json: { people: [] } });
    }
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    try { return route.fulfill({ body: readFileSync(file), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(() => {
    if (sessionStorage.getItem('design-a-seed')) return;
    for (const [key, value] of Object.entries({ 'lumi:lang': 'ko', 'lumi:anonId': 'anon_design_a', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1985-03-02' })) localStorage.setItem(key, value);
    sessionStorage.setItem('design-a-seed', '1');
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://yeona.test' + path);
  t.after(() => assert.deepEqual(errors, [], 'pageerror 0'));
  return { page, api };
}

async function capture(page, name, data) {
  writeFileSync(resolve(OUT, name + '.json'), JSON.stringify(data, null, 2) + '\n');
  await page.screenshot({ path: resolve(OUT, name + '.png') });
}

async function fieldState(input) {
  return input.evaluate(el => {
    const cap = el.nextElementSibling;
    return { invalid: el.getAttribute('aria-invalid'), described: el.getAttribute('aria-describedby'),
      id: cap?.id, role: cap?.getAttribute('role'), message: cap?.querySelector('.feedback-field-error__msg')?.textContent,
      count: document.querySelectorAll('.feedback-field-error').length, focused: document.activeElement === el };
  });
}

function assertInline(state, message) {
  assert.equal(state.message, message, '입력 바로 뒤의 기존 오류 문구');
  assert.equal(state.count, 1, '오류는 한 곳');
  assert.equal(state.invalid, 'true');
  assert.equal(state.described, state.id);
  assert.equal(state.role, 'alert');
  assert.equal(state.focused, true, '제출 뒤 오류 칸 포커스');
}

test('2-14 합류 빈칸/미완성: 생일 바로 아래 오류, 코드/서버 오류 분리, 요청 0', async t => {
  const { page, api } = await session(t, '/public/join.html');
  const input = page.locator('[data-role="birth"]');
  const submit = page.locator('[data-act="join"]');
  await submit.click();
  // RC39 5a-r1: 코드 누락은 코드 바로 아래 fieldError, 생일/서버 오류 구분은 유지.
  assert.equal(await page.locator('[data-field="code"] .feedback-field-error__msg').textContent(), KO.join.needCode);
  assert.equal(await page.locator('[data-role="codeHint"]').isHidden(), true);
  assert.equal(await page.locator('[data-role="note"]').isHidden(), true);
  await page.locator('[data-role="code"]').fill('123456');
  const before = api.length;
  for (const value of ['', '1990.05']) {
    await input.fill(value);
    await submit.click();
    const state = await fieldState(input);
    await capture(page, value ? '2-14-partial' : '2-14-empty', state);
    assertInline(state, KO.birth.fillAll);
    assert.equal(await page.locator('[data-role="note"]').isHidden(), true);
    assert.equal(api.length, before, '잘못된 입력은 요청을 만들지 않는다');
  }
  await input.fill('1990.05.17');
  assert.equal(await page.locator('.feedback-field-error').count(), 0);
  assert.equal(await input.getAttribute('aria-invalid'), null);
  await submit.click();
  await page.locator('[data-role="note"]:visible').waitFor();
  assert.ok(api.length > before, '유효 입력은 기존 요청 경로 사용');
  assert.equal(await page.locator('.feedback-field-error').count(), 0, '서버 응답 오류는 생일 오류가 아니다');
});

test('3-6 토스트: 360/390/430/480/599/600/1280에서 앱 안 중앙, 이동 시 제거', async t => {
  const { page } = await session(t);
  await page.locator('[data-row="birth"]').waitFor();
  await page.evaluate(async () => {
    const { toast } = await import('/web/ui/feedback/toast.js');
    const { t } = await import('/web/i18nClient.js');
    toast(t('feedback.saved'), { duration: 60000 });
  });
  const measurements = [];
  for (const width of [1280, 360, 390, 430, 480, 599, 600]) {
    await page.setViewportSize({ width, height: 844 });
    const rect = await page.locator('.feedback-toast-host').boundingBox();
    const expected = Math.min(width - 32, width >= 600 ? 398 : 448);
    measurements.push({ width, rect, expected });
    await capture(page, '3-6-' + width, measurements);
    assert.ok(Math.abs(rect.width - expected) < 1, `${width}: 폭 ${rect.width}, 기대 ${expected}`);
    assert.ok(Math.abs(rect.x + rect.width / 2 - width / 2) < 1, '중앙 정렬');
  }
  assert.equal(await page.locator('.feedback-toast__msg').textContent(), KO.feedback.saved);
  await page.evaluate(() => { location.hash = '#/legal/terms'; });
  await page.getByRole('link', { name: KO.common.back, exact: true }).waitFor();
  assert.equal(await page.locator('.feedback-toast').count(), 0, '기존 이동 시 제거 유지');
});

async function checkHit(page, locator) {
  return locator.evaluate(el => {
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect(), css = getComputedStyle(el, '::after');
    const box = [r.width, r.height];
    const hits = [-22, 22].map(dy => {
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2 + dy);
      return hit === el || el.contains(hit);
    });
    const hasClass = el.classList.contains('tap-hit');
    el.classList.remove('tap-hit');
    const plain = el.getBoundingClientRect();
    const plainBox = [plain.width, plain.height];
    if (hasClass) el.classList.add('tap-hit');
    return { box, plainBox, hits, hasClass, minWidth: css.minWidth, minHeight: css.minHeight };
  });
}

function assertHit(state) {
  assert.equal(state.hasClass, true, '기존 tap-hit 적용');
  assert.deepEqual(state.box, state.plainBox, '보이는 박스 불변');
  assert.deepEqual(state.hits, [true, true], '보이는 박스 바깥 위/아래 실제 hit-test');
}

test('3-13 터치 리추얼 뒤로: 보이는 박스 불변, 확장 영역 클릭으로 기존 이동', async t => {
  const { page } = await session(t, '/public/index.html#/ritual');
  const back = page.locator('[data-act="back"]');
  await back.waitFor();
  for (const width of [360, 390, 430, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const state = await checkHit(page, back);
    await capture(page, '3-13-' + width, state);
    assertHit(state);
    assert.equal(state.minWidth, '48px');
    assert.equal(state.minHeight, '48px');
  }
  const r = await back.boundingBox();
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2 + 22);
  await page.waitForFunction(() => location.hash !== '#/ritual');
});

test('5-5 설정 생일: 빈칸/미완성/미래/없는 날/국가 하한 전부 인라인, 저장값·성공 note 유지', async t => {
  const { page, api } = await session(t);
  await page.locator('[data-row="birth"]').click();
  const slot = page.locator('[data-slot="birth"]');
  const input = slot.locator('input[inputmode="numeric"]');
  const save = slot.getByRole('button', { name: KO.common.save, exact: true }); // RC40 취소/저장 두 버튼
  const before = api.length;
  const cases = [['', KO.today.needBirth], ['1990.05', KO.birth.fillAll], ['2027.01.01', KO.birth.future],
    ['1990.02.31', KO.birth.invalidDay.replace('{year}', '1990').replace('{month}', '2').replace('{days}', '28')],
    ['2020.01.01', KO.onboarding.tooYoung.replace('{age}', '13')], ['2014.08.05', KO.onboarding.tooYoung.replace('{age}', '13')]];
  for (const [i, [value, message]] of cases.entries()) {
    await input.fill(value);
    await save.click();
    const state = await fieldState(input);
    await capture(page, '5-5-' + i, state);
    assertInline(state, message);
    assert.equal(await slot.locator('.form-note').isHidden(), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), '1985-03-02');
    assert.equal(api.length, before, '오류 저장 요청 0');
  }
  await input.fill('1990.05.17');
  assert.equal(await page.locator('.feedback-field-error').count(), 0);
  await save.click();
  assert.equal(await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), '1990-05-17');
  assert.equal(await slot.locator('.form-note').textContent(), KO.settings.selfBirthSaved);
  assert.equal(await slot.locator('.form-note').isVisible(), true);
});

test('5-7 뒤로 약관/개인정보: 기존 텍스트·href·박스 유지, 확장 터치로 설정 이동', async t => {
  const { page } = await session(t);
  await page.locator('[data-row="birth"]').waitFor();
  for (const route of ['terms', 'privacy']) {
    await page.evaluate(r => { location.hash = '#/legal/' + r; }, route);
    const back = page.getByRole('link', { name: KO.common.back, exact: true });
    await back.waitFor();
    assert.equal(await back.textContent(), KO.common.back);
    assert.equal(await back.getAttribute('href'), '#/settings');
    for (const width of [360, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      const state = await checkHit(page, back);
      await capture(page, '5-7-' + route + '-' + width, state);
      assertHit(state);
    }
    const r = await back.boundingBox();
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2 + 22);
    await page.locator('[data-row="birth"]').waitFor();
    assert.equal(new URL(page.url()).hash, '#/settings');
  }
});
