// 실제 파일을 응답하는 격리 브라우저. listen·실제 API·외부 서버 접속 없음.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {launchFileBrowser,FILE_BASE} from './0451-browser-files.mjs';
import {afterCopy21} from './0456-copy21-copy.mjs';
import {fixedContextOptions,fixClock} from '../harness-clock.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const approved=JSON.parse(read('docs/copy-w12-1201-approved.json'));
const app=read('web/app.js'),groupHelp=app.match(/    groupHelp: (\{[\s\S]*?\n    \}),/)[1];
const DIR='_workspace/0451-copy/w12-screens';
test('W12 360px: P2-1 입력·렌즈·주의 0/1/여럿·역할 3종·기록·설정, P2-2 접힘·펼침·빈 그룹·텍스트 안전성',async()=>{
 mkdirSync(DIR,{recursive:true});const browser=await launchFileBrowser(),observations=[];
 try{
  const context=await browser.newContext(fixedContextOptions({viewport:{width:360,height:740},reducedMotion:'reduce'}));await fixClock(context);
  await context.addInitScript(()=>{localStorage.setItem('lumi:anonId','w12-fixed');localStorage.setItem('lumi:selfBirth','1985-03-02');localStorage.setItem('lumi:selfName','긴 이름 확인');localStorage.setItem('lumi:ageConfirmed','1');window.__w12Trace=[];});
  // 화면 모듈의 비공개 표시 함수만 시험 응답에서 노출한다. 제품 소스는 그대로다.
  await context.route('**/web/screens/v2-board-lenses.js',route=>route.fulfill({contentType:'text/javascript',body:read('web/screens/v2-board-lenses.js')+'\nexport {lensCard as w12LensCard};\n'}));
  const judge=read('engine/judge.js');assert.equal(judge.split('export function judgePair(').length,2);
  await context.route('**/engine/judge.js',route=>route.fulfill({contentType:'text/javascript',body:judge.replace('export function judgePair(','function w12OriginalJudgePair(')+'\nexport function judgePair(...args){const result=w12OriginalJudgePair(...args);window.__w12Trace.push(JSON.stringify({args,result}));return result;}\n'}));
  const page=await context.newPage();page.setDefaultTimeout(10000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(FILE_BASE+'/public/index.html#/settings',{waitUntil:'networkidle'});await page.locator('[data-row="gender"]').waitFor();await page.evaluate(()=>document.fonts.ready);
  async function observe(scene,selector,expected){
   const result=await page.evaluate(({scene,selector})=>{
    const nodes=[...document.querySelectorAll(selector)].filter(n=>n.getBoundingClientRect().height>0);
    return {scene,width:innerWidth,bodyFont:parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--type-body-relaxed-size')),overflow:document.documentElement.scrollWidth>innerWidth,text:nodes.map(n=>n.textContent),nodes:nodes.map(n=>{const b=n.getBoundingClientRect(),s=getComputedStyle(n);return {width:b.width,height:b.height,font:parseFloat(s.fontSize),lineHeight:s.lineHeight,overflow:n.scrollWidth>n.clientWidth+1,left:b.left,right:b.right};})};
   },{scene,selector});observations.push(result);writeFileSync(DIR+'/observations.json',JSON.stringify(observations,null,2)+'\n');
   await page.screenshot({path:DIR+'/'+scene+'-360.png',fullPage:true});
   assert.equal(result.overflow,false,scene+' 가로 넘침');assert.ok(result.nodes.length>0,scene+' 설명 누락');assert.ok(result.nodes.every(n=>!n.overflow&&n.left>=-1&&n.right<=361),scene+' 설명 잘림');
   if(expected)for(const text of expected)assert.ok(result.text.includes(text),scene+' 정확 문구: '+text);return result;
  }
  // W14 가 고친 칸은 W14 확정 문구를 기대한다(묶음 설명은 접힘 한 문장 + 펼친 본문으로 나뉨).
  const ko={...approved['i18n/ko.json'],...JSON.parse(read('docs/copy-w14-1201-approved.json'))['i18n/ko.json']};
  for(const [row,key]of [['birth','settings.selfBirthHint'],['name','settings.selfNameHint'],['hour','saju.hourPrompt'],['gender','settings.genderHelp'],['language','settings.languageImmediate']]){
   await page.locator(`[data-row="${row}"]`).click();const slot=page.locator(`[data-slot="${row}"]`);await slot.waitFor({state:'visible'});
   await observe('settings-'+row,`[data-slot="${row}"] p`,[ko[key]]);
   if(row==='gender'){
    assert.equal(await slot.locator('.settings-gender-help').count(),1);
    assert.equal(await slot.evaluate(s=>s.querySelector('.settings-gender-help').getBoundingClientRect().bottom<=s.querySelector('[role="radiogroup"]').getBoundingClientRect().top),true);
    const prior=await page.evaluate(()=>JSON.stringify({...localStorage}));await slot.locator('[data-gender="F"]').click();await slot.getByRole('button',{name:'취소',exact:true}).click();assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),prior,'선택 취소 저장 불변');
   }else await page.locator(`[data-row="${row}"]`).click();
  }
  await page.evaluate(async()=>{
   const {renderV2BoardLenses}=await import('/web/screens/v2-board-lenses.js');const root=document.querySelector('#app');root.replaceChildren();const host=renderV2BoardLenses({birth:'1985-03-02'},'2026-12-01');host.classList.add('screen-bleed');root.append(host);
   document.querySelector('.tabbar')?.setAttribute('hidden','');
   await Promise.all([...document.querySelectorAll('link[data-v2-style]')].map(l=>l.sheet?Promise.resolve():new Promise(r=>{l.onload=r;l.onerror=r;})));
  });
  await observe('board-input','.v2-board__input-help',[afterCopy21('v2steps.boardInputHelp',ko['v2steps.boardInputHelp'])]);
  assert.equal(await page.locator('.v2-steps__title').textContent(),ko['v2steps.boardTitle']);
  await page.locator('#v2b-member1').fill('1990.01.15');await page.locator('#v2b-member2').fill('1989.04.21');await page.locator('#v2b-name1').fill('긴 이름의 친구 한 사람');
  const nameLimit=await page.locator('#v2b-name1').getAttribute('maxlength'),savedInput=await page.locator('#v2b-name1').inputValue();assert.equal(savedInput,'긴 이름의 친구 한 사람'.slice(0,Number(nameLimit)),'기존 이름 길이 제한');
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-board__lens-help').waitFor();await observe('board-result','.v2-board__lens-help',[ko['v2steps.boardLensHelp']]);
  const trace=await page.evaluate(()=>window.__w12Trace.slice());assert.equal(trace.length,3,'3인 쌍 계산 횟수');
  for(const button of await page.locator('.v2-board__lenses button').all()){await button.click();assert.equal(await page.locator('.v2-board__slot > [data-lens]').count(),1);assert.deepEqual(await page.evaluate(()=>window.__w12Trace),trace,'렌즈 선택은 재계산하지 않음');}
  await page.locator('.v2-steps__back').click();assert.equal(await page.locator('#v2b-member1').inputValue(),'1990.01.15');assert.equal(await page.locator('#v2b-name1').inputValue(),savedInput);
  for(const count of [0,1,2]){
   const result=await page.evaluate(async count=>{
    const {w12LensCard}=await import('/web/screens/v2-board-lenses.js');const root=document.querySelector('#app');root.replaceChildren();const host=document.createElement('section');host.className='v2-steps v2-steps--board screen-bleed';root.append(host);
    const row={lens:'watch',body:'기존 본문이에요.'},watch=Array.from({length:count},(_,i)=>({i:0,j:i+1})),before=JSON.stringify({row,watch});const card=w12LensCard(row,['나','친구 한 사람','친구 두 사람'],{},watch);host.append(card);
    return {body:card.querySelector('.v2-step__body').textContent,bodies:card.querySelectorAll('.v2-step__body').length,pills:card.querySelectorAll('.v2-board__pill').length,unchanged:JSON.stringify({row,watch})===before};
   },count);
   assert.equal(result.body,count>1?ko['v2steps.boardWatchManyHelp']:'기존 본문이에요.');assert.equal(result.bodies,1);assert.equal(result.pills,count===1?2:0);assert.equal(result.unchanged,true);
   await observe('watch-'+count,'.v2-step__body',[result.body]);
  }
  for(const [reason,key]of [['zeroDifference','board.roleEven'],['leapUnknown','board.roleLeapUnknown'],['unavailable','board.roleUnavailable']]){
   await page.evaluate(async reason=>{const {w12LensCard}=await import('/web/screens/v2-board-lenses.js');const pack=await (await fetch('/content/ko/_v2/board.json')).json();const host=document.querySelector('#app > section');host.replaceChildren(w12LensCard({lens:'role',standsNot:reason},[],pack,[]));},reason);
   await observe('role-'+reason,'.v2-step__body',[approved['content/ko/_v2/board.json'][key]]);
  }
  await page.evaluate(async()=>{
   const {historyHtml}=await import('/web/screens/history-detail.js');const root=document.querySelector('#app');root.innerHTML=historyHtml({header:{title:'3명 모임',subtitle:'2026년 11월 30일'},members:[{name:'긴 이름의 친구',initial:'친',band:'good'}],pairs:[{rank:1,names:'나와 친구',band:'good',bandLabel:'좋아요',score:80}],replay:{rows:[{names:'나와 친구',thenLabel:'그날',thenScore:80,nowScore:75,band:'good',arrow:'↓',line:'오늘도 대화해 봐요.'}]}});
  });
  await observe('history','.history-detail__help',[afterCopy21('history.detailHelp',ko['history.detailHelp'])]);
  for(const mode of ['collapsed','open','empty']){
   const result=await page.evaluate(async({mode,groupHelp})=>{
    const {ReportView}=await import('/web/ui/ReportView.js'),{t}=await import('/web/i18nClient.js');
    const report=mode==='empty'?{}:{score:70,hero:'함께 생각을 나눠봐요. 다른 생각도 들어봐요.',header:'점수에 반영된 내용을 봐요.',forecast:{week:'이번 주에 이야기해요.',month:'이번 달에 계획해요.'},sections:[{id:'advice',text:'서로 물어봐요.'},{id:'summary',text:'관계를 살펴봐요.'}]};const before=JSON.stringify(report);
    const help=new Function('t','return ('+groupHelp+');')(t);const root=document.querySelector('#app');root.replaceChildren(ReportView({report,title:'리포트',groupHelp:help,groupLabels:Object.fromEntries(Object.keys(help).map(k=>[k,t('report.group.'+k)])),empty:t('report.placeholder')}));
    const groups=[...root.querySelectorAll('.report-group')];for(const g of groups)g.open=mode==='open';
    return {groups:groups.map(g=>g.dataset.group),helps:root.querySelectorAll('summary > .report-group__help').length,unchanged:JSON.stringify(report)===before};
   },{mode,groupHelp});assert.equal(result.unchanged,true);
   if(mode==='empty'){assert.equal(result.helps,0);assert.deepEqual(result.groups,[]);}
   else{assert.equal(result.helps,5);assert.deepEqual(result.groups.toSorted(),['advice','forecast','overview','phases','strengths']);const measured=await observe('report-'+mode,'.report-group__help',['overview','strengths','phases','advice','forecast'].map(k=>ko['report.groupHelp.'+k]));assert.ok(measured.bodyFont>0&&measured.nodes.every(n=>n.font===measured.bodyFont),'제목과 구분되는 기존 본문 크기');}
  }
  const safe=await page.evaluate(async()=>{const {ReportView}=await import('/web/ui/ReportView.js');const value='<img src=x onerror=alert(1)>';const view=ReportView({report:{hero:'첫 문장이에요. 다음 본문이에요.'},title:'제목',groupHelp:{overview:value}});const help=view.querySelector('.report-group__help');return {text:help.textContent,children:help.children.length};});assert.equal(safe.text,'<img src=x onerror=alert(1)>');assert.equal(safe.children,0);
  assert.deepEqual(errors,[]);await context.close();
 }finally{await browser.close();}
});
