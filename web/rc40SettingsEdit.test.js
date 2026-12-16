/** RC40 QA2-SETTINGS-EDIT-01: 실제 앱 DOM, 파일 응답 목(서버/DB/외부 접속 0).
 * setter 함수 진입 자체를 관측(같은 값 쓰기도 셈). ko/vi × 360/390, 원자료 N=3.
 * 관측 밖: OS 키보드·낭독기·원어민 검수·다크·생일 달력 내부 7열(이번 시안 밖).
 */
import test from 'node:test';
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = new URL('../', import.meta.url);
const OUT = process.env.RC40_SETTINGS_OUT;
const MIME = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2' };
const dict = Object.fromEntries(await Promise.all(['ko','vi'].map(async l => [l, JSON.parse(await readFile(new URL(`i18n/${l}.json`,ROOT),'utf8'))])));
const SETTERS = ['setSelfName','setSelfBirthHour','setSelfGender','getSoloUser','setSelfBirthCal'];
const TMP = fileURLToPath(new URL('_workspace/design/RC40/settings/tmp/',ROOT));
async function launch() {
  await mkdir(TMP,{recursive:true});
  const before = { TEMP:process.env.TEMP, TMP:process.env.TMP };
  process.env.TEMP = TMP; process.env.TMP = TMP;
  try { return await chromium.launch({downloadsPath:TMP}); }
  finally { for(const [k,v] of Object.entries(before)) { if(v===undefined)delete process.env[k];else process.env[k]=v; } }
}

async function open(browser, width, lang) {
  const context = await browser.newContext(fixedContextOptions({ viewport:{width,height:844}, reducedMotion:'reduce', serviceWorkers:'block' }));
  await fixClock(context);
  await context.addInitScript(lang => {
    if (!sessionStorage.getItem('settingsSeeded')) {
      sessionStorage.setItem('settingsSeeded','1');
      localStorage.setItem('lumi:anonId','rc40-settings-fixed');
      localStorage.setItem('lumi:ageConfirmed','1');
      localStorage.setItem('lumi:selfBirth','1985-03-02');
      localStorage.setItem('lumi:selfName','민수');
      localStorage.setItem('lumi:lang',lang);
    }
    globalThis.__settingsCalls = [];
  }, lang);
  await context.route('**/*',async route => {
    const u = new URL(route.request().url());
    assert.equal(u.origin,'http://settings.test','외부 요청 금지');
    if (u.pathname === '/public/config.js') return route.fulfill({ contentType:MIME['.js'], body:'window.LUMI_CONFIG = {};' });
    if (u.pathname.startsWith('/api/')) return route.fulfill({ json:{ok:true,people:[]} });
    assert.match(u.pathname,/^\/(?:public|web|engine|i18n|locale|content)\/[\w./-]+$/);
    assert.ok(!u.pathname.split('/').includes('..'));
    let body;
    try { body = await readFile(new URL(u.pathname.slice(1),ROOT)); }
    catch(e) { if(e.code !== 'ENOENT') throw e; return route.fulfill({status:404,body:''}); }
    if (u.pathname === '/web/identity.js') {
      let src = body.toString();
      for (const name of SETTERS) {
        const re = new RegExp(`(export function ${name}\\([^)]*\\) \\{)`,'g');
        assert.equal([...src.matchAll(re)].length,1,`${name} 계측 자리 1/1`);
        src = src.replace(re,`$1 globalThis.__settingsCalls.push('${name}');`);
      }
      body = Buffer.from(src);
    }
    return route.fulfill({ body, contentType:MIME[extname(u.pathname)] || 'application/octet-stream' });
  });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(45000);
  page.on('pageerror',e => errors.push(e.message));
  await page.goto('http://settings.test/public/index.html#/settings',{waitUntil:'domcontentloaded',timeout:45000});
  await page.locator('[data-row="name"]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return {context,page,errors};
}
const row = (p,k) => p.locator(`[data-row="${k}"]`);
const slot = (p,k) => p.locator(`[data-slot="${k}"]`);
const button = (p,k,key,lang='ko') => slot(p,k).getByRole('button',{name:dict[lang].common[key],exact:true});
const calls = p => p.evaluate(() => globalThis.__settingsCalls.splice(0));
async function capture(page,name) {
  if (!OUT) return;
  await mkdir(OUT,{recursive:true});
  await page.screenshot({path:`${OUT}/${name}.png`,fullPage:false});
}
async function metrics(page,k) {
  return slot(page,k).evaluate(s => {
    const r=s.previousElementSibling, value=r.querySelector('.settings-row__value');
    const controls=[r,...s.querySelectorAll('button,input,select')].filter(e=>e.getClientRects().length);
    // BirthPicker의 기존 44px 그림은 tap-hit::after로 48px 조작 영역을 갖는다.
    // 계산 크기만 믿지 않고 그림 바깥 위/아래 hit-test도 함께 확인한다.
    const hitRect=e=>{
      const b=e.getBoundingClientRect(),p=getComputedStyle(e,'::after');
      const expanded=e.classList.contains('tap-hit') && p.content!=='none';
      const width=expanded?Math.max(b.width,parseFloat(p.width)||0):b.width;
      const height=expanded?Math.max(b.height,parseFloat(p.height)||0):b.height;
      return {width,height,left:b.x+(b.width-width)/2,right:b.x+(b.width+width)/2,top:b.y+(b.height-height)/2,bottom:b.y+(b.height+height)/2};
    };
    return { expanded:r.getAttribute('aria-expanded'),transform:getComputedStyle(r.querySelector('.settings-row__chevron')).transform,
      value:value.textContent,color:getComputedStyle(value).color,
      overflow:document.documentElement.scrollWidth>innerWidth || s.scrollWidth>s.clientWidth,
      small:controls.filter(e=>{const b=hitRect(e);return b.width<47.99||b.height<47.99;}).map(e=>[e.tagName,e.textContent,hitRect(e)]),
      hitMisses:controls.filter(e=>e.classList.contains('tap-hit')).filter(e=>{
        const b=hitRect(e),x=(b.left+b.right)/2;
        return [b.top+.1,b.bottom-.1].some(y=>{const h=document.elementFromPoint(x,y);return h!==e&&!e.contains(h);});
      }).map(e=>e.textContent),
      clipped:controls.filter(e=>{const b=hitRect(e),p=s.closest('.settings-card').getBoundingClientRect();return b.left<p.left-.1||b.right>p.right+.1;}).map(e=>e.tagName),
      buttons:[...s.querySelectorAll('.btn')].map(e=>[e.textContent,getComputedStyle(e).fontSize,getComputedStyle(e).lineHeight]),
    };
  });
}

test('SE1 이름: 취소/행 재탭 setter 0 · 저장 1 · 저장값 재열기 · 원자료 N=3',async()=>{
  const browser=await launch();
  try { for(const width of [360,390]) {
    const {context,page,errors}=await open(browser,width,'ko');
    try {
      await calls(page);
      const rounds=[];
      for(let n=0;n<3;n++) {
        await page.evaluate(()=>localStorage.setItem('lumi:selfName','민수'));
        await row(page,'name').click();
        const input=slot(page,'name').locator('input');
        assert.equal(await slot(page,'name').locator('label.field .field__label').textContent(),dict.ko.settings.rowName);
        assert.equal(await input.inputValue(),'민수');
        await input.fill('민아');
        const m=await metrics(page,'name');rounds.push(m);
        assert.equal(m.expanded,'true');assert.equal(m.transform,'matrix(0, 1, -1, 0, 0, 0)');
        assert.equal(m.overflow,false);assert.deepEqual(m.small,[]);assert.deepEqual(m.clipped,[]);
        assert.deepEqual(m.buttons,[[dict.ko.common.cancel,'14px','18px'],[dict.ko.common.save,'14px','18px']]);
        if(!n)await capture(page,`name-open-${width}`);
        await page.evaluate(()=>localStorage.setItem('lumi:selfName','외부 저장값'));
        await button(page,'name','cancel').click();
        assert.equal(await slot(page,'name').isHidden(),true);
        assert.equal(await row(page,'name').getAttribute('aria-expanded'),'false');
        assert.equal(await slot(page,'name').locator('input').inputValue(),'민수','취소 직후 draft 원복');
        assert.deepEqual(await calls(page),[]);
        if(!n)await capture(page,`name-cancel-${width}`);
        await page.evaluate(()=>localStorage.setItem('lumi:selfName','민지'));
        await row(page,'name').click();assert.equal(await input.inputValue(),'민지','저장값을 새로 읽음');
        await input.fill('버릴 값');await row(page,'name').click();
        assert.equal(await input.inputValue(),'민지');assert.deepEqual(await calls(page),[]);
        await row(page,'name').click();await input.fill('민아');await button(page,'name','save').click();
        assert.deepEqual(await calls(page),['setSelfName']);
        assert.equal(await page.evaluate(()=>localStorage.getItem('lumi:selfName')),'민아');
        await input.fill('다시 버릴 값');await button(page,'name','cancel').click();
        await row(page,'name').click();assert.equal(await input.inputValue(),'민아');
        await row(page,'name').click();assert.deepEqual(await calls(page),[]);
      }
      assert.deepEqual(rounds[0],rounds[1]);assert.deepEqual(rounds[1],rounds[2]);
      assert.deepEqual(errors,[]);
      if(OUT)await writeFile(`${OUT}/name-${width}.json`,JSON.stringify(rounds,null,2)+'\n');
    } finally {await context.close();}
  }} finally {await browser.close();}
});

test('SE2 생일/생시 공통 원복, 성별 null 미선택→몰라요→null 재열기',async()=>{
  const browser=await launch();
  const rounds=[];
  try { for(const width of [360,390]) for(let n=0;n<3;n++) {
    const {context,page,errors}=await open(browser,width,'ko');
    const observed=[];
    try {
      await calls(page);
      for(const [k,selector,draft,saved,setters] of [
        ['birth','input[inputmode="numeric"]','1990.05.17','1985.03.02',['getSoloUser','setSelfBirthCal']],
        ['hour','select','2','',['setSelfBirthHour']],
      ]) {
        await row(page,k).click();
        const field=slot(page,k).locator(selector);
        const m=await metrics(page,k);observed.push(m);assert.equal(m.overflow,false);assert.deepEqual(m.small,[]);assert.deepEqual(m.hitMisses,[]);assert.deepEqual(m.clipped,[]);
        const change=()=>k==='hour'?field.selectOption(draft):field.fill(draft);
        for(const cancel of [true,false]) {
          await change();
          if(cancel)await button(page,k,'cancel').click();else await row(page,k).click();
          assert.equal(await slot(page,k).isHidden(),true);assert.equal(await field.inputValue(),saved);
          assert.deepEqual(await calls(page),[]);await row(page,k).click();assert.equal(await field.inputValue(),saved);
        }
        await change();await button(page,k,'save').click();
        await page.waitForFunction(()=>globalThis.__settingsCalls.length>0);
        assert.deepEqual(await calls(page),setters);
        await row(page,k).click();await row(page,k).click();assert.equal(await field.inputValue(),draft);
        await button(page,k,'cancel').click();assert.deepEqual(await calls(page),[]);
      }
      await row(page,'gender').click();
      const gender=slot(page,'gender');
      assert.equal(await gender.locator('[aria-checked="true"]').count(),0);
      assert.equal(await row(page,'gender').locator('.settings-row__value').textContent(),dict.ko.settings.notSet);
      await capture(page,`gender-unset-${width}`);
      await gender.locator('[data-gender=""]').click();assert.equal(await gender.locator('[data-gender=""]').getAttribute('aria-checked'),'true');
      const m=await metrics(page,'gender');observed.push(m);assert.deepEqual(m.small,[]);assert.equal(m.overflow,false);assert.deepEqual(m.clipped,[]);
      await capture(page,`gender-unknown-${width}`);
      await button(page,'gender','cancel').click();assert.deepEqual(await calls(page),[]);
      await row(page,'gender').click();assert.equal(await gender.locator('[aria-checked="true"]').count(),0);
      await gender.locator('[data-gender="M"]').click();await row(page,'gender').click();assert.deepEqual(await calls(page),[]);
      await row(page,'gender').click();assert.equal(await gender.locator('[aria-checked="true"]').count(),0);
      await gender.locator('[data-gender=""]').click();await button(page,'gender','save').click();assert.deepEqual(await calls(page),['setSelfGender']);
      assert.equal(await page.evaluate(async()=> (await import('/web/identity.js')).getSelfGender()),null);
      await row(page,'gender').click();await row(page,'gender').click();assert.equal(await gender.locator('[aria-checked="true"]').count(),0);
      await gender.locator('[data-gender="F"]').click();await button(page,'gender','save').click();assert.deepEqual(await calls(page),['setSelfGender']);
      await row(page,'gender').click();await row(page,'gender').click();assert.equal(await gender.locator('[data-gender="F"]').getAttribute('aria-checked'),'true');
      assert.deepEqual(errors,[]);
      rounds.push({width,observed});
    } finally {await context.close();}
  }
  for(const width of [360,390]) {
    const r=rounds.filter(r=>r.width===width);
    assert.equal(r.length,3);assert.deepEqual(r[0],r[1]);assert.deepEqual(r[1],r[2]);
  }
  if(OUT)await writeFile(`${OUT}/other-editors.json`,JSON.stringify(rounds,null,2)+'\n');
  } finally {await browser.close();}
});

test('SE3 언어 안내 ko/vi · 버튼 0 · 선택 즉시 저장/reload · 360/390',async()=>{
  assert.equal(dict.ko.settings.languageImmediate,'화면에 사용할 언어를 골라요. 고르면 바로 적용되고 화면을 다시 불러와요.'); // 0451③ 설명체
  assert.equal(beforeViFill('i18n/vi.json',dict.vi).settings.languageImmediate,'[VI-TODO] 화면에 사용할 언어를 골라요. 고르면 바로 적용되고 화면을 다시 불러와요.'); // 0488을 되돌려 0451③ 원본 잠금 유지
  const browser=await launch();
  const rounds=[];
  try { for(const width of [360,390]) for(let n=0;n<3;n++) {
    const {context,page,errors}=await open(browser,width,'ko');
    const observed=[];
    try {
      for(const lang of ['ko','vi']) {
        await row(page,'language').click();
        const s=slot(page,'language');
        assert.equal(await s.locator('button').count(),0);
        // 저장소 관례: vi 원어민 검수 전 표시는 다른 설정 문구처럼 팩 값 그대로 그린다.
        assert.ok((await s.textContent()).includes(dict[lang].settings.languageImmediate));
        const m=await metrics(page,'language');observed.push(m);assert.deepEqual(m.small,[]);assert.equal(m.overflow,false);assert.deepEqual(m.clipped,[]);
        await capture(page,`language-${lang}-${width}`);
        if(lang==='ko') {
          await Promise.all([page.waitForEvent('load',{timeout:45000}),s.locator('select').selectOption('vi')]);
          await row(page,'language').waitFor();
          assert.equal(await page.evaluate(()=>localStorage.getItem('lumi:lang')),'vi');
          assert.equal(await page.evaluate(()=>location.hash),'#/settings');
          assert.equal(await page.evaluate(async()=> (await import('/web/i18nClient.js')).getLanguage()),'vi');
        }
      }
      assert.deepEqual(errors,[]);
      rounds.push({width,observed});
    } finally {await context.close();}
  }
  for(const width of [360,390]) {
    const r=rounds.filter(r=>r.width===width);
    assert.equal(r.length,3);assert.deepEqual(r[0],r[1]);assert.deepEqual(r[1],r[2]);
  }
  if(OUT)await writeFile(`${OUT}/languages.json`,JSON.stringify(rounds,null,2)+'\n');
  } finally {await browser.close();}
});
