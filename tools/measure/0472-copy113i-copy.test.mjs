import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {copy113iRows,copy113iVersions,copy113iPreserve,copy113iOverlaps,afterCopy113i,beforeCopy113i,getAt113i,parts113i,preservedLeaves113i} from './0472-copy113i-copy.mjs';
import {beforeCopy113h} from './0471-copy113h-copy.mjs';
import {beforeCopy113j} from './0473-copy113j-copy.mjs';
import {beforeCopy113k} from './0474-copy113k-copy.mjs';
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
const pointer=key=>'/'+parts113i(key).map(esc).join('/');
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const mineKeys=file=>new Set(copy113iRows.filter(r=>r.file===file).map(r=>parts113i(r.key).join('.')));
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');
const EXCLUDED=['dialog.recommend.good.intro[0]','dialogWhen[0].recommend.intro[0]'];
const SECTIONS={'dialog.recommend.good':14,'dialog.recommend.mid':15,'dialog.recommend.caution':15,'dialog.avoid.good':15,'dialog.avoid.mid':15,'dialog.avoid.caution':15,'dialogWhen[0]':11,'dialogWhen[1]':12,'dialogWhen[2]':12,'dialogWhen[3]':12,'dialogWhen[4]':12};

test('11-3i Q1: 148행 = dialog 89(recommend·avoid 의 good·mid·caution)·dialogWhen 59(조건 5개 × 11~12) · 현재 값 == after · before != after · 키 중복 0 · 제외 칸 미포함',()=>{
 assert.equal(copy113iRows.length,148);
 const seen=new Set();
 for(const r of copy113iRows){
  assert.equal(r.file,RP);
  assert.ok(!seen.has(r.key),'키 중복: '+r.key);seen.add(r.key);
  assert.equal(getAt113i(json(r.file),r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.equal(typeof r.before,'string',r.key);
  assert.ok(!EXCLUDED.includes(r.key),'제외 칸: '+r.key);
 }
 for(const [sec,n] of Object.entries(SECTIONS))assert.equal(copy113iRows.filter(r=>r.key.startsWith(sec+'.')).length,n,sec);
 assert.ok(copy113iRows.some(r=>r.key==='dialog.recommend.good.intro[1]')&&!copy113iRows.some(r=>r.key==='dialog.recommend.good.intro[0]'),'dialog.recommend.good.intro[0] 은 0468 소유');
 assert.ok(copy113iRows.some(r=>r.key==='dialogWhen[0].recommend.intro[1]')&&!copy113iRows.some(r=>r.key==='dialogWhen[0].recommend.intro[0]'),'dialogWhen[0].recommend.intro[0] 은 0468 소유');
 assert.equal(copy113iRows.filter(r=>/\.when\b/.test(r.key)).length,0,'when 조건 칸은 대상이 아니다');
 const first=new Set(['0468-copy113f','0469-copy113f2','0470-copy113g','0471-copy113h'].flatMap(f=>JSON.parse(read('tools/measure/fixtures/'+f+'.json')).rows.map(r=>r.key)));
 for(const r of copy113iRows)assert.ok(!first.has(r.key),'0468·0469·0470·0471 칸과 겹침: '+r.key);
});

test('11-3i Q2: 팩 버전 report 13→14 · 그 밖은 불변',()=>{
 assert.deepEqual(copy113iVersions.map(v=>[v.key,v.before,v.after]),[['report',13,14]]);
 const v=beforeCopy113j(VER,beforeCopy113k(VER,json(VER)));/* 11-3j(0473 · report 14→15)가 사슬 머리라 먼저 되돌려 이 층 직후 상태를 본다 */
 assert.equal(v.report,14);
 const back=beforeCopy113i(VER,v);
 assert.equal(back.report,13);
 for(const k of Object.keys(v))if(k!=='report')assert.equal(back[k],v[k],'범위 밖 버전: '+k);
 assert.equal(Object.keys(back).join(),Object.keys(v).join(),'키 순서 불변');
});

test('11-3i Q3: 구조 보존 — 대상 밖 값은 바이트 그대로(잎 지문) · 배열 길이 동일',()=>{
 const cur=beforeCopy113j(RP,beforeCopy113k(RP,json(RP))),back=beforeCopy113i(RP,cur);/* 0473 의 111칸을 먼저 되돌려 이 층 직후 상태에서 지문을 잰다 */
 const a=Object.fromEntries(flat(cur)),b=Object.fromEntries(flat(back));
 assert.deepEqual(Object.keys(a),Object.keys(b),'키 목록·차례');
 const mine=mineKeys(RP);
 for(const k of Object.keys(a))if(!mine.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+k);
 const fp=copy113iPreserve.find(p=>p.file===RP);
 const now=preservedLeaves113i(RP,cur),old=preservedLeaves113i(RP,back);
 assert.equal(now.length,fp.count,'대상 밖 잎 수');
 assert.equal(sha(now),fp.sha256,'보존 지문(현재)');
 assert.equal(sha(old),fp.sha256,'보존 지문(되돌린 값 — 전후가 같다)');
 for(const g of ['good','mid','caution'])assert.equal(cur.weekAction[g].length,back.weekAction[g].length,g);
 assert.equal(cur.summary.good.length,back.summary.good.length);
 assert.equal(cur.breakdown.lead.length,back.breakdown.lead.length);
 assert.equal(cur.breakdown.synth.length,back.breakdown.synth.length);
 for(const [g,o] of Object.entries(cur.dialog))for(const [k,p] of Object.entries(o))for(const [f,arr] of Object.entries(p))if(Array.isArray(arr))assert.equal(arr.length,back.dialog[g][k][f].length,'dialog.'+g+'.'+k+'.'+f);
 assert.equal(cur.dialogWhen.length,back.dialogWhen.length);
 for(const [i,w] of cur.dialogWhen.entries()){assert.deepEqual(w.when,back.dialogWhen[i].when,'when 불변 '+i);for(const [g,o] of Object.entries(w))if(g!=='when')for(const [f,arr] of Object.entries(o))assert.equal(arr.length,back.dialogWhen[i][g][f].length,'dialogWhen['+i+'].'+g+'.'+f);}
});

test('11-3i Q4: 148칸 모두 쉬운 설명체 — 문장 규칙(어미·45자·가운데점·화살표·비유 사전) 위반 0',()=>{
 for(const r of copy113iRows){
  const bad=inspect(r.after,'sentence',plain.lexicon);
  assert.deepEqual(bad,[],r.key+' '+JSON.stringify(bad));
  for(const s of r.after.split(/(?<=[.!?])\s+/).filter(Boolean))assert.ok([...s.replace(/\{[^{}]+\}/g,'가나')].length<=45,r.key+' '+s);
  assert.ok(!r.after.includes('·'),r.key);
 }
});

test('11-3i Q5: 자리표시자 — 전후 이름·개수·차례가 같다',()=>{
 for(const r of copy113iRows)assert.deepEqual(holders(r.after),holders(r.before),r.key);
});

test('11-3i Q6: strict — 148칸 모두 baseline.strict 와 필수 잠금(required.strict)에 정확 범위로 등재',()=>{
 for(const list of [plain.strict,required.strict]){
  for(const r of copy113iRows){
   const hit=list.filter(s=>s.file===r.file&&s.keyPrefix===pointer(r.key));
   assert.equal(hit.length,1,'strict 1건: '+r.file+' '+r.key);
   assert.equal(hit[0].exact,true,r.key);
  }
 }
 for(const r of copy113iRows){
  const p=pointer(r.key).split('/').slice(1).map(x=>x.replaceAll('~1','/').replaceAll('~0','~'));
  assert.equal(p.reduce((a,x)=>a?.[x],json(r.file)),r.after,'포인터 도달: '+r.key);
  assert.ok(plain.files[r.file][pointer(r.key)],'분류 등재: '+r.key);
 }
});

test('11-3i Q7: beforeCopy113i — 되돌림 · 이미 before 도 받는다 · 낯선 값·낯선 버전은 터진다 · 다른 파일은 복사본',()=>{
 const cur=beforeCopy113j(RP,beforeCopy113k(RP,json(RP))),back=beforeCopy113i(RP,cur);/* 0473 의 111칸을 먼저 되돌려 이 층 직후 상태에서 지문을 잰다 */
 for(const r of copy113iRows)assert.equal(getAt113i(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy113i(RP,back),back,'이미 before 여도 받는다');
 assert.notEqual(back,cur);
 const b1=structuredClone(cur);b1.dialog.recommend.good.intro[1]+=' 오류';
 assert.throws(()=>beforeCopy113i(RP,b1),/11-3i 현재 문구/);
 const b2=structuredClone(cur);b2.dialogWhen[4].avoid.action[1]+=' 오류';
 assert.throws(()=>beforeCopy113i(RP,b2),/11-3i 현재 문구/);
 assert.throws(()=>beforeCopy113i(VER,{...json(VER),report:99}),/11-3i 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy113i('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy113i('content/ko/fortune.json',other),other);
});

test('11-3i Q8: afterCopy113i — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy113iRows){
  assert.equal(afterCopy113i(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy113i(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy113i(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy113i(RP,'no.such.key','다른 글'),'다른 글');
});

test('11-3i Q9: 사슬 — beforeCopy21 의 머리가 11-3i(0472) → 11-3h(0471) → 11-3g(0470) → 11-3f 나머지(0469) → 11-3f 첫 조각(0468) → 11-3d/e → 11-3c → … 순으로 이어진다 · report 14→13→12→11→10→9',()=>{
 const back=beforeCopy21(RP,json(RP));
 for(const r of copy113iRows)assert.equal(getAt113i(back,r.key),r.before,r.key);
 for(const f of ['0468-copy113f','0469-copy113f2','0470-copy113g','0471-copy113h'])for(const r of JSON.parse(read('tools/measure/fixtures/'+f+'.json')).rows)assert.equal(getAt113i(back,r.key),r.before,r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.equal(v.report,9);
 assert.deepEqual([v.saju,v.numerology,v['relation-axes'],v.chemistry],[4,6,5,5],'11-3d/e 이하 사슬도 이어진다');
 assert.equal(v.fortune,9);
});

test('11-3i Q10: 키 겹침 — 앞 장부(0451·0455·0456·0462·0463·0464·0466·0467·0468·0469·0470·0471)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy113iRows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456|0462|0463|0464|0466|0467|0468|0469|0470|0471).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy113iOverlaps);
 assert.deepEqual(copy113iOverlaps,[]);
});
