// 11-3h(0471 — 리포트 팩 content/ko/report.json 의 phases 204칸 + numPair 14칸 = 218칸) 층.
// 구성: phases.love 53 · phases.friend 54 · phases.work 52(= phases 159) + numPair 59(resonance 14 · harmony 15 · tension 15 · master 15) — 합 218행. 점수 구간이 오행 상생·상극·별자리 관계·띠의 합을 보장하지 않고, 생명수 홀짝·마스터수 분류가 성격·성과를 뜻하지 않는다는 사실대로 교정.
// 회차 하나 = fixture 하나(0471-copy113h.json) + 이 모듈. 앞 회차의 장부(0468 의 38칸·0469 의 121칸·0470 의 136칸 포함)는 한 바이트도 고치지 않는다.
// 되돌리기 사슬: 11-3h(이 층 · 팩 버전 1칸 report 13→12) → 11-3g(0470 · report 12→11) → 11-3f 나머지(0469 · report 11→10) → 11-3f 첫 조각(0468 · report 10→9) → 11-3d/e(0467) → 11-3c(0466) → 11-3b(0464) → 11-2(0463) → 11-1(0462) → 21번 → RC41 → W14.
// beforeCopy21 첫 줄이 이 층을 가장 먼저 부른다(W14 → W8 까지 한 줄로 닿는다).
// 제외(판정서 11-3h): phases.love.good.intro[0](0468 소유) · numPair.resonance.intro[0](0468 소유) · phases.work.mid.action[3] · phases.work.caution.action[5](유지) 와 판정서에 없는 칸은 건드리지 않았다.
// 엄격: 등록된 칸의 값은 before 아니면 after 여야 한다. 그 밖이면 터진다. 등록 밖은 그대로 통과한다.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const fx=JSON.parse(readFileSync(new URL('./fixtures/0471-copy113h.json',import.meta.url),'utf8'));
export const copy113hRows=fx.rows;
export const copy113hVersions=fx.versions;
export const copy113hPreserve=fx.preserve;
export const copy113hOverlaps=fx.overlaps;

export const parts113h=key=>key.replace(/\[(\d+)\]/g,'.$1').split('.').filter(Boolean);
export function getAt113h(obj,key){return parts113h(key).reduce((a,x)=>a?.[x],obj);}

// 대상 밖 값의 보존 지문: 잎(경로,값)을 문서 차례대로 모은 뒤 대상 경로만 빼고 JSON 으로 직렬화해 SHA-256.
export function leaves113h(x,p='',out=[]){
 if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))leaves113h(v,p+'/'+k,out);
 else out.push([p,x]);
 return out;
}
export function preservedLeaves113h(file,value){
 const mine=new Set(copy113hRows.filter(r=>r.file===file).map(r=>'/'+parts113h(r.key).join('/')));
 return leaves113h(value).filter(([p])=>!mine.has(p));
}

export function afterCopy113h(file,key,text){
 const r=copy113hRows.find(r=>r.file===file&&r.key===key);
 if(!r)return text;
 assert.ok(text===r.before||text===r.after,'11-3h 앞으로 가기 — 등록된 칸의 값이 before 도 after 도 아니다: '+key);
 return r.after;
}

export function beforeCopy113h(file,value){
 const copy=structuredClone(value);
 for(const r of copy113hRows.filter(r=>r.file===file)){
  const p=parts113h(r.key),k=p.pop(),parent=p.reduce((a,x)=>a?.[x],copy);
  const cur=parent?.[k];
  assert.ok(cur===r.after||cur===r.before,'11-3h 현재 문구: '+r.key);
  parent[k]=r.before;
 }
 for(const v of copy113hVersions.filter(v=>v.file===file)){
  const cur=copy[v.key];
  assert.ok(cur===v.after||cur===v.before,'11-3h 현재 버전: '+v.key+' '+cur);
  copy[v.key]=v.before;
 }
 return copy;
}
