import { beforeW6Copy, afterW6Copy, w6Reductions } from './0451-w6-copy.mjs';
import {afterW8Copy,w8Reductions} from './0451-w8-copy.mjs';
import {w10Reductions} from './0451-w10-copy.mjs';
import {w12Reductions} from './0451-w12-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {w4Rows,buildW4,beforeW4Copy,afterW4Copy,copyPath,copyParent,beforeW4Versions} from './0451-w4-copy.mjs';
import {leaves,audit,readDocuments,loadBaseline,sentences} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const before=json('tools/measure/fixtures/0451-w4-before.json');
test('W4 470셀: R5 297 + R6 173 정확 일치; 범위 밖·메타데이터·배열 길이/순서 불변',()=>{
 assert.deepEqual(['r5','r6'].map(round=>w4Rows.filter(r=>r.round===round).length),[297,173]);
 assert.equal(w4Rows.filter(r=>r.before!==r.after).length,468);
 for(const file of [...new Set(w4Rows.map(r=>r.file))]){
  assert.deepEqual(beforeW4Copy(file,json(file)),before[file],file+' 범위 밖');
  assert.deepEqual(leaves(beforeW6Copy(file,json(file))).map(r=>[r.key,r.type]),leaves(before[file]).map(r=>[r.key,r.type]),file+' 스키마/순서');
 }
 for(const r of w4Rows){
  assert.ok(read('docs/copy-w4-1201-amend.md').includes(`| ${r.round} | ${r.file} | ${r.key} | ${r.before.replaceAll('\n','<br>')} | ${r.after.replaceAll('\n','<br>')} |`),r.key+' 정정표');
  const {parent,last}=copyParent(json(r.file),r.key);assert.equal(parent[last],afterW8Copy(r.file,r.key,r.file==='i18n/ko.json'?afterW6Copy(r.key,r.after):r.after),r.key);
  assert.equal(afterW4Copy(r.file,r.key,r.before),r.after);
  assert.throws(()=>afterW4Copy(r.file,r.key,'틀린 이전 값'),/사슬/);
  const corrupt=json(r.file),target=copyParent(corrupt,r.key);target.parent[target.last]+=' 오류';
  assert.throws(()=>beforeW4Copy(r.file,corrupt),/현재 문구/);
 }
});
test('W4 원본 == 기대값 == 생성 7파일 == 디스크; 주소/이전 값/확정본 변조 거부',()=>{
 for(const f of buildW4().files){assert.equal(JSON.stringify(beforeW6Copy(f.path,json(f.path)),null,2)+'\n',f.body,f.path);assert.ok(!f.body.includes('\r'));}
 assert.deepEqual(beforeW4Versions(json('content/ko/_versions.json')),before.versions);
 assert.deepEqual(buildW4().changedPacks,['lead','fortune','scenario','discovery','push']);
 for(const bad of ['hero..saju','hero.saju[-1]','hero.saju[0]garbage','[1].x/evil'])assert.throws(()=>copyPath(bad),/주소 형식/);
 assert.throws(()=>copyParent({},'missing.text'),/주소 없음/);
 assert.throws(()=>copyParent({n:1},'n'),/문자열 아님/);
 const bad=structuredClone(before);bad['content/ko/lead.json'].hero.saju[0].text+=' 오류';
 assert.throws(()=>buildW4(bad),/이전 값/);
 const sources=['r5','r6'].map(r=>json('docs/copy-w4-1201-'+r+'-approved.json'));
 sources[0]['content/ko/lead.json']['hero.saju[0].text']+=' 오류';
 assert.throws(()=>buildW4(before,sources),/확정 원본/);
});
test('W4 strict 470키·위반 0·기준선 감소; 위반 주입 검출',()=>{
 const baseline=loadBaseline(),docs=readDocuments(),result=audit(docs,baseline);
 assert.equal(result.ok,true,JSON.stringify(result.regressions));
 assert.equal(result.findings.filter(f=>f.strict).length,0);
 // 합계만 보면 통끼리 뒤바뀌어도 모른다: 통마다 따로 못 박는다.
 // 2378 to 2375 (Kenny 12/25 item 8): the two ko review notices are gone, with their three rows.
 assert.equal(baseline.violations.length,2375);assert.equal(w12Reductions.filter(r=>r.after===0).length,2);assert.equal(w10Reductions.filter(r=>r.after===0).length,3);assert.equal(w8Reductions.filter(r=>r.after===0).length,4);assert.equal(w6Reductions.length,5);
 assert.equal(baseline.violations.length+3/*legal notices 12/25*/+7/*0537*/+w12Reductions.filter(r=>r.after===0).length+w10Reductions.filter(r=>r.after===0).length+w6Reductions.length+w8Reductions.filter(r=>r.after===0).length,2399);
 const reductions=json('tools/measure/fixtures/0451-w4-baseline-reductions.json');
 assert.equal(reductions.length,195);assert.ok(reductions.every(r=>r.after===0));
 for(const r of w4Rows){
  assert.ok(baseline.strict.some(s=>s.file===r.file&&s.keyPrefix===r.pointer&&s.exact),r.key);
  assert.ok(!baseline.violations.some(v=>v.file===r.file&&v.key===r.pointer));
 }
 docs.find(d=>d.file==='content/ko/lead.json').value.hero.saju[0].text='운·카드 → 물결 '+ '가'.repeat(46);
 const bad=audit(docs,baseline);
 for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(bad.regressions.some(r=>r.key==='/hero/saju/0/text'&&r.rule===rule),rule);
});
test('W4 총운 588조합 4문장; 회사 copy 24개 18자 이하; recent 3×14/tomorrow 4×5 유지',()=>{
 const fortune=json('content/ko/fortune.json');let combinations=0;
 const indices=w4Rows.filter(r=>r.file==='content/ko/fortune.json'&&r.key.endsWith('.observe')).map(r=>Number(copyPath(r.key)[0]));
 const groups=new Map();for(const i of indices){const row=fortune[i];const band=row.band;assert.ok(band);if(!groups.has(band))groups.set(band,[]);groups.get(band).push(row);}
 assert.equal(groups.size,3);
 for(const group of groups.values()){assert.equal(group.length,14);for(const a of group)for(const b of group){assert.equal(sentences(a.observe+' '+b.advise).length,4);combinations++;}}
 assert.equal(combinations,588);
 const copies=w4Rows.filter(r=>r.file==='content/ko/scenario.json'&&r.key.startsWith('work.ment')&&r.key.endsWith('.copy'));assert.equal(copies.length,24);
 for(const r of copies)assert.ok([...r.after].length<=18,r.key);
 const d=json('content/ko/discovery.json');assert.deepEqual(Object.values(d.recent).map(a=>a.length),[14,14,14]);assert.equal(Object.values(d.tomorrow).flat().length,20);
});
