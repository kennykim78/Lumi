import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {copy113bRows,copy113bVersions,copy113bOverlaps,afterCopy113b,beforeCopy113b,getAt113b} from './0464-copy113b-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {copy112Rows} from './0463-copy112-copy.mjs';
import {copy11Rows} from './0462-copy11-copy.mjs';
import {beforeCopy113m} from './0478-copy113m-copy.mjs';
import {inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(read(p));
const json=p=>beforeMeetupName(p,rawJson(p));
const VER='content/ko/_versions.json',I18N='i18n/ko.json',DP='content/ko/daily-people.json',DL='content/ko/delta.json',DI='content/ko/discovery.json',SC='content/ko/scenario.json';
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const esc=s=>s.replaceAll('~','~0').replaceAll('/','~1');
const pointer=key=>'/'+key.replace(/\[(\d+)\]/g,'.$1').split('.').map(esc).join('/');
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const mineKeys=file=>new Set(copy113bRows.filter(r=>r.file===file).map(r=>r.key.replace(/\[(\d+)\]/g,'.$1')));

test('11-3b P1: 51칸 = i18n 9 + daily-people 21 + delta 6 + discovery 2 + scenario 13 · 현재 값 == after · before != after · 키 중복 0',()=>{
 assert.equal(copy113bRows.length,51);
 const per={};const seen=new Set();
 for(const r of copy113bRows){
  per[r.file]=(per[r.file]??0)+1;
  const k=r.file+'#'+r.key;assert.ok(!seen.has(k),'키 중복: '+k);seen.add(k);
  assert.equal(getAt113b(json(r.file),r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
 }
 assert.deepEqual(per,{[I18N]:9,[DP]:21,[DL]:6,[DI]:2,[SC]:13});
 assert.ok(!copy113bRows.some(r=>/relationship/.test(r.file)),'relationship.json 3칸은 미사용이라 이 층에 없다');
});

test('11-3b P2: 팩 버전 4칸 daily-people 4→5 · delta 1→2 · discovery 7→8 · scenario 18→19 · 그 밖 버전은 불변',()=>{
 assert.deepEqual(copy113bVersions.map(v=>[v.key,v.before,v.after]),[['daily-people',4,5],['delta',1,2],['discovery',7,8],['scenario',18,19]]);
 const v=beforeCopy113m(VER,json(VER));/* 11-3m(0478)의 버전 3칸을 먼저 되돌린 값 */
 for(const x of copy113bVersions)assert.equal(v[x.key],x.after,x.key);
 const back=beforeCopy113b(VER,v);
 for(const x of copy113bVersions)assert.equal(back[x.key],x.before,x.key);
 const mine=new Set(copy113bVersions.map(x=>x.key));
 for(const k of Object.keys(v))if(!mine.has(k))assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
});

test('11-3b P3: 구조 보존 — 배열 길이·차례·id·tags·reason·키 모양 · 등록 밖 칸은 바이트 그대로',()=>{
 for(const file of [I18N,DP,DL,DI,SC]){
  const cur=json(file),back=beforeCopy113b(file,cur);
  const a=Object.fromEntries(flat(cur)),b=Object.fromEntries(flat(back));
  assert.deepEqual(Object.keys(a),Object.keys(b),file+' 키 목록·차례');
  const mine=mineKeys(file);
  for(const k of Object.keys(a))if(!mine.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+file+' '+k);
 }
 const dp=json(DP);
 for(const g of ['good','mid','caution'])for(const r of ['friend','partner','work','group'])assert.equal(dp[g][r].length,40,g+'.'+r);
 const dl=json(DL);
 for(const k of ['rising','falling','steadyHigh','steadyLow'])assert.equal(dl[k].length,6,k);
 const di=json(DI),back=beforeCopy113b(DI,di);
 assert.equal(di.whyOnly.hour.base.length,5);assert.equal(di.whyOnly.combo.base.length,5);
 assert.deepEqual({...di.whyOnly.hour.base[1],text:0},{id:'d-only-hr-2',text:0,tags:['tempo'],reason:'hour'});
 assert.deepEqual({...di.whyOnly.combo.base[0],text:0},{id:'d-only-cb-1',text:0,tags:['connection'],reason:'combo'});
 assert.deepEqual(Object.keys(di.whyOnly.hour.base[1]),Object.keys(back.whyOnly.hour.base[1]));
 const sc=json(SC);
 assert.deepEqual(['good','mid','caution'].map(k=>sc.friend.index[k].length),[10,10,10]);
 assert.equal(sc.friend.neutral.length,10);
});

test('11-3b P4: 51칸 모두 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113bRows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s].length<=45,r.key+' '+[...s].length+'자: '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3b P5: 자리표시자 — 이름·개수·차례 불변 · 대상은 dailyPeople.cheer 의 {name} 하나',()=>{
 let n=0;
 for(const r of copy113bRows){
  assert.deepEqual(holders(r.after),holders(r.before),r.key);
  n+=holders(r.after).length;
 }
 assert.equal(n,1);
 const cheer=copy113bRows.find(r=>r.key==='dailyPeople.cheer').after;
 assert.deepEqual(holders(cheer),['{name}']);
 assert.ok(cheer.includes('{name}님과의'),'이름 뒤에 받침과 무관한 「님과의」');
 for(const name of ['민수','지훈']){
  const out=cheer.replace('{name}',name);
  assert.ok(out.includes(name+'님과의')&&!/\{[^{}]*\}/.test(out),out);
 }
});

test('11-3b P6: strict — 51칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113bRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 // 등재된 각 범위는 실제 표시 문자열에 닿는다(빈 매치 0): 포인터로 다시 읽어 after 와 같다
 for(const r of copy113bRows){
  const p=pointer(r.key).split('/').slice(1).map(x=>x.replaceAll('~1','/').replaceAll('~0','~'));
  assert.equal(p.reduce((a,x)=>a?.[x],json(r.file)),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3b P7: beforeCopy113b — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 for(const file of [I18N,DP,DL,DI,SC]){
  const cur=json(file),back=beforeCopy113b(file,cur);
  for(const r of copy113bRows.filter(r=>r.file===file))assert.equal(getAt113b(back,r.key),r.before,r.key);
  assert.deepEqual(beforeCopy113b(file,back),back,'이미 before 여도 받는다 '+file);
  assert.notEqual(back,cur);
 }
 const dp=json(DP),bad=structuredClone(dp);bad.good.friend[17]+=' 오류';
 assert.throws(()=>beforeCopy113b(DP,bad),/11-3b 현재 문구/);
 const ko=json(I18N),bad2=structuredClone(ko);bad2.app.tagline+=' 오류';
 assert.throws(()=>beforeCopy113b(I18N,bad2),/11-3b 현재 문구/);
 const v=json(VER);
 assert.throws(()=>beforeCopy113b(VER,{...v,scenario:20}),/11-3b 현재 버전/);
 assert.throws(()=>beforeCopy113b(VER,{...v,delta:3}),/11-3b 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113b('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113b('content/ko/fortune.json',other),other);
});

test('11-3b P8: afterCopy113b — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113bRows){
  assert.equal(afterCopy113b(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113b(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113b(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113b(SC,'no.such.key','다른 글'),'다른 글');
});

test('11-3b P9: 사슬 19→18→17→16 — beforeCopy21 의 머리가 11-3b → 11-2 → 11-1 순으로 이어진다',()=>{
 for(const file of [DP,DL,DI,SC]){
  const back=beforeCopy21(file,json(file));
  for(const r of copy113bRows.filter(r=>r.file===file))assert.equal(getAt113b(back,r.key),r.before,r.key);
 }
 const sc=beforeCopy21(SC,json(SC));
 for(const r of copy112Rows.filter(r=>r.file===SC))assert.equal(getAt113b(sc,r.key),r.before,r.key);
 for(const r of copy11Rows)assert.equal(getAt113b(sc,r.key),r.before,r.key);
 const ko=beforeCopy21(I18N,json(I18N));
 for(const r of copy113bRows.filter(r=>r.file===I18N))assert.equal(getAt113b(ko,r.key),r.before,r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.deepEqual([v['daily-people'],v.delta,v.discovery,v.scenario],[4,1,7,16]);
});

test('11-3b P10: 키 겹침 — 앞 장부(0451·0455·0456·0462·0463)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113bRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456|0462|0463).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113bOverlaps);
 assert.deepEqual(copy113bOverlaps,[]);
});
