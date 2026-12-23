// 로컬 파일 응답으로만 렌더한다. 서버·외부 요청·실제 전송 없음.
import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
test('W8 360/430px: 대기 loading/1명/2명/복귀 버튼과 게이트 위치·선택·순서',async()=>{
 const browser=await launchFileBrowser(),observations=[];
 try{for(const width of [360,430]){
  const ctx=await browser.newContext(fixedContextOptions({viewport:{width,height:932}}));await fixClock(ctx);
  await ctx.addInitScript(()=>{for(const [k,v]of Object.entries({'lumi:anonId':'anon_fixed_harness','lumi:selfBirth':'1990-01-01','lumi:ageConfirmed':'1'}))localStorage.setItem(k,v);});
  const page=await ctx.newPage();await page.goto(FILE_BASE+'/public/index.html#/v2',{waitUntil:'networkidle'});
  for(const scene of ['loading','one','two','ready','gate']){
   const result=await page.evaluate(async scene=>{
    const {initI18n,t}=await import('/web/i18nClient.js');await initI18n('ko');
    const root=document.querySelector('#app');root.replaceChildren();let clicks=0;
    if(scene!=='gate'){
     const {mountJoinWaiting}=await import('/web/screens/join-waiting.js');const host=document.createElement('div');host.className='screen-bleed';root.append(host);
     const count=scene==='one'?1:2;
     mountJoinWaiting(host,{members:Array.from({length:count},(_,i)=>({name:i?'두 번째 참여자':'아주 긴 이름의 첫 번째 참여자',initial:'검',isMe:i===0,isHost:i===1})),loading:scene==='loading',waiting:scene!=='ready',canOpenBoard:count>=2},{onOpenBoard:()=>clicks++});
     const button=host.querySelector('[data-act="openBoard"]');button.click();
     return {scene,width:innerWidth,disabled:button.disabled,ariaDisabled:button.getAttribute('aria-disabled'),clicks,text:host.textContent,ready:!!host.querySelector('[data-role="readyHelp"]'),overflow:document.documentElement.scrollWidth>innerWidth};
    }
    const {createQueueState,createQueuePanel}=await import('/web/boardQueue.js');
    const state=createQueueState([{id:'a'},{id:'b',spicy:true},{id:'c'}]);
    const panel=createQueuePanel(t,state,{memberCount:3,onChange:()=>panel.update()});root.append(panel.el);
    const body=root.querySelector('.board-queue__gate-body'),accept=root.querySelector('.board-queue__gate-accept'),skip=root.querySelector('.board-queue__gate-skip'),open=root.querySelector('.board-queue__open');
    const result={scene,width:innerWidth,text:root.textContent,body:body.textContent,accept:accept.textContent,below:accept.getBoundingClientRect().top>=body.getBoundingClientRect().bottom,initialDisabled:open.disabled,overflow:document.documentElement.scrollWidth>innerWidth};
    skip.click();result.skippedTotal=state.total();accept.click();result.acceptedTotal=state.total();result.enabled=!open.disabled;open.click();result.opened=state.isShown('a');result.nextHidden=!state.isShown('b');
    return result;
   },scene);
   assert.equal(result.overflow,false,scene+' '+width);
   if(scene==='gate'){
    assert.match(result.body,/아래의 동의 버튼/);assert.equal(result.accept,'우리 그런 사이예요');assert.equal(result.below,true);assert.equal(result.initialDisabled,true);assert.equal(result.skippedTotal,2);assert.equal(result.acceptedTotal,3);assert.equal(result.enabled,true);assert.equal(result.opened,true);assert.equal(result.nextHidden,true);
   }else{
    const disabled=['loading','one'].includes(scene);assert.equal(result.disabled,disabled);assert.equal(result.clicks,disabled?0:1);assert.equal(result.ariaDisabled,disabled?'true':null);assert.equal(result.ready,scene==='ready');
    assert.match(result.text,scene==='ready'?/다시 열 수 있어요/:/꼴찌도 발표하니까/); // waiting words of mock-group frame 167
   }
   observations.push(result);
   if(process.env.W8_SCREENSHOTS){mkdirSync(process.env.W8_SCREENSHOTS,{recursive:true});await page.screenshot({path:process.env.W8_SCREENSHOTS+`/${scene}-${width}.png`,fullPage:true});}
  }
  await ctx.close();
 }}finally{await browser.close();}
 if(process.env.W8_SCREENSHOTS)writeFileSync(process.env.W8_SCREENSHOTS+'/observations.json',JSON.stringify(observations,null,2)+'\n');
});
