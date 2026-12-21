import { beforePlainUiCopy } from './0537-plain-ui-copy.mjs';
import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import {beforeIntroCards} from './0482-intro-copy.mjs';
import {beforeCalendar} from './0483-calendar-copy.mjs';
import {beforeCalendarSaved} from './0485-calendar-saved-copy.mjs';
import {beforePairGroupChain} from './0493-pair-group-copy.mjs';
import {beforeDesign1213} from './0486-design1213-copy.mjs';
import {beforeCategory4} from './0484-category4-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113deRows,copy113deVersions,copy113dePreserve,copy113deOverlaps,afterCopy113de,beforeCopy113de,getAt113de,parts113de,preservedLeaves113de} from './0467-copy113de-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {beforeCopy113l} from './0477-copy113l-copy.mjs';
import {beforeCopy113n} from './0479-copy113n-copy.mjs';
import {beforeCopy113o} from './0480-copy113o-copy.mjs';
import {copy113cRows} from './0466-copy113c-copy.mjs';
import {inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(read(p));
const json=p=>beforeMeetupName(p,beforeIntroCards(p,beforeCalendar(p,beforeCategory4(p,beforeCalendarSaved(p,beforeDesign1213(p,beforePairGroupChain(p,beforePlainUiCopy(p,rawJson(p),{ifCurrent:true})))))))); // 0483(달력 버튼) → 0482(첫 소개) 순으로 되돌린다.
const VER='content/ko/_versions.json',I18N='i18n/ko.json';
const SJ='content/ko/saju.json',NU='content/ko/numerology.json',RA='content/ko/relation-axes.json',CH='content/ko/chemistry.json';
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const esc=s=>s.replaceAll('~','~0').replaceAll('/','~1');
const pointer=key=>'/'+parts113de(key).map(esc).join('/');
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const mineKeys=file=>new Set(copy113deRows.filter(r=>r.file===file).map(r=>parts113de(r.key).join('.')));
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');
/* 판정서(261211_1922_judge113de) B 의 보존 SHA-256 4개 — 하드코딩해 fixture 가 바뀌어도 이 시험이 잡는다. */
const JUDGE={[SJ]:['b57f34c0c915d392282d62a4dea6da99860f5a36ade497be0098337c2aa7dd37',68],[NU]:['749163f18f8ff898e71772475bed793e601368a3b424fb85301b1722c93908e3',131],[RA]:['64e83016ee81f57a8a2f01211bc2764ec2c137096b80d51a19dd66fd7cea78f8',186],[CH]:['cb317000e8f332ac974d7937138c3a9effd6e02560e940820c86040b7126dd9a',888]};

test('11-3d/e Q1: 36행 = saju 13 + numerology 2 + relation-axes 8 + chemistry 12 + i18n 1 · 현재 값 == after · before != after · 키 중복 0',()=>{
 assert.equal(copy113deRows.length,36);
 const per={};const seen=new Set();
 for(const r of copy113deRows){
  per[r.file]=(per[r.file]??0)+1;
  const k=r.file+'#'+r.key;assert.ok(!seen.has(k),'키 중복: '+k);seen.add(k);
  assert.equal(getAt113de(beforeCopy113n(r.file,json(r.file)),r.key),r.after,r.key);/* 11-3n(0479)이 다시 간 5칸은 그 층을 먼저 되돌린다 */
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
 }
 assert.deepEqual(per,{[SJ]:13,[NU]:2,[RA]:8,[CH]:12,[I18N]:1});
 assert.equal(copy113deRows.filter(r=>r.file!==I18N).length,35);
 const ch=copy113deRows.filter(r=>r.file===CH).map(r=>r.key);
 assert.deepEqual(ch,['[4].template','[68].template','[101].template','[13].template','[24].template','[32].template','[39].template','[60].template','[79].template','[136].template','[138].template','[141].template']);
 const sh=copy113deRows.find(r=>r.file===I18N);
 assert.equal(sh.key,'share.placeholder');
 assert.equal(sh.before,'공유 카드는 곧 준비됩니다');
});

test('11-3d/e Q2: 팩 버전 4칸 saju 4→5 · numerology 6→7 · relation-axes 5→6 · chemistry 5→6 · fortune 등 그 밖은 불변',()=>{
 assert.deepEqual(copy113deVersions.map(v=>[v.key,v.before,v.after]),[['saju',4,5],['numerology',6,7],['relation-axes',5,6],['chemistry',5,6]]);
 const v=beforeCopy113l(VER,beforeCopy113n(VER,json(VER)));/* 11-3l(0477 · chemistry 6→7)이 사슬 머리라 먼저 되돌려 이 층 직후 상태를 본다 */
 for(const x of copy113deVersions)assert.equal(v[x.key],x.after,x.key);
 const back=beforeCopy113de(VER,v);
 for(const x of copy113deVersions)assert.equal(back[x.key],x.before,x.key);
 const mine=new Set(copy113deVersions.map(x=>x.key));
 for(const k of Object.keys(v))if(!mine.has(k))assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
 assert.equal(v.fortune,9,'fortune 은 이번 회차 제외라 올리지 않는다');
});

test('11-3d/e Q3: 구조 보존 — 대상 밖 값은 바이트 그대로(잎 지문) · 판정서 SHA 4개와 같다 · 배열 길이·chemistry id/kind/surface',()=>{
 for(const file of [SJ,NU,RA,CH,I18N]){
  const cur=beforeCopy113l(file,beforeCopy113n(file,beforeCopy113o(file,json(file)))),back=/* 0480 의 i18n 새 묶음도 먼저 걷는다 */beforeCopy113de(file,cur);/* 0477 의 144칸을 먼저 되돌려 이 층 직후 상태에서 지문을 잰다 */
  const a=Object.fromEntries(flat(cur)),b=Object.fromEntries(flat(back));
  assert.deepEqual(Object.keys(a),Object.keys(b),file+' 키 목록·차례');
  const mine=mineKeys(file);
  for(const k of Object.keys(a))if(!mine.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+file+' '+k);
  const fp=copy113dePreserve.find(p=>p.file===file);
  const now=preservedLeaves113de(file,cur),old=preservedLeaves113de(file,back);
  assert.equal(now.length,fp.count,file+' 대상 밖 잎 수');
  assert.equal(sha(now),fp.sha256,file+' 보존 지문(현재)');
  assert.equal(sha(old),fp.sha256,file+' 보존 지문(되돌린 값 — 전후가 같다)');
  if(JUDGE[file]){assert.equal(fp.sha256,JUDGE[file][0],file+' 판정서 SHA');assert.equal(fp.count,JUDGE[file][1],file+' 판정서 잎 수');}
 }
 const ch=beforeCopy113l(CH,beforeCopy113n(CH,json(CH))),chb=beforeCopy113de(CH,ch);
 assert.equal(ch.length,chb.length);
 ch.forEach((c,i)=>{for(const k of ['id','kind','surface','tone','situation'])assert.equal(c[k],chb[i][k],i+' '+k);});
 for(const i of [4,68,101])assert.equal(ch[i].surface,'both','궁합 3칸은 surface both');
 const sj=json(SJ),sjb=beforeCopy113de(SJ,sj);
 for(const e of Object.keys(sj.dominant))assert.equal(sj.dominant[e].length,sjb.dominant[e].length,e);
});

test('11-3d/e Q4: 36칸 모두 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113deRows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s.replace(/\{[^{}]+\}/g,'가나')].length<=45,r.key+' '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3d/e Q5: 자리표시자 — 전후 이름·개수·차례가 같다(chemistry 의 {A}·{B})',()=>{
 for(const r of copy113deRows){
  assert.deepEqual(holders(r.after),holders(r.before),r.key);
 }
 const h=Object.fromEntries(copy113deRows.filter(r=>r.file===CH).map(r=>[r.key,holders(r.after).join('')]));
 assert.equal(h['[4].template'],'{A}{B}');
 assert.equal(h['[32].template'],'{A}');
 assert.equal(copy113deRows.filter(r=>r.file!==CH&&holders(r.after).length).length,0);
});

test('11-3d/e Q6: strict — 36칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113deRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113deRows){
  const p=pointer(r.key).split('/').slice(1).map(x=>x.replaceAll('~1','/').replaceAll('~0','~'));
  assert.equal(p.reduce((a,x)=>a?.[x],beforeCopy113n(r.file,json(r.file))),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3d/e Q7: beforeCopy113de — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 for(const file of [SJ,NU,RA,CH,I18N]){
  const cur=beforeCopy113n(file,json(file)),back=beforeCopy113de(file,cur);
  for(const r of copy113deRows.filter(r=>r.file===file))assert.equal(getAt113de(back,r.key),r.before,r.key);
  assert.deepEqual(beforeCopy113de(file,back),back,'이미 before 여도 받는다 '+file);
  assert.notEqual(back,cur);
 }
 const sj=json(SJ),b1=structuredClone(sj);b1.dominant.wood[3]+=' 오류';
 assert.throws(()=>beforeCopy113de(SJ,b1),/11-3d\/e 현재 문구/);
 const nu=json(NU),b2=structuredClone(nu);b2.personalDay['1'].lines[0]+=' 오류';
 assert.throws(()=>beforeCopy113de(NU,b2),/11-3d\/e 현재 문구/);
 const ra=json(RA),b3=structuredClone(ra);b3.dateTempCaption.warm[0]+=' 오류';
 assert.throws(()=>beforeCopy113de(RA,b3),/11-3d\/e 현재 문구/);
 const ch=beforeCopy113n(CH,json(CH)),b4=structuredClone(ch);b4[4].template+=' 오류';
 assert.throws(()=>beforeCopy113de(CH,b4),/11-3d\/e 현재 문구/);
 const ko=json(I18N),b5=structuredClone(ko);b5.share.placeholder+=' 오류';
 assert.throws(()=>beforeCopy113de(I18N,b5),/11-3d\/e 현재 문구/);
 const v=json(VER);
 assert.throws(()=>beforeCopy113de(VER,{...v,saju:9}),/11-3d\/e 현재 버전/);
 assert.throws(()=>beforeCopy113de(VER,{...v,chemistry:9}),/11-3d\/e 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113de('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113de('content/ko/fortune.json',other),other);
});

test('11-3d/e Q8: afterCopy113de — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113deRows){
  assert.equal(afterCopy113de(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113de(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113de(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113de(SJ,'no.such.key','다른 글'),'다른 글');
});

test('11-3d/e Q9: 사슬 — beforeCopy21 의 머리가 11-3d/e → 11-3c → 11-3b → 11-2 → 11-1 순으로 이어진다 · 버전 5→4·7→6·6→5·6→5',()=>{
 for(const file of [SJ,NU,RA,CH,I18N]){
  const back=beforeCopy21(file,json(file));
  for(const r of copy113deRows.filter(r=>r.file===file))assert.equal(getAt113de(back,r.key),r.before,r.key);
 }
 const v=beforeCopy21(VER,json(VER));
 assert.deepEqual([v.saju,v.numerology,v['relation-axes'],v.chemistry],[4,6,5,5]);
 assert.deepEqual([v.timeline,v.tarot,v.ritual],[3,5,1],'11-3c 이하 사슬도 이어진다');
 assert.deepEqual([v['daily-people'],v.delta,v.discovery,v.scenario],[4,1,7,16],'11-3b 이하 사슬도 그대로 이어진다');
 assert.equal(v.fortune,9);
});

test('11-3d/e Q10: 키 겹침 — 앞 장부(0451·0455·0456·0462·0463·0464·0466)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113deRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456|0462|0463|0464|0466).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113deOverlaps);
 assert.deepEqual(copy113deOverlaps,[]);
 assert.ok(!copy113cRows.some(r=>[SJ,NU,RA,CH,I18N].includes(r.file)),'11-3c 는 이 다섯 파일을 건드리지 않았다');
});
