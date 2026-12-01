// W8 원본·기대값 사슬. 현재값을 검증한 뒤 W6 완료 상태로 역산한다.
import {beforeW10Copy} from './0451-w10-copy.mjs';
import assert from 'node:assert/strict';
import {strictKeys} from '../_strict-keys.mjs';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export const w8Rows=read('tools/measure/fixtures/0451-w8-copy.json');
export const w8Reductions=read('tools/measure/fixtures/0451-w8-baseline-reductions.json');
export const w8Path=(file,key)=>file.includes('/_v2/')?[key]:key.replace(/\[(\d+)\]/g,'.$1').replace(/^\./,'').split('.');
export function afterW8Copy(file,key,oldText){
 const r=w8Rows.find(r=>r.file===file&&r.key===key);if(!r)return oldText;
 assert.equal(oldText,r.before,'W8 이전 글자 사슬: '+key);return r.after;
}
export function beforeW8Versions(current){
 const now=beforeW10Copy('content/ko/_versions.json',current);
 const before=read('tools/measure/fixtures/0451-w8-before.json').versions,expected=structuredClone(before);
 for(const key of ['discovery','scenario','lead'])expected[key]++;
 assert.deepEqual(Object.keys(now),Object.keys(before),'W8 버전 키 차례');
 assert.deepEqual(now,expected,'W8 버전 전체');return structuredClone(before);
}
export function beforeW8Copy(file,value){
 if(file==='content/ko/_versions.json')return beforeW8Versions(value);
 const copy=beforeW10Copy(file,value);
 if(file==='i18n/vi.json'){
  assert.equal(copy.join.readyHelp,'[VI-TODO] '+w8Rows.find(r=>r.key==='join.readyHelp').after,'W8 vi 신규 문구');
  delete copy.join.readyHelp;return copy;
 }
 for(const r of w8Rows.filter(r=>r.file===file)){
  const parts=w8Path(file,r.key),last=parts.pop(),parent=parts.reduce((o,k)=>o?.[k],copy);
  assert.equal(parent?.[last],r.after,'W8 현재 문구 불일치: '+r.key);
  if(r.before===null)delete parent[last];else parent[last]=r.before;
 }
 return copy;
}
export function buildW8(before=read('tools/measure/fixtures/0451-w8-before.json'),approved=read('docs/copy-w8-1201-approved.json')){
 const cells=Object.entries(approved).flatMap(([file,values])=>Object.entries(values).map(([key,after])=>({file,key,after})));
 assert.deepEqual(cells,w8Rows.toSorted((a,b)=>Object.keys(approved).indexOf(a.file)-Object.keys(approved).indexOf(b.file)).map(({file,key,after})=>({file,key,after})),'W8 확정 원본과 기대값');
 const values=strictKeys(structuredClone(before),Object.keys(before),'0451-w8-copy.values');
 for(const r of w8Rows){
  const parts=w8Path(r.file,r.key),last=parts.pop();let parent=values[r.file];for(const p of parts)parent=parent[p]??={};
  assert.equal(parent[last]??null,r.before,'W8 이전 값: '+r.key);
  if(r.before!==null)assert.deepEqual([...r.before.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),[...r.after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),'W8 자리표시자: '+r.key);
  parent[last]=r.after;
 }
 assert.equal(values['i18n/vi.json'].join.readyHelp,undefined,'W8 기존 vi 보존');
 values['i18n/vi.json'].join.readyHelp='[VI-TODO] '+values['i18n/ko.json'].join.readyHelp;
 for(const key of ['discovery','scenario','lead'])values.versions[key]++;
 return Object.entries(values).map(([path,value])=>({path:path==='versions'?'content/ko/_versions.json':path,body:JSON.stringify(value,null,2)+'\n'}));
}
