// 11-2(0463 — 이름 없는 상대의 문장 주어 · 조건 풀 5칸 · 결과 머리·저장 안내) 층.
// 회차 하나 = fixture 하나(0463-copy112.json) + 이 모듈. 앞 회차의 장부는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 18→17(이 층) → 17→16(0462 beforeCopy11) → 21번 → RC41 → W14. beforeCopy21 첫 줄이 이 층을 먼저 부른다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
// 새 i18n 키(before = null)는 되돌릴 때 삭제한다. 소스(web/app.js)는 조각마다 정확히 1번 있어야 되돌린다(아니면 터진다).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import { beforeViPartnerSentences } from './0507-vi-partner-sentences.mjs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0463-copy112.json',import.meta.url),'utf8'));
export const copy112Rows=fx.rows;
export const copy112Version=fx.versions;
export const copy112Overlaps=fx.overlaps;

const parts=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.');
export function getAt112(obj,key){return parts(key).reduce((a,x)=>a?.[x],obj);}

export function afterCopy112(file,key,text){
 const r=copy112Rows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-2 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy112(file,value){
 const copy=structuredClone(value);
 const mine=copy112Rows.filter(r=>r.file===file);
 for(const r of mine){
  const p=parts(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k]??null;
  assert.ok(cur===r.after||cur===r.before,'11-2 현재 문구: '+r.key);
  if(r.before===null)delete parent[k];else parent[k]=r.before;
 }
 if(file===copy112Version.file){
  const cur=copy[copy112Version.key];
  assert.ok(cur===copy112Version.after||cur===copy112Version.before,'11-2 현재 버전: '+cur);
  copy[copy112Version.key]=copy112Version.before;
 }
 return copy;
}

/* web/app.js 의 11-2 변경 — [지금 조각, 이전 조각]. 조각마다 정확히 1번이 아니면 던진다. 이 되돌림은 W14 소스 잠금(해시) 앞에 선다. */
export const COPY112_SOURCE={'web/app.js':[
 ["/* 문장 속 상대 이름 — 닉네임이 비었거나 공백이면 「이 사람」(i18n). 표시·복사 전용이며 저장 닉네임·Person·ID·캐시키에는 쓰지 않는다. */\nfunction sentencePersonName(nickname) {\n  if (getLanguage() !== 'ko') return nickname || t('people.anonymous');\n  return (typeof nickname === 'string' ? nickname.trim() : '') || t('people.sentenceSubject');\n}\n\nfunction resolveMentText(text, name) {\n","function resolveMentText(text, name) {\n"],
 ["resolveMentText(pickMentField(mentCell, ['line', 'copy']), sentencePersonName(partnerName))","resolveMentText(pickMentField(mentCell, ['line', 'copy']), partnerName || t('people.anonymous'))"],
 ["resolveMentText(pickMentField(mentCell, ['copy', 'line']), sentencePersonName(partnerName))","resolveMentText(pickMentField(mentCell, ['copy', 'line']), partnerName || t('people.anonymous'))"],
 ["actionMentSection('friend', scenarioPack, sentencePersonName(partnerName),","actionMentSection('friend', scenarioPack, partnerName || t('people.anonymous'),"],
 ["name: t('curious.headerName', { name: sentencePersonName(raw.nickname) }),","name: t('curious.headerName', { name: displayName }),"],
 ["body: resolveMentText(tempBody, sentencePersonName(raw.nickname)) },","body: resolveMentText(tempBody, displayName) },"],
 ["const ment = cell ? resolveMentText(cell.line, sentencePersonName(fresh.nickname)) : '';","const ment = cell ? resolveMentText(cell.line, displayName) : '';"],
]};
export function beforeCopy112Source(file,source){
 source=beforeViPartnerSentences(file,source,{ifCurrent:true});
 const pieces=COPY112_SOURCE[file];if(!pieces)return source;
 source=source.replaceAll('\r\n','\n');
 for(const [after,previous]of pieces){assert.equal(source.split(after).length,2,'11-2 소스 조각: '+file);source=source.replace(after,()=>previous);}
 return source;
}
