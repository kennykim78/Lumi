import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {beforeViFill,viFillRows} from './0488-vi-fill-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {beforePairGroupChain} from './0493-pair-group-copy.mjs';
const read=p=>beforeViNight(p, readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const json=p=>JSON.parse(read(p));
const hash=s=>createHash('sha256').update(s).digest('hex');
const at=(o,key)=>key.split('.').reduce((v,k)=>v?.[k],o);
const set=(o,key,value)=>{const p=key.split('.'),k=p.pop();p.reduce((v,k)=>v[k],o)[k]=value;};
const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
const matches=(s,re)=>[...s.matchAll(re)].map(m=>m[0]).sort();
const vi=json('i18n/vi.json'),ko=json('i18n/ko.json'),lock=json('tools/measure/fixtures/0488-vi-fill-lock.json');

test('0488 V1: 715개 표식과 한국어 1개만 변경, 나머지 값과 한국어 원본 해시 보존',()=>{
 assert.equal(viFillRows.length,716);
 assert.equal(new Set(viFillRows.map(r=>r.key)).size,716);
 assert.equal(viFillRows.filter(r=>r.before.startsWith('[VI-TODO] ')).length,715);
 assert.deepEqual(viFillRows.filter(r=>!r.before.startsWith('[VI-TODO] ')).map(r=>r.key),['settings.langKo']);
 const before=beforeViFill('i18n/vi.json',vi),keys=new Set(viFillRows.map(r=>r.key));
 assert.deepEqual(flat(vi).filter(([k])=>!keys.has(k)),flat(before).filter(([k])=>!keys.has(k)));
 assert.equal(hash(JSON.stringify(beforePairGroupChain('i18n/vi.json',before),null,2)+'\n'),lock.beforeSha256);
 /* 0491(오늘 결과 화면 1칸 today.goodTime)을 먼저 걷고 JSON 정본 꼴로 해시한다(옛 해시는 그 한 칸이 없던 판). */
 const canon=p=>JSON.stringify(beforePairGroupChain(p,json(p)),null,2)+'\n';
 assert.equal(hash(canon('i18n/vi.json')),lock.afterSha256);
 assert.equal(hash(canon('i18n/ko.json')),lock.koSha256);
 assert.deepEqual(beforeCopy21('i18n/vi.json',vi),beforeCopy21('i18n/vi.json',before),'기존 되돌림 사슬과 결과 동일');
});

test('0488 V2: 실제 716개 번역 일치, 전체 사전에 표식과 한국어 0, LF, 원문의 자리표시자·태그·줄바꿈 보존',()=>{
 assert.ok(!read('i18n/vi.json').includes('\r'));
 for(const [key,value] of flat(vi))assert.doesNotMatch(value,/\[VI-TODO\]|[\u1100-\u11ff\u3130-\u318f가-힣]/,key);
 for(const r of viFillRows){
  assert.equal(at(vi,r.key),r.after,r.key);
  assert.equal(at(ko,r.key),r.ko,'한국어 기준: '+r.key);
  assert.notEqual(r.after,r.before,r.key);
  assert.doesNotMatch(r.after,/·|thỏ|100%|chắc chắn|định mệnh|lời nguyền/iu,r.key);
  for(const [label,re] of [['자리표시자',/\{[^{}]+\}/g],['HTML',/<[^>]+>/g],['줄바꿈',/\n/g]])
   assert.deepEqual(matches(r.after,re),matches(r.ko,re),label+': '+r.key);
 }
});

test('0488 V3: 모든 번역칸의 변조와 누락 거부, 입력 불변, 재되돌림 동일',()=>{
 const original=JSON.stringify(vi),back=beforeViFill('i18n/vi.json',vi);
 assert.equal(JSON.stringify(vi),original);
 assert.deepEqual(beforeViFill('i18n/vi.json',back),back);
 for(const r of viFillRows){
  const bad=structuredClone(vi);set(bad,r.key,r.after+' 오류');
  assert.throws(()=>beforeViFill('i18n/vi.json',bad),/0488 현재 문구/,r.key);
  set(bad,r.key,undefined);
  assert.throws(()=>beforeViFill('i18n/vi.json',bad),/0488 현재 문구/,r.key+' 누락');
 }
 assert.equal(beforeViFill('i18n/ko.json',ko),ko);
});
