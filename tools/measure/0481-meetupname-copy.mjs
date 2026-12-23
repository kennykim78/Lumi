// 0481 — 그룹 기능의 화면 이름 「케미」를 「모임 궁합」(두 사람 사이는 「궁합」)으로 바꾼 층. Kenny 확정.
// 구성: i18n ko·vi · content ko(chemistry·delta·legal·party) · content vi(delta·legal·party) 의 값 + 팩 버전.
// 키·식별자·라우트·저장 값 변화 0. 되돌리기 사슬: 0481(이 층) → 11-3o(0480) → … → 11번(0462).
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다. 앞 회차의 fixture 는 고치지 않는다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beforeEmptyRankCopy} from './0521-ko-empty-rank-copy.mjs';
import {beforeLegalAge} from './0545-legal-age.mjs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0481-meetupname.json',import.meta.url),'utf8'));
export const meetupNameRows=fx.rows;
export const meetupNameVersions=fx.versions;
export const meetupNamePreserve=fx.preserve;

// 앞으로 가기 — 앞 회차 fixture 의 글자를 지금 글자로 옮긴다(i18n/ko.json 의 점 표기 키). 다르면 터진다.
export function afterMeetupName(key,text){
 const r=meetupNameRows.find(r=>r.file==='i18n/ko.json'&&r.path.join('.')===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'0481 앞으로 가기 — 등록된 키의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

// 보드 DOM 직렬화의 글자를 이 층 이전으로 되돌린다(고정 sha 를 버리지 않는다). board.* 칸의 글자와 정확히 같은 노드 글자·접근 이름만.
export function beforeMeetupNameBoardDOM(serialized){
 const rows=meetupNameRows.filter(r=>r.file==='i18n/ko.json'&&r.path[0]==='board'&&r.path.length>1);
 const data=JSON.parse(serialized);
 const visit=n=>{for(const r of rows)if(n.tx===r.after){n.tx=r.before;break;}for(const r of rows)if(n.a?.['aria-label']===r.after){n.a['aria-label']=r.before;break;}for(const c of n.k)visit(c);};
 for(const row of data)visit(row.dom);
 return JSON.stringify(data);
}

export function beforeMeetupName(file,value){
 // 127 sits after this layer: put its earlier sentences back first.
 const copy=structuredClone(beforeEmptyRankCopy(file,beforeLegalAge(file,value)));
 for(const r of meetupNameRows.filter(r=>r.file===file)){
  const p=[...r.path],k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  // 사전 전체가 아니라 일부 묶음만 넘기는 앞 회차 시험이 있다 — 그 묶음이 없으면 건드릴 것이 없다.
  if(parent===undefined||parent[k]===undefined)continue;
  assert.ok(parent[k]===r.after||parent[k]===r.before,'0481 현재 문구: '+r.path.join('.'));
  parent[k]=r.before;
 }
 for(const v of meetupNameVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'0481 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
