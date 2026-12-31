import { beforePlainUiCopy } from './0537-plain-ui-copy.mjs';
import {beforeViFill} from './0488-vi-fill-copy.mjs';
import {beforeViContent} from './0489-vi-content-copy.mjs';
import {beforeViSajuZodiac} from './0500-vi-saju-zodiac.mjs';
import {beforeViTimeline} from './0501-vi-timeline.mjs';
import {beforeViFortuneFix} from './0503-vi-fortune-wording.mjs';
import {beforeViDailyPeople} from './0502-vi-daily-people.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {meetupNameRows,meetupNameVersions,meetupNamePreserve,beforeMeetupName} from './0481-meetupname-copy.mjs';
import {beforeLegalAge} from './0545-legal-age.mjs';
import {beforeLegalTranslation} from './0600-legal-translation.mjs';
import {beforeIntroCards} from './0482-intro-copy.mjs';
import {beforeCalendar} from './0483-calendar-copy.mjs';
import {beforeCalendarSaved} from './0485-calendar-saved-copy.mjs';
import {beforePairGroupChain} from './0493-pair-group-copy.mjs';
import {beforeDesign1213} from './0486-design1213-copy.mjs';
import {beforeCategory4} from './0484-category4-copy.mjs';

const read=p=>beforeLegalTranslation(p,readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const json=p=>beforeViContent(p,beforeViFill(p,JSON.parse(beforeViSajuZodiac(p,beforeViTimeline(p,beforeViDailyPeople(p,beforeViFortuneFix(p,beforePlainUiCopy(p,read(p),{ifCurrent:true}))))))));
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const at=(v,path)=>path.reduce((a,x)=>a?.[x],v);
const leaves=(x,p=[],out=[])=>{if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves(v,[...p,k],out);else out.push([p,x]);return out;};

test('0481 N1: 현재 값 == after · 자리표시자 불변 · 옛 낱말 0 · 겹침 0',()=>{
 assert.ok(meetupNameRows.length>0);
 for(const r of meetupNameRows){
  assert.equal(at(json(r.file),r.path),r.after,r.file+' '+r.path.join('.'));
  assert.deepEqual(holders(r.after),holders(r.before),r.path.join('.'));
  assert.ok(!r.after.includes('케미'),r.after);
  assert.ok(!r.after.includes('모임 모임'),r.after);
 }
});

test('0481 N2: 화면 글 파일 전체에 옛 낱말 0 (i18n · 콘텐츠 팩 · manifest)',()=>{
 const files=[...meetupNamePreserve.map(p=>p.file),'public/manifest.json'];
 for(const file of files)assert.ok(!read(file).includes('케미'),file);
});

test('0481 N3: 대상 밖 값은 그대로(잎 지문) · 팩 버전은 1씩',()=>{
 for(const fp of meetupNamePreserve){
  const mine=new Set(meetupNameRows.filter(r=>r.file===fp.file).map(r=>JSON.stringify(r.path)));
  const keep=leaves(beforeIntroCards(fp.file,beforeCalendar(fp.file,beforeCategory4(fp.file,beforeCalendarSaved(fp.file,beforeDesign1213(fp.file,beforePairGroupChain(fp.file,beforeLegalAge(fp.file,json(fp.file))))))))).filter(/* 0483(달력) · 0482(첫 소개)가 더한 것은 먼저 걷는다 */([p])=>!mine.has(JSON.stringify(p)));
  assert.equal(keep.length,fp.count,fp.file);
  assert.equal(createHash('sha256').update(JSON.stringify(keep)).digest('hex'),fp.sha256,fp.file);
 }
 for(const v of meetupNameVersions){
  assert.equal(v.after,v.before+1,v.key);
  assert.equal(beforeLegalAge(v.file,json(v.file))[v.key],v.after,v.key);
 }
});

test('0481 N4: 되돌림 · 두 번 되돌려도 같다 · 낯선 값은 터진다',()=>{
 const [r]=meetupNameRows;
 const back=beforeMeetupName(r.file,json(r.file));
 assert.equal(at(back,r.path),r.before);
 assert.deepEqual(beforeMeetupName(r.file,back),back);
 const bad=json(r.file);
 const p=[...r.path],k=p.pop();at(bad,p)[k]='다른 글';
 assert.throws(()=>beforeMeetupName(r.file,bad),/0481 현재 문구/);
});
