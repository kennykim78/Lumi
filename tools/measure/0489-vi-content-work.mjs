// 0489 번역 원본을 적용하는 재현 도구. 기존 생성기는 발견되지 않아 이번 회차에 추가했다.
// --check: 생성 결과 비교만. --write: 승인된 17팩과 manifest/캐시 버전만 재생성.
// 이전/현재 값만 허용하며 fixture나 기대 해시는 자동으로 갱신하지 않는다.
import {beforeKennyCopy} from './0548-kenny-copy.mjs'; // 0548 is reversed first
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {isMain} from '../_is-main.mjs';
import {beforeLegalTranslation} from './0600-legal-translation.mjs'; // 0600 is reversed first
import {beforeViContent,viContentRows,viContentLock} from './0489-vi-content-copy.mjs';
import {beforeViSajuZodiac} from './0500-vi-saju-zodiac.mjs';
import {beforeViTimeline} from './0501-vi-timeline.mjs';
import {beforeViFortuneFix} from './0503-vi-fortune-wording.mjs';
import {beforeViDailyPeople} from './0502-vi-daily-people.mjs';
const root=new URL('../../',import.meta.url);
const read=p=>beforeLegalTranslation(p,fs.readFileSync(new URL(p,root),'utf8'));
const json=p=>JSON.parse(read(p));
export function buildViContent(){
 const translations=json('tools/measure/fixtures/0489-vi-content-translations.json');
 assert.deepEqual(Object.keys(translations).sort(),Object.keys(viContentLock.counts).sort());
 const output=[];
 for(const [file,values] of Object.entries(translations)){
  const rows=viContentRows.filter(r=>r.file===file),path='content/vi/'+file;
  assert.equal(values.length,rows.length,file);
  const obj=beforeViContent(path,JSON.parse(beforeViSajuZodiac(path,beforeViTimeline(path,beforeViDailyPeople(path,beforeViFortuneFix(path,read(path))))))),ko=beforeKennyCopy('content/ko/'+file,json('content/ko/'+file));
  rows.forEach((r,i)=>{
   assert.equal(values[i],r.after,'0489 원본/잠금 불일치: '+file+' '+i);
   assert.equal(r.path.reduce((o,k)=>o?.[k],ko),r.ko,'0489 한국어 기준: '+file+' '+i);
   const p=[...r.path],k=p.pop();p.reduce((o,k)=>o[k],obj)[k]=values[i];
  });
  output.push({path,body:JSON.stringify(obj,null,2)+'\n'});
 }
 const versions=beforeViContent('content/vi/_versions.json',JSON.parse(beforeViSajuZodiac('content/vi/_versions.json',beforeViTimeline('content/vi/_versions.json',beforeViDailyPeople('content/vi/_versions.json',beforeViFortuneFix('content/vi/_versions.json',read('content/vi/_versions.json')))))));
 for(const r of viContentLock.versions)versions[r.key]=r.after;
 output.push({path:'content/vi/_versions.json',body:JSON.stringify(versions,null,2)+'\n'});
 beforeViContent('content/vi/_todo-manifest.json',json('content/vi/_todo-manifest.json'));
 output.push({path:'content/vi/_todo-manifest.json',body:JSON.stringify(viContentLock.manifest.after,null,2)+'\n'});
 return output;
}
if(isMain(import.meta.url)){
 assert.ok(process.argv.includes('--check')!==process.argv.includes('--write'),'--check 또는 --write 하나를 지정하세요.');
 const output=buildViContent(); // 전체 검증을 마친 뒤에만 쓴다.
 for(const {path,body} of output){
  if(process.argv.includes('--write'))fs.writeFileSync(fileURLToPath(new URL(path,root)),body);
  else assert.equal(read(path),body,'0489 생성물 불일치: '+path);
 }
 console.log('0489: '+viContentRows.length+' cells, '+output.length+' files '+(process.argv.includes('--write')?'written':'identical'));
}
