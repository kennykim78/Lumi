import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113lRows,copy113lVersions,copy113lPreserve,copy113lOverlaps,afterCopy113l,beforeCopy113l,getAt113l,parts113l,preservedLeaves113l} from './0477-copy113l-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {beforeCopy113n} from './0479-copy113n-copy.mjs';
import {inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(read(p));
const json=p=>beforeMeetupName(p,rawJson(p));
const VER='content/ko/_versions.json',CH='content/ko/chemistry.json';
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const esc=s=>s.replaceAll('~','~0').replaceAll('/','~1');
const pointer=key=>'/'+parts113l(key).map(esc).join('/');
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');
const indexOf=r=>Number(parts113l(r.key)[0]);

test('11-3l Q1: 144행(일반 130 + spicy 14) · kind 별 수 · 현재 값 == after · before != after · 키 중복 0',()=>{
 assert.equal(copy113lRows.length,144);
 const cur=json(CH),per={},seen=new Set();let spicy=0;
 for(const r of copy113lRows){
  assert.equal(r.file,CH);
  assert.ok(!seen.has(r.key),'키 중복: '+r.key);seen.add(r.key);
  const c=cur[indexOf(r)];
  per[c.kind]=(per[c.kind]??0)+1;
  if(c.tone==='spicy')spicy++;
  assert.equal(getAt113l(cur,r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
 }
 assert.deepEqual(per,{bestMatch:11,seating:11,whoPays:12,mvp:14,game:12,leader:14,moodMaker:10,breaker:14,missionPair:19,missionRole:19,villain:8});
 assert.equal(spicy,14);
});

test('11-3l Q2: 팩 버전 chemistry 6→7 · 그 밖은 불변',()=>{
 assert.deepEqual(copy113lVersions.map(v=>[v.key,v.before,v.after]),[['chemistry',6,7]]);
 const v=beforeCopy113n(VER,json(VER));/* 11-3n(0479 · chemistry 7→8)이 사슬 머리라 먼저 되돌려 이 층 직후 상태를 본다 */
 assert.equal(v.chemistry,7);
 const back=beforeCopy113l(VER,v);
 assert.equal(back.chemistry,6);
 for(const k of Object.keys(v))if(k!=='chemistry')assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
});

test('11-3l Q3: 구조 보존 — 배열 174 · 대상 밖 값은 바이트 그대로(잎 지문) · 키 차례 동일',()=>{
 const cur=beforeCopy113n(CH,json(CH)),back=beforeCopy113l(CH,cur);/* 0479 의 23칸을 먼저 되돌려 지문을 잰다 */
 assert.equal(cur.length,174);assert.equal(back.length,174);
 const mine=new Set(copy113lRows.map(indexOf));
 cur.forEach((c,i)=>{
  assert.deepEqual(Object.keys(c),Object.keys(back[i]),'키 차례 '+i);
  for(const k of Object.keys(c))if(k!=='template'||!mine.has(i))assert.deepEqual(c[k],back[i][k],'범위 밖 보존: '+i+' '+k);
 });
 const fp=copy113lPreserve.find(p=>p.file===CH);
 const now=preservedLeaves113l(CH,cur),old=preservedLeaves113l(CH,back);
 assert.equal(now.length,fp.count,'대상 밖 잎 수');
 assert.equal(sha(now),fp.sha256,'보존 지문(현재)');
 assert.equal(sha(old),fp.sha256,'보존 지문(되돌린 값 — 전후가 같다)');
});

test('11-3l Q4: 144칸 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113lRows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s.replace(/\{[^{}]+\}/g,'가나')].length<=45,r.key+' '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3l Q5: 자리표시자 — 전후 이름·개수·차례가 같다',()=>{
 for(const r of copy113lRows)assert.deepEqual(holders(r.after),holders(r.before),r.key);
});

test('11-3l Q6: spicy 14칸은 모두 거절하거나 동의할 여지를 문장 안에 둔다',()=>{
 const cur=json(CH);
 const copy113lSpicy=copy113lRows.filter(r=>cur[indexOf(r)].tone==='spicy');
 assert.equal(copy113lSpicy.length,14);
 for(const r of copy113lSpicy)assert.match(r.after,/원하지 않으면 건너뛰어도 괜찮아요|원할 때만|원하면|마음에 든다고 할 때만|모두 괜찮다고 하면|동의할 때만/,r.key);
});

test('11-3l Q7: strict — 144칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 const cur=json(CH);
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113lRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113lRows){
  assert.equal(getAt113l(cur,r.key),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3l Q8: beforeCopy113l — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 const cur=json(CH),back=beforeCopy113l(CH,cur);
 for(const r of copy113lRows)assert.equal(getAt113l(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy113l(CH,back),back,'이미 before 여도 받는다');
 assert.notEqual(back,cur);
 const b1=structuredClone(cur);b1[0].template+=' 오류';
 assert.throws(()=>beforeCopy113l(CH,b1),/11-3l 현재 문구/);
 assert.throws(()=>beforeCopy113l(VER,{...json(VER),chemistry:99}),/11-3l 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113l('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113l('content/ko/fortune.json',other),other);
});

test('11-3l Q9: afterCopy113l — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113lRows){
  assert.equal(afterCopy113l(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113l(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113l(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113l(CH,'no.such.key','다른 글'),'다른 글');
});

test('11-3l Q10: 사슬 — beforeCopy21 의 머리가 11-3l(0477) → … → 11-3d/e(0467) 순으로 이어진다 · chemistry 7→6→5',()=>{
 const back=beforeCopy21(CH,json(CH));
 for(const f of ['0467-copy113de','0477-copy113l'])for(const r of JSON.parse(read('tools/measure/fixtures/'+f+'.json')).rows.filter(r=>r.file===CH))assert.equal(getAt113l(back,r.key),r.before,f+' '+r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.equal(v.chemistry,5);
 assert.equal(v.report,9,'리포트 사슬은 그대로');
});

test('11-3l Q11: 키 겹침 — 앞 장부의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113lRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^04.*\.json$/.test(f)&&!f.startsWith('0477')){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113lOverlaps);
 assert.deepEqual(copy113lOverlaps,[]);
});
