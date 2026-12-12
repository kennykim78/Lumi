import {beforeW13Copy} from './0451-w13-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {w12Rows,w12Reductions,afterW12Copy,beforeW12Copy,buildW12,beforeW12Source} from './0451-w12-copy.mjs';
import {audit,loadBaseline,readDocuments} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
test('W12 P2-1 13 + P2-2 11셀: R8·독립 기대값·전후표·바이트 생성·범위 밖·vi·버전 보존',()=>{
 assert.deepEqual(['P2-1','P2-2'].map(g=>w12Rows.filter(r=>r.group===g).length),[13,11]);
 const r8=JSON.parse(read('tools/measure/fixtures/0451-r8-steps.md').match(/```json\s*([\s\S]*?)```/)[1]);
 const before=json('tools/measure/fixtures/0451-w12-before.json');
 for(const r of w12Rows){
  assert.equal(r.after,r8[r.file][r.key],r.key+' R8 확정문');assert.equal(afterW12Copy(r.key,r.before),r.after);
  assert.throws(()=>afterW12Copy(r.key,'틀린 이전 문구'),/사슬/);
  assert.ok(read('docs/copy-w12-1201-amend.md').includes(`| ${r.group} | ${r.file} | ${r.key} | ${r.before??'(신규)'} | ${r.after} |`));
  const corrupt=json(r.file),parts=r.file.includes('/_v2/')?[r.key]:r.key.split('.'),last=parts.pop();parts.reduce((o,k)=>o[k],corrupt)[last]+=' 오류';
  assert.throws(()=>beforeW12Copy(r.file,corrupt),/현재 문구/);
 }
 for(const f of buildW12()){assert.equal(JSON.stringify(beforeW13Copy(f.path,json(f.path)),null,2)+'\n',f.body,f.path);assert.ok(!f.body.includes('\r'));assert.deepEqual(beforeW12Copy(f.path,json(f.path)),before[f.path]);}
 const bad=structuredClone(before);bad['i18n/ko.json'].settings.selfNameHint+=' 오류';assert.throws(()=>buildW12(bad),/이전 값/);
 const approved=json('docs/copy-w12-1201-approved.json');approved['content/ko/_v2/board.json']['board.roleEven']+=' 오류';assert.throws(()=>buildW12(before,approved),/확정 원본/);
 const versions=json('content/ko/_versions.json');versions.report++;assert.throws(()=>beforeW12Copy('content/ko/_versions.json',versions),/버전 전체|11-3j 현재 버전/);/* 11-3j(report 14→15)가 사슬 머리라 낯선 report 값은 그 층이 먼저 던진다 */
});
test('W12 strict 정확 등록·위반 0·허용 감소 2행·다섯 규칙 변조 검출',()=>{
 const b=loadBaseline(),docs=readDocuments(),r=audit(docs,b);assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.findings.filter(f=>f.strict).length,0);
 assert.equal(w12Reductions.length,2);assert.ok(w12Reductions.every(r=>r.before===1&&r.after===0));
 for(const row of w12Rows){assert.ok(b.strict.some(s=>s.file===row.file&&s.keyPrefix===row.pointer&&s.exact));assert.ok(!b.violations.some(v=>v.file===row.file&&v.key===row.pointer));}
 docs.find(d=>d.file==='i18n/ko.json').value.report.groupHelp.overview='운·카드 → 물결 '+ '가'.repeat(46);
 const bad=audit(docs,b);for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(bad.regressions.some(r=>r.key==='/report/groupHelp/overview'&&r.rule===rule),rule);
});
test('W12 소스 행동 잠금: 설명·표시 분기만 역변환하면 시작 해시, 잘못된 소스는 거부',()=>{
 const locks=json('tools/measure/fixtures/0451-w12-source-lock.json');assert.equal(locks.length,5);
 for(const row of locks){const source=read(row.file);assert.ok(beforeW12Source(row.file,source));assert.throws(()=>beforeW12Source(row.file,source+'\n// altered'),/계산·시드·전송 보존/);}
 const app=read('web/app.js');for(const key of ['overview','strengths','phases','advice','forecast'])assert.ok(app.includes(`t('report.groupHelp.${key}')`));
 assert.match(read('web/screens/v2-board-lenses.js'),/row.lens === 'watch' && watch.length > 1\s*\? t\('v2steps.boardWatchManyHelp'\)/);
 assert.match(read('web/screens/history-detail.js'),/esc\(t\('history.detailHelp'\)\)/);
});
