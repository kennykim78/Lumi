// 실제 회사 화면의 기본/집중 copy 24셀, 회수 주간/월간 설명. 서버 없이 로컬 응답만 사용.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
import {beforeDayRotation} from './0543-day-rotation.mjs';
const pack=JSON.parse(readFileSync(new URL('../../content/ko/scenario.json',import.meta.url),'utf8'));
const copies=p=>[...p.work.ment,...Object.values(p.work.mentFocus).flat()].map(c=>c.copy);
const cells=copies(pack);
const w4Cells=copies(beforeDayRotation('content/ko/'+'scenario.json',pack));
test('W4 회사 24셀+추가 12셀 × 360/430px × 3회: 실제 복사 카드 넘침·줄·버튼; 회수 기간 설명',async()=>{
 assert.equal(w4Cells.length,24);assert.equal(cells.length,36);const browser=await launchFileBrowser();const runs=[];
 try{
  for(let repeat=0;repeat<3;repeat++){
   const measurements=[];
   for(const width of [360,430]){
    const ctx=await browser.newContext(fixedContextOptions({viewport:{width,height:932}}));await fixClock(ctx);
    await ctx.addInitScript(()=>{
     const seed={'lumi:anonId':'anon_fixed_harness','lumi:selfBirth':'1990-01-01','lumi:selfName':'예시','lumi:selfGender':'male','lumi:ageConfirmed':'1','lumi:flagOverrides':JSON.stringify({v2Category4:false})};
     for(const [k,v]of Object.entries(seed))localStorage.setItem(k,v);
    });
    try{
     const page=await ctx.newPage();await page.goto(FILE_BASE+'/public/index.html#/today?s=work',{waitUntil:'networkidle'});
     const cta=page.getByRole('button',{name:/보기$/});if(await cta.count())await cta.first().click();
     await page.locator('[data-act="copy"]').first().waitFor({timeout:10000});
     for(const text of cells){
      const observation=await page.evaluate(text=>{
       const btn=document.querySelector('[data-act="copy"]'),card=btn.parentElement,val=card.querySelector('div').children[1];
       val.textContent=text;
       const v=val.getBoundingClientRect(),c=card.getBoundingClientRect(),b=btn.getBoundingClientRect();
       return {text,width:innerWidth,lines:Math.round(v.height/(parseFloat(getComputedStyle(val).lineHeight)||24)),cardH:c.height,button:[b.width,b.height],sameRow:b.top<v.bottom&&b.bottom>v.top,overflow:val.scrollWidth>val.clientWidth+1||document.documentElement.scrollWidth>innerWidth};
      },text);
      assert.equal(observation.overflow,false,text);assert.equal(observation.sameRow,true,text);assert.ok(observation.lines>=1&&observation.lines<=2,text);measurements.push(observation);
     }
     if(repeat===0&&process.env.W4_SCREENSHOTS){mkdirSync(process.env.W4_SCREENSHOTS,{recursive:true});await page.screenshot({path:process.env.W4_SCREENSHOTS+`/work-${width}.png`,fullPage:true});}
     await page.goto(FILE_BASE+'/public/index.html#/today',{waitUntil:'networkidle'});
     await page.waitForFunction(()=>!!document.querySelector('link[data-v2-style="v2-today.css"]')?.sheet&&!!document.querySelector('.v2-steps--today'));
     // 실제 렌더 함수로 주간/월간 카드를 만들고 기호·설명·넘침을 읽는다.
     for(const state of ['week','month']){
      const observation=await page.evaluate(async state=>{
       const {initI18n}=await import('/web/i18nClient.js');await initI18n('ko');
       const {_setFlagsForTest}=await import('/web/flags.js');_setFlagsForTest({v2Revisit:true});
       const {clearRitual}=await import('/web/ritualStore.js');clearRitual();
       const {recordRevisitPending,answerRevisit}=await import('/web/revisitStore.js');
       const {v2RevisitCard}=await import('/web/screens/v2-revisit-card.js');
       for(const date of ['2026-10-03',state==='week'?'2026-10-06':'2026-10-28']){recordRevisitPending(date,'이미 읽은 문장을 다시 확인해요.');answerRevisit(date,date,'o');}
       const card=v2RevisitCard(state==='week'?'2026-10-09':'2026-11-01','오늘의 문장이에요.');
       const main=document.querySelector('.v2-steps--today');main.replaceChildren(card);
       const label=card.querySelector('.v2-revisit__week-label');
       return {state,width:innerWidth,text:card.textContent,labelSize:getComputedStyle(label).fontSize,panels:card.querySelectorAll('.v2-revisit__pair-box').length,overflow:document.documentElement.scrollWidth>innerWidth,clipped:[...card.querySelectorAll('div')].some(e=>e.scrollWidth>e.clientWidth+1)};
      },state);
      assert.match(observation.text,state==='week'?/오늘을 포함한 일주일/:/오늘을 포함한 삼십 일/);
      assert.equal(observation.panels,state==='week'?0:2);assert.equal(observation.overflow,false);assert.equal(observation.clipped,false);measurements.push(observation);
      assert.equal(observation.labelSize,'12px','실제 v2 CSS 적용');
      if(repeat===0&&process.env.W4_SCREENSHOTS)await page.screenshot({path:process.env.W4_SCREENSHOTS+`/revisit-${state}-${width}.png`,fullPage:true});
     }
    }finally{await ctx.close();}
   }
   runs.push(measurements);
  }
 }finally{await browser.close();}
 assert.equal(runs[0].length,76);assert.deepEqual(runs[1],runs[0]);assert.deepEqual(runs[2],runs[0]);
 if(process.env.W4_SCREENSHOTS)writeFileSync(process.env.W4_SCREENSHOTS+'/observations.json',JSON.stringify(runs,null,2)+'\n');
});
