import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113nRows,copy113nVersions,copy113nPreserve,copy113nOverlaps,afterCopy113n,beforeCopy113n,getAt113n,parts113n,preservedLeaves113n} from './0479-copy113n-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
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
const pointer=key=>'/'+parts113n(key).map(esc).join('/');
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');
const indexOf=r=>Number(parts113n(r.key)[0]);

test('11-3n N1: 23행 · kind 별 수 · 전부 positive · 현재 값 == after · before != after · 키 중복 0',()=>{
 assert.equal(copy113nRows.length,23);
 assert.deepEqual(copy113nRows.map(indexOf),[17,32,34,60,69,70,71,75,77,80,100,102,105,108,110,118,123,133,136,138,141,145,146]);
 const cur=json(CH),per={},seen=new Set();
 for(const r of copy113nRows){
  assert.equal(r.file,CH);
  assert.ok(!seen.has(r.key),'키 중복: '+r.key);seen.add(r.key);
  const c=cur[indexOf(r)];
  per[c.kind]=(per[c.kind]??0)+1;
  assert.equal(c.tone,'positive',r.key);
  assert.equal(getAt113n(cur,r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
 }
 assert.deepEqual(per,{bestMatch:2,seating:4,whoPays:3,mvp:2,game:3,leader:2,moodMaker:5,breaker:2});
});

test('11-3n N2: 팩 버전 chemistry 7→8 · 그 밖은 불변',()=>{
 assert.deepEqual(copy113nVersions.map(v=>[v.key,v.before,v.after]),[['chemistry',7,8]]);
 const v=json(VER);
 assert.equal(v.chemistry,8);
 const back=beforeCopy113n(VER,v);
 assert.equal(back.chemistry,7);
 for(const k of Object.keys(v))if(k!=='chemistry')assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
});

test('11-3n N3: 구조 보존 — 배열 174 · 대상 밖 값은 바이트 그대로(잎 지문) · 키 차례 동일',()=>{
 const cur=json(CH),back=beforeCopy113n(CH,cur);
 assert.equal(cur.length,174);assert.equal(back.length,174);
 const mine=new Set(copy113nRows.map(indexOf));
 cur.forEach((c,i)=>{
  assert.deepEqual(Object.keys(c),Object.keys(back[i]),'키 차례 '+i);
  for(const k of Object.keys(c))if(k!=='template'||!mine.has(i))assert.deepEqual(c[k],back[i][k],'범위 밖 보존: '+i+' '+k);
 });
 const fp=copy113nPreserve.find(p=>p.file===CH);
 const now=preservedLeaves113n(CH,cur),old=preservedLeaves113n(CH,back);
 assert.equal(now.length,fp.count,'대상 밖 잎 수');
 assert.equal(sha(now),fp.sha256,'보존 지문(현재)');
 assert.equal(sha(old),fp.sha256,'보존 지문(되돌린 값 — 전후가 같다)');
});

test('11-3n N4: 23칸 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113nRows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s.replace(/\{[^{}]+\}/g,'가나')].length<=45,r.key+' '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3n N5: 자리표시자 — 전후 이름·개수·차례가 같다',()=>{
 for(const r of copy113nRows)assert.deepEqual(holders(r.after),holders(r.before),r.key);
});

test('11-3n N6: strict — 23칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 const cur=json(CH);
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113nRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113nRows){
  assert.equal(getAt113n(cur,r.key),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3n N7: beforeCopy113n — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 const cur=json(CH),back=beforeCopy113n(CH,cur);
 for(const r of copy113nRows)assert.equal(getAt113n(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy113n(CH,back),back,'이미 before 여도 받는다');
 assert.notEqual(back,cur);
 const b1=structuredClone(cur);b1[17].template+=' 오류';
 assert.throws(()=>beforeCopy113n(CH,b1),/11-3n 현재 문구/);
 assert.throws(()=>beforeCopy113n(VER,{...json(VER),chemistry:99}),/11-3n 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113n('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113n('content/ko/fortune.json',other),other);
});

test('11-3n N8: afterCopy113n — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113nRows){
  assert.equal(afterCopy113n(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113n(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113n(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113n(CH,'no.such.key','다른 글'),'다른 글');
});

test('11-3n N9: 사슬 — beforeCopy21 의 머리가 11-3n(0479) → … → 11-3d/e(0467) 순으로 이어진다 · chemistry 8→7→6→5',()=>{
 const back=beforeCopy21(CH,json(CH));
 /* 같은 칸을 두 층이 갔으면 가장 앞 층(0467)의 before 까지 내려간다. */
 const older=['0467-copy113de','0477-copy113l'].flatMap(f=>JSON.parse(read('tools/measure/fixtures/'+f+'.json')).rows.filter(r=>r.file===CH));
 for(const r of older)assert.equal(getAt113n(back,r.key),r.before,r.key);
 for(const r of copy113nRows.filter(r=>!older.some(o=>o.key===r.key)))assert.equal(getAt113n(back,r.key),r.before,r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.equal(v.chemistry,5);
 assert.equal(v.report,9,'리포트 사슬은 그대로');
});

test('11-3n N10: 키 겹침 — 앞 장부의 행 키와의 겹침 = 0467 의 5칸 = overlaps · 겹친 칸의 before 는 0467 의 after',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113nRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir).sort())if(/^04.*\.json$/.test(f)&&!f.startsWith('0479')){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113nOverlaps);
 assert.deepEqual(copy113nOverlaps,[32,60,136,138,141].map(i=>'0467-copy113de.json '+CH+'#['+i+'].template'));
 const first=JSON.parse(read('tools/measure/fixtures/0467-copy113de.json')).rows;
 for(const i of [32,60,136,138,141]){
  const k='['+i+'].template';
  assert.equal(copy113nRows.find(r=>r.key===k).before,first.find(r=>r.file===CH&&r.key===k).after,k);
 }
});
