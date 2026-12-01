import {beforeW8Versions} from './0451-w8-copy.mjs';
import { beforeW6Copy } from './0451-w6-copy.mjs';
// W4 v1 문구 정정 생성기. 읽기만 하며 원본·이전 값·주소를 검증한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export function copyPath(key){
 assert.match(key,/^(?:[a-zA-Z][\w-]*|\[\d+\])(?:\[\d+\]|\.[a-zA-Z][\w-]*)*$/,'W4 주소 형식');
 return key.replace(/\[(\d+)\]/g,'.$1').replace(/^\./,'').split('.');
}
export function copyParent(value,key){
 const path=copyPath(key),last=path.pop();
 const parent=path.reduce((o,k)=>{assert.ok(o&&Object.hasOwn(o,k),'W4 주소 없음: '+key);return o[k];},value);
 assert.ok(parent&&Object.hasOwn(parent,last),'W4 주소 없음: '+key);
 assert.equal(typeof parent[last],'string','W4 문자열 아님: '+key);
 return {parent,last};
}
export const w4Rows=read('tools/measure/fixtures/0451-w4-copy.json');
export function afterW4Copy(file,key,oldText){
 const r=w4Rows.find(r=>r.file===file&&r.key===key);
 assert.ok(r,'W4 정정 없음: '+key);
 assert.equal(oldText,r.before,'W4 이전 글자 사슬: '+key);
 return r.after;
}
export function beforeW4Copy(file,value){
 const copy=beforeW6Copy(file,value);
 for(const r of w4Rows.filter(r=>r.file===file)){
  const {parent,last}=copyParent(copy,r.key);
  assert.equal(parent[last],r.after,'W4 현재 문구 불일치: '+r.key);parent[last]=r.before;
 }
 return copy;
}
export function buildW4(before=read('tools/measure/fixtures/0451-w4-before.json'),sources=['r5','r6'].map(r=>read('docs/copy-w4-1201-'+r+'-approved.json'))){
 const expected=sources.flatMap((source,i)=>Object.entries(source).flatMap(([file,cells])=>Object.entries(cells).map(([key,after])=>({round:['r5','r6'][i],file,key,after}))));
 assert.deepEqual(expected,w4Rows.map(({round,file,key,after})=>({round,file,key,after})),'W4 확정 원본과 독립 기대값');
 assert.equal(expected.length,470);
 assert.equal(new Set(expected.map(r=>r.file+'#'+r.key)).size,470);
 const values=structuredClone(before),changedPacks=new Set();
 for(const r of w4Rows){
  const {parent,last}=copyParent(values[r.file],r.key);
  assert.equal(parent[last],r.before,'W4 이전 값 불일치: '+r.key);
  assert.deepEqual([...r.before.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),[...r.after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),'W4 자리표시자: '+r.key);
  parent[last]=r.after;
  if(r.before!==r.after&&r.file.startsWith('content/ko/'))changedPacks.add(r.file.split('/').at(-1).replace('.json',''));
 }
 const versions=structuredClone(before.versions);
 for(const key of changedPacks){assert.ok(Number.isInteger(versions[key]));versions[key]++;}
 const files=Object.keys(before).filter(f=>f!=='versions').map(path=>({path,body:JSON.stringify(values[path],null,2)+'\n'}));
 files.push({path:'content/ko/_versions.json',body:JSON.stringify(versions,null,2)+'\n'});
 return {files,changedPacks:[...changedPacks]};
}
export function beforeW4Versions(current){
 const now=beforeW8Versions(current);
 const before=read('tools/measure/fixtures/0451-w4-before.json').versions;
 const expected=JSON.parse(buildW4().files.find(f=>f.path==='content/ko/_versions.json').body);
 assert.deepEqual(Object.keys(now),Object.keys(before),'W4 버전 키 차례');
 assert.deepEqual(now,expected,'W4 버전 전체');return structuredClone(before);
}
