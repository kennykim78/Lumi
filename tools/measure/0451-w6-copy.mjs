import {beforeW8Copy} from './0451-w8-copy.mjs';
// R8 변경을 검증하고 W4 완료 상태로 역산한다. 기존 기대값을 재생성하지 않는다.
import assert from 'node:assert/strict';
import {strictKeys} from '../_strict-keys.mjs';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export const w6Rows=read('tools/measure/fixtures/0451-w6-copy.json');
export const w6Reductions=read('tools/measure/fixtures/0451-w6-baseline-reductions.json');
export function afterW6Copy(key,oldText){
 const row=w6Rows.find(r=>r.key===key);if(!row)return oldText;
 assert.equal(oldText,row.before,'W6 이전 글자 사슬: '+key);return row.after;
}
export function beforeW6Copy(file,value){
 const copy=beforeW8Copy(file,value);
 for(const r of w6Rows.filter(r=>r.file===file)){
  const path=r.key.split('.'),last=path.pop();const parent=path.reduce((o,k)=>o?.[k],copy);
  assert.equal(parent?.[last],r.after,'W6 현재 문구 불일치: '+r.key);
  if(r.before===null)delete parent[last];else parent[last]=r.before;
 }
 const before=read('tools/measure/fixtures/0451-w6-before.json')[file];
 // 신규 namespace만 제거한다. 기존 빈 객체는 보존한다.
 if(before)for(const k of Object.keys(copy))if(!Object.hasOwn(before,k)&&Object.keys(copy[k]).length===0)delete copy[k];
 return copy;
}
export function buildW6(before=read('tools/measure/fixtures/0451-w6-before.json'),approved=read('docs/copy-w6-1201-r8-approved.json')){
 const cells=Object.entries(approved).flatMap(([file,values])=>Object.entries(values).map(([key,after])=>({file,key,after})));
 assert.deepEqual(cells,w6Rows.map(({file,key,after})=>({file,key,after})),'W6 확정 원본과 기대값');
 const values=strictKeys(structuredClone(before),Object.keys(before),'0451-w6-copy.values');
 for(const r of w6Rows){
  const path=r.key.split('.'),last=path.pop();let parent=values[r.file];for(const part of path)parent=parent[part]??={};
  assert.equal(parent[last]??null,r.before,'W6 이전 값: '+r.key);
  if(r.before!==null)assert.deepEqual([...r.before.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),[...r.after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),'W6 자리표시자: '+r.key);
  parent[last]=r.after;
 }
 for(const r of w6Rows.filter(r=>r.before===null)){
  const path=r.key.split('.'),last=path.pop();let parent=values['i18n/vi.json'];for(const part of path)parent=parent[part]??={};
  assert.equal(parent[last],undefined,'W6 vi 기존 키 보존: '+r.key);parent[last]='[VI-TODO] '+r.after;
 }
 return [...new Set(w6Rows.map(r=>r.file)),'i18n/vi.json'].map(path=>({path,body:JSON.stringify(values[path],null,2)+'\n'})).concat({path:'content/ko/_versions.json',body:JSON.stringify(values.versions,null,2)+'\n'});
}
