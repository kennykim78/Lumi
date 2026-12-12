// 11-3o(0480 — 저장 리포트의 「받은 것」 줄을 완결 문장으로) 층.
// 구성: content/ko/_v2/report.json report.r_input.1 1칸 + i18n ko·vi 의 새 묶음 v2steps.reportReceived(birth·hour).
// 팩 버전 변화 0: _v2 팩은 _versions.json 에 항목이 없다(web/v2Pack.js 머리).
// 되돌리기 사슬: 11-3o(이 층) → 11-3n(0479) → … → 11번(0462). beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 새 묶음은 없거나 등록한 값 그대로여야 한다. 등록 밖은 그대로 통과한다.
// 키 표기: content/ko/_v2 의 키는 점이 든 평평한 키 하나다(분해하지 않는다).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0480-copy113o.json',import.meta.url),'utf8'));
export const copy113oRows=fx.rows;
export const copy113oVersions=fx.versions;
export const copy113oAdded=fx.added;
export const copy113oPreserve=fx.preserve;
export const copy113oOverlaps=fx.overlaps;

// 화면 소스 되돌림 — fixture source 의 [지금 조각, 앞 조각]. 조각마다 정확히 1번이 아니면 던진다(W14 소스 잠금이 부른다).
export function beforeCopy113oSource(file,source){
 const pieces=fx.source[file];if(!pieces)return source;
 source=source.replaceAll('\r\n','\n');
 for(const [after,previous]of pieces){assert.equal(source.split(after).length,2,'11-3o 소스 조각: '+file);source=source.replace(after,()=>previous);}
 return source;
}

export function beforeCopy113o(file,value){
 const copy=structuredClone(value);
 for(const r of copy113oRows.filter(r=>r.file===file)){
  const cur=copy[r.key];
  assert.ok(cur===r.after||cur===r.before,'11-3o 현재 문구: '+r.key);
  copy[r.key]=r.before;
 }
 for(const a of copy113oAdded.filter(a=>a.file===file)){
  const cur=copy[a.parent]?.[a.key];
  if(cur===undefined)continue;
  assert.deepEqual(cur,a.value,'11-3o 새 묶음: '+a.parent+'.'+a.key);
  delete copy[a.parent][a.key];
 }
 return copy;
}
