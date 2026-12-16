// 0489: 번역을 엄격하게 확인한 뒤 기존 content 잠금이 읽던 값으로 되돌린다.
// 제품 파일에 쓰지 않는다. 기존 회차의 기대값과 해시는 그대로 둔다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
export const viContentRows=json('./fixtures/0489-vi-content-fill.json');
export const viContentLock=json('./fixtures/0489-vi-content-lock.json');
const at=(o,p)=>p.reduce((v,k)=>v?.[k],o);
const rowsFor=file=>viContentRows.filter(r=>'content/vi/'+r.file===file);
export function beforeViContent(file,value){
 const rows=rowsFor(file);
 if(file==='content/vi/_todo-manifest.json'){
  assert.ok(JSON.stringify(value)===JSON.stringify(viContentLock.manifest.after)||JSON.stringify(value)===JSON.stringify(viContentLock.manifest.before),'0489 현재 manifest');
  return structuredClone(viContentLock.manifest.before);
 }
 if(!rows.length&&file!=='content/vi/_versions.json')return value;
 const copy=structuredClone(value);
 for(const r of rows){
  const p=[...r.path],k=p.pop(),parent=at(copy,p);
  assert.ok(parent&&(parent[k]===r.after||parent[k]===r.before),'0489 현재 문구: '+file+' '+r.path.join('.'));
  parent[k]=r.before;
 }
 if(file==='content/vi/_versions.json')for(const r of viContentLock.versions){
  assert.ok(copy[r.key]===r.after||copy[r.key]===r.before,'0489 현재 버전: '+r.key);
  copy[r.key]=r.before;
 }
 return copy;
}
// 이미 옛 회차로 되돌린 값에는 적용하지 않는다. 현재 번역이 있으면 전체 등록 칸을 검증한다.
export function beforeViContentIfCurrent(file,value){
 if(file==='content/vi/_versions.json')return viContentLock.versions.some(r=>value?.[r.key]===r.after)?beforeViContent(file,value):value;
 if(file==='content/vi/_todo-manifest.json')return beforeViContent(file,value);
 return rowsFor(file).some(r=>at(value,r.path)===r.after)?beforeViContent(file,value):value;
}
