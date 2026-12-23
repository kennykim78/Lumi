import {beforeKennyCopy} from './0548-kenny-copy.mjs'; // 0548 is reversed first
import {beforeW10Copy} from './0451-w10-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {afterCopy21} from './0456-copy21-copy.mjs';
import {w8Rows,w8Reductions,w8Path,afterW8Copy,beforeW8Copy,buildW8,beforeW8Versions} from './0451-w8-copy.mjs';
import {audit,readDocuments,loadBaseline,leaves} from '../copy-plain.mjs';
import {buildSeated} from './0253-pack-seat.mjs';
import {beforeDayRotation} from './0543-day-rotation.mjs';
import {keyAmendRows,applyKeyAmend} from './0295-pack-amend.mjs';
import {runGoldenLint} from '../../.claude/skills/lumi-qa/golden-lint.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>beforeKennyCopy(p,JSON.parse(read(p)));
const get=(value,r)=>w8Path(r.file,r.key).reduce((o,k)=>o[k],value);
test('W8 P0-1 22 + R9 23: 원문·확정본·전후표·생성 일치, 범위 밖·배열·자리표시자 보존',()=>{
 assert.deepEqual(['P0-1','R9'].map(g=>w8Rows.filter(r=>r.group===g).length),[22,23]);
 assert.equal(w8Rows.filter(r=>r.before===null).length,1);
 const before=json('tools/measure/fixtures/0451-w8-before.json');
 for(const f of buildW8()){
  assert.equal(JSON.stringify(beforeW10Copy(f.path,json(f.path)),null,2)+'\n',f.body,f.path);assert.ok(!f.body.includes('\r'));
  assert.deepEqual(beforeW8Copy(f.path,json(f.path)),before[f.path==='content/ko/_versions.json'?'versions':f.path],f.path+' 범위 밖');
 }
 const proposed=json('docs/copy-w8-1201-proposed.json');
 for(const r of w8Rows){
  assert.equal(r.proposed,r.group==='R9'?proposed.R9[r.file][r.key]:proposed['P0-1'][r.key]);
  assert.equal(get(json(r.file),r),r.file==='i18n/ko.json'?afterCopy21(r.key,r.after):r.after,r.key);
  assert.equal(afterW8Copy(r.file,r.key,r.before),r.after);
  assert.throws(()=>afterW8Copy(r.file,r.key,'오류'),/사슬/);
  assert.ok(read('docs/copy-w8-1201-amend.md').includes(`| ${r.group} | ${r.file} | ${r.key} | ${r.before??'(신규)'} | ${r.after} |`));
  const corrupt=json(r.file),parts=w8Path(r.file,r.key),last=parts.pop();parts.reduce((o,k)=>o[k],corrupt)[last]+=' 오류';
  assert.throws(()=>beforeW8Copy(r.file,corrupt),/현재 문구/);
 }
 const wrong=structuredClone(before);wrong['i18n/ko.json'].join.title+=' 오류';assert.throws(()=>buildW8(wrong),/이전 값/);
 const approved=json('docs/copy-w8-1201-approved.json');approved['i18n/ko.json']['join.title']+=' 오류';assert.throws(()=>buildW8(before,approved),/확정 원본/);
 const versions=json('content/ko/_versions.json');versions.report++;assert.throws(()=>beforeW8Versions(versions),/버전 전체|11-3k 현재 버전/);/* 11-3k(report 15→16)가 사슬 머리라 낯선 report 값은 그 층이 먼저 던진다 */
 for(const file of ['content/ko/discovery.json','content/ko/scenario.json','content/ko/lead.json','content/ko/_v2/step.json'])assert.deepEqual(leaves(beforeDayRotation(file,json(file))).map(r=>[r.key,r.type]),leaves(before[file]).map(r=>[r.key,r.type]));
});
test('W8 생성 팩 정정 사슬 4셀: 기존 생성기로 재생성 일치·틀린 이전값 검출',()=>{
 const amends=keyAmendRows(['0451-w8']),expected=w8Rows.filter(r=>r.file.includes('/_v2/'));
 assert.equal(amends.length,4);assert.deepEqual(amends.map(r=>[r.key,r.was,r.text]),expected.map(r=>[r.key,r.before,r.after]));
 for(const r of amends)assert.throws(()=>applyKeyAmend({[r.key]:'오류'},[r]),/지금/);
 for(const f of buildSeated().files)assert.equal(read('content/ko/_v2/'+f.path),f.body,f.path);
});
test('W8 45셀 exact strict·위반 0·기준선 감소 4행·위반 주입 검출',()=>{
 const b=loadBaseline(),docs=readDocuments(),result=audit(docs,b);
 assert.equal(result.ok,true,JSON.stringify({errors:result.errors,regressions:result.regressions}));assert.equal(result.findings.filter(f=>f.strict).length,0);
 assert.equal(w8Reductions.length,4);assert.ok(w8Reductions.every(r=>r.after===0));
 for(const r of w8Rows)assert.ok(b.strict.some(s=>s.file===r.file&&s.keyPrefix===r.pointer&&s.exact),r.key);
 docs.find(d=>d.file==='i18n/ko.json').value.join.readyHelp='운·카드 → 물결 '+ '가'.repeat(46);
 const bad=audit(docs,b);for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(bad.regressions.some(r=>r.key==='/join/readyHelp'&&r.rule===rule),rule);
 assert.equal(json('i18n/ko.json').board.queue.gate.accept,'우리 그런 사이예요');
});
test('W8 연결: 로스터 최소 인원과 loading, ready 설명, 주간·회사 기존 경로',()=>{
 const join=read('web/join.js'),waiting=read('web/screens/join-waiting.js');
 assert.ok(join.includes('canOpenBoard: hasRoster && latestRoom.members.length >= MIN_BOARD_MEMBERS'));
 assert.ok(join.includes('if (latestRoom.members.length < MIN_BOARD_MEMBERS) return;'));
 assert.ok(waiting.includes('!c.loading && c.canOpenBoard === true'));
 assert.ok(waiting.includes('disabled aria-disabled="true"'));assert.ok(waiting.includes("esc(t('join.readyHelp'))"));
 assert.match(read('web/app.js'),/workAvoidLabel:\s*t\('result.work.avoidLabel'\)/);
 assert.ok(read('web/screens/v2-revisit-card.js').includes("t('v2revisit.weekLabel')"));
});
test('W8 R9 골든: W4 동일 470셀·93묶음 L1/L2/L3 0',()=>{
 const cells=json('tools/measure/fixtures/0451-w4-copy.json'),before=json('tools/measure/fixtures/0451-w4-before.json'),groups={};
 for(const r of cells){let pool=r.round+'|'+r.file+'|'+r.key.replace(/\[\d+\]/g,'[]');if(r.file.endsWith('/fortune.json'))pool+='|'+before[r.file][Number(r.key.match(/^\[(\d+)\]/)[1])].band;(groups[pool]??=[]).push(get(json(r.file),r));}
 const dir='_workspace/0451-copy/w8-golden';mkdirSync(dir,{recursive:true});writeFileSync(dir+'/w8.json',JSON.stringify(groups,null,2)+'\n');
 assert.equal(cells.length,470);assert.equal(Object.keys(groups).length,93);
 const result=runGoldenLint({dir,only:'w8.json',i18n:null});writeFileSync(dir+'/result.json',JSON.stringify(result,null,2)+'\n');
 for(const rule of ['L1','L2','L3'])assert.deepEqual(result.findings[rule],[],rule);
});
