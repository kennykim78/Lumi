import test from 'node:test';
import {beforeRC41Copy} from './0455-rc41-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {w14Rows,beforeW14Copy,buildW14,beforeW14Source} from './0451-w14-copy.mjs';
import {audit,readDocuments,loadBaseline} from '../copy-plain.mjs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
test('W14 생성 바이트·범위 밖·자리표시자·vi 보존',()=>{
 assert.equal(w14Rows.length,33);
 const before=json('tools/measure/fixtures/0451-w14-before.json');
 for(const f of buildW14()){assert.equal(JSON.stringify(beforeRC41Copy(f.path,beforeCopy21(f.path,json(f.path))),null,2)+'\n',f.body,f.path);assert.ok(!f.body.includes('\r'));assert.deepEqual(beforeW14Copy(f.path,json(f.path)),before[f.path]);}
 const bad=structuredClone(before);bad['i18n/ko.json'].history.detailHelp+=' 오류';assert.throws(()=>buildW14(bad),/이전 값/);
 const corrupt=json('i18n/ko.json');corrupt.history.detailHelp+=' 오류';assert.throws(()=>beforeW14Copy('i18n/ko.json',corrupt),/현재 문구/);
});
test('W14 strict 위반·허용 증가 0',()=>{
 const b=loadBaseline(),result=audit(readDocuments(),b);assert.equal(result.ok,true,JSON.stringify({errors:result.errors,regressions:result.regressions}));
 assert.equal(result.findings.filter(f=>f.strict).length,0);
 for(const r of w14Rows){assert.ok(b.strict.some(s=>s.file===r.file&&s.keyPrefix===r.pointer&&s.exact),r.key);assert.ok(!b.violations.some(v=>v.file===r.file&&v.key===r.pointer),r.key);}
});
test('W14 소스 역변환: 표시 조각 이외 계산·시드·전송·저장 동작 불변',()=>{
 const locks=json('tools/measure/fixtures/0451-w14-source-lock.json');assert.equal(locks.length,5);
 for(const {file}of locks){assert.ok(beforeW14Source(file,read(file)));assert.throws(()=>beforeW14Source(file,read(file)+'\n// altered'),/W14 소스 조각|계산·시드·전송 보존/);}
});
