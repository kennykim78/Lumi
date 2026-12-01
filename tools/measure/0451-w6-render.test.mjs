// 로컬 파일 응답만 사용한다. 서버·실제 API 호출 없음.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
const app=readFileSync(new URL('../../web/app.js',import.meta.url),'utf8');
function source(name){const start=app.indexOf('function '+name+'('),end=app.indexOf('\n}',start);assert.ok(start>0&&end>start);return app.slice(start,end+2);}
test('W6 360/430px: P0/P1 본문·접힘·버튼·목적지와 가로 넘침',async()=>{
 const browser=await launchFileBrowser(),observations=[];
 try{for(const width of [360,430]){
  const context=await browser.newContext(fixedContextOptions({viewport:{width,height:932},reducedMotion:width===360?'reduce':'no-preference'}));await fixClock(context);
  await context.addInitScript(()=>{for(const [k,v] of Object.entries({'lumi:anonId':'anon_fixed_harness','lumi:selfBirth':'1990-01-01','lumi:ageConfirmed':'1'}))localStorage.setItem(k,v);});
  const page=await context.newPage();await page.goto(FILE_BASE+'/public/index.html#/v2',{waitUntil:'networkidle'});
  await page.evaluate(async()=>{const {initI18n}=await import('/web/i18nClient.js');await initI18n('ko');});
  for(const scene of ['door','birth','welcome','onboarding','onboarding-open','onboarding-calendar','home','today','work','target-couple','target-curious','ritual','unlock']){
   const result=await page.evaluate(async({scene,birth,welcome,helpers})=>{
    const {t}=await import('/web/i18nClient.js');
    const root=document.querySelector('#app');root.replaceChildren();
    const tabbar=document.querySelector('.tabbar');if(tabbar)tabbar.hidden=scene.startsWith('onboarding')||scene==='welcome';
    const {el,screenHeader,emptyIllustration}=new Function(helpers+'; return {el,screenHeader,emptyIllustration};')();
    let done=0;
    if(scene==='door'){const {renderV2Door}=await import('/web/screens/v2-door.js');root.appendChild(renderV2Door());}
    else if(scene==='birth'){root.appendChild(new Function('el','screenHeader','t',birth+'; return renderBirthGate();')(el,screenHeader,t));}
    else if(scene==='welcome'){new Function('el','emptyIllustration','t','root','onDone',welcome+'; showWelcome(root,onDone);')(el,emptyIllustration,t,root,()=>done++);}
    else if(scene.startsWith('waiting-')||scene==='ready'){
     const {mountJoinWaiting}=await import('/web/screens/join-waiting.js');
     const count=scene==='waiting-one'?1:2,members=Array.from({length:count},(_,i)=>({name:'검사'+i,initial:'검',isMe:i===0,isHost:i===1}));
     const host=el('div','screen-bleed');root.appendChild(host);
     mountJoinWaiting(host,{members,waiting:scene!=='ready',canOpenBoard:count>=2},{onOpenBoard:()=>done++});
    }else if(scene.startsWith('onboarding')){
     const {mountOnboarding,onboardingHtml}=await import('/web/screens/onboarding.js');
     const wrap=el('section','onboarding-profile stack'),host=el('div','screen-bleed');wrap.appendChild(host);root.appendChild(wrap);
     if(scene==='onboarding-calendar')host.innerHTML=onboardingHtml({calendar:{},minAge:10});
     else{mountOnboarding(host,{minAge:10},{});if(scene==='onboarding-open')for(const row of host.querySelectorAll('[data-act="optRow"]'))row.click();}
    }else if(scene==='home'){
     const {homeHtml}=await import('/web/screens/home.js');const host=el('div','');host.innerHTML=homeHtml({});root.appendChild(host);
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
    return {scene,width:innerWidth,text:root.textContent,overflow:document.documentElement.scrollWidth>innerWidth,disabled:button?.disabled,before,after:done,links:[...root.querySelectorAll('a')].map(a=>[a.getAttribute('href'),a.textContent]),titleLines:title?Math.round(rect.height/(parseFloat(getComputedStyle(title).lineHeight)||rect.height)):0,ready:!!root.querySelector('[data-role="readyHelp"]'),helps:[...root.querySelectorAll('[data-copy-help],.v2-skeleton__target-help')].map(p=>({key:p.getAttribute('data-copy-help'),text:p.textContent,visible:p.getBoundingClientRect().height>0,overflow:p.scrollWidth>p.clientWidth+1}))};
   },{scene,birth:source('renderBirthGate'),welcome:source('showWelcome'),helpers:['el','screenHeader','emptyIllustration'].map(source).join('\n')});
   assert.equal(result.overflow,false,scene+' '+width);
   if(scene==='door'){assert.equal(result.links.length,5);assert.ok(result.links.every(([,label])=>!label.includes('[{')));assert.match(result.text,/보고 싶은 내용을 골라요/);}
   if(scene==='birth'){assert.match(result.text,/내 생일 정보가 필요해요/);assert.equal(result.links[0][0],'#/');}
   if(scene==='welcome'){assert.equal(result.before,0);assert.equal(result.after,1);assert.match(result.text,/다음/);}
   if(scene==='waiting-one'){assert.equal(result.disabled,true);assert.equal(result.after,0);}
   if(scene==='waiting-two'){assert.equal(result.disabled,false);assert.equal(result.after,1);}
   if(scene==='ready'){assert.equal(result.ready,true);assert.match(result.text,/다시 열 수 있어요/);}
   if(['door','birth'].includes(scene))assert.equal(result.titleLines,1,scene+' 제목 한 줄');
   const required={onboarding:1,'onboarding-open':3,'onboarding-calendar':4,home:1,today:2,work:1,'target-couple':1,'target-curious':1,ritual:1,unlock:1}[scene];
   if(required){assert.equal(result.helps.filter(p=>p.visible).length,required,scene+' 설명 가시성');assert.ok(result.helps.filter(p=>p.visible).every(p=>!p.overflow),scene+' 본문 넘침');}
   observations.push(result);
   if(process.env.W6_SCREENSHOTS){mkdirSync(process.env.W6_SCREENSHOTS,{recursive:true});await page.screenshot({path:process.env.W6_SCREENSHOTS+`/${scene}-${width}.png`,fullPage:true});}
  }
  await context.close();
 }}finally{await browser.close();}
 if(process.env.W6_SCREENSHOTS)writeFileSync(process.env.W6_SCREENSHOTS+'/observations.json',JSON.stringify(observations,null,2)+'\n');
});
