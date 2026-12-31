import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {beforeViContent,beforeViContentIfCurrent,viContentRows as rows,viContentLock as lock} from './0489-vi-content-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {buildViContent} from './0489-vi-content-work.mjs';
import {beforePairGroupChain} from './0493-pair-group-copy.mjs';
import {beforeViFortune} from './0498-vi-fortune.mjs';
import {beforeViPacks} from './0499-vi-actions-lucky.mjs';
import {beforeViSajuZodiac} from './0500-vi-saju-zodiac.mjs';
import {beforeViTimeline} from './0501-vi-timeline.mjs';
import {beforeViFortuneFix} from './0503-vi-fortune-wording.mjs';
import {beforeViDailyPeople} from './0502-vi-daily-people.mjs';
import {beforeDayRotationSource} from './0543-day-rotation.mjs';
import {beforeLegalTranslation} from './0600-legal-translation.mjs';
/* 0498~0501 이 채운 vi 팩과 그 버전 칸은 먼저 걷는다. */
const read=p=>beforeViFortune(p,beforeViPacks(p,beforeViSajuZodiac(p,beforeViTimeline(p,beforeViDailyPeople(p,beforeViFortuneFix(p,beforeLegalTranslation(p,readFileSync(new URL('../../'+p,import.meta.url),'utf8'))))))));
const json=p=>JSON.parse(read(p));
const hash=s=>createHash('sha256').update(s).digest('hex');
const at=(o,p)=>p.reduce((v,k)=>v?.[k],o);
const set=(o,p,v)=>{const a=[...p],k=a.pop();at(o,a)[k]=v;};
const leaves=(o,p=[],out=[])=>{if(o&&typeof o==='object')for(const [k,v] of Object.entries(o))leaves(v,[...p,k],out);else out.push([p,o]);return out;};
const shape=o=>Array.isArray(o)?o.map(shape):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,shape(v)])):typeof o;
const matches=(s,re)=>[...s.matchAll(re)].map(m=>m[0]).sort();

test('0489 C1: 17팩 1225칸, 법률과 범위 밖 바이트 및 한국어/i18n 원본 보존',()=>{
 assert.ok(rows.length>=1225);
 assert.equal(new Set(rows.map(r=>r.file)).size,17);
 assert.equal(new Set(rows.map(r=>r.file+JSON.stringify(r.path))).size,1225);
 for(const [f,fp] of Object.entries(lock.files)){
  const path='content/vi/'+f,current=json(path),before=beforeViContent(path,current);
  assert.equal(hash(read(path)),fp.afterSha256,path);
  assert.equal(hash(JSON.stringify(before)),fp.beforeJsonSha256,'되돌림 전체: '+path);
  if(!Object.hasOwn(lock.counts,f)&&!['_versions.json','_todo-manifest.json'].includes(f))assert.equal(hash(read(path)),fp.beforeSha256,path);
  if(Object.hasOwn(lock.counts,f)){
   assert.deepEqual(shape(current),shape(before),'키/배열 길이: '+f);
   const keys=new Set(rows.filter(r=>r.file===f).map(r=>JSON.stringify(r.path)));
   const keep=o=>leaves(o).filter(([p])=>!keys.has(JSON.stringify(p)));
   assert.deepEqual(keep(current),keep(before),'번역 밖 값: '+f);
  }
 }
 /* 0491(오늘 결과 화면 1칸 today.goodTime)을 먼저 걷고 JSON 정본 꼴로 해시한다 — i18n 두 파일만. */
 const src=p=>/^i18n\/(ko|vi)\.json$/.test(p)?JSON.stringify(beforePairGroupChain(p,json(p)),null,2)+'\n':beforeDayRotationSource(p,read(p));
 for(const [p,h] of Object.entries(lock.sources))assert.equal(hash(src(p)),h,p);
});

test('0489 C2: 모든 번역은 한국어 같은 자리 기준, 자리표시자 반복/줄바꿈/태그 유지, LF',()=>{
 for(const [f,count] of Object.entries(lock.counts)){
  const mine=rows.filter(r=>r.file===f),vi=json('content/vi/'+f),ko=json('content/ko/'+f);
  assert.equal(mine.length,count,f);
  assert.ok(!read('content/vi/'+f).includes('\r'),f);
  for(const r of mine){
   const key=f+' '+r.path.join('.');
   assert.ok(r.before.includes('[VI-TODO]'),key);
   assert.equal(at(vi,r.path),r.after,key);assert.equal(at(ko,r.path),r.ko,key);
   assert.doesNotMatch(r.after,/\[VI-TODO\]|[\u1100-\u11ff\u3130-\u318f가-힣]|·|100\s*%|chắc chắn|định mệnh|lời nguyền/iu,key);
   for(const re of [/\{[^{}]+\}/g,/\n/g,/<[^>]+>/g])assert.deepEqual(matches(r.after,re),matches(r.ko,re),key);
  }
 }
 // 금전/건강/외모/성별/종교 농담은 금지. 원문 비용 2칸은 준비 역할로 풀었다.
 for(const r of json('content/vi/chemistry.json').filter(r=>r.tone==='spicy')){
  assert.doesNotMatch(r.template,/tiền|thanh toán|chi phí|sức khỏe|ngoại hình|giới tính|tôn giáo/iu,r.id);
 }
 const vi=json('i18n/vi.json');
 assert.ok(JSON.stringify(vi).toLowerCase().includes('mèo'),'베트남 띠 용어');
 assert.ok(rows.every(r=>!r.after.includes('thỏ')),'번역에 토끼 없음');
});

test('0489 C3: 법률 6개 등록 경로만 유지, 실제 미번역과 일치, 17팩 캐시 버전 +1',()=>{
 const collect=(o,p='',out=[])=>{
  if(typeof o==='string'){if(o.includes('[VI-TODO]'))out.push(p);}
  else if(Array.isArray(o)){if(JSON.stringify(o).includes('[VI-TODO]'))out.push(p);}
  else if(o)for(const [k,v] of Object.entries(o))collect(v,p?p+'.'+k:k,out);
  return out;
 };
 const actual={};
 for(const f of Object.keys(lock.files).filter(f=>!f.startsWith('_'))){const p=collect(json('content/vi/'+f));if(p.length)actual[f]=p.sort();}
 assert.deepEqual(actual,lock.manifest.after.cells);
 assert.deepEqual(Object.keys(actual),['legal.json']);assert.equal(actual['legal.json'].length,6);
 assert.deepEqual(json('content/vi/_todo-manifest.json'),lock.manifest.after);
 assert.equal(lock.versions.length,17);
 const versions=json('content/vi/_versions.json');
 for(const r of lock.versions){assert.equal(r.after,r.before+1);assert.equal(versions[r.key],r.after);}
});

test('0489 C4: 1225칸 모두 변조와 누락 거부, 입력 불변, 재되돌림과 기존 사슬 일치',()=>{
 for(const f of Object.keys(lock.counts)){
  const path='content/vi/'+f,vi=json(path),snapshot=JSON.stringify(vi),back=beforeViContent(path,vi);
  assert.equal(JSON.stringify(vi),snapshot);
  assert.deepEqual(beforeViContent(path,back),back);
  assert.deepEqual(beforeCopy21(path,vi),beforeCopy21(path,back),path);
  for(const r of rows.filter(r=>r.file===f)){
   const bad=structuredClone(vi);set(bad,r.path,r.after+' altered');
   assert.throws(()=>beforeViContent(path,bad),/0489 현재 문구/);
   assert.throws(()=>beforeViContentIfCurrent(path,bad),/0489 현재 문구/);
   set(bad,r.path,undefined);assert.throws(()=>beforeViContent(path,bad),/0489 현재 문구/);
  }
 }
 const unrelated={x:'same'};assert.equal(beforeViContent('content/ko/legal.json',unrelated),unrelated);
});

test('0489 C5: 번역 원본에서 재생성한 19파일이 현재 바이트와 일치',()=>{
 const built=buildViContent();assert.equal(built.length,19);
 for(const {path,body} of built)assert.equal(read(path),beforeViFortune(path,beforeViPacks(path,beforeViSajuZodiac(path,beforeViTimeline(path,beforeViDailyPeople(path,beforeViFortuneFix(path,body)))))),path);
});
