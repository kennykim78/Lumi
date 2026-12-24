// 로컬 파일 응답만 사용한다. 서버·실제 API 호출 없음.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
const app=readFileSync(new URL('../../web/app.js',import.meta.url),'utf8');
function source(name){const start=app.indexOf('function '+name+'('),end=app.indexOf('\n}',start);assert.ok(start>0&&end>start);return app.slice(start,end+2);}
function declaration(name){const match=app.match(new RegExp('^const '+name+' = \\[.*?\\];','ms'));assert.ok(match,name+' 앱 선언');return match[0];}
const expectedTiles=new Function(declaration('SITUATIONS')+'; return SITUATIONS.filter(s=>s.situation!=="party").map(s=>s.situation);')();
assert.ok(expectedTiles.length>0,'실제 홈 타일 목록이 비면 안 됨');
test('W6 360/430px: P0/P1 본문·접힘·버튼·목적지와 가로 넘침',async(t)=>{
 const browser=await launchFileBrowser(),observations=[];
 try{for(const width of [360,430]){
  const context=await browser.newContext(fixedContextOptions({viewport:{width,height:932},reducedMotion:width===360?'reduce':'no-preference'}));await fixClock(context);
  await context.addInitScript(()=>{for(const [k,v] of Object.entries({'lumi:anonId':'anon_fixed_harness','lumi:selfBirth':'1990-01-01','lumi:ageConfirmed':'1','lumi:flagOverrides':JSON.stringify({v2Category4:false})}))localStorage.setItem(k,v);});
  const page=await context.newPage();await page.goto(FILE_BASE+'/public/index.html#/v2',{waitUntil:'networkidle'});
  await page.evaluate(async()=>{const {initI18n}=await import('/web/i18nClient.js');await initI18n('ko');});
  for(const scene of ['door','birth','welcome','onboarding','onboarding-open','onboarding-calendar','home','today','work','target-couple','target-curious','ritual','unlock']){
   await t.test(scene+' '+width+'px',async()=>{
   // 홈은 빈 HTML 대신 실제 라우터 → renderHome → mountHome 경로로 구성한다.
   if(scene==='home'){
    await page.goto(FILE_BASE+'/public/index.html#/',{waitUntil:'networkidle'});
    await page.locator('[data-act="category"]').first().waitFor();
   }
   const result=await page.evaluate(async({scene,birth,welcome,helpers,onboardingHelpers})=>{
    const {t}=await import('/web/i18nClient.js');
    const root=document.querySelector('#app');if(scene!=='home')root.replaceChildren();
    const tabbar=document.querySelector('.tabbar');if(tabbar)tabbar.hidden=scene.startsWith('onboarding')||scene==='welcome';
    const {el,screenHeader,emptyIllustration}=new Function(helpers+'; return {el,screenHeader,emptyIllustration};')();
    let done=0,calendarState=null;
    if(scene==='door'){const {renderV2Door}=await import('/web/screens/v2-door.js');root.appendChild(renderV2Door());}
    else if(scene==='birth'){root.appendChild(new Function('el','screenHeader','t',birth+'; return renderBirthGate();')(el,screenHeader,t));}
    else if(scene==='welcome'){new Function('el','emptyIllustration','t','root','onDone',welcome+'; showWelcome(root,onDone);')(el,emptyIllustration,t,root,()=>done++);}
    else if(scene.startsWith('waiting-')||scene==='ready'){
     const {mountJoinWaiting}=await import('/web/screens/join-waiting.js');
     const count=scene==='waiting-one'?1:2,members=Array.from({length:count},(_,i)=>({name:'검사'+i,initial:'검',isMe:i===0,isHost:i===1}));
     const host=el('div','screen-bleed');root.appendChild(host);
     mountJoinWaiting(host,{members,waiting:scene!=='ready',canOpenBoard:count>=2},{onOpenBoard:()=>done++});
    }else if(scene.startsWith('onboarding')){
     const {mountOnboarding}=await import('/web/screens/onboarding.js');
     const {getCountry}=await import('/web/i18nClient.js');
     const {flag}=await import('/web/flags.js');
     const lunar=await import('/web/lunarCalendar.js');
     const {buildHourOptions,selfBirthCalendar}=new Function('t','getCountry','flag',...Object.keys(lunar),onboardingHelpers+'; return {buildHourOptions,selfBirthCalendar};')(t,getCountry,flag,...Object.values(lunar));
     const wrap=el('section','onboarding-profile stack--loose stack'),host=el('div','screen-bleed');wrap.appendChild(host);root.appendChild(wrap);
     // 앱의 합류 프리필 구성: 양력 생일 → 접힌 달력을 실제 토글로 연다.
     // 기존 두 장면은 calendar 미제공 분기(음력 표 없는 나라)를 유지한다.
     mountOnboarding(host,{birth:scene==='onboarding-calendar'?'1990.01.01':'',name:'',hour:'',minAge:10,
      hourOptions:buildHourOptions().map(o=>({value:String(o.value),label:o.label})),
      calendar:scene==='onboarding-calendar'?selfBirthCalendar({cal:'solar'}):null},{});
     if(scene!=='onboarding')for(const row of host.querySelectorAll('[data-act="optRow"]'))row.click();
     if(scene==='onboarding-calendar'){
      const panel=host.querySelector('.birth-picker__panel'),toggle=host.querySelector('.birth-picker__toggle');
      const initiallyCollapsed=!!panel?.hidden;
      toggle?.click();
      const days=[...host.querySelectorAll('button.birth-picker__day[data-day]')];
      calendarState={initiallyCollapsed,expanded:toggle?.getAttribute('aria-expanded'),
       panelVisible:!!panel&&!panel.hidden&&panel.getBoundingClientRect().height>0,
       calendarMounted:!!host.querySelector('.birth-picker--self'),
       year:host.querySelector('.birth-picker__year')?.value,month:host.querySelector('.birth-picker__month')?.value,
       days:days.map(day=>Number(day.dataset.day)),visibleDays:days.filter(day=>day.getBoundingClientRect().height>0).length};
     }
    }else if(scene==='home'){
     // 이미 실제 앱이 마운트한 DOM을 그대로 측정한다.
    }else if(scene==='today'||scene==='work'){
     const module=await import(scene==='today'?'/web/screens/today-entry.js':'/web/screens/work-entry.js');const host=el('div','screen-bleed');
     host.innerHTML=(module.todayEntryHtml||module.workEntryHtml)({selfName:'검사',selfBirth:'1990. 01. 01',selfInitial:'검'});root.appendChild(host);
    }else if(scene.startsWith('target-')){
     const module=await import(scene==='target-couple'?'/web/screens/v2-couple-steps.js':'/web/screens/v2-curious-steps.js');
     const host=scene==='target-couple'?module.renderV2CoupleSteps({birth:'1990-01-01'},'2026-12-01'):module.renderV2CuriousSteps('2026-12-01');
     host.classList.add('screen-bleed');root.appendChild(host);
     await Promise.all([...document.querySelectorAll('link[data-v2-style]')].map(link=>link.sheet?Promise.resolve():new Promise(resolve=>{link.addEventListener('load',resolve,{once:true});link.addEventListener('error',resolve,{once:true});})));
     if(parseFloat(getComputedStyle(host.querySelector('.v2-skeleton__target-title')).fontSize)<20)throw new Error('v2 CSS missing');
    }else if(scene==='ritual'){
     const {mountRitualCard}=await import('/web/screens/ritual-card.js');const host=el('div','screen-bleed');root.appendChild(host);mountRitualCard(host,{name:'오늘의 문장이에요.',line:'가까운 사람에게 안부를 물어요.'},{});
    }else if(scene==='unlock'){
     const {roomUnlockHtml}=await import('/web/screens/room-unlock.js');const host=el('div','screen-bleed');host.innerHTML=roomUnlockHtml({partnerName:'검사',score:50,line:'대화로 확인해요.'});root.appendChild(host);
    }
    if(scene==='welcome')await new Promise(resolve=>setTimeout(resolve,1600));
    const button=root.querySelector('button'),before=done;
    if(button&&['welcome','waiting-one','waiting-two','ready'].includes(scene))button.click();
    const title=root.querySelector('h1'),rect=title?.getBoundingClientRect();
    return {scene,width:innerWidth,calendarState,tiles:[...root.querySelectorAll('[data-act="category"]')].map(tile=>tile.dataset.situation),text:root.textContent,overflow:document.documentElement.scrollWidth>innerWidth,disabled:button?.disabled,before,after:done,links:[...root.querySelectorAll('a')].map(a=>[a.getAttribute('href'),a.textContent]),titleLines:title?Math.round(rect.height/(parseFloat(getComputedStyle(title).lineHeight)||rect.height)):0,ready:!!root.querySelector('[data-role="readyHelp"]'),helps:[...root.querySelectorAll('[data-copy-help],.v2-skeleton__target-help')].map(p=>({key:p.getAttribute('data-copy-help'),text:p.textContent,visible:p.getBoundingClientRect().height>0,overflow:p.scrollWidth>p.clientWidth+1}))};
   },{scene,birth:source('renderBirthGate'),welcome:source('showWelcome'),helpers:['el','screenHeader','emptyIllustration'].map(source).join('\n'),onboardingHelpers:[declaration('HOUR_BRANCH_VALUES'),source('buildHourOptions'),source('selfBirthCalendar')].join('\n')});
   if(scene==='onboarding-calendar'||scene==='home'){
    result.buttonChecks=await page.evaluate(async()=>{
     const checks=[];
     for(const button of document.querySelectorAll('#app button:not(:disabled),#app a')){
      if(!button.getClientRects().length)continue;
      button.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const r=button.getBoundingClientRect();
      const visible=r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1;
      const uncovered=[[.5,.5],[.15,.15],[.85,.85]].every(([x,y])=>button.contains(document.elementFromPoint(r.left+r.width*x,r.top+r.height*y)));
      checks.push({label:button.textContent.trim(),act:button.dataset.act||button.dataset.day||button.className,visible,uncovered});
     }
     window.scrollTo({top:0,behavior:'instant'});
     return checks;
    });
   }
   observations.push(result);
   // 실패해도 재현 자료를 남기고 다음 장면/폭의 기존 단언을 계속 실행한다.
   if(process.env.W6_SCREENSHOTS){mkdirSync(process.env.W6_SCREENSHOTS,{recursive:true});await page.screenshot({path:process.env.W6_SCREENSHOTS+`/${scene}-${width}.png`,fullPage:true});}
   assert.equal(result.overflow,false,scene+' '+width);
   if(scene==='door'){assert.equal(result.links.length,5);assert.ok(result.links.every(([,label])=>!label.includes('[{')));assert.match(result.text,/보고 싶은 내용을 골라요/);}
   if(scene==='birth'){assert.match(result.text,/내 생일 정보가 필요해요/);assert.equal(result.links[0][0],'#/birth');/* MAIN 12/25: the notice opens the birth form itself */assert.ok(result.links.some(([href])=>href==='#/'));}
   if(scene==='welcome'){assert.equal(result.before,0);assert.equal(result.after,1);assert.match(result.text,/다음/);}
   if(scene==='waiting-one'){assert.equal(result.disabled,true);assert.equal(result.after,0);}
   if(scene==='waiting-two'){assert.equal(result.disabled,false);assert.equal(result.after,1);}
   if(scene==='ready'){assert.equal(result.ready,true);assert.match(result.text,/다시 열 수 있어요/);}
   if(['door','birth'].includes(scene))assert.equal(result.titleLines,1,scene+' 제목 한 줄');
   const required={onboarding:1,'onboarding-open':3,'onboarding-calendar':4,home:1,today:2,work:1,'target-couple':1,'target-curious':1,ritual:1,unlock:1}[scene];
   if(required){assert.equal(result.helps.filter(p=>p.visible).length,required,scene+' 설명 가시성');assert.ok(result.helps.filter(p=>p.visible).every(p=>!p.overflow),scene+' 본문 넘침');}
   if(scene==='onboarding-calendar'){
    assert.equal(result.calendarState.calendarMounted,true,'실제 양력·음력 달력 옵션 마운트');
    assert.equal(result.calendarState.initiallyCollapsed,true,'프리필 달력은 처음 접힘');
    assert.equal(result.calendarState.expanded,'true','실제 토글로 달력 열기');
    assert.equal(result.calendarState.panelVisible,true,'달력 패널 가시성');
    assert.equal(result.calendarState.year,'1990');assert.equal(result.calendarState.month,'1');
    assert.deepEqual(result.calendarState.days,Array.from({length:31},(_,i)=>i+1),'1월 실제 날짜 버튼 31개');
    assert.equal(result.calendarState.visibleDays,31,'자리표시자가 아닌 날짜 칸 가시성');
   }
   if(scene==='home'){
    assert.equal(result.tiles.length,expectedTiles.length,'앱 SITUATIONS에서 산출한 홈 타일 수');
    assert.deepEqual(result.tiles,expectedTiles,'실제 홈 타일 종류·순서');
   }
   if(result.buttonChecks){
    assert.ok(result.buttonChecks.length>0,scene+' 검사할 버튼 존재');
    assert.deepEqual(result.buttonChecks.filter(b=>!b.visible||!b.uncovered),[],scene+' 스크롤 후 버튼 가림');
   }
   });
  }
  await context.close();
 }}finally{await browser.close();}
 if(process.env.W6_SCREENSHOTS)writeFileSync(process.env.W6_SCREENSHOTS+'/observations.json',JSON.stringify(observations,null,2)+'\n');
});
