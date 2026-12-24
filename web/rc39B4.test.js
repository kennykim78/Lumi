/** RC39 B4: 로컬 파일 응답만 사용(서버/DB 접속 0).
 * 관측: 실제 Chromium의 폼/로스터, ko/vi, 360/390, 합류 후 첫 get/실패 복구.
 * 미관측: 실제 서버 계약, pair/v2 실서비스, 번역 확정. 측정은 같은 고정 시각에서 3회 원자료 비교.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';
import { beforeViRosterName } from '../tools/measure/0508-vi-roster-name.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = resolve(ROOT, '_workspace/design/RC39', process.env.B4_PHASE === 'red' ? 'b4-red' : 'b4-green');
const dict = lang => JSON.parse(readFileSync(resolve(ROOT, `i18n/${lang}.json`), 'utf8'));
// Approved waiting room words (mock-group frames 167/168) are Korean only: Vietnam paused (Kenny 12/22).
// Exact keys, shown through the ko fallback; remove them on resume.
const KO_ONLY = ['party.seatWaiting'];
const shown = (lang, path) => {
  const [group, name] = path.split('.');
  if (lang === 'ko' || !KO_ONLY.includes(path)) return dict(lang)[group][name];
  assert.ok(!(name in dict(lang)[group]), path + ': listed as ko only');
  return dict('ko')[group][name];
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });

test('B4 로스터 스타일 잠금: base.css 카드·행·배지가 로컬 14h-r1 정본과 일치', () => {
  const design = readFileSync(resolve(ROOT, 'tests/fixtures/design/RC39/RC39-B4-birth-roster.dc.html'), 'utf8');
  const current = readFileSync(resolve(ROOT, 'public/assets/base.css'), 'utf8');
  // 작업 46: 익명 이름은 좁은 화면에서 줄을 바꾼다(정본 뒤의 승인 차이 → 0508 로 걷고 대조).
  assert.match(current, /\.party-roster__name--anonymous \{[^}]*white-space: normal;/);
  const css = beforeViRosterName('public/assets/base.css', current, { ifCurrent: true });
  const start = css.indexOf('.party-roster {');
  assert.ok(start >= 0);
  const rosterCss = css.slice(start, css.indexOf('@media (max-width: 360px)', start));
  const rule = (source, selector) => {
    const props = {};
    for (const [, selectors, body] of source.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (!selectors.trim().split(',').map(s => s.trim()).includes(selector)) continue;
      for (const decl of body.split(';').filter(s => s.trim())) {
        const i = decl.indexOf(':');
        props[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
      }
    }
    assert.ok(Object.keys(props).length, selector);
    return props;
  };
  for (const [impl, canon] of [
    ['', '.rc'], ['__head', '.rch'], ['__count', '.cnt'], ['__host', '.hb'],
    ['__list', '.rl'], ['__row', '.rr'], ['__avatar', '.av'], ['__name', '.nm'], ['__name--anonymous', '.nm.anon'],
  ]) assert.deepEqual(rule(rosterCss, '.party-roster' + impl), rule(design, canon), canon);
  assert.equal(rule(rosterCss, '.party-roster').padding, '18px 20px');
  assert.equal(rule(rosterCss, '.party-roster__row')['min-height'], '48px');
  assert.equal(rule(rosterCss, '.party-roster__name')['font-size'], '16px');
  assert.equal(rule(rosterCss, '.party-roster__host').padding, '2px 9px');
  assert.equal(rule(rosterCss, '.party-roster__count').color, 'var(--color-text)');
  assert.match(css.slice(css.indexOf('@media (max-width: 360px)', start)), /\.party-roster\s*\{\s*padding:\s*16px;/);
});

test('REC_BUILD_1224 B4: the waiting room draws no summon box', () => {
  const src = readFileSync(resolve(ROOT, 'web/screens/room-waiting.js'), 'utf8');
  assert.doesNotMatch(src, /summon\.(line|waitCta)'|data-act="summon"/);
});

async function session(t, { lang = 'ko', path = '/__b4', api = async route => route.fulfill({ json: {} }) } = {}) {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ channel: 'chrome', headless: true, downloadsPath: OUT }); }
  finally { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }));
  await fixClock(context);
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://yeona.test') return route.abort();
    if (url.pathname === '/public/config.js') return route.fulfill({ contentType: MIME['.js'], body: 'window.LUMI_CONFIG = {};' });
    if (url.pathname.startsWith('/api/')) return api(route, url);
    if (url.pathname === '/__b4') return route.fulfill({ contentType: MIME['.html'], body: `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/public/assets/tokens.css"><link rel="stylesheet" href="/public/assets/base.css"><link rel="stylesheet" href="/public/assets/fonts.css"></head><body><main class="app"><div class="screen-bleed" id="surface"></div></main><script type="module">
      import { initI18n } from '/web/i18nClient.js';
      import * as form from '/web/screens/join-form.js';
      import * as guest from '/web/screens/join-waiting.js';
      import * as host from '/web/screens/room-waiting.js';
      await initI18n('${lang}'); window.b4 = { ...form, ...guest, ...host };
    </script></body></html>` });
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    try { return route.fulfill({ body: readFileSync(file), contentType: MIME[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(lang => { localStorage.setItem('lumi:lang', lang); localStorage.setItem('lumi:anonId', 'b4-fixed'); }, lang);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, [], 'pageerror 0'));
  await page.goto('http://yeona.test' + path);
  if (path === '/__b4') await page.waitForFunction(() => window.b4);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

test('B4-1 폼: 기존 키, 안내는 버튼 위, 입력 상자/버튼 터치 48, 자리글자·비활성·오류, 360/390 ko/vi', async t => {
  for (const lang of ['ko', 'vi']) {
    const page = await session(t, { lang });
    const d = dict(lang);
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.evaluate(() => {
        window.form = b4.mountJoinForm(document.querySelector('#surface'), { showModes: true, selfMinAge: () => localStorage.getItem('lumi:lang') === 'vi' ? 16 : 15 }, {});
      });
      assert.equal(await page.locator('[data-role="birth"]').getAttribute('placeholder'), d.birth.hintFormat);
      assert.equal(await page.locator('[data-role="nick"]').getAttribute('placeholder'), d.join.nameExample);
      assert.equal(await page.locator('[data-role="nick"]').getAttribute('aria-label'), d.birth.nickname);
      // 13j-r1의 64/56 상자를 실제 label로 배선한다. 입력 줄 상자(44/24)를 터치 타깃으로 오인하지 않는다.
      for (const [selector, role, height] of [['.join-form__birth', 'birth', 64], ['.join-form__name', 'nick', 56]]) {
        const box = page.locator(selector);
        assert.equal(await box.evaluate(el => el.tagName), 'LABEL');
        assert.equal((await box.boundingBox()).height, height);
        await page.locator('[data-role="' + role + '"]').blur();
        await box.click({ position: { x: 4, y: 4 } });
        assert.equal(await page.locator('[data-role="' + role + '"]').evaluate(el => el === document.activeElement), true);
      }
      const samples = [];
      for (let n = 0; n < 3; n++) samples.push(await page.evaluate(() => {
        const birth = document.querySelector('[data-role="birth"]'), nick = document.querySelector('[data-role="nick"]');
        const submit = document.querySelector('[data-act="join"]');
        const privacy = submit.previousElementSibling;
        const touch = [...document.querySelectorAll('[data-act="mode"], [data-act="join"], .birth-picker__toggle, label.join-form__birth, label.join-form__name')];
        return { placeholder: getComputedStyle(birth, '::placeholder').color, namePlaceholder: getComputedStyle(nick, '::placeholder').color,
          muted: getComputedStyle(document.documentElement).getPropertyValue('--color-text-muted').trim(),
          privacy: privacy.textContent, privacySize: getComputedStyle(privacy).fontSize,
          small: touch.filter(el => el.getBoundingClientRect().height < 48).map(el => el.getAttribute('data-role') || el.getAttribute('data-act') || el.className),
          overflow: document.documentElement.scrollWidth > innerWidth };
      }));
      assert.deepEqual(samples[1], samples[0]); assert.deepEqual(samples[2], samples[0]);
      writeFileSync(resolve(OUT, `form-${lang}-${width}.json`), JSON.stringify(samples, null, 2));
      assert.equal(samples[0].placeholder, 'rgb(110, 106, 99)');
      assert.equal(samples[0].namePlaceholder, samples[0].placeholder);
      assert.equal(samples[0].privacy, d.join.privacyNote);
      assert.equal(samples[0].privacySize, '13px');
      assert.deepEqual(samples[0].small, []); assert.equal(samples[0].overflow, false);
      await page.evaluate(() => form.busy(true));
      assert.equal(await page.locator('[data-act="join"]').getAttribute('aria-busy'), 'true');
      assert.equal(await page.locator('[data-act="join"]').isDisabled(), true);
      const disabled = await page.locator('[data-act="join"]').evaluate(el => ({ bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(el).color }));
      assert.deepEqual(disabled, { bg: 'rgb(246, 244, 239)', fg: 'rgb(110, 106, 99)' });
      await page.evaluate(() => form.busy(false));
      await page.locator('[data-role="birth"]').fill('2015.05.05');
      assert.equal(await page.locator('[data-act="join"]').isDisabled(), true);
      assert.equal(await page.locator('[data-role="note"]').textContent(), d.onboarding.tooYoung.replace('{age}', String(lang === 'vi' ? 16 : 15)));
      await page.locator('[data-role="birth"]').fill('1997.03.15');
      assert.equal(await page.locator('[data-act="join"]').isDisabled(), false);
      await page.locator('[data-role="birth"]').fill('1997.02.30');
      await page.locator('[data-role="birth"]').blur();
      await page.evaluate(() => form.birthInlineUp());
      assert.equal(await page.locator('.feedback-field-error__msg').textContent(), d.birth.invalidDay.replace('{year}', '1997').replace('{month}', '2').replace('{days}', '28'));
      if (await page.locator('.birth-picker__toggle').getAttribute('aria-expanded') === 'true') await page.locator('.birth-picker__toggle').click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: resolve(OUT, `form-${lang}-${width}.png`), fullPage: true });
    }
  }
});

test('B4-2 공통 로스터: 원래 이름 폴백·ID 호스트·0명·긴 이름·장식·생일 파생값 0', async t => {
  for (const lang of ['ko', 'vi']) {
    const page = await session(t, { lang });
    for (const width of [360, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const result = await page.evaluate(async () => {
        const { toPartyRosterMembers } = await import('/web/ui/partyRoster.js');
        const raw = [{ id: 'guest', nickname: '  ', birth: '1997-02-28', zodiac: 'LEAK' }, { id: 'host', nickname: '김수한무거북이와두루미삼천갑자', birth: '1990-01-01' }, { id: 'third', nickname: '<img src=x onerror=this.dataset.xss=1>', age: 36 }];
        const members = toPartyRosterMembers(raw, 'host', 'guest');
        const surface = document.querySelector('#surface');
        const samples = [];
        for (const kind of ['host', 'guest']) {
          surface.innerHTML = kind === 'host' ? b4.roomWaitingHtml({ members, count: 99 }) : b4.joinWaitingHtml({ members, count: 99, waiting: true });
          const card = surface.querySelector('[data-role="roster"]');
          const rows = [...card.querySelectorAll('[data-role="member"]')];
          const measurements = [];
          for (let n = 0; n < 3; n++) measurements.push(rows.map(row => ({ height: row.getBoundingClientRect().height, text: row.textContent, badge: row.querySelector('[data-role="hostBadge"]')?.textContent || null, initial: row.querySelector('[aria-hidden="true"]')?.textContent, nameWidth: row.querySelector('[data-role="memberName"]').clientWidth, ellipsis: getComputedStyle(row.querySelector('[data-role="memberName"]')).textOverflow })));
          // The count sits in the top row, outside the seat card (mock 167/168).
          samples.push({ kind, measurements, text: surface.textContent, html: card.innerHTML, overflow: document.documentElement.scrollWidth > innerWidth,
            countColor: getComputedStyle(surface.querySelector('[data-role="rosterCount"]')).color, badgeColor: getComputedStyle(card.querySelector('[data-role="hostBadge"]')).color });
        }
        surface.innerHTML = b4.joinWaitingHtml({ members: toPartyRosterMembers([], 'missing', 'guest'), waiting: true });
        return { members, samples, empty: surface.textContent, noHost: toPartyRosterMembers(raw, 'missing', 'guest') };
      });
      const d = dict(lang);
      assert.equal(result.members[0].name, d.party.anonymousMember); assert.equal(result.members[0].initial, '·');
      assert.deepEqual(result.members.map(m => m.isHost), [false, true, false]);
      assert.ok(result.noHost.every(m => !m.isHost));
      for (const sample of result.samples) {
        assert.deepEqual(sample.measurements[0], sample.measurements[1]); assert.deepEqual(sample.measurements[0], sample.measurements[2]);
        assert.ok(sample.measurements[0].every(row => row.height >= 48 && row.ellipsis === 'ellipsis'));
        // Head count = --party-ink (approved frames 167/168, 2026-12-22_mock-group.html `.tag`); the host badge keeps the text colour.
        assert.equal(sample.countColor, 'rgb(138, 90, 52)'); assert.equal(sample.badgeColor, 'rgb(43, 42, 40)');
        assert.ok(sample.text.includes(d.party.rosterCount.replace('{count}', '3')));
        assert.doesNotMatch(sample.html, /1997|1990|LEAK|<img\b/i);
        assert.match(sample.html, /&lt;img src=x onerror=this\.dataset\.xss=1&gt;/);
        assert.equal(sample.overflow, false);
      }
      assert.ok(result.empty.includes(d.party.rosterCount.replace('{count}', '0')));
      assert.ok(result.empty.includes(shown(lang, 'party.seatWaiting')));
      writeFileSync(resolve(OUT, `roster-${lang}-${width}.json`), JSON.stringify(result, null, 2));
      for (const kind of ['host', 'guest']) {
        await page.evaluate(({ members, kind }) => { document.querySelector('#surface').innerHTML = kind === 'host' ? b4.roomWaitingHtml({ members }) : b4.joinWaitingHtml({ members, waiting: true }); }, { members: result.members, kind });
        await page.screenshot({ path: resolve(OUT, `roster-${kind}-${lang}-${width}.png`), fullPage: true });
      }
    }
  }
});

test('B4-3 호스트 배선: 공통 투영 사용, 소환도 hostId로 검색', () => {
  const src = readFileSync(resolve(ROOT, 'web/app.js'), 'utf8');
  const start = src.indexOf('function mountHostRoom(');
  assert.ok(start > 0);
  const end = src.indexOf('const openBoard = async', start);
  assert.ok(end > start, '호스트 배선 구간이 비면 실패');
  const code = src.slice(start, end);
  assert.ok(code.includes('toPartyRosterMembers(room.members, room.hostId)'));
  assert.ok(code.includes('m.id === room.hostId'));
  assert.ok(code.includes('m.id === latestRoom.hostId'));
  assert.doesNotMatch(code, /members\[0\]|isHost: i === 0/);
});

test('B4-4 합류 응답 뒤 첫 get 대기: 가짜 로스터 0, 성공 응답 즉시 반영', async t => {
  let gets = 0, release;
  const held = new Promise(r => { release = r; });
  t.after(() => release());
  const room = { id: 'b4-room', kind: 'party', hostId: 'absent', members: [{ id: 'me', nickname: '  ', birth: '1997-03-15' }], closeFriends: false };
  const page = await session(t, { path: '/public/join.html?room=b4-room', api: async (route, url) => {
    if (url.pathname.endsWith('/room.php')) {
      const action = url.searchParams.get('action');
      if (action === 'join') return route.fulfill({ json: { roomId: room.id, memberId: 'me' } });
      if (action === 'get') { gets++; if (gets >= 2) await held; return route.fulfill({ json: room }); }
    }
    return route.fulfill({ json: {} });
  } });
  await page.locator('[data-role="birth"]').fill('1997.03.15');
  await page.locator('[data-act="join"]').click();
  await page.getByText(dict('ko').common.loading, { exact: true }).waitFor();
  assert.equal(await page.locator('[data-role="roster"]').count(), 0);
  release();
  await page.locator('[data-role="rosterCount"]').waitFor();
  assert.equal(await page.locator('[data-role="rosterCount"]').textContent(), dict('ko').party.rosterCount.replace('{count}', '1'));
  assert.equal(await page.locator('[data-role="memberName"]').textContent(), `${dict('ko').party.anonymousMember} (${dict('ko').me})`); // mock 167: "(me)" after the name
  assert.equal(await page.locator('[data-role="hostBadge"]').count(), 0);
  assert.ok(await page.locator('[data-act="openBoard"]').isVisible());
});

test('B4-5 첫 get 3회 실패(HTTP 오류 응답 포함): 로스터 대신 대기, 재시도 복구', async t => {
  let gets = 0, failures = 0, recover = false, failedThree;
  const three = new Promise(r => { failedThree = r; });
  const room = { id: 'b4-retry', kind: 'party', hostId: 'host', members: [], closeFriends: false };
  const page = await session(t, { path: '/public/join.html?room=b4-retry', api: async (route, url) => {
    if (url.pathname.endsWith('/room.php')) {
      const action = url.searchParams.get('action');
      if (action === 'join') return route.fulfill({ json: { roomId: room.id, memberId: 'me' } });
      if (action === 'get') {
        gets++;
        if (gets > 1 && !recover) {
          failures++;
          await route.fulfill({ status: 503, json: { error: 'network' } });
          if (failures === 3) failedThree();
          return;
        }
        return route.fulfill({ json: room });
      }
    }
    return route.fulfill({ json: {} });
  } });
  await page.locator('[data-role="birth"]').fill('1997.03.15');
  await page.locator('[data-act="join"]').click();
  await three;
  const banner = page.locator('.conn-banner');
  await banner.waitFor({ state: 'visible', timeout: 1500 });
  assert.equal(failures, 3, '첫 판별 get 실패도 연속 실패에 센다');
  assert.equal(await page.locator('[data-role="roster"]').count(), 0);
  assert.ok(await page.getByText(dict('ko').common.loading, { exact: true }).isVisible());
  recover = true;
  await page.locator('.conn-banner__retry').click();
  await page.locator('[data-role="rosterCount"]').waitFor();
  assert.equal(await page.locator('[data-role="rosterCount"]').textContent(), dict('ko').party.rosterCount.replace('{count}', '0'));
  assert.equal(await banner.isHidden(), true);
  assert.equal(await page.locator('[data-role="hostBadge"]').count(), 0);
  assert.ok(await page.getByText(dict('ko').party.seatWaiting, { exact: true }).isVisible());
});
