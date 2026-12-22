import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113f2Rows,copy113f2Versions,copy113f2Preserve,copy113f2Overlaps,afterCopy113f2,beforeCopy113f2,getAt113f2,parts113f2,preservedLeaves113f2} from './0469-copy113f2-copy.mjs';
import {beforeCopy113g} from './0470-copy113g-copy.mjs';
import {beforeCopy113h} from './0471-copy113h-copy.mjs';
import {beforeCopy113j} from './0473-copy113j-copy.mjs';
import {beforeCopy113k} from './0474-copy113k-copy.mjs';
import {beforeCopy113i} from './0472-copy113i-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
import {beforeBandCore} from './0544-band-core.mjs';
const json=p=>beforeBandCore(p,JSON.parse(read(p))); // 0544 report lines are reversed first.
const VER='content/ko/_versions.json',RP='content/ko/report.json';
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const esc=s=>s.replaceAll('~','~0').replaceAll('/','~1');
const pointer=key=>'/'+parts113f2(key).map(esc).join('/');
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const mineKeys=file=>new Set(copy113f2Rows.filter(r=>r.file===file).map(r=>parts113f2(r.key).join('.')));
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');
const EXCLUDED=['reasons.element.neutral'];
const SECTIONS={summary:9,strengths:10,frictions:11,advice:11,hero:49,breakdown:30,reasons:1};

test('11-3f Q1: 121행 = summary 9·strengths 10·frictions 11·advice 11·hero 49·breakdown 30·samhap 1 · 현재 값 == after · before != after · 키 중복 0 · 제외 칸 미포함',()=>{
 assert.equal(copy113f2Rows.length,121);
 const seen=new Set();
 for(const r of copy113f2Rows){
  assert.equal(r.file,RP);
  assert.ok(!seen.has(r.key),'키 중복: '+r.key);seen.add(r.key);
  assert.equal(getAt113f2(json(r.file),r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
  assert.ok(!EXCLUDED.some(x=>r.key.startsWith(x)),'제외 칸: '+r.key);
  assert.ok(!r.key.startsWith('lens.work'),'lens.work 제외: '+r.key);
  assert.ok(!r.key.includes('.when'),'dialogWhen.when 제외: '+r.key);
 }
 for(const [sec,n] of Object.entries(SECTIONS))assert.equal(copy113f2Rows.filter(r=>r.key.startsWith(sec+'.')).length,n,sec);
 assert.ok(copy113f2Rows.some(r=>r.key==='breakdown.lead[0]')&&copy113f2Rows.some(r=>r.key==='reasons.zodiac.samhap[0]'));
 const first=new Set(JSON.parse(read('tools/measure/fixtures/0468-copy113f.json')).rows.map(r=>r.key));
 for(const r of copy113f2Rows)assert.ok(!first.has(r.key),'0468 칸과 겹침: '+r.key);
});

test('11-3f Q2: 팩 버전 report 10→11 · 그 밖은 불변',()=>{
 assert.deepEqual(copy113f2Versions.map(v=>[v.key,v.before,v.after]),[['report',10,11]]);
 const v=beforeCopy113g(VER,beforeCopy113h(VER,beforeCopy113i(VER,beforeCopy113j(VER,beforeCopy113k(VER,json(VER))))));/* 11-3j(0473 · report 14→15)와 11-3i(0472 · report 13→14)와 11-3h(0471 · report 12→13)와 11-3g(0470 · report 11→12)가 사슬 머리라 먼저 되돌려 이 층 직후 상태를 본다 */
 assert.equal(v.report,11);
 const back=beforeCopy113f2(VER,v);
 assert.equal(back.report,10);
 for(const k of Object.keys(v))if(k!=='report')assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
});

test('11-3f Q3: 구조 보존 — 대상 밖 값은 바이트 그대로(잎 지문) · 배열 길이 동일',()=>{
 const cur=beforeCopy113g(RP,beforeCopy113h(RP,beforeCopy113i(RP,beforeCopy113j(RP,beforeCopy113k(RP,json(RP)))))),back=beforeCopy113f2(RP,cur);/* 0473 의 111칸과 0472 의 148칸과 0471 의 218칸과 0470 의 136칸을 먼저 되돌려 이 층 직후 상태에서 지문을 잰다 */
 const a=Object.fromEntries(flat(cur)),b=Object.fromEntries(flat(back));
 assert.deepEqual(Object.keys(a),Object.keys(b),'키 목록·차례');
 const mine=mineKeys(RP);
 for(const k of Object.keys(a))if(!mine.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+k);
 const fp=copy113f2Preserve.find(p=>p.file===RP);
 const now=preservedLeaves113f2(RP,cur),old=preservedLeaves113f2(RP,back);
 assert.equal(now.length,fp.count,'대상 밖 잎 수');
 assert.equal(sha(now),fp.sha256,'보존 지문(현재)');
 assert.equal(sha(old),fp.sha256,'보존 지문(되돌린 값 — 전후가 같다)');
 for(const g of ['good','mid','caution'])assert.equal(cur.weekAction[g].length,back.weekAction[g].length,g);
 assert.equal(cur.summary.good.length,back.summary.good.length);
 assert.equal(cur.breakdown.lead.length,back.breakdown.lead.length);
 assert.equal(cur.breakdown.synth.length,back.breakdown.synth.length);
 assert.equal(cur.reasons.zodiac.samhap.length,back.reasons.zodiac.samhap.length);
});

test('11-3f Q4: 121칸 모두 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113f2Rows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s.replace(/\{[^{}]+\}/g,'가나')].length<=45,r.key+' '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3f Q5: 자리표시자 — 전후 이름·개수·차례가 같다',()=>{
 for(const r of copy113f2Rows)assert.deepEqual(holders(r.after),holders(r.before),r.key);
});

test('11-3f Q6: strict — 121칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113f2Rows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113f2Rows){
  const p=pointer(r.key).split('/').slice(1).map(x=>x.replaceAll('~1','/').replaceAll('~0','~'));
  assert.equal(p.reduce((a,x)=>a?.[x],json(r.file)),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3f Q7: beforeCopy113f2 — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 const cur=json(RP),back=beforeCopy113f2(RP,cur);
 for(const r of copy113f2Rows)assert.equal(getAt113f2(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy113f2(RP,back),back,'이미 before 여도 받는다');
 assert.notEqual(back,cur);
 const b1=structuredClone(cur);b1.summary.good[2]+=' 오류';
 assert.throws(()=>beforeCopy113f2(RP,b1),/11-3f 현재 문구/);
 const b2=structuredClone(cur);b2.breakdown.synth[7]+=' 오류';
 assert.throws(()=>beforeCopy113f2(RP,b2),/11-3f 현재 문구/);
 assert.throws(()=>beforeCopy113f2(VER,{...json(VER),report:99}),/11-3f 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113f2('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113f2('content/ko/fortune.json',other),other);
});

test('11-3f Q8: afterCopy113f2 — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113f2Rows){
  assert.equal(afterCopy113f2(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113f2(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113f2(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113f2(RP,'no.such.key','다른 글'),'다른 글');
});

test('11-3f Q9: 사슬 — beforeCopy21 의 머리가 11-3f 나머지(0469) → 11-3f 첫 조각(0468) → 11-3d/e → 11-3c → … 순으로 이어진다 · report 11→10→9',()=>{
 const back=beforeCopy21(RP,json(RP));
 for(const r of copy113f2Rows)assert.equal(getAt113f2(back,r.key),r.before,r.key);
 for(const r of JSON.parse(read('tools/measure/fixtures/0468-copy113f.json')).rows)assert.equal(getAt113f2(back,r.key),r.before,r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.equal(v.report,9);
 assert.deepEqual([v.saju,v.numerology,v['relation-axes'],v.chemistry],[4,6,5,5],'11-3d/e 이하 사슬도 이어진다');
 assert.equal(v.fortune,9);
});

test('11-3f Q10: 키 겹침 — 앞 장부(0451·0455·0456·0462·0463·0464·0466·0467·0468)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113f2Rows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456|0462|0463|0464|0466|0467|0468).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113f2Overlaps);
 assert.deepEqual(copy113f2Overlaps,[]);
});
