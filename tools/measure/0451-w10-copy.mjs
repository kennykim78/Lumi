// W10: 승인 전후표를 검증하고 W8 완료 상태로 되돌리는 시험 전용 사슬.
import {beforeW13BoardDOM} from './0451-w13-copy.mjs';
import {beforeW12Copy} from './0451-w12-copy.mjs';
import {beforeKoAriaDOM} from './0529-ko-aria.mjs';
import assert from 'node:assert/strict';
import {strictKeys} from '../_strict-keys.mjs';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export const w10Rows=read('tools/measure/fixtures/0451-w10-copy.json');
export const w10Reductions=read('tools/measure/fixtures/0451-w10-baseline-reductions.json');
export function afterW10Copy(file,key,oldText){
 const r=w10Rows.find(r=>r.file===file&&r.key===key);if(!r)return oldText;
 assert.equal(oldText,r.before,'W10 이전 글자 사슬: '+key);return r.after;
}
export function beforeW10Copy(file,value){
 const copy=beforeW12Copy(file,value);
 if(file==='content/ko/_versions.json'){
  assert.deepEqual(copy,read('tools/measure/fixtures/0451-w10-before.json').versions,'W10 버전 전체 불변');return copy;
 }
 if(!['i18n/ko.json','i18n/vi.json'].includes(file))return copy;
 for(const r of w10Rows){
  const parts=r.key.split('.'),last=parts.pop(),parent=parts.reduce((o,k)=>o?.[k],copy);
  const before=file==='i18n/vi.json'?r.viBefore:r.before,after=file==='i18n/vi.json'?r.viAfter:r.after;
  assert.equal(parent?.[last]??null,after,'W10 현재 문구 불일치: '+r.key);
  if(before===null)delete parent[last];else parent[last]=before;
 }
 return copy;
}
export function buildW10(before=read('tools/measure/fixtures/0451-w10-before.json'),approved=read('docs/copy-w10-1201-approved.json')){
 const cells=strictKeys(approved,Object.keys(approved),'0451-w10-copy.approved');
 assert.deepEqual(Object.entries(cells['i18n/ko.json']),w10Rows.map(r=>[r.key,r.after]),'W10 확정 원본');
 const values=structuredClone(before);
 for(const r of w10Rows)for(const file of ['i18n/ko.json','i18n/vi.json']){
  const parts=r.key.split('.'),last=parts.pop();let parent=values[file];for(const p of parts)parent=parent[p]??={};
  const old=file==='i18n/vi.json'?r.viBefore:r.before,after=file==='i18n/vi.json'?r.viAfter:r.after;
  assert.equal(parent[last]??null,old,'W10 이전 값: '+r.key);
  if(old!==null)assert.deepEqual([...old.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),[...after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort(),'W10 자리표시자');
  parent[last]=after;
 }
 return Object.entries(values).map(([path,value])=>({path:path==='versions'?'content/ko/_versions.json':path,body:JSON.stringify(value,null,2)+'\n'}));
}
// 기존 고정 SHA를 버리지 않는다. 승인된 새 노드와 안내만 검증 후 역변환한다.
export function beforeW10BoardDOM(serialized){
 const data=JSON.parse(beforeW13BoardDOM(beforeKoAriaDOM(serialized)));let removed=0;
 const expected=key=>w10Rows.find(r=>r.key===key)?.after;
 function visit(node){
  if(node.c.split(' ').includes('board-wrap-intro')){
   assert.equal(node.k.length,2,'W10 마무리 노드 수');assert.equal(node.k[0].tx,expected('board.wrapTitle'));
   assert.equal(node.k[1].tx,expected('board.wrapHelp'));removed++;return null;
  }
  const help=node.a['data-copy-help'];
  if(help){assert.ok(['board.cardHelp','board.aggregate.help'].includes(help));assert.equal(node.tx,expected(help));assert.equal(node.t,'p');assert.equal(node.k.length,0);removed++;return null;}
  for(const r of w10Rows.filter(r=>r.key.startsWith('board.emptySlot.'))){
   if(r.key.endsWith('.minHint')){const m=/^지금은 (\d+)명이어서 이 카드를 열 수 없어요\. 다른 카드를 보거나 친구를 더 초대해요\.$/.exec(node.tx);if(m)node.tx=r.before.replace('{members}',m[1]);}
   else if(node.tx===r.after)node.tx=r.before;
  }
  node.k=node.k.map(visit).filter(Boolean);return node;
 }
 for(const entry of data)entry.dom=visit(entry.dom);
 assert.ok(removed>0,'W10 역변환 관측 없음');return JSON.stringify(data);
}
