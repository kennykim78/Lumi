// 360px 실제 DOM/CSS. 모든 요청은 파일 응답 하네스로 처리한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
test('W13 360px: 공통 안내 1/0회·저장 전후·큐 유무 마무리 순서·실제 빈 카드 조건',async()=>{
 const browser=await launchFileBrowser(),dir='_workspace/0451-copy/w13-screens',observations=[];mkdirSync(dir,{recursive:true});
 try{
  const ctx=await browser.newContext(fixedContextOptions({viewport:{width:360,height:740},reducedMotion:'reduce'}));await fixClock(ctx);await ctx.addInitScript(()=>{try{localStorage.setItem('lumi:flagOverrides',JSON.stringify({v2Category4:false}));}catch{}});
  const page=await ctx.newPage();await page.goto(FILE_BASE+'/public/index.html#/v2',{waitUntil:'networkidle'});
  const scenes=['plain','hero','best-only','empty','filtered-empty','queue-open','queue-all','queue-sealed','event-open','event-kept','event-full','event-save-kept','event-save-full','empty-pointing','empty-reverse','empty-all-same','empty-no-trait','aggregate-even'];
  for(const scene of scenes){
   const r=await page.evaluate(async scene=>{
    const {initI18n,t}=await import('/web/i18nClient.js');await initI18n('ko');
    const {BoardView}=await import('/web/boardView.js'),{generateBoard}=await import('/engine/board.js'),{aggregateCard}=await import('/engine/aggregate.js'),{_resetQueueMemoryForTest}=await import('/web/boardQueue.js');_resetQueueMemoryForTest();
    const room={id:'w13-'+scene,members:Array.from({length:6},(_,i)=>({id:'m'+i,nickname:'참여자 '+i,birth:`199${i}-01-15`}))};
    const pack={chemistry:[{id:'best',kind:'bestMatch',tone:'positive',template:'함께 이야기를 나눠봐요.'},{id:'game',kind:'game',tone:'positive',template:'함께 놀이를 골라봐요.'},{id:'who',kind:'whoPays',tone:'positive',template:'서로 편한 방법을 골라봐요.'}]};
    const board={...generateBoard(room,pack,{}),aggregate:aggregateCard({traitKey:'wood',n:4,sole:true},6)};
    if(scene==='empty')board.cards=[];
    if(scene==='best-only'){board.cards=board.cards.filter(c=>c.kind==='bestMatch');delete board.aggregate;board.skipped=[];}
    if(scene==='filtered-empty'){board.members=room.members.slice(0,2);board.cards=[{id:'mood',kind:'moodMaker',line:'보이면 안 돼요'}];}
    const emptyCases={'empty-pointing':[{traitKey:'wood',n:1,sole:true},5],'empty-reverse':[{traitKey:'wood',n:4,sole:true},5],'empty-all-same':[{traitKey:'wood',n:5,sole:true},5],'empty-no-trait':[{traitKey:'',n:0},6],'aggregate-even':[{traitKey:'wood',n:2,sole:false},4]};
    if(emptyCases[scene])board.aggregate=aggregateCard(...emptyCases[scene]);
    const root=document.querySelector('#app');root.replaceChildren();const bar=document.querySelector('.tabbar');if(bar)bar.hidden=true;
    const r={scene,saveCalls:0,shareCalls:0};let view;
    const labels={t,title:t('board.title'),shareAll:t('board.shareAll'),empty:t('board.empty')};
    if(scene==='hero'||scene.startsWith('queue-'))labels.topChemi={label:t('board.topChemi'),nameOf:id=>room.members.find(m=>m.id===id)?.nickname||id};
    if(scene.startsWith('queue-')){labels.queue=true;labels.seal={};}
    if(scene.startsWith('event-'))labels.event={keepState:scene==='event-kept'?'kept':scene==='event-full'?'full':'open',onSave:()=>{r.saveCalls++;r.hiddenDuringSave=view.querySelector('.board-event__save-help').hidden;r.disabledDuringSave=view.querySelector('.board-event__save').disabled;return scene==='event-save-full'?'full':'kept';}};
    const before=JSON.stringify(board);view=BoardView(board,labels,()=>r.shareCalls++);root.append(view);
    const intro=view.querySelector('.board-wrap-intro'),help=view.querySelector('[data-copy-help="board.cardHelp"]');
    r.helpCount=view.querySelectorAll('[data-copy-help="board.cardHelp"]').length;r.commonParent=help?.parentElement===view;r.cardLocalHelps=view.querySelectorAll('.board-card [data-copy-help="board.cardHelp"],.board-chemi-hero [data-copy-help="board.cardHelp"]').length;
    r.initialWrapHidden=intro?.hidden;
    if(scene==='queue-all'){const open=view.querySelector('.board-queue__open');for(let i=0;i<30&&intro.hidden;i++)open.click();}
    if(scene==='queue-sealed'){const open=view.querySelector('.board-queue__open'),seal=view.querySelector('.board-seal');for(let i=0;i<30&&seal.hidden;i++)open.click();view.querySelector('.board-seal__done').click();}
    if(scene.startsWith('queue-'))await new Promise(r=>setTimeout(r,1600));
    r.wrapHidden=intro?.hidden;
    if(intro&&!labels.queue){const cards=[...view.querySelectorAll('.board-hero,.board-roles')];r.wrapAfterCards=cards.every(n=>!!(n.compareDocumentPosition(intro)&Node.DOCUMENT_POSITION_FOLLOWING));r.wrapBelowCards=cards.every(n=>n.getBoundingClientRect().bottom<=intro.getBoundingClientRect().top+1);}
    if(scene.startsWith('event-')){
     const save=view.querySelector('.board-event__save'),saveHelp=view.querySelector('.board-event__save-help'),cont=view.querySelector('.board-event__continue-help');
     r.initialSaveHidden=saveHelp.hidden;r.initialDisabled=save.disabled;r.continueBefore=!cont.hidden&&cont.getBoundingClientRect().height>0;
     if(scene!=='event-open'){save.click();save.click();}
     r.finalSaveHidden=saveHelp.hidden;r.finalDisabled=save.disabled;r.saveText=save.textContent;r.continueAfter=!cont.hidden&&cont.getBoundingClientRect().height>0;r.roundBefore=view.querySelector('.board-event-rounds').hidden;
     r.roundTitle=view.querySelector('.board-event-round__title').textContent;r.expectedRoundTitle=t(`board.event.rounds.${((board.seed%3)+3)%3+1}.title`);
    }
    r.aggregateShown=board.aggregate?.shown;r.aggregateCode=board.aggregate?.code;r.emptyTitle=view.querySelector('[data-slot="aggregate"] .board-card__line')?.textContent;r.emptyHint=view.querySelector('[data-slot="aggregate"] .board-card__hint')?.textContent;
    r.boardUnchanged=before===JSON.stringify(board);r.overflow=document.documentElement.scrollWidth>innerWidth;
    r.textOverflow=[...view.querySelectorAll('.board-copy-help,.board-card__line,.board-card__hint,.board-event__help,.board-event__continue-help')].filter(n=>n.getBoundingClientRect().height>0).some(n=>n.scrollWidth>n.clientWidth+1);
    r.height=view.getBoundingClientRect().height;return r;
   },scene);
   observations.push(r);writeFileSync(dir+'/observations.json',JSON.stringify(observations,null,2)+'\n');await page.screenshot({path:dir+'/'+scene+'-360.png',fullPage:true});
   assert.equal(r.overflow,false,scene+' 가로 넘침');assert.equal(r.textOverflow,false,scene+' 설명 넘침');assert.equal(r.boardUnchanged,true);assert.equal(r.shareCalls,0);assert.equal(r.cardLocalHelps,0);
   const empty=['empty','filtered-empty'].includes(scene);assert.equal(r.helpCount,empty?0:1,scene+' 공통 안내');if(!empty)assert.equal(r.commonParent,true);
   if(empty)assert.equal(r.initialWrapHidden,undefined);
   else if(scene.startsWith('queue-')){assert.equal(r.initialWrapHidden,true);assert.equal(r.wrapHidden,scene==='queue-open');}
   else{assert.equal(r.wrapHidden,false);assert.equal(r.wrapAfterCards,true);assert.equal(r.wrapBelowCards,true);}
   if(scene.startsWith('event-')){
    const already=['event-kept','event-full'].includes(scene),clicked=scene.startsWith('event-save-');assert.equal(r.initialSaveHidden,already);assert.equal(r.initialDisabled,already);assert.equal(r.finalSaveHidden,already||clicked);assert.equal(r.finalDisabled,already||clicked);assert.equal(r.continueBefore,true);assert.equal(r.continueAfter,true);assert.equal(r.saveCalls,clicked?1:0);assert.equal(r.roundBefore,true);assert.equal(r.roundTitle,r.expectedRoundTitle);
    if(clicked){assert.equal(r.hiddenDuringSave,true);assert.equal(r.disabledDuringSave,true);}if(scene.includes('full'))assert.equal(r.saveText,'더 남겨 둘 수 없어요');else if(already||clicked)assert.equal(r.saveText,'남겨 뒀어요');
    const continued=await page.evaluate(()=>{const view=document.querySelector('.board-view');view.querySelector('.board-event__continue').click();return {eventHidden:view.querySelector('.board-event').hidden,roundHidden:view.querySelector('.board-event-rounds').hidden};});assert.equal(continued.eventHidden,true);assert.equal(continued.roundHidden,false);
   }
   if(scene.startsWith('empty-')){assert.equal(r.aggregateShown,false);assert.equal(r.emptyTitle,'모임 성향 카드를 표시하지 않았어요');assert.match(r.emptyHint,/같은 성향인 사람이나 다른 성향인 사람/);assert.match(r.emptyHint,/성향 정보가 없을 때/);assert.doesNotMatch(r.emptyTitle,/기울|아직/);}
   if(scene==='aggregate-even'){assert.equal(r.aggregateShown,true);assert.equal(r.emptyTitle,undefined);}
  }
  await ctx.close();
 }finally{await browser.close();}
});
