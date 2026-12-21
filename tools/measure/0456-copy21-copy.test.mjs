import { beforePlainUiCopy } from './0537-plain-ui-copy.mjs';
import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import {beforeIntroCards} from './0482-intro-copy.mjs';
import {beforeCalendar} from './0483-calendar-copy.mjs';
import {beforeCalendarSaved} from './0485-calendar-saved-copy.mjs';
import {beforePairGroupChain} from './0493-pair-group-copy.mjs';
import {beforeDesign1213} from './0486-design1213-copy.mjs';
import {beforeCategory4} from './0484-category4-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {copy21Rows,beforeCopy21,afterCopy21} from './0456-copy21-copy.mjs';
import {copy112Rows} from './0463-copy112-copy.mjs';
import {copy113bRows} from './0464-copy113b-copy.mjs';
import {copy113deRows} from './0467-copy113de-copy.mjs';
import {beforeCopy113o} from './0480-copy113o-copy.mjs';
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const json=p=>beforeMeetupName(p,beforeIntroCards(p,beforeCalendar(p,beforeCategory4(p,beforeCalendarSaved(p,beforeDesign1213(p,beforePairGroupChain(p,beforePlainUiCopy(p,rawJson(p),{ifCurrent:true})))))))); // 0483(달력 버튼) → 0482(첫 소개) 순으로 되돌린다.
const get=(o,key)=>key.split('.').reduce((a,k)=>a?.[k],o);
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);

test('21번: 13키 현재 값이 fixture after 와 같고, 역변환은 before 로 돌린다',()=>{
 assert.equal(copy21Rows.length,13);
 const ko=json('i18n/ko.json'),vi=json('i18n/vi.json');
 for(const r of copy21Rows){
  assert.equal(get(ko,r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
  assert.ok(typeof get(vi,r.key)==='string','vi 키는 그대로 있다: '+r.key);
  assert.deepEqual(holders(r.after),holders(r.before),'자리표시자 보존: '+r.key);
  assert.equal(afterCopy21(r.key,r.before),r.after);
  assert.equal(afterCopy21(r.key,r.after),r.after,'이미 after 면 그대로');
  assert.throws(()=>afterCopy21(r.key,'다른 글'),/before 도 after 도 아니다/,'등록 키의 낯선 값은 터진다: '+r.key);
 }
 assert.equal(afterCopy21('no.such.key','다른 글'),'다른 글','등록 밖 키는 그대로');
 const back=beforeCopy21('i18n/ko.json',ko);
 for(const r of copy21Rows)assert.equal(get(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy21('i18n/vi.json',vi),beforeCopy113o('i18n/vi.json',vi),'vi 는 바꾸지 않았다(11-3o 가 더한 새 묶음만 걷힌다)');
});

test('21번: 변조·다른 문구는 거부하고, 정해 둔 키 밖은 그대로 둔다',()=>{
 const ko=json('i18n/ko.json'),bad=structuredClone(ko);
 const r=copy21Rows[0],p=r.key.split('.'),k=p.pop();p.reduce((o,x)=>o[x],bad)[k]+=' 오류';
 assert.throws(()=>beforeCopy21('i18n/ko.json',bad),/21번 현재 문구/);
 const back=beforeCopy21('i18n/ko.json',ko),keys=new Set([...copy21Rows.map(r=>r.key),...copy112Rows.filter(r=>r.file==='i18n/ko.json').map(r=>r.key),...copy113bRows.filter(r=>r.file==='i18n/ko.json').map(r=>r.key),...copy113deRows.filter(r=>r.file==='i18n/ko.json').map(r=>r.key)]); // 사슬 머리의 11-2(0463) i18n 3키·11-3b(0464) i18n 11키·11-3d/e(0467) i18n 1키도 되돌려진다
 const flat=(o,path='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,path+k+'.'):[[path+k,v]]);
 for(const [key,v] of flat(beforeCopy113o('i18n/ko.json',ko)))if(!keys.has(key))assert.equal(get(back,key),v,'범위 밖 보존: '+key);
});
