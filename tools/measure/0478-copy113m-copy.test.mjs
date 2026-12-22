import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import {beforeDayRotation} from './0543-day-rotation.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113mRows,copy113mVersions,copy113mPreserve,copy113mOverlaps,copy113mExcluded,afterCopy113m,beforeCopy113m,getAt113m,parts113m,preservedLeaves113m} from './0478-copy113m-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {beforeCopy113o} from './0480-copy113o-copy.mjs';
import {inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(read(p));
const json=p=>beforeMeetupName(p,beforeDayRotation(p,rawJson(p))); // 0543 appended lines are reversed first.
const KO='content/ko/',VER=KO+'_versions.json',SC=KO+'scenario.json';
const FILES=[KO+'daily-people.json',SC,KO+'delta.json',KO+'_v2/report.json',KO+'_v2/step.json'];
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const esc=s=>s.replaceAll('~','~0').replaceAll('/','~1');
const pointer=r=>'/'+parts113m(r.file,r.key).map(esc).join('/');
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');
const isExcluded=r=>copy113mExcluded.some(x=>x.file===r.file&&x.key===r.key);

test('11-3m R1: 98행 · 파일별 수 · 현재 값 == after · before != after · 키 중복 0',()=>{
 assert.equal(copy113mRows.length,98);
 const per=Object.fromEntries(FILES.map(f=>[f,0])),seen=new Set();
 for(const r of copy113mRows){
  assert.ok(FILES.includes(r.file),r.file);
  assert.ok(!seen.has(r.file+'#'+r.key),'키 중복: '+r.key);seen.add(r.file+'#'+r.key);
  per[r.file]++;
  assert.equal(getAt113m(json(r.file),r.file,r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
 }
 assert.deepEqual(Object.values(per),[74,6,10,7,1]);
 assert.ok(!copy113mRows.some(r=>r.key==='report.r_input.1'),'슬롯 조립 수정이 필요한 칸은 두지 않는다');
});

test('11-3m R2: 팩 버전 daily-people 5→6 · scenario 19→20 · delta 2→3 · 그 밖은 불변(report 도)',()=>{
 assert.deepEqual(copy113mVersions.map(v=>[v.key,v.before,v.after]),[['daily-people',5,6],['scenario',19,20],['delta',2,3]]);
 const v=json(VER),back=beforeCopy113m(VER,v);
 for(const x of copy113mVersions){assert.equal(v[x.key],x.after,x.key);assert.equal(back[x.key],x.before,x.key);}
 const mine=new Set(copy113mVersions.map(x=>x.key));
 for(const k of Object.keys(v))if(!mine.has(k))assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
});

test('11-3m R3: 구조 보존 — 키 차례 동일 · 대상 밖 값은 바이트 그대로(잎 지문)',()=>{
 for(const f of FILES){
  const cur=beforeCopy113o(f,json(f)),back=beforeCopy113m(f,cur);/* 0480 이 다시 간 report.r_input.1 을 먼저 되돌려 이 층 직후 상태를 본다 */
  const paths=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'?v:0);
  assert.equal(paths(cur),paths(back),'키·배열 길이·차례 '+f);
  const fp=copy113mPreserve.find(p=>p.file===f);
  const now=preservedLeaves113m(f,cur),old=preservedLeaves113m(f,back);
  assert.equal(now.length,fp.count,'대상 밖 잎 수 '+f);
  assert.equal(sha(now),fp.sha256,'보존 지문(현재) '+f);
  assert.equal(sha(old),fp.sha256,'보존 지문(되돌린 값) '+f);
 }
});

test('11-3m R4: 문장 규칙 — 제외 5칸 밖은 위반 0 · 제외 칸은 적어 둔 규칙만 적중한다',()=>{
 assert.deepEqual(copy113mExcluded.map(x=>x.key),['friend.ment[2].line','friend.ment[4].line','friend.ment[6].line','friend.ment[7].copy','report.r_flow.1']);
 for(const r of copy113mRows){
  const bad=inspect(r.after,'sentence',plain.lexicon).map(h=>h.rule);
  const want=copy113mExcluded.find(x=>x.file===r.file&&x.key===r.key)?.rules??[];
  assert.deepEqual(bad,want,r.key);
 }
});

test('11-3m R5: 자리표시자 — 전후 이름·개수·차례가 같다',()=>{
 for(const r of copy113mRows)assert.deepEqual(holders(r.after),holders(r.before),r.key);
});

test('11-3m R6: friend.ment — 8칸 모두 line 의 따옴표 안 글자 == copy · 3번은 「{A}에게」',()=>{
 const ment=json(SC).friend.ment;
 for(const [i,m] of ment.entries())assert.ok(m.line.includes('"'+m.copy+'"'),'따옴표 == copy: '+i);
 assert.ok(ment[3].line.startsWith('{A}에게 '));
 assert.equal(ment[7].copy,'조만간 한번 만나자');
});

test('11-3m R7: strict — 93칸은 baseline.strict 와 required.strict 에 정확 범위 · 제외 5칸은 등재 0',()=>{
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113mRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r));
   if(isExcluded(r)){assert.equal(hit.length,0,'제외: '+r.key);continue;}
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113mRows)assert.ok(plain.files[r.file][pointer(r)],'분류 등재: '+r.key);
});

test('11-3m R8: beforeCopy113m — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 for(const f of FILES){
  const cur=json(f),back=beforeCopy113m(f,cur),mine=copy113mRows.filter(r=>r.file===f);
  for(const r of mine)assert.equal(getAt113m(back,f,r.key),r.before,r.key);
  assert.deepEqual(beforeCopy113m(f,back),back,'이미 before 여도 받는다');
  assert.notEqual(back,cur);
  const bad=structuredClone(cur),p=parts113m(f,mine[0].key),k=p.pop();
  p.reduce((a,x)=>a[x],bad)[k]+=' 오류';
  assert.throws(()=>beforeCopy113m(f,bad),/11-3m 현재 문구/,f);
 }
 assert.throws(()=>beforeCopy113m(VER,{...json(VER),delta:99}),/11-3m 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113m(KO+'fortune.json',other),other);
 assert.notEqual(beforeCopy113m(KO+'fortune.json',other),other);
});

test('11-3m R9: afterCopy113m — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113mRows){
  assert.equal(afterCopy113m(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113m(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113m(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113m(SC,'no.such.key','다른 글'),'다른 글');
});

test('11-3m R10: 사슬 — beforeCopy21 의 머리가 11-3m(0478)이고 0462 직전까지 이어진다',()=>{
 for(const f of FILES){
  const back=beforeCopy21(f,json(f));
  for(const r of copy113mRows.filter(r=>r.file===f&&!copy113mOverlaps.some(o=>o.endsWith(' '+r.file+'#'+r.key))))assert.equal(getAt113m(back,f,r.key),r.before,r.key);
 }
 const sc=beforeCopy21(SC,json(SC));
 for(const r of JSON.parse(read('tools/measure/fixtures/0462-copy11.json')).rows)assert.equal(getAt113m(sc,SC,r.key),r.before,r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.deepEqual([v.scenario,v['daily-people'],v.delta],[16,4,1],'11-3b(0464)까지 되돌린 값');
});

test('11-3m R11: 키 겹침 — 앞 장부의 행 키와의 겹침 = 0462 의 friend.ment line 5칸 = overlaps',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113mRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir).sort())if(/^04.*\.json$/.test(f)&&!f.startsWith('0478')){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113mOverlaps);
 assert.deepEqual(copy113mOverlaps,[2,3,4,6,7].map(i=>'0462-copy11.json '+SC+'#friend.ment['+i+'].line'));
});
