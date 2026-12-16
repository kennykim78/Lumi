// 관측 범위: ko/vi 시안 키·값·차례, 옛 잠금의 역변환, 정확 분류/strict.
// 실제 화면·번역 품질·자리표시자 치환 결과는 미확인. 변조는 메모리 사본에만 한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beforeRC41Copy,rc41Copy} from './0455-rc41-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {beforeViFill} from './0488-vi-fill-copy.mjs';
import {beforeW14Copy,buildW14} from './0451-w14-copy.mjs';
import {leaves,loadBaseline,loadLocks,lockErrors,inspect} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
// 실제 제목·버튼·명칭만 명시한다. 접미/내용을 보고 자동 면제하지 않는다.
const labels=new Set([
 'title','step','oneLine','toDice','diceTitle','roll','meaning','doToday','toCards','tarotTitle',
 'position/now','position/move','position/next','back','chosenBack','reading','pictureLabel',
 'cardMeaning','forMe','nextCard','next','upright','reversed','tool/pendulum','tool/crystal','tool/almanac',
 'toolAction/pendulum','toolAction/crystal','toolAction/almanac','why','todayCards','readAgain','home',
 'animal/0','animal/1','animal/2','animal/3','animal/4','animal/5','animal/6','animal/7','animal/8','animal/9','animal/10','animal/11',
 'deckLabel','dieLabel','dieResultLabel',
]);

test('RC41 ko/vi 각 134키: 독립 시안과 정확 일치, W14 이전 값과 범위 밖 보존',()=>{
 for(const locale of ['ko','vi']){
  const file=`i18n/${locale}.json`,current=json(file),snapshot=structuredClone(current);
  assert.equal(read(file),JSON.stringify(current,null,2)+'\n',file+' 현재 생성 바이트·LF');
  assert.equal(leaves(rc41Copy[locale]).length,134);
  assert.deepEqual(leaves(current.v2steps.rc41),leaves(rc41Copy[locale]),file+' 필수 시안 키·값·차례');
  const restored=beforeRC41Copy(file,beforeCopy21(file,current)),expected=JSON.parse(buildW14().find(f=>f.path===file).body);
  assert.deepEqual(restored,expected,file+' RC41 밖 보존');
  assert.deepEqual(current,snapshot,'원본을 바꾸지 않는다');
  assert.deepEqual(beforeRC41Copy(file,restored),restored,'앞 회차 역변환 입력 유지');
 }
});

test('RC41 등록은 새 값 변조·누락·미등록 키를 거부하고 범위 밖 값 변조도 옛 잠금에 남긴다',()=>{
 const before=json('tools/measure/fixtures/0451-w14-before.json');
 for(const locale of ['ko','vi']){
  const file=`i18n/${locale}.json`,current=beforeViFill(file,json(file));
  for(const mutate of [
   o=>{o.v2steps.rc41.title+=' 오류';},
   o=>{delete o.v2steps.rc41.title;},
   o=>{o.v2steps.rc41.unregistered='미등록';},
   o=>{o.v2steps.rc41.cards.fool.extra='미등록';},
   o=>{o.v2steps.rc41.cards.fool=[];},
  ]){const copy=structuredClone(current);mutate(copy);assert.throws(()=>beforeRC41Copy(file,copy),/RC41 현재/);}
  const copy=structuredClone(current);copy.v2steps.title+=' 오류';
  const restored=beforeW14Copy(file,copy);
  assert.equal(restored.v2steps.title,copy.v2steps.title,'범위 밖 변조를 그대로 남긴다');
  assert.notDeepEqual(restored,before[file],'옛 범위 잠금이 빨개진다');
 }
});

test('RC41 134키 exact 분류·필수 strict, 허용 위반 추가 0, 다섯 규칙 검출 유지',()=>{
 const baseline=loadBaseline(),locks=loadLocks(),file='i18n/ko.json',rows=leaves(rc41Copy.ko,'/v2steps/rc41');
 assert.equal(labels.size,48);
 for(const {key}of rows){
  const kind=labels.has(key.slice('/v2steps/rc41/'.length))?'label':'sentence';
  assert.equal(baseline.files[file][key],kind,key);
  const scope={file,keyPrefix:key,exact:true};
  assert.equal(baseline.strict.filter(s=>s.file===file&&s.keyPrefix===key&&s.exact===true).length,1,key);
  assert.equal(locks.required.strict.filter(s=>s.file===file&&s.keyPrefix===key&&s.exact===true).length,1,key);
  assert.ok(!baseline.violations.some(v=>v.file===file&&v.key===key),key+' 허용 0');
  const changed=structuredClone(baseline);changed.strict=changed.strict.filter(s=>!(s.file===scope.file&&s.keyPrefix===scope.keyPrefix));
  assert.ok(lockErrors(changed,locks).some(e=>e.file===file&&e.keyPrefix===key),key+' strict 삭제 차단');
 }
 const hits=inspect('운·카드 → 물결 '+ '가'.repeat(46),'sentence',baseline.lexicon);
 for(const rule of ['ending','dot','arrow','metaphor','length'])assert.ok(hits.some(h=>h.rule===rule),rule);
});
