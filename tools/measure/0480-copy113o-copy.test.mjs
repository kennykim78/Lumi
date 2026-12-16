import {beforeViFill} from './0488-vi-fill-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {copy113oRows,copy113oVersions,copy113oAdded,copy113oPreserve,copy113oOverlaps,beforeCopy113o} from './0480-copy113o-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {inspect} from '../copy-plain.mjs';
import {v2PersonOf} from '../../web/lunarCalendar.js';
import {receivedText,reportTexts,reportJudgeOf} from '../../web/screens/v2-report-sections.js';
import {initI18n} from '../../web/i18nClient.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const json=p=>beforeViFill(p,JSON.parse(read(p)));
const RP='content/ko/_v2/report.json',KO='i18n/ko.json',VI='i18n/vi.json';
const PACK=json(RP),KODICT=json(KO);
const plain=json('tools/copy-plain.baseline.json');
const required=json('tools/measure/fixtures/0451-copy-plain-required.json');
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const sha=l=>createHash('sha256').update(JSON.stringify(l)).digest('hex');

/* 브라우저 밖 t() 는 키를 그대로 주므로 파일을 읽는 fetch 를 끼워 ko 사전을 싣는다(web/v2ReportCalendar.test.js 와 같은 꼴). */
const realFetch=globalThis.fetch;
globalThis.fetch=async url=>{
 const u=new URL(String(url));
 if(u.protocol!=='file:')throw new Error('0480: 바깥 요청 '+u);
 const body=readFileSync(fileURLToPath(u),'utf8');
 return {ok:true,status:200,json:async()=>JSON.parse(body)};
};
await initI18n('ko');
globalThis.fetch=realFetch;

test('11-3o O1: 1칸 · 현재 값 == after · 자리표시자 불변 · 팩 버전 변화 0 · 겹침 0',()=>{
 assert.equal(copy113oRows.length,1);
 const [r]=copy113oRows;
 assert.deepEqual([r.file,r.key],[RP,'report.r_input.1']);
 assert.equal(PACK[r.key],r.after);
 assert.equal(r.after,'입력 내용을 확인했어요. {받은 항목} 모른다고 하신 정보는 임의로 채우지 않았어요.');
 assert.deepEqual(holders(r.after),holders(r.before));
 assert.deepEqual(copy113oVersions,[]);
 assert.deepEqual(copy113oOverlaps,[]);
});

test('11-3o O2: i18n 새 묶음 — ko 두 문장 · vi 는 [VI-TODO] + ko 값',()=>{
 assert.deepEqual(copy113oAdded.map(a=>[a.file,a.parent,a.key]),[[KO,'v2steps','reportReceived'],[VI,'v2steps','reportReceived']]);
 const ko=KODICT.v2steps.reportReceived,vi=json(VI).v2steps.reportReceived;
 assert.deepEqual(ko,{birth:'생일은 {date} 날짜로 입력했어요.',hour:'태어난 시각은 {hour} 시간대로 입력했어요.'});
 assert.deepEqual(vi,{birth:'[VI-TODO] '+ko.birth,hour:'[VI-TODO] '+ko.hour});
});

test('11-3o O3: 리포트 팩의 대상 밖 값은 그대로(잎 지문)',()=>{
 const [fp]=copy113oPreserve;
 for(const v of [PACK,beforeCopy113o(RP,PACK)]){
  const keep=Object.entries(v).filter(([k])=>k!=='report.r_input.1').map(([k,x])=>['/'+k,x]);
  assert.equal(keep.length,fp.count);
  assert.equal(sha(keep),fp.sha256);
 }
});

test('11-3o O4: 문장 규칙 위반 0 · strict 3건(baseline·required) 정확 범위 · 분류 sentence',()=>{
 const cells=[[RP,'/report.r_input.1',PACK['report.r_input.1']],...['birth','hour'].map(n=>[KO,'/v2steps/reportReceived/'+n,KODICT.v2steps.reportReceived[n]])];
 for(const [file,key,text] of cells){
  assert.deepEqual(inspect(text,'sentence',plain.lexicon),[],key);
  assert.equal(plain.files[file][key],'sentence',key);
  for(const list of [plain.strict,required.strict]){
   const hit=list.filter(s=>s.file===file&&s.keyPrefix===key);
   assert.equal(hit.length,1,'strict 1건: '+file+key);
   assert.equal(hit[0].exact,true);
  }
 }
});

test('11-3o O5: beforeCopy113o — 되돌림 · 두 번 되돌려도 같다 · 낯선 값은 터진다 · 사슬 머리',()=>{
 const [r]=copy113oRows;
 const back=beforeCopy113o(RP,PACK);
 assert.equal(back[r.key],r.before);
 assert.deepEqual(beforeCopy113o(RP,back),back);
 assert.throws(()=>beforeCopy113o(RP,{...PACK,[r.key]:'다른 글'}),/11-3o 현재 문구/);
 for(const f of [KO,VI]){
  const old=beforeCopy113o(f,json(f));
  assert.equal(old.v2steps.reportReceived,undefined);
  assert.deepEqual(beforeCopy113o(f,old),old);
  const bad=json(f);bad.v2steps.reportReceived.birth+=' 오류';
  assert.throws(()=>beforeCopy113o(f,bad),/11-3o 새 묶음/);
 }
 assert.equal(beforeCopy21(RP,PACK)[r.key],r.before);
 assert.equal(beforeCopy21(KO,json(KO)).v2steps.reportReceived,undefined);
});

/* ── 조립 결과 ── */
const WHEN='2026-10-15';
const solar=(birth,hour)=>v2PersonOf({birth,hour,cal:null});
const lunar=(birth,lunarDate,leap,hour)=>v2PersonOf({birth,hour,cal:{v:1,cal:'lunar',lunar:lunarDate,leap,solar:birth}});
const traceOf=me=>reportJudgeOf(me)({birth:me.birth,hour:me.hour,when:WHEN},{});
/* 윤달 「몰라요」 ∧ 두 후보 — 음력 2023년 2월 1일(평달 2023-02-20 · 윤달 2023-03-22). */
const unknownLeap=()=>lunar('2023-02-20','2023-02-01',null,undefined);
const UNKNOWN_LEAP_WANT='생일은 음력 2023.02.01 날짜로 입력했어요.';
const CASES=[
 ['생일만',()=>solar('1990-01-01'),'생일은 1990-01-01 날짜로 입력했어요.'],
 ['생일+시각',()=>solar('1990-01-01',11),'생일은 1990-01-01 날짜로 입력했어요. 태어난 시각은 오시 (11–13시) 시간대로 입력했어요.'],
 ['음력 윤달 모름',unknownLeap,UNKNOWN_LEAP_WANT],
];

test('11-3o O6: 「받은 것」 조립 결과 — 생일만 · 생일+시각 · 음력 윤달 모름',()=>{
 for(const [name,person,want] of CASES){
  const tr=traceOf(person());
  assert.equal(receivedText(tr),want,name);
  const line=reportTexts(PACK,tr).find(s=>s.id==='input').lines[0].text;
  assert.equal(line,'입력 내용을 확인했어요. '+want+' 모른다고 하신 정보는 임의로 채우지 않았어요.',name);
  assert.ok(!line.includes(' · '),name);
  assert.doesNotMatch(line,/\{[^{}]*\}/,name);
 }
 assert.equal(traceOf(unknownLeap()).input.confidence.calendar,'partial','윤달 모름 표본이 두 후보여야 한다');
});
