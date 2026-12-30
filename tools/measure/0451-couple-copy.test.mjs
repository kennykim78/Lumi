import {w8Reductions} from './0451-w8-copy.mjs';
import { v2ArtRows, beforeV2ArtSource } from './0487-v2-art.mjs';
import { w6Reductions } from './0451-w6-copy.mjs';
import { beforeW4Versions } from './0451-w4-copy.mjs';
import { beforeW3Copy, afterW3Copy } from './0451-w3-copy-expectations.mjs';
import {w10Reductions} from './0451-w10-copy.mjs';
import {w12Reductions} from './0451-w12-copy.mjs';
import test from 'node:test';
import { beforeLanes1224c } from './0563-lanes-1224b.mjs';
import { beforeKoGate, koGateLayer } from './0599-ko-gate.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { coupleRows, afterCoupleCopy } from './0451-couple-copy-expectations.mjs';
import { leaves, audit, readDocuments, loadBaseline, sentences } from '../copy-plain.mjs';
import { keyAmendRows, applyKeyAmend } from './0295-pack-amend.mjs';
import { buildSeated, splitKeyAmendAddr } from './0253-pack-seat.mjs';
import { changes as todayRows } from './0451-today-copy-expectations.mjs';
import { MAJORS } from '../../engine/tarot2/ontology.js';
import { themeFor } from '../../engine/tarot2/spread.js';
// Two documents got recorded additions on 12/24; the layers (0563, 0566) undo exactly those blocks.
const RECORDED_DOCS=new Set(['.Lumi_doc/design.md','.Lumi_doc/lumi-comp-extraction-incidents.md']);
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const before=json('tools/measure/fixtures/0451-couple-before.json');
const approved=json('docs/copy-couple-1201-approved.json');
const pointer=r=>'/'+(r.file==='i18n/ko.json'?r.key.replaceAll('.','/'):r.key);
const get=(file,key)=>file==='i18n/ko.json'?key.split('.').reduce((o,k)=>o[k],beforeW3Copy(file,json(file))):beforeW3Copy(file,json(file))[key];

test('W2 범위: 확정본 243키 = 반영 223 + W1 보호 20; 배열·차례·범위 밖 값 불변',()=>{
 assert.equal(coupleRows.length,243);
 assert.equal(coupleRows.filter(r=>r.protectedW1).length,20);
 assert.equal(coupleRows.filter(r=>!r.protectedW1).length,223);
 assert.equal(coupleRows.filter(r=>r.before!==r.after).length,221);
 assert.deepEqual(coupleRows.map(r=>[r.file,r.key,r.approved]),Object.entries(approved).flatMap(([f,o])=>Object.entries(o).map(([k,v])=>[f,k,v])));
 for(const [file,expected] of Object.entries(before.schema)) {
  const now=leaves(beforeW3Copy(file,json(file))), active=new Set(coupleRows.filter(r=>r.file===file&&!r.protectedW1).map(pointer));
  const oldSchema=now.filter(r=>!(file.endsWith('/board.json')&&r.key==='/board.roleUnavailable'));
  assert.equal(hash(oldSchema.map(r=>[r.key,r.type])),expected,file+' 키/타입/배열 차례');
  assert.equal(hash(now.filter(r=>!active.has(r.key))),before.untouched[file],file+' 범위 밖 값');
 }
 for(const r of coupleRows) {
  assert.equal(get(r.file,r.key),r.after,r.key);
  if(r.protectedW1)assert.equal(r.after,r.before,r.key+' W1 보호');
 }
 for(const r of todayRows)assert.equal(get(r.file,r.key),r.after,r.key+' W1 전체 보호');
});

test('W2 생성: 독립 전후표 == 정정표 == 생성 결과 == 디스크; 옛 값·주소 오류 검출',()=>{
 const expected=coupleRows.filter(r=>/\/(step|tarot)\.json$/.test(r.file)&&r.before!==r.after);
 const amendments=keyAmendRows(['0451-couple']);
 assert.equal(amendments.length,167);
 assert.deepEqual(amendments.map(r=>[r.key,r.was,r.text]),expected.map(r=>[r.key,r.before,r.after]));
 assert.deepEqual(splitKeyAmendAddr(amendments).kept,amendments);
 assert.throws(()=>splitKeyAmendAddr([{key:'step.missing.1',order:'0451-couple'}]),/현재 키 공간/);
 for(const r of amendments)assert.throws(()=>applyKeyAmend({[r.key]:'다른 이전 문구예요.'},[r]),/지금/);
 for(const f of buildSeated().files)assert.equal(f.body,read('content/ko/_v2/'+f.path),f.path);
 for(const r of coupleRows.filter(r=>!r.protectedW1)) {
  assert.equal(afterCoupleCopy(r.key,r.before),afterW3Copy(r.key,r.after));
  assert.throws(()=>afterCoupleCopy(r.key,'잘못된 이전 문구예요.'),/사슬/);
  if(!/\/(step|tarot)\.json$/.test(r.file)&&r.before!==r.after) {
   assert.ok(read('docs/copy-couple-1201-amend.md').includes(`| ${r.file} | ${r.key} | ${r.before??'(신규)'} | ${r.after} |`),r.key+' 수동 정정표');
  }
 }
});

test('W2 strict: 전 범위 정확 일치, 위반 0, 전문 표현 0, 위반 주입은 검출',()=>{
 const baseline=loadBaseline(),docs=readDocuments();
 assert.equal(audit(docs,baseline).ok,true);
 // W4의 감소 195행을 독립 기록으로 검증해 W2 당시 2594를 보존한다.
 const reduced=json('tools/measure/fixtures/0451-w4-baseline-reductions.json');
 assert.equal(reduced.length,195);
 assert.ok(reduced.every(r=>r.after===0));
 // 합계만 보면 통끼리 뒤바뀌어도 모른다: 통마다 따로 못 박는다.
 // 2378 to 2375 (Kenny 12/25 item 8): the two ko review notices are gone, with their three rows.
 assert.equal(baseline.violations.length,2375);assert.equal(w12Reductions.filter(r=>r.after===0).length,2);assert.equal(w10Reductions.filter(r=>r.after===0).length,3);assert.equal(w8Reductions.filter(r=>r.after===0).length,4);assert.equal(w6Reductions.length,5);
 assert.equal(baseline.violations.length+3/*legal notices 12/25*/+7/*0537*/+w12Reductions.filter(r=>r.after===0).length+w10Reductions.filter(r=>r.after===0).length+reduced.length+w6Reductions.length+w8Reductions.filter(r=>r.after===0).length,2594);
 for(const r of coupleRows.filter(r=>!r.protectedW1)) {
  assert.ok(baseline.strict.some(s=>s.file===r.file&&s.keyPrefix===pointer(r)&&s.exact),r.key);
  assert.ok(!baseline.violations.some(v=>v.file===r.file&&v.key===pointer(r)),r.key);
  assert.doesNotMatch(r.after,/원소|사주 기준|십성|용신|희신|보조하는 기운/,r.key);
  for(const s of sentences(r.after))assert.ok([...s].length<=35,r.key+' '+s);
 }
 const altered=structuredClone(docs), pack=altered.find(d=>d.file==='content/ko/_v2/step.json').value;
 pack['step.signal0.1']='사주·카드 → '+ '가'.repeat(46);
 const bad=audit(altered,baseline);
 for(const rule of ['ending','dot','arrow','length'])assert.ok(bad.regressions.some(r=>r.key==='/step.signal0.1'&&r.rule===rule),rule);
});

test('W2 타로 선택: 관계 22/업무 20/공통 38 확정본; W1 공유 core 18 보존',()=>{
 const picked=new Set();
 for(const face of ['friend','lover','work'])for(const card of MAJORS)for(const o of ['up','rev'])picked.add(`tarot.${card.id}.${o}.${themeFor(card,face).axis}`);
 const tarotCells=coupleRows.filter(r=>r.file.endsWith('/tarot.json'));
 assert.deepEqual(tarotCells.map(r=>r.key).sort(),[...picked].sort());
 assert.deepEqual(['love','work','core'].map(a=>tarotCells.filter(r=>r.key.endsWith('.'+a)).length),[22,20,38]);
 assert.equal(tarotCells.filter(r=>r.protectedW1).length,18);
});

test('W2 보호: 엔진·시드·덱·기준 컴프·오늘 화면/공유 원본 불변; 버전은 tarot만 +1',()=>{
 const sourceChanges=json('tools/measure/fixtures/0451-w3-source-hashes.json');
 for(const [p,expected] of Object.entries(before.protectedFiles)) {
  const changed=sourceChanges[p];
  if(changed)assert.equal(changed.before,expected,p+' W2→W3 이전 소스');
  // v2Art 가 손댄 원본은 승인된 지문을 확인한 뒤 그 전 원본으로 되돌려 잰다(0487).
  const source=v2ArtRows.some(r=>r.file===p)?beforeV2ArtSource(p,read(p)):RECORDED_DOCS.has(p)?beforeLanes1224c(p,read(p))/* exact registered blocks only */:koGateLayer.rows[p]?beforeKoGate(p,read(p))/* 0599, exact registered blocks only */:readFileSync(new URL('../../'+p,import.meta.url));
  assert.equal(createHash('sha256').update(source).digest('hex'),changed?.after??expected,p);
 }
 const now=beforeW4Versions(json('content/ko/_versions.json'));
 assert.deepEqual(Object.keys(now),Object.keys(before.versions));
 for(const [key,value] of Object.entries(before.versions))assert.equal(now[key],value+(key==='tarot'?2:0),key);
});
