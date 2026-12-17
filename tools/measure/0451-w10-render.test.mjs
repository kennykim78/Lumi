// 외부 통신 없이 기존 파일 응답 하네스로 화면을 검사한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
const app=readFileSync(new URL('../../web/app.js',import.meta.url),'utf8');
const source=name=>{const start=app.indexOf('function '+name+'('),end=app.indexOf('\n}',start);assert.ok(start>0&&end>start);return app.slice(start,end+2);};
test('W10 360/430px: 환영 클릭·해시 보존, 보드 전 경로 설명·마무리·낭독·저장·지난 기록',async()=>{
 const browser=await launchFileBrowser(),observations=[],dir=process.env.W13_W10_SCREENS||'_workspace/0451-copy/w10-screens';mkdirSync(dir,{recursive:true});
 try{for(const width of [360,430]){
  const ctx=await browser.newContext(fixedContextOptions({viewport:{width,height:640},reducedMotion:'reduce'}));await fixClock(ctx);
  await ctx.addInitScript(()=>{for(const [k,v]of Object.entries({'lumi:anonId':'anon_fixed_harness','lumi:selfBirth':'1990-01-01','lumi:ageConfirmed':'1','lumi:flagOverrides':JSON.stringify({v2Category4:false})}))localStorage.setItem(k,v);});
  const page=await ctx.newPage();await page.goto(FILE_BASE+'/public/index.html#/v2',{waitUntil:'networkidle'});
  for(const scene of ['welcome-home','welcome-deep','board-hero','board-plain','sealed','recital','event','released']){
   const result=await page.evaluate(async({scene,helpers,welcome})=>{
    const {initI18n,t}=await import('/web/i18nClient.js');await initI18n('ko');
    const root=document.querySelector('#app');root.replaceChildren();const tabbar=document.querySelector('.tabbar');if(tabbar)tabbar.hidden=true;
    const result={scene,width:innerWidth};
    if(scene.startsWith('welcome')){
     history.replaceState(null,'',scene==='welcome-deep'?'#/v2/report':'#/v2');let done=0;const hash=location.hash;
     const {el,emptyIllustration}=new Function(helpers+';return {el,emptyIllustration};')();
     new Function('el','emptyIllustration','t','root','onDone',welcome+';showWelcome(root,onDone);')(el,emptyIllustration,t,root,()=>done++);
     await new Promise(r=>setTimeout(r,1700));result.before=done;root.querySelector('button').click();root.querySelector('button').click();result.done=done;result.hash=location.hash;result.originalHash=hash;
    }else{
     const {BoardView}=await import('/web/boardView.js'),{_resetQueueMemoryForTest}=await import('/web/boardQueue.js');_resetQueueMemoryForTest();
     const {generateBoard}=await import('/engine/board.js');
     const room={id:'w10-'+scene,members:Array.from({length:6},(_,i)=>({id:'m'+i,nickname:'긴 이름의 참여자 '+i,birth:`199${i}-01-15`}))};
     const pack={chemistry:[{id:'best',kind:'bestMatch',tone:'positive',template:'함께 이야기를 나눠봐요.'},{id:'game',kind:'game',tone:'positive',template:'함께 놀이를 골라봐요.'},{id:'who',kind:'whoPays',tone:'positive',template:'서로 편한 방법을 골라봐요.'}]};
     const board={...generateBoard(room,pack,{}),aggregate:{shown:true,traitKey:'wood',n:4,total:6,majority:true,code:'ok'}};
     const before=JSON.stringify(board),labels={t,title:t('board.title'),shareAll:t('board.shareAll'),empty:t('board.empty'),queue:true,topChemi:{label:t('board.topChemi'),nameOf:id=>room.members.find(p=>p.id===id)?.nickname||id},ranking:{title:t('board.ranking.title'),rankLabel:n=>String(n),empty:t('board.ranking.empty'),nameOf:id=>id},seating:{title:t('seat.title'),hint:t('seat.hint'),nameOf:id=>id},event:{onSave:()=>{result.saved=(result.saved||0)+1;return 'kept';}},seal:{}};
     if(scene==='board-plain')delete labels.topChemi;
     if(scene==='released')labels.seal.released={agg:board.aggregate,onOpen:()=>{result.released=(result.released||0)+1;}};
     const view=BoardView(board,labels,()=>{});root.append(view);result.initialWrapHidden=view.querySelector('.board-wrap-intro').hidden;
     const open=view.querySelector('.board-queue__open');
     if(scene==='sealed'){
      for(let i=0;i<30&&view.querySelector('.board-seal').hidden;i++)open.click();view.querySelector('.board-seal__done').click();
     }else for(let i=0;i<30&&view.querySelector('.board-wrap-intro').hidden;i++)open.click();
     result.wrapHidden=view.querySelector('.board-wrap-intro').hidden;
     result.cardHelps=view.querySelectorAll('[data-copy-help="board.cardHelp"]').length;result.cardCount=board.cards.length;
     if(scene==='recital'){view.querySelector('.board-recital__entry').click();result.recitalPages=view.querySelectorAll('.board-recital__title').length;result.recitalVisible=!view.querySelector('.board-recital').hidden;}
     if(scene==='event'){
      const help=view.querySelector('.board-event__help'),save=view.querySelector('.board-event__save');result.saveBelow=save.getBoundingClientRect().top>=help.getBoundingClientRect().bottom;save.click();save.click();
     }
     if(scene==='released'){const help=view.querySelector('.board-seal__help');result.releaseHelp=help.textContent;const button=view.querySelector('.board-seal__release');button.click();button.click();result.releasedCardVisible=!view.querySelector('.board-seal__released-card').hidden;}
     result.boardUnchanged=JSON.stringify(board)===before;
     // reduced-motion도 원래 1.5초 박자를 유지하므로 실제 완료된 앞면을 관측한다.
     await new Promise(resolve=>setTimeout(resolve,1600));
    }
    result.text=root.textContent;result.overflow=document.documentElement.scrollWidth>innerWidth;
    result.helps=[...root.querySelectorAll('.board-copy-help,.board-event__help,.board-recital__help,.board-seal__help')].filter(n=>n.getBoundingClientRect().height>0).map(n=>({text:n.textContent,overflow:n.scrollWidth>n.clientWidth+1,font:parseFloat(getComputedStyle(n).fontSize)}));
    return result;
   },{scene,helpers:['el','emptyIllustration'].map(source).join('\n'),welcome:source('showWelcome')});
   observations.push(result);writeFileSync(dir+'/observations.json',JSON.stringify(observations,null,2)+'\n');await page.screenshot({path:dir+`/${scene}-${width}.png`,fullPage:scene!=='recital'});
   assert.equal(result.overflow,false,scene+' '+width+' 가로 넘침');assert.ok(result.helps.every(h=>!h.overflow),scene+' 설명 넘침');
   if(scene.startsWith('welcome')){assert.equal(result.before,0);assert.equal(result.done,1);assert.equal(result.hash,result.originalHash);assert.match(result.text,/보고 싶은 내용을 볼 준비를 마쳤어요/);assert.doesNotMatch(result.text,/홈 화면으로 이동/);}
   else{assert.equal(result.initialWrapHidden,true);assert.equal(result.wrapHidden,false);assert.equal(result.cardHelps,1);assert.equal(result.boardUnchanged,true);}
   if(scene==='recital'){assert.equal(result.recitalPages,1);assert.equal(result.recitalVisible,true);}
   if(scene==='event'){assert.equal(result.saveBelow,true);assert.equal(result.saved,1);}
   if(scene==='released'){assert.equal(result.released,1);assert.equal(result.releasedCardVisible,true);assert.match(result.releaseHelp,/저장된 기록/);}
  }
  await ctx.close();
 }}finally{await browser.close();}
});
