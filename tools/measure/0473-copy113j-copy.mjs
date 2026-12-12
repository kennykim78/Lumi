// 11-3j(0473 — 리포트 팩 content/ko/report.json 의 forecast 71칸(week 35 · month 36) + lens 34칸(bond 17 · date 17) + 추가 잔여 6칸(summary 1 · strengths 1 · hero 4) = 111칸) 층.
// 구성: forecast.week.good 11 · mid 12 · caution 12 · month.good 12 · mid 12 · caution 12 + lens.bond good 5·mid 6·caution 6 · lens.date good 5·mid 6·caution 6 + summary.caution[3] · strengths.mid[1] · hero.good.action[4] · hero.mid.action[1·5] · hero.caution.action[4] — 합 111행. 예보·렌즈 문장이 기간별 관계 상태·갈등 원인·지속 기간을 계산한 예측처럼 읽히던 것을 점수와 무관한 실천 제안·조건문으로 사실대로 교정.
// 회차 하나 = fixture 하나(0473-copy113j.json) + 이 모듈. 앞 회차의 장부(0468 의 38칸·0469 의 121칸·0470 의 136칸·0471 의 218칸·0472 의 148칸 포함)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3j(이 층 · 팩 버전 1칸 report 15→14) → 11-3i(0472 · report 14→13) → 11-3h(0471 · report 13→12) → 11-3g(0470 · report 12→11) → 11-3f 나머지(0469 · report 11→10) → 11-3f 첫 조각(0468 · report 10→9) → 11-3d/e(0467) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(판정서 11-3j): lens.work.*(죽은 문구) · reasons.element.neutral[0..2] · dialogWhen[].when 과 판정서에 없는 칸은 건드리지 않았다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0473-copy113j.json',import.meta.url),'utf8'));
export const copy113jRows=fx.rows;
export const copy113jVersions=fx.versions;
export const copy113jPreserve=fx.preserve;
export const copy113jOverlaps=fx.overlaps;

export const parts113j=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113j(obj,key){return parts113j(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113j(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113j(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113j(file,value){
 const mine=new Set(copy113jRows.filter(r=>r.file===file).map(r=>'/'+parts113j(r.key).join('/')));
 return leaves113j(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113j(file,key,text){
 const r=copy113jRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3j 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113j(file,value){
 const copy=structuredClone(value);
 for(const r of copy113jRows.filter(r=>r.file===file)){
  const p=parts113j(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3j 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113jVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3j 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
