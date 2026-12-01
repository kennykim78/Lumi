import { beforeW4Versions } from './0451-w4-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {w3Rows,afterW3Copy,beforeW3Copy} from './0451-w3-copy-expectations.mjs';
import {coupleRows} from './0451-couple-copy-expectations.mjs';
import {keyAmendRows,applyKeyAmend} from './0295-pack-amend.mjs';
import {buildSeated} from './0253-pack-seat.mjs';
import {audit,loadBaseline,readDocuments,sentences} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const approved=json('docs/copy-today-1201-r3-approved.json');
const before=json('tools/measure/fixtures/0451-w3-before.json');
const get=(obj,file,key)=>file==='i18n/ko.json'?key.split('.').reduce((o,k)=>o[k],obj):obj[key];

test('W3 R3 90셀 정확 반영 + 공통 2 + 새 라벨 1; W2 포함 범위 밖·키·배열 불변',()=>{
 assert.deepEqual(Object.values(approved).map(o=>Object.keys(o).length),[46,44]);
 assert.equal(w3Rows.length,93);
 for(const [file,cells]of Object.entries(approved))for(const [key,value]of Object.entries(cells))assert.equal(json(file)[key],value,key);
 for(const file of [...new Set(w3Rows.map(r=>r.file))])assert.deepEqual(beforeW3Copy(file,json(file)),before[file],file+' W2 상태 보존');
 for(const row of w3Rows){
  assert.equal(get(json(row.file),row.file,row.key),afterW3Copy(row.key,row.before));
  assert.throws(()=>afterW3Copy(row.key,'틀린 이전 문구'),/사슬/);
  const corrupt=structuredClone(json(row.file));
  if(row.file==='i18n/ko.json')corrupt.v2steps[row.key.split('.')[1]]+=' 오류';else corrupt[row.key]+=' 오류';
  assert.throws(()=>beforeW3Copy(row.file,corrupt),/현재 문구/);
 }
 const versions=beforeW4Versions(json('content/ko/_versions.json'));
 assert.deepEqual(Object.keys(versions),Object.keys(before.versions));
 for(const [key,value]of Object.entries(before.versions))assert.equal(versions[key],value+(key==='tarot'?1:0));
});

test('W3 보류 20키 전부 처분; 공통 core 18은 R3, 두 안내는 두 화면 공통',()=>{
 const resolved=json('docs/copy-w3-1201-resolutions.json'),held=coupleRows.filter(r=>r.protectedW1);
 assert.equal(resolved.length,20);
 assert.deepEqual(resolved.map(r=>r.key),held.map(r=>r.key));
 for(const r of resolved){
  assert.equal(get(json(r.file),r.file,r.key),r.after,r.key);
  assert.equal(r.before,held.find(h=>h.key===r.key).after);
  if(r.key.startsWith('tarot.'))assert.equal(r.after,approved[r.file][r.key]);
  else assert.doesNotMatch(r.after,/오늘 풀이|상대|궁합/);
 }
 assert.equal(resolved.filter(r=>r.key.startsWith('tarot.')).length,18);
});

test('W3 정정표 == 전후표 == 생성 결과 == 디스크; 옛 값 변조 차단',()=>{
 const amendments=keyAmendRows(['0451-w3']),expected=w3Rows.filter(r=>r.file!=='i18n/ko.json');
 assert.equal(amendments.length,91);
 assert.deepEqual(amendments.map(r=>[r.key,r.was,r.text]),expected.map(r=>[r.key,r.before,r.after]));
 for(const r of amendments)assert.throws(()=>applyKeyAmend({[r.key]:'잘못된 이전 문구'},[r]),/지금/);
 for(const f of buildSeated().files)assert.equal(read('content/ko/_v2/'+f.path),f.body);
});

/* [총괄] 12/02 03:3x — 430px 3줄 상한(0329) 때문에 타로 core 18칸만 확정 4문장 중 일부를 남겼다(새 문장 0).
 *   두 문장 조합이 안 들어간 2칸은 한 문장. 목록 밖 타로는 그대로 4문장이다. */
const shortened=new Map([
 ...['empress.up','empress.rev','chariot.up','wheel.up','wheel.rev','hanged_man.up','hanged_man.rev','death.up','death.rev','temperance.up','temperance.rev','tower.up','judgement.up','judgement.rev','world.up','world.rev'].map(k=>[`tarot.${k}.core`,2]),
 ...['chariot.rev','tower.rev'].map(k=>[`tarot.${k}.core`,1]),
]);
test('W3 strict 새 라벨 포함 93셀 위반 0; 문장 38자/타로 4문장; 회귀 주입 검출',()=>{
 const baseline=loadBaseline(),docs=readDocuments(),result=audit(docs,baseline);
 assert.equal(result.ok,true,JSON.stringify(result.regressions));
 for(const r of w3Rows){
  const pointer='/'+(r.file==='i18n/ko.json'?r.key.replaceAll('.','/'):r.key);
  assert.ok(baseline.strict.some(s=>s.file===r.file&&s.keyPrefix===pointer&&s.exact));
  assert.equal(result.findings.filter(f=>f.file===r.file&&f.key===pointer).length,0,r.key);
  for(const sentence of sentences(r.after))assert.ok([...sentence].length<=38,r.key);
  if(r.key.startsWith('tarot.'))assert.equal(sentences(r.after).length,shortened.get(r.key)??4,r.key);
 }
 docs.find(d=>d.file==='i18n/ko.json').value.v2steps.reviewCards='카드 → 물결';
 assert.ok(audit(docs,baseline).regressions.some(r=>r.key==='/v2steps/reviewCards'&&r.rule==='arrow'));
});
