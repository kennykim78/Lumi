import { afterCoupleCopy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/** RC39 COUPLE-7e-R1 / 7e-r2. 파일 응답만, 외부 요청·서버·DB 0.
 * 관측: 실제 화면 함수/팩, 선택 전후·굴리기 전후·복원·끌림 없음, ko/vi 360/390,
 * 정본 새 문구/버튼·안내 옷, 48px 히트·넘침. 날짜/anonId 고정, 원자료 3회 비교.
 * 미관측: 라우터·실기기·스크린리더·서버. 정본은 기존 카드/머리를 생략하므로 전체 픽셀 비교 안 함.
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
const OUT = resolve(ROOT, '_workspace/design/RC39/couple7e', process.env.COUPLE_PHASE === 'red' ? 'red' : 'green');
const read = f => readFileSync(resolve(ROOT, f), 'utf8');
const dict = lang => JSON.parse(read(`i18n/${lang}.json`)).v2steps;

test('C1 정본 새 키 3개·vi 표지, faceNote2 삭제·공용 키 보존', () => {
  for (const [lang, expected] of Object.entries({
    ko: ['궁합 시작하기', '주사위 굴리기', '주사위를 굴려 두 사람의 끌림을 확인해요.'],
    vi: ['[VI-TODO] Bắt đầu xem độ hợp nhau', '[VI-TODO] Gieo xúc xắc', '[VI-TODO] Gieo xúc xắc để xem sức hút giữa hai người.'],
  })) {
    const d = beforeViFill(`i18n/${lang}.json`, JSON.parse(read(`i18n/${lang}.json`))).v2steps;
    assert.deepEqual([d.coupleStart, d.coupleDice, d.coupleDiceHint], lang === 'ko' ? expected.map((text,i)=>afterCoupleCopy(['v2steps.coupleStart','v2steps.coupleDice','v2steps.coupleDiceHint'][i],text)) : expected);
    assert.equal('faceNote2' in d, false);
    assert.equal(d.actDice, lang === 'ko' ? '굴리기' : '[VI-TODO] Gieo');
    assert.equal(d.faceStart, lang === 'ko' ? afterCoupleCopy('v2steps.faceStart', '걸음 시작') : '[VI-TODO] Bắt đầu bước');
  }
  const source = read('web/screens/v2-couple-steps.js');
  assert.doesNotMatch(source, /t\('v2steps\.(?:faceStart|faceNote2|actDice)'\)/);
  assert.match(read('web/v2StepKeys.js'), /dice:\s*'v2steps.actDice'/);
});

async function session(t, lang, width) {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  mkdirSync(OUT, { recursive: true });
  let browser;
  try { browser = await chromium.launch({ headless: true, downloadsPath: OUT }); }
  finally { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }));
  await fixClock(context);
  await context.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin !== 'http://yeona.test') return route.abort();
    if (u.pathname === '/__couple') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/public/assets/tokens.css"><link rel="stylesheet" href="/public/assets/base.css"><link rel="stylesheet" href="/public/assets/fonts.css"></head><body><main class="app" id="surface"></main><script type="module">
      import { initI18n } from '/web/i18nClient.js';
      import { renderV2CoupleSteps } from '/web/screens/v2-couple-steps.js';
      await initI18n('${lang}');
      window.draw = (birth = '1990-05-17') => document.querySelector('#surface').replaceChildren(renderV2CoupleSteps(birth === '1960-01-06' ? { birth } : { birth, hour: 10 }, '2026-08-05', { partner: { birth: '1985-02-12', name: '태호' } }));
      window.draw();
    </script></body></html>` });
    const file = resolve(ROOT, '.' + decodeURIComponent(u.pathname));
    if (!file.startsWith(ROOT) || !['public','web','engine','i18n','content','locale','tests'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2' };
    try { return route.fulfill({ body: readFileSync(file), contentType: mime[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(lang => { localStorage.clear(); localStorage.setItem('lumi:lang', lang); localStorage.setItem('lumi:anonId', 'rc39-couple-fixed'); }, lang);
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, [], 'pageerror'));
  return { page, context };
}

async function measure(page, selector) {
  return page.locator(selector).evaluate(n => {
    const c = getComputedStyle(n), b = n.getBoundingClientRect();
    return { text: n.textContent, size: c.fontSize, weight: c.fontWeight, color: c.color, bg: c.backgroundColor,
      line: c.lineHeight, align: c.textAlign, width: b.width, height: b.height, overflow: Math.max(0, n.scrollWidth - n.clientWidth) };
  });
}
async function layout(page) {
  return page.evaluate(() => {
    const shown = n => n.getBoundingClientRect().height > 0 && getComputedStyle(n).visibility !== 'hidden';
    const buttons = [...document.querySelectorAll('button')].filter(shown);
    return { overflow: Math.max(0, document.documentElement.scrollWidth - innerWidth), buttons: buttons.map(n => {
      const r = n.getBoundingClientRect(), p = getComputedStyle(n, '::after');
      const hit = p.content !== 'none' && p.position === 'absolute';
      return { text: n.textContent, width: hit ? Math.max(r.width, parseFloat(p.minWidth) || 0) : r.width,
        height: hit ? Math.max(r.height, parseFloat(p.minHeight) || 0) : r.height };
    }) };
  });
}

test('C2 실제 화면: 선택·굴리기·복원/없음, 정본 글자·옷, ko/vi 360/390 원자료 3회', async t => {
  const all = [];
  for (const lang of ['ko','vi']) for (const width of [360,390]) {
    const { page, context } = await session(t, lang, width), d = dict(lang), runs = [];
    const comp = await context.newPage();
    await comp.goto('http://yeona.test/tests/fixtures/design/RC39/RC39-couple.dc.html');
    const vp = lang === 'ko' ? 'face-none-390' : 'face-chosen-vi-360';
    const cv = lang === 'ko' ? 'roll-idle-390' : 'roll-idle-vi-360';
    const compStart = await measure(comp, `[data-vp="${vp}"] .st`);
    const compRoll = await measure(comp, `[data-vp="${cv}"] .st`);
    const compHint = await measure(comp, `[data-vp="${cv}"] .dh`);
    if (lang === 'ko') {
      compStart.text = afterCoupleCopy('v2steps.coupleStart', compStart.text);
      compHint.text = afterCoupleCopy('v2steps.coupleDiceHint', compHint.text);
    } else {
      // 정본 시안의 vi 는 [VI-TODO] 자리표시다 — 번역 전 사전과 같은지 본 뒤 0488 번역으로 갈음한다.
      const before = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json'))).v2steps;
      for (const [shot, key] of [[compStart, 'coupleStart'], [compRoll, 'coupleDice'], [compHint, 'coupleDiceHint']]) {
        assert.equal(shot.text, before[key], `vi 정본 ${key}`);
        shot.text = d[key];
      }
    }
    for (let run = 0; run < 3; run++) {
      await page.goto('http://yeona.test/__couple');
      await page.locator('.v2-steps__face-start').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const start = page.locator('.v2-steps__face-start');
      assert.equal(await start.textContent(), compStart.text);
      const sm = await measure(page, '.v2-steps__face-start');
      for (const key of ['text','size','weight','color','bg']) assert.equal(sm[key], compStart[key], `start ${key}`);
      assert.equal(sm.overflow, 0, '시작 버튼 내부 잘림');
      const note = page.locator('.v2-steps__face-note');
      assert.equal(await note.textContent(), d.faceNote1);
      assert.equal(await note.locator('br').count(), 0);
      assert.equal(await page.locator('[role="radio"][aria-checked="true"]').count(), 0);
      const before = await layout(page);
      await page.locator('[data-face="friend"]').click();
      assert.equal(await page.locator('[data-face="friend"]').getAttribute('aria-checked'), 'true');
      assert.equal(await page.locator('[data-couple-step]').count(), 0);
      const chosen = await layout(page);
      if (run === 0) await page.screenshot({ path: resolve(OUT, `picker-${lang}-${width}.png`), fullPage: true });
      await start.click();
      const roll = page.locator('[data-couple-step="attract"] .v2-step__act');
      await roll.waitFor();
      const hint = page.locator('.v2-step__dice-hint');
      const rm = await measure(page, '[data-couple-step="attract"] .v2-step__act');
      const hm = await measure(page, '.v2-step__dice-hint');
      assert.equal(rm.overflow, 0, '주사위 버튼 내부 잘림');
      assert.equal(hm.overflow, 0, '도구 안내 내부 잘림');
      for (const key of ['text','size','weight','color','bg']) assert.equal(rm[key], compRoll[key], `roll ${key}`);
      for (const key of ['text','size','color','line','align']) assert.equal(hm[key], compHint[key], `hint ${key}`);
      assert.equal(await hint.evaluate(n => n.previousElementSibling.classList.contains('v2-shape') && n.nextElementSibling.classList.contains('v2-step__act')), true);
      const idle = await layout(page);
      if (run === 0) await page.screenshot({ path: resolve(OUT, `idle-${lang}-${width}.png`), fullPage: true });
      await roll.click();
      assert.equal(await hint.isHidden(), true);
      assert.equal(await roll.isHidden(), true);
      assert.equal(await page.locator('[data-couple-step="attract"] .v2-couple__card').isVisible(), true);
      const next = page.locator('[data-couple-step="attract"] .v2-step__next');
      assert.equal(await next.textContent(), d.next);
      assert.equal(await next.evaluate(n => getComputedStyle(n).fontSize), '17px');
      const acted = await layout(page);
      if (run === 0) await page.screenshot({ path: resolve(OUT, `acted-${lang}-${width}.png`), fullPage: true });
      await page.evaluate(() => draw());
      await page.locator('.v2-steps__face-start').waitFor();
      await page.locator('[data-face="friend"]').click(); await page.locator('.v2-steps__face-start').click();
      assert.equal(await page.locator('.v2-step__dice-hint').isHidden(), true, '저장된 굴리기 복원');
      await page.evaluate(() => draw('1960-01-06'));
      await page.locator('.v2-steps__face-skip').click();
      await page.locator('[data-couple-step]').first().waitFor();
      assert.equal(await page.locator('.v2-step__dice-hint').count(), 0, '끌림 없는 길');
      for (const state of [before, chosen, idle, acted]) {
        assert.equal(state.overflow, 0);
        assert.ok(state.buttons.length >= 2);
        for (const b of state.buttons) assert.ok(b.width >= 48 && b.height >= 48, JSON.stringify(b));
      }
      runs.push({ before, chosen, idle, acted, sm, rm, hm });
    }
    assert.deepEqual(runs[1], runs[0]); assert.deepEqual(runs[2], runs[0]);
    all.push({ lang, width, runs });
  }
  writeFileSync(resolve(OUT, 'raw.json'), JSON.stringify(all, null, 2) + '\n');
});

test('C3 5c 배경 교체 조건: 기존 토큰의 라이트/자동·수동 다크 실계산, 대비 미달이면 유지', async t => {
  const { page } = await session(t, 'ko', 390);
  await page.goto('http://yeona.test/__couple');
  await page.locator('.v2-steps__face-start').waitFor();
  await page.setContent(`<style>${read('public/assets/tokens.css')}</style><span id="sample">A</span>`);
  const rows = [];
  for (const mode of ['light','auto-dark','manual-dark']) {
    await page.emulateMedia({ colorScheme: mode === 'auto-dark' ? 'dark' : 'light' });
    await page.evaluate(mode => {
      if (mode === 'auto-dark') document.documentElement.removeAttribute('data-theme');
      else document.documentElement.dataset.theme = mode === 'light' ? 'light' : 'dark';
    }, mode);
    for (const [bg, fg] of [
      ['--report-icon-lilac-bg','--color-text'], ['--report-icon-lilac-bg','--history-note-fg'],
      ['--report-icon-lilac-bg','--color-text-faint'], ['--situation-bored','--history-note-fg'],
      ['--report-dialog-do-bg','--mascot-cloud-ink'], ['--situation-bond','--mascot-cloud-ink'],
    ]) {
      rows.push(await page.evaluate(({ mode, bg, fg }) => {
        const n = document.querySelector('#sample'); n.style.background = `var(${bg})`; n.style.color = `var(${fg})`;
        const c = getComputedStyle(n);
        const luminance = rgb => {
          const s = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255);
          const l = s.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
          return l[0] * 0.2126 + l[1] * 0.7152 + l[2] * 0.0722;
        };
        const a = luminance(c.backgroundColor), b = luminance(c.color);
        return { mode, bg, fg, background: c.backgroundColor, color: c.color, contrast: (Math.max(a,b) + 0.05) / (Math.min(a,b) + 0.05) };
      }, { mode, bg, fg }));
    }
  }
  const at = (mode, bg, fg) => rows.find(r => r.mode === mode && r.bg === bg && r.fg === fg);
  assert.equal(at('light','--report-icon-lilac-bg','--history-note-fg').background, 'rgb(237, 234, 247)');
  assert.equal(at('light','--report-dialog-do-bg','--mascot-cloud-ink').background, 'rgb(230, 240, 226)');
  assert.ok(at('light','--report-icon-lilac-bg','--history-note-fg').contrast < 4.5);
  for (const mode of ['auto-dark','manual-dark']) {
    // 2026-12-14 늘 밝게: 시스템 다크도 data-theme=dark 도 밝음과 같은 계산값.
    for (const [bg, fg] of [['--report-dialog-do-bg','--mascot-cloud-ink'], ['--situation-bond','--mascot-cloud-ink']]) {
      assert.equal(at(mode,bg,fg).background, at('light',bg,fg).background);
      assert.equal(at(mode,bg,fg).color, at('light',bg,fg).color);
    }
  }
  const source = read('web/screens/history-detail.js');
  assert.ok(source.includes('background:var(--color-surface-alt);border-radius:20px;padding:20px;'));
  assert.ok(source.includes('background:var(--mascot-cloud-cheek);border-radius:12px;'));
  writeFileSync(resolve(OUT, 'contrast-5c.json'), JSON.stringify(rows, null, 2) + '\n');
});
