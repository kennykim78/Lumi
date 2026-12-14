// W13 표시 수정과 문구를 검증하고 W12 완료 상태로 되돌리는 시험 전용 사슬.
import {afterCopy21} from './0456-copy21-copy.mjs';
import {beforeMeetupNameBoardDOM} from './0481-meetupname-copy.mjs';
import {strictKeys} from '../_strict-keys.mjs';
import {w14Rows,beforeW14Copy,beforeW14Source} from './0451-w14-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const json=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export const w13Rows=json('tools/measure/fixtures/0451-w13-copy.json');
export const w13Reductions=json('tools/measure/fixtures/0451-w13-baseline-reductions.json');
const before=json('tools/measure/fixtures/0451-w13-before.json');
export function afterW13Copy(key,oldText){const r=w13Rows.find(r=>r.key===key);if(!r)return afterCopy21(key,oldText);assert.equal(oldText,r.before,'W13 이전 문구 사슬: '+key);return afterCopy21(key,r.after);}
export function beforeW13Copy(file,value){
 const copy=beforeW14Copy(file,value);
 if(file==='content/ko/_versions.json'){assert.deepEqual(copy,before[file],'W13 버전 전체 불변');return copy;}
 if(!['i18n/ko.json','i18n/vi.json'].includes(file))return copy;
 for(const r of w13Rows){const p=r.key.split('.'),k=p.pop(),parent=p.reduce((o,k)=>o?.[k],copy),vi=file==='i18n/vi.json';assert.equal(parent?.[k]??null,vi?r.viAfter:r.after,'W13 현재 문구: '+r.key);const old=vi?r.viBefore:r.before;if(old===null)delete parent[k];else parent[k]=old;}
 return copy;
}
export function buildW13(input=before,approved=json('docs/copy-w13-1201-approved.json')){
 assert.deepEqual(Object.entries(strictKeys(approved,['i18n/ko.json'],'W13.approved')['i18n/ko.json']),w13Rows.map(r=>[r.key,r.after]),'W13 확정 원본');
 const out=structuredClone(input);
 for(const r of w13Rows)for(const file of ['i18n/ko.json','i18n/vi.json']){const p=r.key.split('.'),k=p.pop(),parent=p.reduce((o,k)=>o[k],out[file]),vi=file==='i18n/vi.json',old=vi?r.viBefore:r.before,after=vi?r.viAfter:r.after;assert.equal(parent[k]??null,old,'W13 이전 값');if(old!==null)assert.deepEqual([...old.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]),[...after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]),'W13 자리표시자');parent[k]=after;}
 return Object.entries(out).map(([path,value])=>({path,body:JSON.stringify(value,null,2)+'\n'}));
}
export function beforeW13Source(file,source){
 source=beforeW14Source(file,source);
 const row=json('tools/measure/fixtures/0451-w13-source-lock.json').find(r=>r.file===file);if(!row)return source;
 for(const [after,before]of row.reverse){assert.equal(source.split(after).length,2,'W13 소스 조각: '+file);source=source.replace(after,before);}
 assert.equal(createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex'),row.beforeSha256,'W13 계산·시드·전송·저장 보존: '+file);return source;
}
export function beforeW13BoardDOM(serialized){
 const data=JSON.parse(beforeMeetupNameBoardDOM(serialized));// 0481 이 사슬 머리라 먼저 되돌린다
 function visit(n){for(const r of w14Rows.filter(r=>r.key.startsWith('board.')))if(n.tx===r.after)n.tx=r.before;for(const r of w13Rows.filter(r=>r.key.startsWith('board.emptySlot.')))if(n.tx===r.after)n.tx=r.before;for(const child of n.k)visit(child);}
 for(const row of data)visit(row.dom);return JSON.stringify(data);
}
