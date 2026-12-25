import {beforePlayAlmanac} from './0569-play-almanac.mjs';
import {beforeViFill} from './0488-vi-fill-copy.mjs';
import {beforeW8Copy,w8Reductions} from './0451-w8-copy.mjs';
import {afterW10Copy,w10Reductions} from './0451-w10-copy.mjs';
import {w12Reductions} from './0451-w12-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {afterCopy21} from './0456-copy21-copy.mjs';
import {w6Rows,w6Reductions,beforeW6Copy,afterW6Copy,buildW6} from './0451-w6-copy.mjs';
import {audit,readDocuments,loadBaseline} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>beforeViFill(p,JSON.parse(read(p)));
const get=(o,k)=>k.split('.').reduce((v,p)=>v?.[p],o);
test('W6 확정 원본·전후표·생성 결과 일치, 범위 밖과 버전 보존, 변조 거부',()=>{
 const before=json('tools/measure/fixtures/0451-w6-before.json');
 assert.deepEqual(beforeW6Copy('i18n/ko.json',json('i18n/ko.json')),before['i18n/ko.json']);
 for(const f of buildW6()){assert.equal(JSON.stringify(beforeW8Copy(f.path,json(f.path)),null,2)+'\n',f.body,f.path);assert.ok(!read(f.path).includes('\r'));}
 for(const r of w6Rows){
  assert.equal(get(beforePlayAlmanac(r.file,json(r.file)),r.key),afterCopy21(r.key,afterW10Copy(r.file,r.key,r.after)),r.key);
  assert.equal(afterW6Copy(r.key,r.before),r.after);
  assert.throws(()=>afterW6Copy(r.key,'오류'),/사슬/);
  const corrupt=json(r.file),parts=r.key.split('.'),last=parts.pop();parts.reduce((o,k)=>o[k],corrupt)[last]+=' 오류';
  assert.throws(()=>beforeW6Copy(r.file,corrupt),/현재 문구/);
  assert.ok(read('docs/copy-w6-1201-amend.md').includes(`| ${r.group} | ${r.file} | ${r.key} | ${r.before??'(신규)'} | ${r.after} |`));
 }
 const corrupt=structuredClone(before),parts=w6Rows.find(r=>r.before!==null).key.split('.'),last=parts.pop();parts.reduce((o,k)=>o[k],corrupt['i18n/ko.json'])[last]+=' 오류';assert.throws(()=>buildW6(corrupt),/이전 값/);
 const approved=json('docs/copy-w6-1201-r8-approved.json');approved['i18n/ko.json'][w6Rows[0].key]+=' 오류';assert.throws(()=>buildW6(before,approved),/확정 원본/);
});
test('W6 모든 셀 exact strict·위반 0, 기준선 감소 사슬, 위반 주입 검출',()=>{
 const b=loadBaseline(),docs=readDocuments(),result=audit(docs,b);
 assert.equal(result.ok,true,JSON.stringify({errors:result.errors,regressions:result.regressions}));
 assert.equal(result.findings.filter(f=>f.strict).length,0);
 // 합계만 보면 통끼리 뒤바뀌어도 모른다: 통마다 따로 못 박는다.
 // 2378 to 2375 (Kenny 12/25 item 8): the two ko review notices are gone, with their three rows.
 assert.equal(b.violations.length,2375);assert.equal(w12Reductions.filter(r=>r.after===0).length,2);assert.equal(w10Reductions.filter(r=>r.after===0).length,3);assert.equal(w8Reductions.filter(r=>r.after===0).length,4);assert.equal(w6Reductions.length,5);
 assert.equal(b.violations.length+3/*legal notices 12/25*/+7/*0537*/+w12Reductions.filter(r=>r.after===0).length+w10Reductions.filter(r=>r.after===0).length+w6Reductions.length+w8Reductions.filter(r=>r.after===0).length,2399);
 assert.ok(w6Reductions.every(r=>r.after===0));
 for(const r of w6Rows)assert.ok(b.strict.some(s=>s.file===r.file&&s.keyPrefix===r.pointer&&s.exact),r.key);
 docs.find(d=>d.file==='i18n/ko.json').value.flow.birthGateBody='운·카드 → 물결 '+ '가'.repeat(46);
 const bad=audit(docs,b);for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(bad.regressions.some(r=>r.key==='/flow/birthGateBody'&&r.rule===rule),rule);
});
test('W6 P0-2 연결: 다섯 생일 안내·명시적 환영 진행',()=>{
 const app=read('web/app.js'),welcome=app.slice(app.indexOf('function showWelcome('),app.indexOf('async function runOnboarding('));
 // 2026-12-23: the today entry is open without a birth date, so its gate is conditional.
 assert.equal((app.match(/if \(!birth\) return renderBirthGate\(\);/g)||[]).length,4);
 assert.match(app,/if \(!birth && !birthlessTalk\(\)\) return renderBirthGate\(\);/);
 assert.match(welcome,/t\('common.next'\)/);assert.match(welcome,/addEventListener\('click', onDone/);assert.doesNotMatch(welcome,/setTimeout|onDone\(\)/);
});
test('W6 P1 별도 본문·선택 인자 연결과 vi 신규 키 대응',()=>{
 const map={
  'web/screens/onboarding.js':['onboarding.intro','onboarding.calendarHelp','onboarding.nameHelp','onboarding.hourHelp'],
  'web/screens/home.js':['home.categoryHelp'],
  'web/screens/today-entry.js':['today.entryHelp','entry.hourHelp'],
  'web/screens/work-entry.js':['today.workEntryHelp'],
  'web/screens/ritual-card.js':['ritual.resultHelp'],
  'web/screens/room-unlock.js':['couple.unlockedHelp'],
 };
 for(const [file,keys]of Object.entries(map))for(const key of keys)assert.ok(read(file).includes(`esc(t('${key}'))`),file+' '+key);
 const bits=read('web/screens/v2-skeleton-bits.js');assert.ok(bits.includes('targetForm(inputId, onGo, readBirth, helpKey)'));assert.ok(bits.includes("line('t-body t-muted v2-skeleton__target-help', t(helpKey))"));
 assert.ok(read('web/screens/v2-couple-steps.js').includes("readPartnerBirth(text).birth, 'v2steps.coupleTargetHelp'"));
 assert.ok(read('web/screens/v2-curious-steps.js').includes("undefined, 'v2steps.curiousTargetHelp'"));
 assert.ok(read('web/app.js').includes("t('discovery.context.changeHelp')"));
 for(const r of w6Rows.filter(r=>r.before===null))assert.equal(get(json('i18n/vi.json'),r.key),'[VI-TODO] '+r.after);
});
