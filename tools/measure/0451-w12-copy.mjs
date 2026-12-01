// R8 P2-1·P2-2 확정값을 검증한 뒤 W10 완료 상태로 역변환한다.
import {beforeW13Copy,beforeW13Source} from './0451-w13-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const json=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export const w12Rows=json('tools/measure/fixtures/0451-w12-copy.json');
export const w12Reductions=json('tools/measure/fixtures/0451-w12-baseline-reductions.json');
const before=json('tools/measure/fixtures/0451-w12-before.json');
const path=(file,key)=>file.includes('/_v2/')?[key]:key.split('.');
export function afterW12Copy(key,oldText){
 const r=w12Rows.find(r=>r.key===key);if(!r)return oldText;
 assert.equal(oldText,r.before,'W12 이전 글자 사슬: '+key);return r.after;
}
export function beforeW12Copy(file,value){
 const copy=beforeW13Copy(file,value);
 if(file==='content/ko/_versions.json'){assert.deepEqual(copy,before[file],'W12 버전 전체 불변');return copy;}
 for(const r of w12Rows.filter(r=>r.file===file||(file==='i18n/vi.json'&&r.file==='i18n/ko.json'))){
  const p=path(file,r.key),last=p.pop(),parent=p.reduce((o,k)=>o?.[k],copy);
  const old=file==='i18n/vi.json'?r.viBefore:r.before,now=file==='i18n/vi.json'?r.viAfter:r.after;
  assert.equal(parent?.[last]??null,now,'W12 현재 문구 불일치: '+r.key);
  if(old===null)delete parent[last];else parent[last]=old;
 }
 function prune(o,old){for(const k of Object.keys(o)){if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])){prune(o[k],old?.[k]);if(!Object.hasOwn(old??{},k)&&!Object.keys(o[k]).length)delete o[k];}}}
 if(before[file])prune(copy,before[file]);return copy;
}
export function buildW12(input=before,approved=json('docs/copy-w12-1201-approved.json')){
 assert.deepEqual(Object.entries(approved).flatMap(([file,cells])=>Object.entries(cells).map(([key,after])=>({file,key,after}))),w12Rows.map(({file,key,after})=>({file,key,after})),'W12 확정 원본');
 const out=structuredClone(input);
 for(const r of w12Rows)for(const file of [r.file,...(r.file==='i18n/ko.json'?['i18n/vi.json']:[])]){
  const p=path(file,r.key),last=p.pop();let parent=out[file];for(const k of p)parent=parent[k]??={};
  const old=file==='i18n/vi.json'?r.viBefore:r.before,after=file==='i18n/vi.json'?r.viAfter:r.after;
  assert.equal(parent[last]??null,old,'W12 이전 값: '+r.key);
  if(old!==null)assert.deepEqual([...old.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),[...after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),'W12 자리표시자');
  parent[last]=after;
 }
 return Object.entries(out).map(([path,v])=>({path,body:JSON.stringify(v,null,2)+'\n'}));
}
export function beforeW12Source(file,source){
 source=beforeW13Source(file,source);
 const lock=json('tools/measure/fixtures/0451-w12-source-lock.json').find(r=>r.file===file);if(!lock)return source;
 for(const [after,before]of lock.reverse){assert.equal(source.split(after).length,2,'W12 소스 조각: '+file);source=source.replace(after,before);}
 assert.equal(createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex'),lock.beforeSha256,'W12 계산·시드·전송 보존: '+file);return source;
}
