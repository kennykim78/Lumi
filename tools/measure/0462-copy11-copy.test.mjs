import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {beforeCopy112} from './0463-copy112-copy.mjs';
import {beforeCopy113b} from './0464-copy113b-copy.mjs';
import {beforeCopy113m} from './0478-copy113m-copy.mjs';
import {copy11Rows,copy11Version,copy11Overlaps,afterCopy11,beforeCopy11,getAt} from './0462-copy11-copy.mjs';
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const json=p=>beforeMeetupName(p,rawJson(p));
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const SC='content/ko/scenario.json';
const plain=json('tools/copy-plain.baseline.json');
const LEX=plain.lexicon.map(e=>new RegExp(e.pattern,'u'));

test('11번 N1: 65칸 · 현재 값 == after · 버전 17 · 안 바뀐 칸 0',()=>{
 assert.equal(copy11Rows.length,65);
 const sc=beforeCopy113m(SC,json(SC));/* 11-3m(0478 · friend.ment line 5칸·copy 7)을 먼저 되돌린 값 */
 const seen=new Set();
 for(const r of copy11Rows){
  assert.equal(r.file,SC);
  assert.ok(!seen.has(r.key),'키 중복: '+r.key);seen.add(r.key);
  assert.equal(getAt(sc,r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
 }
 assert.equal(beforeCopy112(copy11Version.file,beforeCopy113b(copy11Version.file,beforeCopy113m(copy11Version.file,json(copy11Version.file))))[copy11Version.key],17,'11-2(18)를 되돌린 값이 11번의 17');
 assert.deepEqual([copy11Version.before,copy11Version.after],[16,17]);
});

test('11번 N2: 배열 길이·차례 불변(시드 불변) — 등록 밖 칸은 바이트 그대로',()=>{
 const sc=beforeCopy113m(SC,json(SC)),back=beforeCopy11(SC,sc);
 for(const r of copy11Rows){const pool=r.key.replace(/\[\d+\](\.line)?$/,'');assert.equal(getAt(sc,pool).length,getAt(back,pool).length,pool);}
 const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
 const keys=new Set(copy11Rows.map(r=>r.key.replace(/\[(\d+)\]/g,'.$1')));
 const a=Object.fromEntries(flat(sc)),b=Object.fromEntries(flat(back));
 assert.deepEqual(Object.keys(a),Object.keys(b));
 for(const k of Object.keys(a))if(!keys.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+k);
});

test('11번 N3: friend.ment — 첫 문장·따옴표·copy·표시는 before 와 바이트 동일, 둘째 문장만 바뀜',()=>{
 const sc=beforeCopy113m(SC,json(SC)),back=beforeCopy11(SC,sc);
 for(let i=0;i<8;i+=1){
  const now=sc.friend.ment[i],old=back.friend.ment[i];
  const cut=s=>s.slice(0,s.lastIndexOf('. ')+2);
  assert.equal(cut(now.line),cut(old.line),'첫 문장 바이트 동일: '+i);
  assert.equal(now.copy,old.copy);
  assert.ok(now.line.includes('"'+now.copy+'"'),'따옴표 안 글자 == copy: '+i);
  assert.deepEqual(Object.keys(now),Object.keys(old));
 }
 for(const k of Object.keys(sc.friend))if(k!=='ment')assert.deepEqual(sc.friend[k],back.friend[k],'friend.'+k);
});

test('11번 N4: 자리표시 — temp 는 {A} 0 · 그 밖은 before 와 같다',()=>{
 for(const r of copy11Rows){
  if(r.key.startsWith('curious.temp.'))assert.deepEqual(holders(r.after),[],r.key);
  else assert.deepEqual(holders(r.after),holders(r.before),r.key);
 }
});

test('11번 N5: 자기 칸 — 어휘 적중 0 · 한 문장 45자 이하 · 「니다」 끝 0 · 「·」 0 · 해요체',()=>{
 assert.ok(LEX.length>=10,'기준선 어휘를 읽었다');
 for(const r of copy11Rows){
  const text=r.key.startsWith('friend.')?r.after.slice(r.after.lastIndexOf('. ')+2):r.after;
  for(const re of LEX)assert.ok(!re.test(text),r.key+' 어휘 '+re.source.slice(0,20));
  assert.ok(!text.includes('·'),r.key);
  for(const s of text.split(/(?<=[.!?])\s+/).filter(Boolean)){
   assert.ok([...s].length<=45,r.key+' '+[...s].length+'자: '+s);
   assert.ok(!/니다\.?$/.test(s),r.key+' 「니다」: '+s);
  }
 }
});

test('11번 N6: afterCopy11 — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy11Rows){
  assert.equal(afterCopy11(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy11(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy11(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy11(SC,'no.such.key','다른 글'),'다른 글');
 assert.equal(afterCopy11('other.json',copy11Rows[0].key,'다른 글'),'다른 글');
});

test('11번 N7: beforeCopy11 — scenario 는 before 로 · 버전은 17→16 · 낯선 값·18 은 터진다 · 다른 파일은 복사본',()=>{
 const sc=beforeCopy113m(SC,json(SC)),back=beforeCopy11(SC,sc);
 for(const r of copy11Rows)assert.equal(getAt(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy11(SC,back),back,'이미 before 여도 받는다');
 const bad=structuredClone(sc);bad.curious.temp.good[0]+=' 오류';
 assert.throws(()=>beforeCopy11(SC,bad),/11번 현재 문구/);
 const v=beforeCopy112(copy11Version.file,beforeCopy113b(copy11Version.file,beforeCopy113m(copy11Version.file,json(copy11Version.file)))),vb=beforeCopy11(copy11Version.file,v); // 11-2 를 먼저 되돌린 17
 assert.equal(vb[copy11Version.key],16);
 assert.deepEqual({...vb,[copy11Version.key]:17},v,'버전 한 칸만 다르다');
 assert.throws(()=>beforeCopy11(copy11Version.file,{...v,[copy11Version.key]:18}),/11번 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy11('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy11('content/ko/fortune.json',other),other);
});

test('11번 N8: 키 겹침 — 앞 장부(W3~W14 · RC41 · 0456)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy11Rows.map(r=>copy11Rows[0].file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy11Overlaps);
 assert.deepEqual(copy11Overlaps,[]);
});
