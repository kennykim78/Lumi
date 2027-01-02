/** RC40 QA2-PEOPLE-ADD-01. 실제 앱 + 파일 응답 목만(서버/DB/실 API 0).
 * ko/vi × 360/390 × 이름/생일/달력/430 높이. 원자료 전체 N=3 동일.
 * 관측 밖: 실제 OS 키보드/자동 이동, 낭독기, 다크, 날짜 7열 48px(정본 미전사).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';
import { stillPage } from './stillHarness.js';

const ROOT = new URL('../', import.meta.url);
const OUT = process.env.RC40_PEOPLE_OUT;
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
const dict = Object.fromEntries(await Promise.all(['ko','vi'].map(async l => [l,JSON.parse(await readFile(new URL(`i18n/${l}.json`,ROOT),'utf8'))])));
async function open(browser, width=390, lang='ko', empty=false) {
  const context = await browser.newContext(fixedContextOptions({viewport:{width,height:844},serviceWorkers:'block'}));
  await stillPage(context);
  await fixClock(context);
  await context.addInitScript(({lang,empty}) => {
    localStorage.setItem('lumi:anonId','rc40-people-fixed');
    localStorage.setItem('lumi:selfBirth','1980-01-02');
    localStorage.setItem('lumi:lang',lang);
    localStorage.setItem('lumi:people',JSON.stringify(empty?[]:[{id:'rc40-person',nickname:'민아',birth:'',relation:'friend'}]));
  },{lang,empty});
  const requests=[], errors=[];
  await context.route('**/*',async route => {
    const u=new URL(route.request().url());
    assert.equal(u.origin,'http://people.test','외부 요청 금지');
    if (u.pathname==='/public/config.js') return route.fulfill({contentType:MIME['.js'],body:'window.LUMI_CONFIG = {};'});
    if (u.pathname.startsWith('/api/')) {
      requests.push({path:u.pathname,method:route.request().method(),body:route.request().postData()});
      return route.fulfill({json:{ok:true,people:[]}});
    }
    assert.match(u.pathname,/^\/(?:public|web|engine|i18n|locale|content)\/[\w./-]+$/);
    assert.ok(!u.pathname.split('/').includes('..'));
    try { return await route.fulfill({body:await readFile(new URL(u.pathname.slice(1),ROOT)),contentType:MIME[extname(u.pathname)]||'application/octet-stream'}); }
    catch(e) { if(e.code!=='ENOENT') throw e; return route.fulfill({status:404,body:''}); }
  });
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
  await page.goto('http://people.test/public/index.html#/people',{waitUntil:'domcontentloaded', timeout: 30000});
  await page.locator('[data-act="add"]').first().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  return {context,page,requests,errors};
}
const add = page => page.locator('[data-act="add"]').first().click();
const stored = page => page.evaluate(()=>JSON.parse(localStorage.getItem('lumi:people')));
const gone = page => page.locator('.feedback-sheet').waitFor({state:'detached'});
async function snapshot(page) {
  return page.evaluate(()=>{
    const q=s=>document.querySelector(s), sheet=q('.feedback-sheet'), scroll=q('.people-add__scroll'), dock=q('.people-add__dock'), head=q('.people-add__header');
    const rect=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.bottom];};
    const style=e=>{const s=getComputedStyle(e);return [s.fontSize,s.lineHeight,s.color];};
    if(!scroll||!dock||!head) throw new Error('RC40 독립 header/scroll/dock 누락');
    const controls=[...sheet.querySelectorAll('button,input,select')].filter(e=>e.getClientRects().length);
    return {sheet:rect(sheet),head:rect(head),dock:rect(dock),scroll:rect(scroll),scrollHeight:scroll.scrollHeight,
      overflow:document.documentElement.scrollWidth>innerWidth,
      order:[...q('.person-group').children].map(e=>e.className),
      labels:[...q('.person-group').querySelectorAll('label > .field__label')].map(e=>e.textContent),
      nickname:style(q('.person-group input:not([inputmode])')),hint:style(scroll.querySelector('p')),
      label:style(q('.field__label')),buttons:[...dock.children].map(e=>[e.textContent,...style(e)]),
      radius:getComputedStyle(sheet).borderTopLeftRadius,background:getComputedStyle(sheet).backgroundColor,
      small:controls.filter(e=>{const b=e.getBoundingClientRect();let w=b.width,h=b.height;
        // .tap-hit draws a smaller box on purpose; its ::after is the touch target (base.css).
        if(e.matches('.tap-hit')){const a=getComputedStyle(e,'::after');w=Math.max(w,parseFloat(a.width)||0);h=Math.max(h,parseFloat(a.height)||0);}
        return w<47.99||h<47.99;}).map(e=>[e.className,e.textContent,rect(e)]),
      calendar:!!q('.birth-picker__track,.birth-picker--self'),expanded:q('.birth-picker__toggle').getAttribute('aria-expanded'),
      pending:!q('.birth-picker__pending').hidden && !!q('.birth-picker__pending').getClientRects().length,
      text:[head.textContent,dock.textContent],formNote:!q('.form-note').hidden,
      active:document.activeElement.getAttribute('aria-label')||document.activeElement.textContent};
  });
}
async function artifact(page,name,rows) {
  if(!OUT)return;
  await mkdir(OUT,{recursive:true});
  await page.screenshot({path:`${OUT}/${name}.png`,fullPage:false});
  if(rows) await writeFile(`${OUT}/${name}.json`,JSON.stringify(rows,null,2));
}

test('PA1 정본 16상태: 이름 우선·보이는 추가·고정 크롬·48px·N=3',async()=>{
  const browser=await chromium.launch();
  try { for(const width of [360,390]) for(const lang of ['ko','vi']) {
    const {context,page,errors}=await open(browser,width,lang);
    try {
      const button=page.locator('[data-act="add"]').first();
      assert.equal(await button.textContent(),dict[lang].people.addLabel,'목록 상단에 기존 라벨 노출');
      const top=await button.evaluate(e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return {width:b.width,height:b.height,size:s.fontSize,line:s.lineHeight};});
      assert.ok(top.width>=48&&top.height>=48);assert.equal(top.size,'14px');assert.equal(top.line,'18px');
      const rounds=[];
      for(let n=0;n<3;n++) {
        await add(page);
        await page.locator('.feedback-sheet.is-open').waitFor();
        const nick=page.locator('.person-group input:not([inputmode])'),birth=page.locator('.person-group input[inputmode]');
        await nick.fill('민아');
        const rows={name:await snapshot(page)};
        assert.equal(rows.name.expanded,'false');
        assert.equal(rows.name.active,dict[lang].birth.nickname);
        assert.equal(await page.getByRole('combobox',{name:dict[lang].birth.hourLabel,exact:true}).inputValue(),'');
        assert.equal(await page.getByRole('combobox',{name:dict[lang].birth.hourLabel,exact:true}).locator('option').first().textContent(),dict[lang].saju.hourUnknown);
        assert.deepEqual(rows.name.labels,[dict[lang].birth.nickname,dict[lang].birth.label,dict[lang].birth.hourLabel]);
        if(!n)await artifact(page,`name-${lang}-${width}`);
        await birth.fill('19960412');
        rows.birth=await snapshot(page);
        assert.equal(rows.birth.expanded,'false','유효한 직접 입력 뒤에도 접힌 달력');
        if(!n)await artifact(page,`birth-${lang}-${width}`);
        // 연·월 선택 전 상태는 새 시트에서 만든다. 입력을 지워도 연·월을 보존하는 기존 동작은 유지한다.
        await page.getByRole('button',{name:dict[lang].common.cancel,exact:true}).click();await gone(page);
        await add(page);await page.locator('.feedback-sheet.is-open').waitFor();await nick.fill('민아');
        assert.equal(await page.locator('.birth-picker__toggle').getAttribute('aria-expanded'),'false');
        await page.locator('.birth-picker__toggle').click();
        rows.calendar=await snapshot(page);
        assert.equal(rows.calendar.pending,true);assert.equal(rows.calendar.expanded,'true');
        assert.equal(await page.locator('.birth-picker__toggle').evaluate(e=>e.getBoundingClientRect().width===e.closest('.person-group').getBoundingClientRect().width),true);
        assert.equal(await page.locator('.birth-picker__toggle').textContent(),dict[lang].birth.pickerClose);
        if(!n)await artifact(page,`calendar-${lang}-${width}`);
        await page.setViewportSize({width,height:430});
        await nick.focus();
        rows.keyboard=await snapshot(page);
        if(!n)await artifact(page,`keyboard-${lang}-${width}`);
        for(const row of Object.values(rows)) {
          assert.equal(row.overflow,false);assert.deepEqual(row.small,[]);assert.equal(row.calendar,lang==='ko'); // solar/lunar choice where a lunar table exists (Kenny 01/02 A11)
          assert.equal(row.radius,'28px');assert.deepEqual(row.nickname.slice(0,2),['16px','24px']);
          assert.deepEqual(row.label.slice(0,2),['14px','18px']);assert.deepEqual(row.hint.slice(0,2),['13px','18px']);
          assert.deepEqual(row.buttons.map(b=>b[0]),[dict[lang].common.cancel,dict[lang].people.addSave]);
          assert.ok(row.sheet[3]<= (row===rows.keyboard?430:844)*.8+.1);
          assert.ok(row.head[1]>=row.sheet[1] && row.scroll[1]>=row.head[4]);
          assert.ok(row.scroll[4]<=row.dock[1]+.1 && row.dock[4]<= (row===rows.keyboard?430:844)+.1);
        }
        await page.locator('.people-add__scroll').evaluate(e=>{e.scrollTop=e.scrollHeight;});
        assert.equal(await page.locator('.people-add__scroll').evaluate(e=>{
          const last=e.querySelector('.roster__list button:last-child').getBoundingClientRect();return last.bottom<=e.getBoundingClientRect().bottom+.1;
        }),true,'내부 스크롤 끝 태그 접근');
        rows.end=await snapshot(page);
        rounds.push(rows);
        await page.getByRole('button',{name:dict[lang].common.cancel,exact:true}).click();await gone(page);
        await page.setViewportSize({width,height:844});
      }
      assert.deepEqual(rounds[1],rounds[0]);assert.deepEqual(rounds[2],rounds[0]);
      if(OUT)await writeFile(`${OUT}/raw-${lang}-${width}.json`,JSON.stringify(rounds,null,2));
      assert.deepEqual(errors,[]);
    } finally {await context.close();}
  }} finally {await browser.close();}
});

test('PA4 헤더 목록·0명 × ko/vi × 360/390: 보이는 라벨 48px·리셋 후 모양·Enter/Space',async()=>{
  const browser=await chromium.launch();
  try { for(const width of [360,390]) for(const lang of ['ko','vi']) for(const empty of [false,true]) {
    const {context,page}=await open(browser,width,lang,empty);
    try {
      const button=page.locator('.people-header [data-act="add"]');
      await button.waitFor();
      await page.evaluate(()=>document.fonts.ready);
      const box=await button.evaluate(e=>{
        const s=getComputedStyle(e),b=e.getBoundingClientRect(),root=getComputedStyle(document.documentElement);
        const swatch=document.createElement('span');swatch.style.color=root.getPropertyValue('--color-primary');document.body.append(swatch);
        const primary=getComputedStyle(swatch).color;swatch.remove();
        return {left:b.left,right:b.right,width:b.width,height:b.height,size:s.fontSize,line:s.lineHeight,border:s.borderTopWidth,
          display:s.display,background:s.backgroundColor,primary,overflow:document.documentElement.scrollWidth>innerWidth};
      });
      assert.equal(await button.textContent(),dict[lang].people.addLabel);
      assert.equal(await page.locator('[data-act="add"]').count(),empty?2:1);
      assert.ok(box.width>=48&&box.height>=48);
      assert.ok(box.left>=0&&box.right<=width, `헤더 라벨이 화면 안: ${JSON.stringify(box)}`);
      // flex 헤더의 자식은 inline-flex도 계산 스타일에서 flex로 blockify된다.
      assert.deepEqual([box.size,box.line,box.border,box.display],['14px','18px','0px','flex']);
      assert.equal(box.background,box.primary);assert.equal(box.overflow,false);
      for(const key of ['Enter','Space']) {
        await button.focus();await page.keyboard.press(key);
        await page.locator('.feedback-sheet.is-open').waitFor();
        await page.keyboard.press('Escape');await gone(page);
        assert.equal(await button.evaluate(e=>e===document.activeElement),true);
      }
      await artifact(page,`header-${empty?'empty':'list'}-${lang}-${width}`);
    } finally {await context.close();}
  }} finally {await browser.close();}
});

test('PA2 실제 저장/오류/닫기: 기존 저장 모양·선입력 강요 0·목 API만',async()=>{
  const browser=await chromium.launch();
  try {
    for(const mode of ['name','birth','full','empty','invalid','cancel','close','escape','scrim','back']) {
      const {context,page,requests,errors}=await open(browser);
      try {
        await add(page);await page.locator('.feedback-sheet.is-open').waitFor();
        assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
        if(mode==='cancel') {
          await page.getByRole('button',{name:dict.ko.people.addSave,exact:true}).focus();await page.keyboard.press('Tab');
          assert.equal(await page.getByRole('button',{name:dict.ko.common.close,exact:true}).evaluate(e=>e===document.activeElement),true);
          await page.keyboard.press('Shift+Tab');
          assert.equal(await page.getByRole('button',{name:dict.ko.people.addSave,exact:true}).evaluate(e=>e===document.activeElement),true);
        }
        const before=await stored(page);
        const nick=page.locator('.person-group input:not([inputmode])'),birth=page.locator('.person-group input[inputmode]');
        if(['name','full'].includes(mode))await nick.fill('지수');
        if(['birth','full'].includes(mode))await birth.fill('19960412');
        if(mode==='full') {
          await page.getByRole('combobox',{name:dict.ko.birth.hourLabel,exact:true}).selectOption('12');
          await page.locator('.people-add__scroll > label select').selectOption('work');
          await page.locator('.roster__list button').first().click();
        }
        if(mode==='invalid')await birth.fill('19950230');
        if(['name','birth','full','empty','invalid'].includes(mode)) {
          await page.getByRole('button',{name:dict.ko.people.addSave,exact:true}).click();
          if(['empty','invalid'].includes(mode)) {
            assert.deepEqual(await stored(page),before);assert.ok(await page.locator('.feedback-sheet').count());
            assert.equal(await page.locator(mode==='empty'?'.form-note':'.feedback-field-error').isVisible(),true);
          } else {
            await gone(page);
            const after=await stored(page),saved=after.find(p=>p.id!=='rc40-person');
            assert.equal(after.length,2);assert.ok(saved);assert.equal(saved.birth,mode==='name'?'':'1996-04-12');
            assert.equal(saved.nickname,mode==='birth'?'': '지수');assert.equal(saved.relation,mode==='full'?'work':'friend');
            assert.deepEqual(Object.keys(saved).sort(),(mode==='full'?['id','nickname','birth','relation','birthHour','tags']:['id','nickname','birth','relation']).sort());
            if(mode==='full'){assert.equal(saved.birthHour,12);assert.deepEqual(saved.tags,['cheerful']);}
            await page.waitForURL(u=>u.hash===`#/people/${encodeURIComponent(saved.id)}`);
          }
        } else {
          await nick.fill('保存しない');
          if(mode==='cancel'||mode==='close') await page.getByRole('button',{name:dict.ko.common[mode],exact:true}).click();
          if(mode==='escape')await page.keyboard.press('Escape');
          if(mode==='scrim')await page.locator('.feedback-scrim').click({position:{x:3,y:3}});
          if(mode==='back')await page.goBack();
          await gone(page);assert.deepEqual(await stored(page),before);assert.equal(new URL(page.url()).hash,'#/people');
          assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
          assert.equal(await page.locator('[data-act="add"]').first().evaluate(e=>e===document.activeElement),true);
        }
        assert.deepEqual(errors,[]);
        const create=requests.map(r=>JSON.parse(r.body||'{}')).filter(r=>r.id);
        // A name-only person stays on the device: the server keeps none, so no create is sent.
        assert.equal(create.length,['birth','full'].includes(mode)?1:0);
        for(const body of create)assert.deepEqual(Object.keys(body).sort(),['ownerId','id','nickname','birth','relation'].sort(),'생시/태그는 목 API 본문에도 유입 0');
        if(OUT)await writeFile(`${OUT}/flow-${mode}.json`,JSON.stringify({people:await stored(page),requests,errors},null,2));
      } finally {await context.close();}
    }
  } finally {await browser.close();}
});

test('PA3 공용 BirthInput 기본 순서/피커와 다른 bottomSheet 동작 불변',async()=>{
  const browser=await chromium.launch();
  const {context,page}=await open(browser);
  try {
    const state=await page.evaluate(async()=>{
      const {BirthInput}=await import('/web/ui/BirthInput.js');
      const {bottomSheet}=await import('/web/ui/feedback/bottomSheet.js');
      const {t}=await import('/web/i18nClient.js');
      const opts={groupLabel:'',birthLabel:t('birth.label'),nicknameLabel:t('birth.nickname'),pickerLabels:{openCta:t('birth.pickerOpen'),closeCta:t('birth.pickerClose'),invalid:t('birth.invalid'),future:t('birth.future'),underMin:t('birth.tooYoung')}};
      const input=BirthInput(opts);document.body.append(input.el);
      const birth=input.el.querySelector('input');birth.focus();birth.value='1996.04.12';birth.dispatchEvent(new Event('input',{bubbles:true}));
      const labels=[...input.el.querySelectorAll('.field__label')].map(e=>e.textContent);
      const expanded=input.el.querySelector('.birth-picker__toggle').getAttribute('aria-expanded');
      const plain=document.createElement('p');plain.textContent=t('people.addHint');
      bottomSheet({title:t('people.addTitle'),content:plain});
      const sheet=document.querySelector('.feedback-sheet');
      return {labels,expanded,className:sheet.className,overflow:getComputedStyle(sheet).overflowY,title:sheet.querySelector('.feedback-sheet__title').textContent};
    });
    assert.deepEqual(state.labels,[dict.ko.birth.label,dict.ko.birth.nickname]);assert.equal(state.expanded,'true');
    assert.equal(state.className,'feedback-sheet');assert.equal(state.overflow,'auto');assert.equal(state.title,dict.ko.people.addTitle);
  } finally {await context.close();await browser.close();}
});

test('PA5 add a person with a lunar birth date: saved and sent as the solar day · bad lunar day saves nothing · edit unchanged', async () => {
  const browser = await chromium.launch();
  const { context, page, requests, errors } = await open(browser);
  try {
    await add(page); await page.locator('.feedback-sheet.is-open').waitFor();
    const solar = page.locator('.person-group [data-value="solar"]'), lunar = page.locator('.person-group [data-value="lunar"]');
    assert.equal(await solar.getAttribute('aria-checked'), 'true', 'solar is chosen first, as on my own birth date');
    await lunar.click();
    await page.locator('.person-group input[inputmode]').fill('19950831');
    const save = page.getByRole('button', { name: dict.ko.people.addSave, exact: true });
    await save.click();
    assert.equal((await stored(page)).length, 1, 'no lunar day 31: nothing saved');
    await page.locator('.person-group input[inputmode]').fill('19950815');
    await save.click(); await gone(page);
    const saved = (await stored(page)).find((p) => p.id !== 'rc40-person');
    assert.equal(saved.birth, '1995-09-09', 'Chuseok 1995');
    await page.waitForFunction(() => location.hash.startsWith('#/people/'));
    assert.deepEqual(requests.map((r) => JSON.parse(r.body || '{}')).filter((r) => r.id).map((r) => r.birth), ['1995-09-09']);
    await page.locator('[data-act="edit-person"]').first().click(); await page.locator('.feedback-sheet.is-open').waitFor();
    assert.equal(await page.locator('.feedback-sheet [data-value="lunar"]').count(), 0, 'editing keeps the form it had');
    assert.deepEqual(errors, []);
  } finally { await context.close(); await browser.close(); }
});
