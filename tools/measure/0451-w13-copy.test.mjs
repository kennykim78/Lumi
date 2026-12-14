import {beforeW14Copy} from './0451-w14-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {w13Rows,w13Reductions,afterW13Copy,beforeW13Copy,buildW13,beforeW13Source} from './0451-w13-copy.mjs';
import {audit,readDocuments,loadBaseline} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
test('W13 독립 기대값·전후표·생성 바이트·범위 밖·자리표시자·vi·버전 보존',()=>{
 assert.equal(w13Rows.length,4);assert.equal(w13Rows.filter(r=>r.before===null).length,1);
 const before=json('tools/measure/fixtures/0451-w13-before.json');
 for(const f of buildW13()){assert.equal(JSON.stringify(beforeW14Copy(f.path,json(f.path)),null,2)+'\n',f.body,f.path);assert.ok(!f.body.includes('\r'));assert.deepEqual(beforeW13Copy(f.path,json(f.path)),before[f.path]);}
 for(const r of w13Rows){assert.equal(afterW13Copy(r.key,r.before),r.after);assert.throws(()=>afterW13Copy(r.key,'오류'),/사슬/);assert.ok(read('docs/copy-w13-1201-amend.md').includes(`| ${r.file} | ${r.key} | ${r.before??'(신규)'} | ${r.after} |`));const corrupt=beforeW14Copy(r.file,json(r.file)),p=r.key.split('.'),k=p.pop();p.reduce((o,k)=>o[k],corrupt)[k]+=' 오류';assert.throws(()=>beforeW13Copy(r.file,corrupt),/현재 문구/);}
 const bad=structuredClone(before);bad['i18n/ko.json'].board.event.help+=' 오류';assert.throws(()=>buildW13(bad),/이전 값/);
 const approved=json('docs/copy-w13-1201-approved.json');approved['i18n/ko.json']['board.emptySlot.ruleTitle']+=' 오류';assert.throws(()=>buildW13(before,approved),/확정 원본/);
 const version=json('content/ko/_versions.json');version.fortune++;/* 0481 이 party 를 먼저 판정하므로 그 밖의 팩으로 「버전 전체 불변」을 잰다 */assert.throws(()=>beforeW13Copy('content/ko/_versions.json',version),/버전 전체/);
});
test('W13 exact strict·위반 0·허용 증가 0·다섯 규칙 변조 검출',()=>{
 const b=loadBaseline(),docs=readDocuments(),result=audit(docs,b);assert.equal(result.ok,true,JSON.stringify({errors:result.errors,regressions:result.regressions}));assert.equal(result.findings.filter(f=>f.strict).length,0);assert.deepEqual(w13Reductions,[]);
 for(const r of w13Rows){assert.ok(b.strict.some(s=>s.file===r.file&&s.keyPrefix===r.pointer&&s.exact));assert.ok(!b.violations.some(v=>v.file===r.file&&v.key===r.pointer));}
 docs.find(d=>d.file==='i18n/ko.json').value.board.event.continueHelp='운·카드 → 물결 '+ '가'.repeat(46);
 const bad=audit(docs,b);for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(bad.regressions.some(r=>r.key==='/board/event/continueHelp'&&r.rule===rule),rule);
});
test('W13 소스 역변환: 표시 조각 이외 계산·시드·전송·저장 동작 불변',()=>{
 const locks=json('tools/measure/fixtures/0451-w13-source-lock.json');assert.equal(locks.length,2);
 for(const {file}of locks){assert.ok(beforeW13Source(file,read(file)));assert.throws(()=>beforeW13Source(file,read(file)+'\n// altered'),/계산·시드·전송·저장 보존/);}
});
