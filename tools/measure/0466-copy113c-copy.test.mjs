import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113cRows,copy113cVersions,copy113cPreserve,copy113cOverlaps,afterCopy113c,beforeCopy113c,getAt113c,preservedLeaves113c} from './0466-copy113c-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {copy113bRows} from './0464-copy113b-copy.mjs';
import {inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const VER='content/ko/_versions.json',TL='content/ko/timeline.json',TA='content/ko/tarot.json',RI='content/ko/ritual.json';
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const esc=s=>s.replaceAll('~','~0').replaceAll('/','~1');
const pointer=key=>'/'+key.replace(/\[(\d+)\]/g,'.$1').split('.').map(esc).join('/');
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const mineKeys=file=>new Set(copy113cRows.filter(r=>r.file===file).map(r=>r.key.replace(/\[(\d+)\]/g,'.$1')));
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');

test('11-3c Q1: 7칸 = timeline 3 + tarot 2 + ritual 2 · 현재 값 == after · before != after · 키 중복 0',()=>{
 assert.equal(copy113cRows.length,7);
 const per={};const seen=new Set();
 for(const r of copy113cRows){
  per[r.file]=(per[r.file]??0)+1;
  const k=r.file+'#'+r.key;assert.ok(!seen.has(k),'키 중복: '+k);seen.add(k);
  assert.equal(getAt113c(json(r.file),r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
 }
 assert.deepEqual(per,{[TL]:3,[TA]:2,[RI]:2});
 assert.deepEqual(copy113cRows.map(r=>r.key),['morning.good[4]','afternoon.good[2]','evening.good[1]','cards.wheel.upright','cards.wheel.reversed','cards[10].name','cards[10].lines[0]']);
});

test('11-3c Q2: 팩 버전 3칸 timeline 3→4 · tarot 5→6 · ritual 1→2 · fortune·zodiac 등 그 밖은 불변',()=>{
 assert.deepEqual(copy113cVersions.map(v=>[v.key,v.before,v.after]),[['timeline',3,4],['tarot',5,6],['ritual',1,2]]);
 const v=json(VER);
 for(const x of copy113cVersions)assert.equal(v[x.key],x.after,x.key);
 const back=beforeCopy113c(VER,v);
 for(const x of copy113cVersions)assert.equal(back[x.key],x.before,x.key);
 const mine=new Set(copy113cVersions.map(x=>x.key));
 for(const k of Object.keys(v))if(!mine.has(k))assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
 assert.equal(v.fortune,9,'fortune 은 죽은 문구라 올리지 않는다');
 assert.equal(v.zodiac,3,'zodiac 은 제외');
});

test('11-3c Q3: 구조 보존 — 대상 밖 값은 바이트 그대로(잎 지문) · 배열 길이·카드 id·타로 같은 줄의 name/keywords',()=>{
 for(const file of [TL,TA,RI]){
  const cur=json(file),back=beforeCopy113c(file,cur);
  const a=Object.fromEntries(flat(cur)),b=Object.fromEntries(flat(back));
  assert.deepEqual(Object.keys(a),Object.keys(b),file+' 키 목록·차례');
  const mine=mineKeys(file);
  for(const k of Object.keys(a))if(!mine.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+file+' '+k);
  const fp=copy113cPreserve.find(p=>p.file===file);
  const now=preservedLeaves113c(file,cur),old=preservedLeaves113c(file,back);
  assert.equal(now.length,fp.count,file+' 대상 밖 잎 수');
  assert.equal(sha(now),fp.sha256,file+' 보존 지문(현재)');
  assert.equal(sha(old),fp.sha256,file+' 보존 지문(되돌린 값 — 전후가 같다)');
 }
 const tl=json(TL),tlb=beforeCopy113c(TL,tl);
 for(const t of ['morning','afternoon','evening'])assert.equal(tl[t].good.length,tlb[t].good.length,t);
 const w=json(TA).cards.wheel;
 assert.deepEqual(Object.keys(w),['name','upright','reversed','keywords']);
 assert.equal(w.name,'운명의 수레바퀴');
 assert.deepEqual(w.keywords,['변화','전환']);
 const ri=json(RI).cards[10];
 assert.equal(ri.id,'wheel');
 assert.equal(ri.orthodox,'운명의 수레바퀴');
 assert.equal(ri.lines.length,beforeCopy113c(RI,json(RI)).cards[10].lines.length,'본문 줄 수는 전후가 같다(첫 줄만 바뀐다)');
});

test('11-3c Q4: 7칸 모두 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113cRows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s].length<=45,r.key+' '+[...s].length+'자: '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3c Q5: 자리표시자 — 7칸 모두 없음 · 전후 같다',()=>{
 for(const r of copy113cRows){
  assert.deepEqual(holders(r.after),holders(r.before),r.key);
  assert.deepEqual(holders(r.after),[],r.key);
 }
});

test('11-3c Q6: strict — 7칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113cRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113cRows){
  const p=pointer(r.key).split('/').slice(1).map(x=>x.replaceAll('~1','/').replaceAll('~0','~'));
  assert.equal(p.reduce((a,x)=>a?.[x],json(r.file)),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3c Q7: beforeCopy113c — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 for(const file of [TL,TA,RI]){
  const cur=json(file),back=beforeCopy113c(file,cur);
  for(const r of copy113cRows.filter(r=>r.file===file))assert.equal(getAt113c(back,r.key),r.before,r.key);
  assert.deepEqual(beforeCopy113c(file,back),back,'이미 before 여도 받는다 '+file);
  assert.notEqual(back,cur);
 }
 const tl=json(TL),bad=structuredClone(tl);bad.morning.good[4]+=' 오류';
 assert.throws(()=>beforeCopy113c(TL,bad),/11-3c 현재 문구/);
 const ta=json(TA),bad2=structuredClone(ta);bad2.cards.wheel.reversed+=' 오류';
 assert.throws(()=>beforeCopy113c(TA,bad2),/11-3c 현재 문구/);
 const ri=json(RI),bad3=structuredClone(ri);bad3.cards[10].name+=' 오류';
 assert.throws(()=>beforeCopy113c(RI,bad3),/11-3c 현재 문구/);
 const v=json(VER);
 assert.throws(()=>beforeCopy113c(VER,{...v,timeline:9}),/11-3c 현재 버전/);
 assert.throws(()=>beforeCopy113c(VER,{...v,ritual:3}),/11-3c 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113c('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113c('content/ko/fortune.json',other),other);
});

test('11-3c Q8: afterCopy113c — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113cRows){
  assert.equal(afterCopy113c(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113c(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113c(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113c(TL,'no.such.key','다른 글'),'다른 글');
});

test('11-3c Q9: 사슬 — beforeCopy21 의 머리가 11-3c → 11-3b → 11-2 → 11-1 순으로 이어진다 · 버전 4→3·6→5·2→1',()=>{
 for(const file of [TL,TA,RI]){
  const back=beforeCopy21(file,json(file));
  for(const r of copy113cRows.filter(r=>r.file===file))assert.equal(getAt113c(back,r.key),r.before,r.key);
 }
 const v=beforeCopy21(VER,json(VER));
 assert.deepEqual([v.timeline,v.tarot,v.ritual],[3,5,1]);
 assert.deepEqual([v['daily-people'],v.delta,v.discovery,v.scenario],[4,1,7,16],'11-3b 이하 사슬도 그대로 이어진다');
 assert.equal(v.fortune,9);
});

test('11-3c Q10: 키 겹침 — 앞 장부(0451·0455·0456·0462·0463·0464)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113cRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456|0462|0463|0464).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113cOverlaps);
 assert.deepEqual(copy113cOverlaps,[]);
 assert.ok(!copy113bRows.some(r=>[TL,TA,RI].includes(r.file)),'11-3b 는 이 세 파일을 건드리지 않았다');
});
