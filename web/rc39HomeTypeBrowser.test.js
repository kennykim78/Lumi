/** RC39 2a-r2 실제 홈/공용 탭바. 정적 파일+가짜 API 응답만(서버/DB 0).
 * ko/vi × 360/390 × 0/1/2명 × 완료 유무, 원자료 N=3 동일.
 * 실제 앱 탭바를 사용한다. 홈 상태만 mountHome ctx 로 고정(엔진/시드 미검증).
 * 다크/실기기/낭독기/향후 VI 번역은 관측 밖. PNG는 개수/치수만 비교, 픽셀 바이트 제외.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = new URL('../',import.meta.url);
const MIME = {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2'};
const OUT = process.env.RC39_HOME_OUT;

async function open(browser,width,lang) {
  const context = await browser.newContext(fixedContextOptions({viewport:{width,height:740},reducedMotion:'reduce',serviceWorkers:'block'}));
  await fixClock(context);
  await context.addInitScript(lang => {
    localStorage.setItem('lumi:selfBirth','1980-01-02');
    localStorage.setItem('lumi:anonId','rc39-home-fixed');
    localStorage.setItem('lumi:lang',lang);
  },lang);
  const errors = [];
  await context.route('**/*',async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://home.test') return route.abort();
    if (url.pathname === '/public/config.js') return route.fulfill({contentType:MIME['.js'],body:'window.LUMI_CONFIG = {};'});
    if (url.pathname.startsWith('/api/')) return route.fulfill({json:{}});
    assert.match(url.pathname,/^\/(?:public|web|engine|i18n|locale|content)\/[\w./-]+$/);
    assert.ok(!url.pathname.split('/').includes('..'));
    try {
      return await route.fulfill({body:await readFile(new URL(url.pathname.slice(1),ROOT)),contentType:MIME[extname(url.pathname)] || 'application/octet-stream'});
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      return route.fulfill({status:404,body:''});
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://home.test/public/index.html#/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-act="createRoom"]').waitFor();
  await page.locator('.tabbar__label').first().waitFor();
  await page.evaluate(async () => {
    const {mountHome} = await import('/web/screens/home.js');
    const {t} = await import('/web/i18nClient.js');
    window.homeFixture = (count,done) => {
      const app = document.getElementById('app');
      app.innerHTML = '<section class="stack--loose stack"><div id="home-surface"></div></section>';
      mountHome(document.getElementById('home-surface'),{
        categoryTiles:['bored','bond','date','work'],greeting:t('home.greetingAnon',{day:''}),
        coldSavedCount:count,todayDone:done,recentMeetup:null,
        dailyPeople:count===2 ? [{nickname:'A',score:86,band:'good',line:'line'},{nickname:'B',score:71,band:'mid',line:'line'}] : null,
      });
    };
  });
  return {context,page,errors};
}

async function survey(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const r = e => {const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom,right:b.right};};
    const cs = e => {const s=getComputedStyle(e);return [s.fontSize,s.lineHeight,s.fontWeight,s.color];};
    const nodes = [...document.querySelectorAll('[data-act],.tabbar__item')];
    const hit = e => {
      const b=r(e), p=getComputedStyle(e,'::after');
      const w=p.content==='""' ? Math.max(b.w,parseFloat(p.width)||0) : b.w;
      const h=p.content==='""' ? Math.max(b.h,parseFloat(p.height)||0) : b.h;
      return {act:e.dataset.act || e.dataset.tab,rect:b,hit:[w,h],hitRect:{x:b.x+(b.w-w)/2,y:b.y+(b.h-h)/2,w,h}};
    };
    const tiles=[...document.querySelectorAll('[data-act="category"]')];
    const labels=tiles.map(e=>[...e.querySelectorAll('span')].find(n=>n.style.fontWeight==='600'));
    const done=document.querySelector('[data-role="todayDone"]');
    const mark=document.querySelector('[data-role="done-mark"]');
    const more=document.querySelector('[data-act="morePeople"]');
    const tabs=[...document.querySelectorAll('.tabbar__item')].map(e=>({rect:r(e),label:r(e.querySelector('.tabbar__label')),icon:r(e.querySelector('.tabbar__icon')),style:cs(e.querySelector('.tabbar__label')),active:e.classList.contains('is-active')}));
    const hits=nodes.map(hit);
    const small=hits.filter(e=>e.hit[0]<47.99 || e.hit[1]<47.99);
    const controlOverlaps=[];
    for(let i=0;i<hits.length;i++) for(let j=i+1;j<hits.length;j++) {
      // 고정 탭바 뒤로 스크롤되는 본문은 하단 접근 시험으로 별도 확인한다.
      if(!nodes[i].dataset.act || !nodes[j].dataset.act) continue;
      const a=hits[i].hitRect,b=hits[j].hitRect;
      if(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>.1 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>.1) controlOverlaps.push([hits[i].act,hits[j].act]);
    }
    const wraps=labels.map(e=>r(e).h / parseFloat(getComputedStyle(e).lineHeight));
    const cold=document.querySelector('[data-act="addPerson"]')?.previousElementSibling?.querySelector('span');
    const empty=document.querySelector('#home-surface [style*="padding:16px 18px"]');
    const buttons=Object.fromEntries(['createRoom','enterCode','addPerson'].map(a=>[a,document.querySelector(`[data-act="${a}"]`)]).filter(([,e])=>e).map(([a,e])=>[a,{style:cs(e),rect:r(e)}]));
    let badge=null;
    if(mark) {
      const b=mark.getBoundingClientRect(),i=tiles[0].querySelector('span[style*="width:44px"]').getBoundingClientRect();
      const tile=tiles[0].getBoundingClientRect(),text=done.parentElement.getBoundingClientRect();
      badge={inside:b.left>=tile.left && b.top>=tile.top && b.right<=tile.right && b.bottom<=tile.bottom,
        beforeText:b.bottom<=text.top,iconBoxIntersection:[Math.max(0,Math.min(b.right,i.right)-Math.max(b.left,i.left)),Math.max(0,Math.min(b.bottom,i.bottom)-Math.max(b.top,i.top))]};
    }
    return {overflow:document.documentElement.scrollWidth>innerWidth,small,controlOverlaps,tileHeights:tiles.map(e=>r(e).h),labels:labels.map(cs),wraps,
      done:done ? {style:cs(done),rect:r(done)} : null,mark:mark ? {left:getComputedStyle(mark).left,top:getComputedStyle(mark).top,rect:r(mark)} : null,
      more:more ? {style:cs(more),hit:hit(more)} : null,cold:cold ? cs(cold):null,empty:empty ? cs(empty):null,buttons,tabs,
      badge,ellipsis:nodes.filter(e=>getComputedStyle(e).textOverflow==='ellipsis').length};
  });
}

test('HB1 실제 홈 24상태 · 48px · 360 줄바꿈/겹침 · 원자료 3회 동일',async () => {
  const browser=await chromium.launch();
  const rows=[];
  try {
    for (const width of [360,390]) for (const lang of ['ko','vi']) {
      const {context,page,errors}=await open(browser,width,lang);
      try {
        for (const count of [0,1,2]) for (const done of [false,true]) {
          const rounds=[];
          for (let run=0;run<3;run++) {
            await page.evaluate(([c,d])=>window.homeFixture(c,d),[count,done]);
            await page.evaluate(()=>scrollTo(0,0));
            const metrics=await survey(page);
            await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
            metrics.bottom=await page.evaluate(()=>{
              const end=document.querySelector('#home-surface > div > div:last-child').getBoundingClientRect();
              return {end:end.bottom,tab:document.querySelector('.tabbar').getBoundingClientRect().top};
            });
            rounds.push(metrics);
          }
          assert.deepEqual(rounds[1],rounds[0]);assert.deepEqual(rounds[2],rounds[0]);
          const m=rounds[0],name=`${lang}-${width}-${count}-${done?'done':'off'}`;
          assert.equal(m.overflow,false,name);assert.deepEqual(m.small,[],name);assert.equal(m.ellipsis,0,name);
          assert.deepEqual(m.controlOverlaps,[],name+' 조작 영역 겹침');
          assert.equal(m.labels.length,4);assert.equal(new Set(m.tileHeights).size,1,'같은 줄 타일 높이');
          for (const s of m.labels) assert.deepEqual(s,['14px','18px','600','rgb(43, 42, 40)']);
          if(lang==='ko') assert.deepEqual(m.wraps,[1,1,1,1],name);
          else assert.ok(m.wraps.every(n=>Number.isInteger(n) && n>=1),'VI 줄바꿈 허용');
          if(done) {
            assert.deepEqual(m.done.style,['13px','18px','400','rgb(110, 106, 99)']);
            assert.equal(m.mark.left,'8px');assert.equal(m.mark.top,'8px');
            // 장식 span 사각형은 정본에서도 겹친다. 조작 글자와 겹침/타일 밖 이탈만 금지한다.
            assert.equal(m.badge.inside,true,name);assert.equal(m.badge.beforeText,true,name);
          }
          if(m.more) assert.deepEqual(m.more.style.slice(0,2),['14px','18px']);
          if(m.cold) assert.deepEqual([m.cold[0],m.cold[1],m.cold[3]],['13px','18px','rgb(110, 106, 99)']);
          assert.deepEqual([m.empty[0],m.empty[1],m.empty[3]],['13px','18px','rgb(110, 106, 99)']);
          assert.deepEqual(m.buttons.enterCode.style,['14px',m.buttons.enterCode.style[1],'600','rgb(43, 42, 40)']);
          for (const tab of m.tabs) {
            assert.equal(tab.rect.h,56);assert.equal(tab.label.h,18);
            assert.deepEqual(tab.style.slice(0,2),['13px','18px']);
            assert.ok(tab.icon.bottom<=tab.label.y && tab.label.bottom<=tab.rect.bottom);
            if(!tab.active) assert.equal(tab.style[3],'rgb(110, 106, 99)');
          }
          assert.ok(m.bottom.end<=m.bottom.tab,name+' 하단 접근');
          rows.push({name,...m});
          if(OUT && (width===360 || (lang==='ko' && count===0 && !done))) {
            await mkdir(OUT,{recursive:true});
            await page.screenshot({path:`${OUT}/${name}.png`,fullPage:true});
          }
        }
        assert.deepEqual(errors,[]);
      } finally {await context.close();}
    }
    if(OUT) await writeFile(`${OUT}/home-metrics.json`,JSON.stringify(rows,null,2));
    console.log('홈 24/24 상태 × 3회 원자료 동일');
  } finally {await browser.close();}
});

test('HB2 실제 앱 공용 탭바 홈/사람/설정/오늘/궁합/보드/약관/기록 360 · ko/vi',async () => {
  const browser=await chromium.launch();
  const rows=[];
  try {
    for (const lang of ['ko','vi']) {
      const {context,page,errors}=await open(browser,360,lang);
      try {
        for (const path of ['/','/people','/settings','/today','/couple','/board','/legal/terms','/history']) {
          const rounds=[];
          for(let run=0;run<3;run++) {
            await page.goto(`http://home.test/public/index.html#${path}`,{waitUntil:'domcontentloaded'});
            await page.locator('.tabbar__label').first().waitFor();
            await page.evaluate(async()=>{await document.fonts.ready;});
            rounds.push(await page.evaluate(()=>[...document.querySelectorAll('.tabbar__item')].map(e=>{
              const label=e.querySelector('.tabbar__label'),icon=e.querySelector('.tabbar__icon');
              const b=e.getBoundingClientRect(),l=label.getBoundingClientRect(),i=icon.getBoundingClientRect(),s=getComputedStyle(label);
              return {text:label.textContent,width:b.width,height:b.height,labelHeight:l.height,size:s.fontSize,line:s.lineHeight,color:s.color,
                overlap:i.bottom>l.top || l.bottom>b.bottom,overflow:l.width>b.width,active:e.getAttribute('aria-current')};
            })));
          }
          assert.deepEqual(rounds[1],rounds[0]);assert.deepEqual(rounds[2],rounds[0]);
          assert.equal(rounds[0].length,3);
          for(const tab of rounds[0]) {
            assert.equal(tab.height,56);assert.equal(tab.labelHeight,18);assert.equal(tab.size,'13px');
            assert.equal(tab.overlap,false);assert.equal(tab.overflow,false);
            if(!tab.active) assert.equal(tab.color,'rgb(110, 106, 99)');
          }
          rows.push({lang,path,tabs:rounds[0]});
          if(OUT) {await mkdir(OUT,{recursive:true});await page.screenshot({path:`${OUT}/tabs-${lang}-${path.replaceAll('/','_')}.png`});}
        }
        assert.deepEqual(errors,[]);
      } finally {await context.close();}
    }
    if(OUT) await writeFile(`${OUT}/tab-metrics.json`,JSON.stringify(rows,null,2));
    console.log('공용 탭바 16/16 경로·언어 조합 × 3회 원자료 동일(본문 전체 QA 아님)');
  } finally {await browser.close();}
});
