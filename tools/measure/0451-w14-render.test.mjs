// W14 화면 확인(360px). 실제 파일을 응답하는 격리 브라우저 — 실제 API·외부 서버 접속 없음.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const ko=JSON.parse(read('docs/copy-w14-1201-approved.json'))['i18n/ko.json'];
const app=read('web/app.js').replaceAll('\r\n','\n');
const pick=name=>app.match(new RegExp('    '+name+': (\\{[\\s\\S]*?\\n?[^\\n]*\\}),\\n'))[1];
const block=name=>{const i=app.indexOf('    '+name+': {\n');assert.ok(i>0,name);return app.slice(i+name.length+6,app.indexOf('\n    },\n',i)+6);};
const DIR='_workspace/0451-copy/w14-screens';
const GROUPS=['overview','strengths','phases','advice','forecast'];

test('W14 360px: 오늘 시각 안내·설정 본문 크기·묶음 설명 접힘/펼침/재열람·v2 리포트 층 설명(저장 성공·실패)',async()=>{
 mkdirSync(DIR,{recursive:true});const browser=await launchFileBrowser(),seen={};
 try{
  for(const blocked of [false,true]){
   const context=await browser.newContext(fixedContextOptions({viewport:{width:360,height:740},reducedMotion:'reduce'}));await fixClock(context);
   await context.addInitScript(blocked=>{
    localStorage.setItem('lumi:anonId','w14-fixed');localStorage.setItem('lumi:selfBirth','1985-03-02');localStorage.setItem('lumi:ageConfirmed','1');
    if(blocked){const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(String(v).length>200)throw new DOMException('full','QuotaExceededError');return original.call(this,k,v);};}
   },blocked);
   const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(FILE_BASE+'/public/index.html#/settings',{waitUntil:'load'});await page.locator('[data-row="gender"]').waitFor();
   const bodyFont=await page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--type-body-relaxed-size')));
   assert.ok(bodyFont>0);
   const shot=async name=>{assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' 가로 넘침');await page.screenshot({path:DIR+'/'+name+'-360.png',fullPage:true});};
   if(!blocked){
    for(const row of ['birth','name','hour','gender','language']){
     await page.locator(`[data-row="${row}"]`).click();const slot=page.locator(`[data-slot="${row}"]`);await slot.waitFor({state:'visible'});
     const font=await slot.locator('p.t-body-relaxed').first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize));assert.equal(font,bodyFont,row+' 설명 본문 크기');
     await shot('settings-'+row);
     if(row==='gender')await slot.getByRole('button',{name:'취소',exact:true}).click();else await page.locator(`[data-row="${row}"]`).click();
    }
    // 오늘 화면의 사주 카드는 비공개 함수라 시험 응답에서만 노출한다(제품 소스는 그대로).
    await context.route('**/web/app.js',route=>route.fulfill({contentType:'text/javascript',body:read('web/app.js')+'\nwindow.__w14Saju=sajuDetailCard;\n'}));
    await page.goto(FILE_BASE+'/public/index.html?w14#/settings',{waitUntil:'load'});await page.waitForFunction(()=>window.__w14Saju);
    await page.evaluate(async()=>{
     const pack=await (await fetch('/content/ko/saju.json')).json();
     document.querySelector('#app').replaceChildren(window.__w14Saju('1985-03-02',pack));
    });
    const hint=page.locator('.saju-hour-select--tone');
    assert.ok((await hint.textContent()).includes(ko['saju.hourPromptInstant']),'오늘 화면의 즉시 저장 안내');
    assert.equal(await hint.locator('button').count(),0,'저장 버튼이 없는 자리');
    await hint.locator('select').selectOption({index:3});
    assert.notEqual(await page.evaluate(()=>localStorage.getItem('lumi:selfBirthHour')),null,'고르면 바로 저장된다');
    await shot('today-hour');
    const help=block('groupHelp'),archive=pick('groupHelpArchive'),more=block('groupHelpMore');
    for(const mode of ['live','archive']){
     const result=await page.evaluate(async({mode,help,archive,more})=>{
      const {ReportView}=await import('/web/ui/ReportView.js'),{t}=await import('/web/i18nClient.js');
      const run=source=>new Function('t','return ('+source+');')(t);
      const report={score:70,hero:'함께 생각을 나눠봐요. 다른 생각도 들어봐요.',header:'점수에 반영된 내용을 봐요.',forecast:{week:'이번 주에 이야기해요.',month:'이번 달에 계획해요.'},sections:[{id:'advice',text:'서로 물어봐요.'},{id:'summary',text:'관계를 살펴봐요.'}]};
      const groupHelp=run(help);const root=document.querySelector('#app');
      root.replaceChildren(ReportView({report,title:'리포트',archiveMode:mode==='archive',groupHelp,groupHelpArchive:run(archive),groupHelpMore:run(more),groupLabels:Object.fromEntries(Object.keys(groupHelp).map(k=>[k,t('report.group.'+k)])),empty:t('report.placeholder')}));
      const groups=[...root.querySelectorAll('.report-group')];if(mode==='live')for(const g of groups)g.open=false;
      const collapsed=groups.map(g=>({id:g.dataset.group,open:g.open,help:g.querySelector('summary .report-group__help').textContent,moreVisible:!!g.querySelector('.report-group__more')?.checkVisibility()}));
      for(const g of groups)g.open=true;
      return {collapsed,opened:groups.map(g=>g.querySelector('.report-group__more')?.textContent)};
     },{mode,help,archive,more});
     assert.deepEqual(result.collapsed.map(g=>g.id).toSorted(),GROUPS.toSorted());
     for(const g of result.collapsed){
      assert.equal(g.help,mode==='archive'&&g.id==='phases'?ko['report.groupHelp.phasesReview']:ko['report.groupHelp.'+g.id],mode+' '+g.id);
      if(!g.open)assert.equal(g.moreVisible,false,'접힘에서는 목적 한 문장만');
     }
     // 재열람의 기간 묶음은 「함께할 일정」 설명을 내지 않는다(지난 날짜 기준 결과).
     assert.deepEqual(result.opened,result.collapsed.map(g=>mode==='archive'&&g.id==='phases'?undefined:ko['report.groupHelpMore.'+g.id]),'펼친 본문의 나머지 설명');
     await shot('report-groups-'+mode);
    }
   }
   await page.evaluate(async()=>{
    const {renderV2ReportSections}=await import('/web/screens/v2-report-sections.js');const root=document.querySelector('#app');root.replaceChildren();
    const host=renderV2ReportSections({birth:'1985-03-02'},'2026-12-01');host.classList.add('screen-bleed');root.append(host);
    document.querySelector('.tabbar')?.setAttribute('hidden','');
   });
   await page.locator('[data-report-section="pin"]').waitFor();
   await page.evaluate(async()=>{await Promise.all([...document.querySelectorAll('link[data-v2-style]')].map(l=>l.sheet?Promise.resolve():new Promise(r=>{l.onload=r;l.onerror=r;})));});
   const report=await page.evaluate(()=>({
    unsaved:!!document.querySelector('[data-pin-unsaved]'),
    sections:[...document.querySelectorAll('[data-report-section]')].map(s=>({id:s.getAttribute('data-report-section'),help:[...s.querySelectorAll(':scope > .v2-report__help')].map(n=>n.textContent),title:[...s.querySelectorAll(':scope > .v2-report__title')].map(n=>n.textContent)})),
   }));
   assert.equal(report.unsaved,blocked,'저장 성공·실패 상태');
   for(const s of report.sections){
    const key=s.id==='pin'&&blocked?'unsaved':s.id;
    assert.deepEqual(s.help,[ko['v2steps.reportHelp.'+key]],s.id+' 설명');
    assert.deepEqual(s.title,s.id==='head'?[ko['v2steps.reportTitle']]:s.id==='pin'?[ko['v2steps.reportPinTitle']]:[],s.id+' 제목');
   }
   assert.ok(!report.sections.some(s=>s.id==='relation'),'없는 층은 만들지 않는다');
   seen[blocked?'unsaved':'saved']=report.sections.map(s=>s.id);
   await shot('v2-report-'+(blocked?'unsaved':'saved'));
   const size=page.viewportSize();await page.setViewportSize({width:320,height:size.height});
   const dates=await page.evaluate(()=>[...document.querySelectorAll('.v2-report__line')].flatMap(p=>{
    const walk=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[];let text='';
    while(walk.nextNode()){nodes.push([walk.currentNode,text.length]);text+=walk.currentNode.textContent;}
    const at=i=>{const [n,from]=nodes.findLast(([,f])=>f<=i);return [n,i-from];};
    return [...text.matchAll(/[0-9]{4}-[0-9]{2}-[0-9]{2}/g)].map(m=>{
     const r=document.createRange(),[end,offset]=at(m.index+m[0].length-1);r.setStart(...at(m.index));r.setEnd(end,offset+1);
     return {date:m[0],lines:new Set([...r.getClientRects()].map(c=>Math.round(c.top))).size};
    });
   }));
   assert.ok(dates.length>=2,'날짜가 든 문장');
   assert.deepEqual(dates.filter(d=>d.lines!==1),[],'320px 에서 날짜가 두 줄로 갈리지 않는다');
   await page.setViewportSize(size);
   assert.deepEqual(errors,[]);await context.close();
  }
  writeFileSync(DIR+'/observations.json',JSON.stringify(seen,null,2)+'\n');
 }finally{await browser.close();}
});
