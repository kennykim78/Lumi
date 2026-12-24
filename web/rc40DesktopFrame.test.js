/** RC40 QA2-DESKTOP-FRAME-01: 실제 앱/Chromium, 파일 응답 목만(실서버/DB 0).
 * 원자료 RC40_DESKTOP_OUT의 phase별 JSON: 날짜/anonId/언어/사람 고정, 각 조합 N=3 전체 비교.
 * DF9는 달 사각형·안내 y/h·다음 폼 y·앱 y의 중복 제거 상태 목록(시각/프레임수 제외).
 * DF7은 가상 시계로 실제 8초 가드 콜백을 실행. 실제 대기 시각은 rc39BootShare가 검증.
 * PNG는 폰트 래스터 차이 때문에 바이트 비교 제외; 개수/치수 별도 검증.
 * 관측 밖: 실기기 키보드/낭독기/번역 확정. 내부 스크롤 전환은 PM 결정으로 금지.
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock, FIXED_TIME } from '../tools/harness-clock.mjs';
import { stillPage } from './stillHarness.js';

const ROOT = new URL('../', import.meta.url);
const OUT = new URL(process.env.RC40_DESKTOP_OUT || '_workspace/design/RC40/desktop/', ROOT);
const PHASE = process.env.RC40_DESKTOP_PHASE || 'green';
const OLD = process.env.RC40_DESKTOP_OLD === '1';
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2' };
const originals = {'/web/app.js':'app.js.txt', '/public/assets/base.css':'base.css.txt', '/public/index.html':'index.html.txt', '/public/join.html':'join.html.txt'};
const rows = [];
const files = new Map();
let sharedBrowser;
after(async()=>{if(sharedBrowser)await sharedBrowser.close();});
await mkdir(OUT, {recursive:true});
async function save(name, value) { await writeFile(new URL(name, OUT), JSON.stringify(value, null, 2)+'\n'); }
async function repeat(run){const rounds=[];for(let n=0;n<3;n++)rounds.push(await run(n));return rounds;}
async function launch(t) {
  if(sharedBrowser)return sharedBrowser;
  const tmp = fileURLToPath(new URL('tmp/',OUT)); await mkdir(tmp,{recursive:true});
  const before = {TEMP:process.env.TEMP,TMP:process.env.TMP};
  process.env.TEMP=tmp;process.env.TMP=tmp;
  let browser;
  try { browser = await chromium.launch({downloadsPath:tmp}); }
  finally { for (const [k,v] of Object.entries(before)) {if(v===undefined)delete process.env[k];else process.env[k]=v;} }
  sharedBrowser=browser;return browser;
}
async function open(browser,{width=1280,height=844,theme='light',lang='ko',path='/public/index.html#/settings',fresh=false,hold=false,motion='reduce',observe=false,bootClock=false}={}) {
  const context = await browser.newContext(fixedContextOptions({viewport:{width,height},colorScheme:theme,serviceWorkers:'block',reducedMotion:motion}));
  if(motion==='reduce')await stillPage(context); // 'reduce' here means: measure the settled page
  await fixClock(context);
  if(bootClock)await context.clock.install({time:new Date(FIXED_TIME)});
  let release; const held = new Promise(ok=>{release=ok;});
  const errors=[];
  await context.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='http://desktop.test')return route.abort();
    if(u.pathname==='/public/config.js')return route.fulfill({contentType:MIME['.js'],body:'window.LUMI_CONFIG = {};'});
    if(u.pathname.startsWith('/api/'))return route.fulfill({json:{ok:true,people:[]}});
    assert.match(u.pathname,/^\/(?:public|web|engine|i18n|locale|content)\/[\w./-]+$/);
    assert.ok(!u.pathname.split('/').includes('..'));
    if(hold && /^\/web\/(app|join)\.js$/.test(u.pathname))await held;
    const source=OLD&&originals[u.pathname]?new URL('before/'+originals[u.pathname],OUT):new URL(u.pathname.slice(1),ROOT);
    if(!files.has(source.href))files.set(source.href,readFile(source));
    try {return route.fulfill({body:await files.get(source.href),contentType:MIME[extname(u.pathname)]||'application/octet-stream'});}
    catch(e){if(e.code!=='ENOENT')throw e;return route.fulfill({status:404,body:''});}
  });
  await context.addInitScript(({lang,fresh})=>{
    localStorage.setItem('lumi:lang',lang);localStorage.setItem('lumi:anonId','rc40-desktop-fixed');
    localStorage.setItem('lumi:visits','3');
    if(!fresh){localStorage.setItem('lumi:ageConfirmed','1');localStorage.setItem('lumi:selfBirth','1985-03-02');localStorage.setItem('lumi:selfName','민수');}
  },{lang,fresh});
  if(observe)await context.addInitScript(()=>{
    const s=window.__handoff={moons:[],forms:[],notes:[],app:[],maxScroll:0};
    const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height};};
    const add=(list,value)=>{if(!list.some(v=>JSON.stringify(v)===JSON.stringify(value)))list.push(value);};
    const sample=()=>{
      const app=document.getElementById('app');if(!app)return;
      const moon=app.querySelector('.mascot--moon'),form=app.querySelector('.onboarding-profile .screen-bleed,.join-form,[data-row="name"]');
      if(moon)add(s.moons,rect(moon));
      if(form)add(s.forms,{y:form.getBoundingClientRect().y});
      const note=document.querySelector('.viewport-notice');
      if(note){const b=note.getBoundingClientRect();add(s.notes,{y:b.y,h:b.height});}
      add(s.app,{y:app.getBoundingClientRect().y,form:!!form});
      s.maxScroll=Math.max(s.maxScroll,scrollY);
    };
    new MutationObserver(sample).observe(document,{childList:true,subtree:true});
    const tick=()=>{sample();if(!s.done)requestAnimationFrame(tick);};requestAnimationFrame(tick);
  });
  await context.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 전용 시험이 본다
  await context.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
  const page=await context.newPage();page.setDefaultTimeout(30000);page.setDefaultNavigationTimeout(45000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://desktop.test'+path,{waitUntil:hold?'commit':'load',timeout:45000});
  if(!hold){await page.locator(path.includes('join.html')?'.join-form':fresh?'.onb-dock':'[data-row="name"]').waitFor();await page.evaluate(()=>document.fonts.ready);}
  return {page,context,errors,release};
}
async function shot(page,name,n=0,loading=false){
  if(n!==0)return;
  // 엔트리를 쥔 부트 표본은 문서 load/폰트 완료가 오지 않는다. 현재 칠만 캡처한다.
  const prior=process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;
  if(loading)process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1';
  try{await page.screenshot({path:fileURLToPath(new URL(`${PHASE}-${name}.png`,OUT)),timeout:45000});}
  finally{if(prior===undefined)delete process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY;else process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY=prior;}
}
async function measure(page){
  return page.evaluate(()=>{
    const rect=e=>{if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return Object.fromEntries(['x','y','width','height','top','bottom','left','right'].map(k=>[k,Math.round(b[k]*1000)/1000]));};
    const app=document.querySelector('#app'),note=document.querySelector('.viewport-notice'),a=rect(app),n=rect(note),s=getComputedStyle(app);
    const overlap=(p,q)=>p&&q?Math.max(0,Math.min(p.right,q.right)-Math.max(p.left,q.left))*Math.max(0,Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)):0;
    const contents=[...app.querySelectorAll('h1,h2,p,input,button,a,.screen-bleed')].filter(e=>e.getClientRects().length);
    const ns=note&&getComputedStyle(note);
    return {app:a,note:n,order:note?.parentElement===app.parentElement&&note?.nextElementSibling===app,
      noteStyle:ns?{display:ns.display,position:ns.position,font:ns.fontSize,line:ns.lineHeight,padding:ns.padding,margin:ns.margin,bg:ns.backgroundColor,color:ns.color,border:ns.borderTopWidth,radius:ns.borderRadius}:null,
      frame:{paddingTop:s.paddingTop,minHeight:s.minHeight,overflowY:s.overflowY},
      scroll:{y:scrollY,max:document.documentElement.scrollHeight-innerHeight,x:document.documentElement.scrollWidth-innerWidth,root:document.scrollingElement.tagName,app:app.scrollTop},
      overlap:overlap(a,n),contentOverlap:contents.reduce((sum,e)=>sum+overlap(rect(e),n),0),
      tab:rect(document.querySelector('.tabbar')),first:rect(app.firstElementChild)};
  });
}
function frame(m,width=1280){
  assert.equal(m.order,true,'안내는 앱 바로 앞 일반 흐름 형제');
  assert.equal(m.noteStyle.position,'static');assert.equal(m.noteStyle.font,'13px');assert.equal(m.noteStyle.line,'18px');
  assert.equal(m.noteStyle.padding,'4px 12px');assert.equal(m.noteStyle.border,'1px');assert.equal(m.noteStyle.radius,'999px');
  assert.equal(m.note.width>0,true);assert.ok(Math.abs(m.note.x+m.note.width/2-width/2)<=.02,'중앙 정렬: Chromium 1/64px 반올림만 허용');
  assert.equal(m.note.height,28);assert.equal(m.app.width,430);assert.equal(m.frame.paddingTop,'32px');
  assert.equal(m.app.top-m.note.bottom,12);assert.equal(m.overlap,0);assert.equal(m.contentOverlap,0);
  assert.equal(m.frame.overflowY,'visible');assert.equal(m.scroll.root,'HTML');assert.equal(m.scroll.app,0);assert.equal(m.scroll.x,0);
}
test('DF1 1280 light/dark · ko/vi · 긴 이름 편집 상/중/하 window 스크롤 N3',async t=>{
  const browser=await launch(t);
  for(const theme of ['light','dark'])for(const lang of ['ko','vi']){
    const dict=JSON.parse(await readFile(new URL(`i18n/${lang}.json`,ROOT),'utf8'));
    const rounds=await repeat(async n=>{
      const {page,context,errors}=await open(browser,{theme,lang});
      try{
        assert.equal(await page.locator('.viewport-notice').textContent(),dict.viewport.notice);
        assert.equal(await page.locator('.viewport-notice').getAttribute('role'),'note');
        await page.locator('[data-row="name"]').click();
        const input=page.locator('[data-slot="name"] input');await input.fill('아주긴이름을편집하는친구');
        await page.evaluate(()=>{document.activeElement.blur();scrollTo(0,0);});
        const observed=[];
        const max=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);assert.ok(max>0,'실제 긴 편집기');
        for(const [label,y] of [['top',0],['middle',Math.floor(max/2)],['bottom',max]]){
          await page.evaluate(y=>scrollTo(0,y),y);
          const m=await measure(page);observed.push(m);
          frame(m);assert.equal(m.note.top+m.scroll.y,12);assert.equal(m.scroll.y,y);
          // 2026-12-14 늘 밝게: 어두운 설정 기기에서도 안내 띠는 밝은 값이다.
          assert.equal(m.noteStyle.bg,'rgb(255, 255, 255)');
          assert.equal(m.noteStyle.color,'rgb(110, 106, 99)');
          assert.equal(m.tab.bottom,844);assert.equal(m.tab.width,430);
          if(label==='bottom')assert.ok(m.note.bottom<0,'안내가 문서와 함께 뷰 밖으로 올라간다');
          await shot(page,`1280-${theme}-${lang}-${label}`,n);
        }
        await input.focus();assert.equal(await input.evaluate(e=>e===document.activeElement),true);
        assert.deepEqual(errors,[]);return observed;
      }finally{await context.close();}
    });
    assert.deepEqual(rounds[0],rounds[1]);assert.deepEqual(rounds[1],rounds[2]);rows.push({kind:'scroll',theme,lang,rounds});
  }
  await save(`${PHASE}-render.json`,rows);
});
test('DF2 599/600 경계 · 빈 콘텐츠 프레임 최소 높이 · 불필요한 문서 스크롤 0',async t=>{
  const browser=await launch(t),observed=[];
  for(const width of [599,600,1280])for(const height of [430,844]){
    const {page,context}=await open(browser,{width,height});
    try{
      // 프레임 자체의 짧은 콘텐츠 조건. 실서비스 화면 높이 판정과 구별한다.
      await page.evaluate(()=>{document.getElementById('app').replaceChildren();scrollTo(0,0);});
      const m=await measure(page);observed.push({width,height,m});
      assert.equal(m.scroll.max,0,'앱 min-height + 안내가 새 스크롤을 만들지 않는다');
      assert.equal(m.app.bottom,height);
      if(width>=600){frame(m,width);assert.equal(m.note.top,12);assert.equal(m.app.top,52);assert.equal(m.app.height,height-52);}
      else{assert.equal(m.note,null);assert.equal(m.noteStyle.display,'none');assert.equal(m.app.top,0);assert.equal(m.app.height,height);}
    }finally{await context.close();}
  }
  await save(`${PHASE}-boundary.json`,observed);
});
test('DF3 join.html에는 안내 신설 0 · screen-bleed/모바일 프레임 기본값 유지 N3',async t=>{
  const browser=await launch(t),observed=[];
  for(const width of [360,390,600,1280]){
    const rounds=await repeat(async n=>{
      const {page,context,errors}=await open(browser,{width,path:'/public/join.html'});
      try{
        assert.equal(await page.locator('.viewport-notice').count(),0);
        const m=await measure(page);assert.equal(m.app.top,0);assert.equal(m.frame.paddingTop,'32px');
        assert.equal(m.app.width,width>=600?430:width);assert.equal(m.frame.minHeight,'844px');assert.equal(m.scroll.x,0);
        const bleed=await page.locator('.screen-bleed').boundingBox();assert.equal(bleed.y,0);
        const form=await page.locator('.join-form').boundingBox();assert.equal(form.y,0);
        assert.deepEqual(errors,[]);await shot(page,`join-${width}`,n);return {m,bleed,form};
      }finally{await context.close();}
    });
    assert.deepEqual(rounds[0],rounds[1]);assert.deepEqual(rounds[1],rounds[2]);observed.push({width,rounds});
  }
  await save(`${PHASE}-join.json`,observed);
});
test('DF4 360/390 모바일 변화 0 · 기본 32/24·탭바·안내 숨김 N3',async t=>{
  const browser=await launch(t),observed=[];
  for(const width of [360,390]){
    const rounds=await repeat(async n=>{
      const {page,context,errors}=await open(browser,{width});
      try{
        const m=await measure(page);assert.equal(m.note,null);assert.equal(m.noteStyle.display,'none');
        assert.equal(m.app.top,0);assert.equal(m.app.x,0);assert.equal(m.app.width,width);
        assert.equal(m.frame.paddingTop,'32px');assert.equal(m.frame.minHeight,'844px');assert.equal(m.frame.overflowY,'visible');
        assert.equal(m.tab.bottom,844);assert.equal(m.tab.width,width);assert.equal(m.scroll.x,0);
        await page.locator('[data-row="name"]').click();
        const edit=await measure(page);assert.deepEqual(errors,[]);await shot(page,`settings-${width}`,n);return {m,edit};
      }finally{await context.close();}
    });
    assert.deepEqual(rounds[0],rounds[1]);assert.deepEqual(rounds[1],rounds[2]);observed.push({width,rounds});
  }
  if(process.env.RC40_DESKTOP_COMPARE==='1'){
    // 제외 2필드: 숨긴 안내의 DOM 순서·계산 스타일. 표시/전체 사각형/문서 높이는 전부 대조.
    const visible=data=>data.map(({width,rounds})=>({width,rounds:rounds.map(r=>Object.fromEntries(Object.entries(r).map(([k,m])=>{
      const {order,noteStyle,...rest}=m;return [k,{...rest,noteDisplay:noteStyle.display}];
    })))}));
    assert.deepEqual(visible(observed),visible(JSON.parse(await readFile(new URL('baseline-mobile.json',OUT),'utf8'))));
  }
  await save(OLD?'baseline-mobile.json':`${PHASE}-mobile.json`,observed);
});
test('DF5 실제 탭바·삭제 확인·시트·설치 배너는 viewport 좌표/초점/스크롤 복원 유지',async t=>{
  const browser=await launch(t),observed=[];
  for(const height of [430,844]){
    const {page,context}=await open(browser,{height});
    try{
      await page.locator('[data-row="delete"]').click();
      await page.locator('.feedback-dialog.is-open').waitFor();
      const dialog=await page.locator('.feedback-dialog').boundingBox(),scrim=await page.locator('.feedback-scrim').boundingBox();
      assert.equal(scrim.x,0);assert.equal(scrim.y,0);assert.equal(scrim.width,1280);assert.equal(scrim.height,height);
      assert.equal(dialog.x+dialog.width/2,640);assert.equal(dialog.width,280);assert.ok(Math.abs(dialog.y+dialog.height/2-height/2)<1);
      assert.ok(dialog.y>=0&&dialog.y+dialog.height<=height);
      assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
      assert.equal(await page.locator('.feedback-dialog').evaluate(e=>e.contains(document.activeElement)),true);
      await shot(page,`dialog-${height}`);await page.keyboard.press('Escape');await page.locator('.feedback-scrim').waitFor({state:'detached'});
      assert.equal(await page.evaluate(()=>document.body.style.overflow),'');
      await page.locator('nav a[href="#/people"]').click();
      await page.locator('[data-act="add"]').first().click();await page.locator('.people-add-sheet.is-open').waitFor();
      const sheet=await page.locator('.people-add-sheet').boundingBox();assert.equal(sheet.y+sheet.height,height);assert.ok(sheet.height<=height*.8+.1);
      await shot(page,`sheet-${height}`);await page.keyboard.press('Escape');await page.locator('.feedback-scrim').waitFor({state:'detached'});
      await page.evaluate(()=>window.dispatchEvent(new Event('beforeinstallprompt',{cancelable:true})));
      await page.locator('.install-banner').waitFor();const banner=await page.locator('.install-banner').boundingBox(),tab=await page.locator('.tabbar').boundingBox();
      assert.equal(banner.width,430);assert.equal(tab.width,430);assert.equal(tab.y+tab.height,height);assert.equal(tab.y-(banner.y+banner.height),15);
      await shot(page,`install-${height}`);observed.push({height,dialog,scrim,sheet,banner,tab});
    }finally{await context.close();}
  }
  await save(`${PHASE}-overlays.json`,observed);
});
test('DF6 신규 온보딩 full bleed/dock: 문서 스크롤·초점·하단 접근성',async t=>{
  const browser=await launch(t),observed=[];
  for(const height of [430,844]){
    const {page,context}=await open(browser,{height,fresh:true});
    try{
      await page.evaluate(()=>scrollTo(0,0));const m=await measure(page);frame(m);
      const bleed=await page.locator('.screen-bleed').boundingBox(),dock=await page.locator('.onb-dock').boundingBox();
      assert.equal(bleed.y,52);assert.equal(dock.width,430);assert.equal(dock.y+dock.height,height);
      const input=page.locator('#onb-birth');await input.focus();assert.equal(await input.evaluate(e=>document.activeElement===e),true);
      await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
      const last=await page.locator('.onboarding-profile > a').boundingBox();assert.ok(last.y+last.height<=dock.y,'마지막 정책 링크까지 dock 위로 접근 가능');
      assert.equal((await measure(page)).contentOverlap,0);await shot(page,`onboarding-${height}`);observed.push({height,m,bleed,dock,last});
    }finally{await context.close();}
  }
  await save(`${PHASE}-onboarding.json`,observed);
});

test('DF7 두 진입 문서 부트 로딩/실패: 안내 0 · 100vh 새 스크롤/잘림 0',async t=>{
  const browser=await launch(t),observed=[];
  for(const path of ['/public/index.html','/public/join.html'])for(const height of [430,844]){
    const {page,context,release}=await open(browser,{path,height,hold:true,bootClock:true});
    try{
      await page.locator('#boot-guard').waitFor({state:'attached'});
      await context.clock.fastForward(8001); // 실제 가드의 8초 콜백 실행; wall-clock 대기만 제거.
      await page.locator('#boot-guard[role="status"]').waitFor();
      const states=[];
      for(const kind of ['loading','fail']){
        if(kind==='fail')await page.evaluate(()=>window.__boot.fail());
        const box=page.locator('#boot-guard'),b=await box.boundingBox(),m=await measure(page);
        assert.equal(await page.locator('.viewport-notice').count(),0);assert.equal(m.scroll.max,0);assert.equal(m.frame.minHeight,`${height}px`);
        assert.ok(b.y>=0&&b.y+b.height<=height);assert.equal(await box.getAttribute('role'),kind==='fail'?'alert':'status');
        states.push({kind,m,b});await shot(page,`boot-${path.includes('join')?'join':'app'}-${kind}-${height}`,0,true);
      }
      observed.push({path,height,states});
    }finally{release();await context.close();}
  }
  await save(`${PHASE}-boot.json`,observed);
});

test('DF8 full bleed 실제 라우트·짧은 실제 화면·viewport 전면/sticky CSS 계약 N3',async t=>{
  const browser=await launch(t);
  const rounds=await repeat(async n=>{
    const {page,context,errors}=await open(browser);const observed=[];
    try{
      for(const hash of ['#/today?s=work','#/today','#/couple?s=bond','#/couple?s=date','#/curious','#/party','#/v2/curious','#/v2/report','#/v2/board','#/history','#/unknown-desktop-frame']){
        await page.evaluate(hash=>{window.__oldRoot=document.getElementById('app').firstElementChild;location.hash=hash;},hash);
        await page.waitForFunction(()=>document.getElementById('app').firstElementChild!==window.__oldRoot);
        await page.waitForLoadState('networkidle'); // pack 비동기 렌더 완료 뒤 N3 기하 비교.
        await page.evaluate(()=>document.fonts.ready);
        // networkidle 뒤에도 pack 비동기 렌더로 높이가 한 번 더 바뀔 수 있다(52↔2378 흔들림) — 문서 높이가 연속 6프레임 같을 때까지 기다린다(상한 5초).
        await page.evaluate(()=>new Promise(ok=>{let last=-1,same=0;const t0=performance.now();const tick=()=>{const h=document.documentElement.scrollHeight+'/'+[...document.querySelectorAll('#app .screen-bleed')].map(e=>e.getBoundingClientRect().height).join(',');same=h===last?same+1:0;last=h;if(same>=6||performance.now()-t0>5000)ok();else requestAnimationFrame(tick);};tick();}));
        await page.evaluate(()=>scrollTo(0,0));
        const m=await measure(page);frame(m);assert.equal(m.note.top,12);
        const bleeds=await page.locator('#app .screen-bleed').evaluateAll(nodes=>nodes.map(e=>{
          const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};
        }));
        // 모든 전체 bleed는 상단 안내 아래. 콘텐츠 길이는 창 스크롤로 접근한다.
        for(const b of bleeds){assert.ok(b.y>=52);assert.ok(b.x>=m.app.x&&b.x+b.width<=m.app.right);}
        if(hash==='#/unknown-desktop-frame')assert.equal(m.scroll.max,0,'실제 짧은 not-found 화면에도 추가 스크롤 0');
        observed.push({hash,m,bleeds});await shot(page,`route-${hash.slice(2).replace(/[^\w-]/g,'-')}`,n);
      }
      // 전면/고정 UI를 선언한 CSS 원본 그대로 적용. 기능 데이터 생성은 관측 밖.
      const primitives=await page.evaluate(()=>{
        const results=[];
        for(const cls of ['board-recital','report-toc','room-waiting__dock']){
          const e=document.createElement('div');e.className=cls;document.getElementById('app').appendChild(e);
          const s=getComputedStyle(e),b=e.getBoundingClientRect();results.push({cls,position:s.position,top:s.top,bottom:s.bottom,x:b.x,y:b.y,width:b.width,height:b.height});e.remove();
        }
        return results;
      });
      assert.deepEqual(primitives[0],{cls:'board-recital',position:'fixed',top:'0px',bottom:'0px',x:0,y:0,width:1280,height:844});
      assert.equal(primitives[1].position,'sticky');assert.equal(primitives[1].top,'0px');
      assert.equal(primitives[2].position,'fixed');assert.equal(primitives[2].y+primitives[2].height,844-56);assert.equal(primitives[2].width,430);
      assert.deepEqual(errors,[]);return {observed,primitives};
    }finally{await context.close();}
  });
  assert.deepEqual(rounds[0],rounds[1]);assert.deepEqual(rounds[1],rounds[2]);await save(`${PHASE}-routes.json`,rounds);
});

test('DF9 부트→인트로/재방문/합류 인계 · 600/1280 × light/dark × ko/vi N3',async t=>{
  const browser=await launch(t),observed=[];
  for(const width of [600,1280])for(const theme of ['light','dark'])for(const lang of ['ko','vi'])for(const kind of ['first','return','join']){
    const rounds=await Promise.all([0,1,2].map(async n=>{
      const height=800,path=kind==='join'?'/public/join.html':'/public/index.html#/settings';
      const {page,context,errors,release}=await open(browser,{width,height,theme,lang,path,fresh:kind==='first',hold:true,motion:'no-preference',observe:true});
      try{
        await page.locator('#app').waitFor();
        await page.waitForFunction(()=>[...document.styleSheets].some(s=>s.href?.includes('base.css')));
        await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
        const before=await measure(page);
        assert.equal(await page.locator('.viewport-notice').count(),0);
        assert.equal(before.app.y,0);
        release();
        await page.locator(kind==='first'?'.onb-dock':kind==='join'?'.join-form':'[data-row="name"]').waitFor();
        await page.evaluate(()=>document.fonts.ready);
        await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
        const after=await measure(page),samples=await page.evaluate(()=>{window.__handoff.done=true;return window.__handoff;});
        assert.deepEqual(errors,[]);
        assert.equal(samples.maxScroll,0,'브라우저 자동 스크롤 0');
        if(kind==='join'){
          assert.equal(after.note,null);assert.equal(after.app.y,0);
          assert.deepEqual(samples.notes,[]);
          assert.deepEqual(samples.moons,[],'join 부트/폼에 달 신설 0');
        }else{
          frame(after,width);assert.equal(after.app.y,52);
          assert.equal(samples.moons.length,1,`달 이동 0: ${JSON.stringify(samples.moons)}`);
          assert.deepEqual(samples.moons[0],{x:width/2-48,y:266,w:96,h:96});
          assert.equal(samples.notes.length,1,'인트로→다음 화면 안내 이동 0');
          assert.equal(samples.forms.length,1,'다음 화면 첫 표본→안정 프레임 이동 0');
          assert.ok(samples.app.filter(s=>s.form).every(s=>s.y===52));
          if(kind==='first')assert.equal(samples.forms[0].y,52);
        }
        await shot(page,`handoff-${width}-${theme}-${lang}-${kind}`,n);
        return {before,after,samples};
      }finally{release();await context.close();}
    }));
    assert.deepEqual(rounds[0],rounds[1]);assert.deepEqual(rounds[1],rounds[2]);
    observed.push({width,theme,lang,kind,rounds});
  }
  await save(`${PHASE}-handoff.json`,observed);
});
