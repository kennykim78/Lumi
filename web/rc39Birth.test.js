/** RC39 17c-r2: 실제 공용 피커/온보딩 DOM·계산 스타일 잠금.
 * 목 정적 응답만 사용(서버·API 0). B2 ko/vi × 360/390 × N=3 원자료 동일.
 * 호스트 제출/저장/삭제는 기존 selfBirthField·fixBundleB 시험이 담당한다.
 * 실기기 키보드·낭독기·다크는 관측하지 않는다.
 */
import test from 'node:test';
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const ROOT = new URL('../', import.meta.url);
const dict = Object.fromEntries(await Promise.all(['ko', 'vi'].map(async (lang) =>
  [lang, JSON.parse(await readFile(new URL(`i18n/${lang}.json`, ROOT), 'utf8'))])));
const fixture = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/public/assets/tokens.css"><link rel="stylesheet" href="/public/assets/base.css">
<link rel="stylesheet" href="/public/assets/fonts.css">
</head><body><main class="app"><section class="onboarding-profile stack"><div class="screen-bleed" id="root"></div></section></main><script type="module">
import { initI18n, t } from '/web/i18nClient.js';
import { mountOnboarding } from '/web/screens/onboarding.js';
import * as L from '/web/lunarCalendar.js';
window.mount = async (lang, cal = 'solar') => {
  await initI18n(lang);
  const calendar = {table:L.lunarTableFor('KR'), lunar:L, cal, labels:{
    group:t('onboarding.calendarGroup'), solar:t('onboarding.calendarSolar'), lunar:t('onboarding.calendarLunar'),
    lunarInvalid:t('onboarding.lunarInvalid'), lunarOutOfRange:t('onboarding.lunarOutOfRange')}};
  window.form = mountOnboarding(document.querySelector('#root'), {minAge:15, calendar});
  await document.fonts.ready;
};
window.ready = true;
</script></body></html>`;

async function open(browser, width) {
  const context = await browser.newContext({ viewport: { width, height: 740 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript(() => localStorage.setItem('lumi:flagOverrides', '{"ageOneTap":false}')); // birth-form first visit
  await page.addInitScript(() => {
    const RealDate = Date;
    globalThis.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : ['2026-08-05T03:00:00Z'])); }
      static now() { return +new RealDate('2026-08-05T03:00:00Z'); }
    };
  });
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => console.error('fixture pageerror:', e.message));
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://birth.test') throw new Error(`external request: ${url.origin}`);
    if (url.pathname === '/') return route.fulfill({ contentType:'text/html', body:fixture });
    if (!/^\/(web|public\/assets|i18n|engine|locale)\/[\w./-]+$/.test(url.pathname) || url.pathname.includes('..')) {
      throw new Error(`unexpected request: ${url.pathname}`);
    }
    const body = await readFile(new URL(url.pathname.slice(1), ROOT));
    const ext = url.pathname.split('.').pop();
    await route.fulfill({ body, contentType: {js:'text/javascript',css:'text/css',json:'application/json',woff2:'font/woff2'}[ext] || 'application/octet-stream' });
  });
  await page.goto('http://birth.test/', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => window.ready);
  return { context, page };
}

test('B1 정본 ko/vi 새 안내 문구', () => {
  assert.equal(dict.ko.birth.pickYearMonthFirst, '먼저 연도와 월을 골라 주세요.');
  assert.equal(beforeViFill('i18n/vi.json', dict.vi).birth.pickYearMonthFirst, '[VI-TODO] Hãy chọn năm và tháng trước.');
});

test('B2 양·음력 연/월 전 안내 ↔ 실제 날짜 · 셀렉트 48 · 요일 13/18 muted', async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [360, 390]) for (const lang of ['ko', 'vi']) {
      const { context, page } = await open(browser, width);
      const rounds = [];
      try {
        for (let n = 0; n < 3; n++) {
          const rows = [];
          for (const cal of ['solar', 'lunar']) {
            await page.evaluate(([l,c]) => window.mount(l,c), [lang,cal]);
            const snapshot = () => page.evaluate(() => {
              const q = (s) => document.querySelector(s);
              const note = q('.birth-picker__pending');
              const css = note && getComputedStyle(note);
              const wd = getComputedStyle(q('.birth-picker__weekday'));
              const root = getComputedStyle(document.documentElement);
              const vis = (e) => !!e && e.getClientRects().length > 0;
              return { note:note?.textContent, role:note?.getAttribute('role'), visible:vis(note),
                grid:vis(q('.birth-picker__grid')), weekdays:vis(q('.birth-picker__weekdays')),
                noteMin:css?.minHeight, noteSize:css?.fontSize, noteLine:css?.lineHeight,
                noteBg:css?.backgroundColor, radius:css?.borderRadius, padding:css?.padding,
                color:getComputedStyle(q('.birth-picker__panel')).color,
                selects:[...document.querySelectorAll('.birth-picker__selects select')].map(e=>e.getBoundingClientRect().height),
                weekday:[wd.fontSize,wd.lineHeight,wd.color], muted:root.getPropertyValue('--color-text-muted').trim(),
                days:q('.birth-picker__grid').querySelectorAll('button').length,
                overflow:document.documentElement.scrollWidth > innerWidth };
            });
            const empty = await snapshot();
            assert.equal(empty.visible, true, `${lang}/${cal}/${width} 안내`);
            assert.equal(empty.role, 'note');
            assert.equal(empty.note, `!${dict[lang].birth.pickYearMonthFirst}`);
            assert.equal(empty.grid, false); assert.equal(empty.weekdays, false);
            assert.equal(empty.noteMin,'120px'); assert.equal(empty.noteSize,'15px'); assert.equal(empty.noteLine,'24px');
            assert.equal(empty.radius,'12px'); assert.equal(empty.padding,'16px');
            assert.deepEqual(empty.selects,[48,48]); assert.equal(empty.overflow,false);
            if (n === 0 && process.env.RC39_BIRTH_OUT) {
              await mkdir(process.env.RC39_BIRTH_OUT,{recursive:true});
              await page.screenshot({path:`${process.env.RC39_BIRTH_OUT}/note-${lang}-${width}-${cal}.png`,fullPage:true});
            }
            await page.selectOption('.birth-picker__year','1994');
            assert.equal((await snapshot()).visible,true,'연도만 고르면 안내 유지');
            await page.selectOption('.birth-picker__month','7');
            const selected = await snapshot();
            assert.equal(selected.visible,false); assert.equal(selected.grid,true);
            assert.equal(selected.weekdays,cal === 'solar');
            assert.deepEqual(selected.weekday.slice(0,2),['13px','18px']);
            assert.equal(selected.weekday[2], 'rgb(110, 106, 99)');
            assert.ok(selected.days >= 29); assert.equal(selected.overflow,false);
            await page.selectOption('.birth-picker__month','');
            const reset = await snapshot();
            assert.equal(reset.visible,true); assert.equal(reset.grid,false);
            rows.push({cal,empty,selected,reset});
          }
          rounds.push(rows);
        }
        assert.deepEqual(rounds[1],rounds[0]); assert.deepEqual(rounds[2],rounds[0]);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});

test('B3 온보딩 오류 네 갈래 같은 꼴 · 테두리 muted · 360 여백 · 안전 영역 · 접힘 줄', async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [360,390]) for (const lang of ['ko','vi']) {
      const { context, page } = await open(browser,width);
      try {
        await page.evaluate(l => window.mount(l),lang);
        const metrics = await page.evaluate(() => {
          const body = document.querySelector('.onb-content');
          const s = body && getComputedStyle(body);
          const root = getComputedStyle(document.querySelector('.onboarding-profile'));
          return {top:s?.paddingTop,left:s?.paddingLeft,bottom:root.paddingBottom,
            scroll:getComputedStyle(document.scrollingElement).scrollPaddingBottom};
        });
        assert.equal(metrics.top,width === 360 ? '22px' : '28px');
        assert.equal(metrics.left,width === 360 ? '20px' : '24px');
        assert.equal(metrics.bottom,'140px'); assert.equal(metrics.scroll,'140px');
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34}});
        assert.deepEqual(await page.evaluate(() => {
          const s = getComputedStyle(document.querySelector('.onboarding-profile'));
          return [s.paddingBottom,getComputedStyle(document.scrollingElement).scrollPaddingBottom];
        }),['174px','174px']);
        const styles = [];
        for (const [text,key] of [['','onboarding.birthRequired'],['1994.07','birth.fillAll'],['1995.02.30','birth.invalidDay'],['2099.01.01','birth.future']]) {
          await page.locator('#onb-birth').fill(text);
          // 빈칸/덜 적음 메시지는 호스트가 주입한다. 여기서는 공개 API의 표시 계약을 본다.
          if (!text || text === '1994.07') {
            const keys = key.split('.');
            await page.evaluate(msg=>window.form.showBirthError(msg),dict[lang][keys[0]][keys[1]]);
          }
          const style = await page.evaluate(() => {
            const input = document.querySelector('#onb-birth'), err = input.nextElementSibling;
            const s = getComputedStyle(err), i = getComputedStyle(input);
            return {class:err.className,count:document.querySelectorAll('.feedback-field-error').length,
              size:s.fontSize,line:s.lineHeight,color:s.color,margin:s.marginTop,
              inputSize:i.fontSize,border:i.borderColor,invalid:input.getAttribute('aria-invalid')};
          });
          assert.match(style.class,/feedback-field-error/); assert.equal(style.count,1);
          assert.equal(style.size,'13px'); assert.equal(style.line,'18px'); assert.equal(style.margin,'-5px');
          assert.equal(style.inputSize,'30px'); assert.equal(style.border,'rgb(110, 106, 99)');
          assert.equal(style.invalid,'true'); styles.push(style);
          const [group,label] = key.split('.');
          const expected = dict[lang][group][label].replace('{year}','1995').replace('{month}','2').replace('{days}','28');
          assert.equal(await page.locator('.feedback-field-error__msg').textContent(),expected);
          const msg = await page.locator('.feedback-field-error__msg').evaluate(el => {
            const s = getComputedStyle(el);
            return {height:el.getBoundingClientRect().height,line:parseFloat(s.lineHeight),
              ellipsis:s.textOverflow === 'ellipsis',overflow:el.scrollWidth > el.clientWidth};
          });
          assert.equal(msg.ellipsis,false); assert.equal(msg.overflow,false);
          // 구현 메모는 3줄이나 정본 HTML 실렌더도 2줄(reference-vi-360.json).
          // 문구·폭·13/18을 유지하고 실제 판과 같게 잠근다. 3줄 강제는 미반영으로 보고.
          if (lang === 'vi' && width === 360 && key === 'birth.fillAll') assert.equal(msg.height/msg.line,2,'vi fillAll 정본 실렌더 두 줄');
          if (process.env.RC39_BIRTH_OUT) {
            await mkdir(process.env.RC39_BIRTH_OUT,{recursive:true});
            await page.screenshot({path:`${process.env.RC39_BIRTH_OUT}/${key}-${lang}-${width}.png`,fullPage:true});
          }
        }
        assert.deepEqual(styles[1],styles[0]); assert.deepEqual(styles[2],styles[0]); assert.deepEqual(styles[3],styles[0]);
        await page.locator('#onb-birth').fill('1994.07.22');
        await page.evaluate(() => {
          document.querySelector('.opt-fold').scrollIntoView({block:'end'});
        });
        assert.equal(await page.evaluate(() => {
          const fold = document.querySelector('.opt-fold');
          if (!fold) throw new Error('접힘 줄 누락');
          return fold.getBoundingClientRect().bottom <= document.querySelector('.onb-dock').getBoundingClientRect().top;
        }),true);
        await page.locator('[data-act="optRow"][data-row="name"]').click();
        await page.evaluate(() => document.querySelector('#onb-name').scrollIntoView({block:'end'}));
        assert.equal(await page.evaluate(() => {
          const input = document.querySelector('#onb-name');
          return input.getClientRects().length > 0 && input.getBoundingClientRect().bottom <= document.querySelector('.onb-dock').getBoundingClientRect().top;
        }),true,'펼친 이름 칸이 독 위에 선다');
        if (process.env.RC39_BIRTH_OUT) {
          await mkdir(process.env.RC39_BIRTH_OUT,{recursive:true});
          await page.screenshot({path:`${process.env.RC39_BIRTH_OUT}/${lang}-${width}.png`,fullPage:true});
          await writeFile(`${process.env.RC39_BIRTH_OUT}/${lang}-${width}.json`,JSON.stringify({metrics,styles},null,2));
        }
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
});
