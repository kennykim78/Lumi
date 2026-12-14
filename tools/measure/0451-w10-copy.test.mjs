import {beforeW12Copy,beforeW12Source} from './0451-w12-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {w10Rows,w10Reductions,afterW10Copy,beforeW10Copy,buildW10,beforeW10BoardDOM} from './0451-w10-copy.mjs';
import {audit,readDocuments,loadBaseline} from '../copy-plain.mjs';
import {installFakeDom,byClass,walk,makeT,fixtureBoards,offLabels,serialize} from '../../web/boardQueueHarness.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
test('W10 행동 잠금: 설명 노드만 역변환하면 UI 원본 해시 복원, 환영·라우팅·큐·전송·저장 원본 불변',()=>{
 const hash=s=>createHash('sha256').update(s).digest('hex');
 const locks=json('tools/measure/fixtures/0451-w10-source-lock.json');assert.equal(locks.length,10);
 for(const row of locks){let source=beforeW12Source(row.file,read(row.file));for(const [after,before]of row.reverse){assert.equal(source.split(after).length,2,row.file+' 변경 조각');source=source.replace(after,before);}assert.ok([source,source.replaceAll('\n','\r\n')].some(s=>hash(s)===row.beforeSha256),row.file+' 동작 변경');}
});
test('W10 환영 1 + P1-3 21셀: 독립 기대값·전후표·생성·범위 밖·버전·자리표시자·vi',()=>{
 assert.deepEqual(['환영','P1-3'].map(g=>w10Rows.filter(r=>r.group===g).length),[1,21]);assert.equal(w10Rows.filter(r=>r.before===null).length,7);
 const before=json('tools/measure/fixtures/0451-w10-before.json');
 for(const f of buildW10()){
  assert.equal(JSON.stringify(beforeW12Copy(f.path,json(f.path)),null,2)+'\n',f.body,f.path);assert.ok(!f.body.includes('\r'));
  assert.deepEqual(beforeW10Copy(f.path,json(f.path)),before[f.path==='content/ko/_versions.json'?'versions':f.path]);
 }
 for(const r of w10Rows){
  assert.equal(afterW10Copy(r.file,r.key,r.before),r.after);assert.throws(()=>afterW10Copy(r.file,r.key,'오류'),/사슬/);
  const corrupt=json(r.file),parts=r.key.split('.'),last=parts.pop();parts.reduce((o,k)=>o[k],corrupt)[last]+=' 오류';
  assert.throws(()=>beforeW10Copy(r.file,corrupt),/현재 문구/);
  assert.ok(read('docs/copy-w10-1201-amend.md').includes(`| ${r.group} | ${r.file} | ${r.key} | ${(r.before??'(신규)').replaceAll('\n','<br>')} | ${r.after} |`));
 }
 const bad=structuredClone(before);bad['i18n/ko.json'].onboarding.welcomeSub+=' 오류';assert.throws(()=>buildW10(bad),/이전 값/);
 const approved=json('docs/copy-w10-1201-approved.json');approved['i18n/ko.json']['board.cardHelp']+=' 오류';assert.throws(()=>buildW10(before,approved),/확정 원본/);
 const version=json('content/ko/_versions.json');version.fortune++;/* 0481 이 party 를 먼저 판정하므로 그 밖의 팩으로 「버전 전체 불변」을 잰다 */assert.throws(()=>beforeW10Copy('content/ko/_versions.json',version),/버전 전체/);
});
test('W10 exact strict·위반 0·기준선 3행 감소·검출 변조 유지',()=>{
 const b=loadBaseline(),docs=readDocuments(),result=audit(docs,b);
 assert.equal(result.ok,true,JSON.stringify({errors:result.errors,regressions:result.regressions}));assert.equal(result.findings.filter(f=>f.strict).length,0);
 assert.equal(w10Reductions.length,3);assert.ok(w10Reductions.every(r=>r.after===0));
 for(const r of w10Rows)assert.ok(b.strict.some(s=>s.file===r.file&&s.keyPrefix===r.pointer&&s.exact),r.key);
 docs.find(d=>d.file==='i18n/ko.json').value.board.cardHelp='운·카드 → 물결 '+ '가'.repeat(46);
 const bad=audit(docs,b);for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(bad.regressions.some(r=>r.key==='/board/cardHelp'&&r.rule===rule),rule);
});
test('W10 공통/최고 카드 설명 1회, 집계/마무리 조건, 낭독 한 장, 이벤트·지난 기록 위치·텍스트 안전성',async()=>{
 installFakeDom();const {BoardView}=await import('../../web/boardView.js'),{_resetQueueMemoryForTest}=await import('../../web/boardQueue.js');
 const {createRecital}=await import('../../web/boardRecital.js'),{createEventCard}=await import('../../web/boardEvent.js'),{createReleasedSeal}=await import('../../web/boardSeal.js');
 const ko=json('i18n/ko.json'),t=makeT(ko),base=fixtureBoards()[0].board,original=JSON.stringify(base);
 for(const hero of [true,false])for(const sealed of [false,true]){
  _resetQueueMemoryForTest();let shares=0;const labels={...offLabels(t),queue:true,seal:{sealed}};if(!hero)delete labels.topChemi;
  const root=BoardView(base,labels,()=>shares++),help=walk(root).filter(n=>n.attrs['data-copy-help']==='board.cardHelp');
  assert.equal(help.length,1);assert.ok(help.every(n=>n._text===ko.board.cardHelp&&n.children.length===0));
  const intro=byClass(root,'board-wrap-intro')[0];assert.equal(intro.hidden,!sealed);assert.equal(intro.children[0]._text,ko.board.wrapTitle);
  if(!sealed){const open=byClass(root,'board-queue__open')[0];for(let i=0;i<30&&intro.hidden;i++)open.click();assert.equal(intro.hidden,false);}
  assert.equal(byClass(root,'board-card--aggregate')[0].children.filter(n=>n.attrs['data-copy-help']==='board.aggregate.help').length,1);
  assert.equal(JSON.stringify(base),original);assert.equal(shares,0);
 }
 const recital=createRecital(t,[{label:'L',title:'T',line:'S'}]);assert.equal(byClass(recital.el,'board-recital__help')[0]._text,ko.board.recital.help);assert.throws(()=>createRecital(t,[{},{}]),/one page only/);
 let saves=0;const event=createEventCard(t,base.aggregate,{onSave:()=>{saves++;return 'kept';}});assert.ok(event.children.indexOf(byClass(event,'board-event__help')[0])<event.children.indexOf(byClass(event,'board-event__actions')[0]));byClass(event,'board-event__save')[0].click();byClass(event,'board-event__save')[0].click();assert.equal(saves,1);
 const card=document.createElement('div');let opens=0;const released=createReleasedSeal(t,{card,onOpen:()=>opens++});const body=byClass(released.el,'board-seal__body')[0];assert.equal(body.children[1]._text,ko.board.seal.releasedHelp);byClass(released.el,'board-seal__release')[0].click();byClass(released.el,'board-seal__release')[0].click();assert.equal(opens,1);assert.equal(card.hidden,false);
 const injected='<img src=x onerror=alert(1)>';const safe=BoardView(base,{...offLabels(t),t:key=>key==='board.cardHelp'?injected:t(key)});for(const n of walk(safe).filter(n=>n.attrs['data-copy-help']==='board.cardHelp')){assert.equal(n._text,injected);assert.equal(n._html,'');assert.equal(n.children.length,0);}
 const serial=JSON.stringify([{name:'test',dom:serialize(BoardView(base,offLabels(t)))}]);assert.ok(beforeW10BoardDOM(serial));assert.throws(()=>beforeW10BoardDOM(serial.replace(ko.board.cardHelp,'잘못된 안내')),/Expected values/);
});
