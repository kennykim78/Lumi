// Approved v2Art source layer. Exact current digest required; existing older locks stay unchanged.
import assert from 'node:assert/strict';
import {beforeViNightIfCurrent} from './0504-vi-night.mjs';
import {beforeTodayTalk} from './0539-today-talk.mjs';
import {beforeMeetCalendarSource} from './0494-meet-calendar-copy.mjs';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const v2ArtRows=JSON.parse(readFileSync(new URL('./fixtures/0487-v2-art-source.json',import.meta.url),'utf8'));
export const artHash=source=>createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex');
/* Kenny 12/16: 한국 v2Category4 켜기 — 그 한 줄만 되돌린 뒤 승인 해시와 견준다. */
const beforeCategory4Kr=(file,text)=>file==='locale/kr/config.json'?text.replace('"v2Category4": true','"v2Category4": false'):text;
/* Kenny 12/17: one back button on every screen. Revert only that block before the digest check. */
const beforeBack1217=(file,text)=>file==='web/screens/v2-today-steps.js'
  ?text.replace(/ {2}\/\* Same back button[\s\S]*?root\.appendChild\(headRow\);\n/,'  root.appendChild(head);\n'):text;
/* Kenny 12/17 10:19: today step 4 result screen (score header · 4 domain cards · time-of-day · lucky tiles) on branch today-result-1217.
   fixtures/0487-today-result-reverse.json = [new,old] text pairs of that branch change against main, one pair per diff hunk.
   Strict: first hunk absent = already the older source (pass through) · otherwise every hunk must match exactly once or it throws. */
const resultPairs=JSON.parse(readFileSync(new URL('./fixtures/0487-today-result-reverse.json',import.meta.url),'utf8'));
const beforeResult1217=(file,text)=>{
  if(file!=='web/screens/v2-today-steps.js')return text;
  /* The first pair adds the new imports, so its new text exists only in the result-screen source. A pure-deletion hunk's new text is bare context and also exists in the older source — never count it. */
  if(!text.includes(resultPairs[0][0]))return text;
  return resultPairs.reduce((t,[n,o],i)=>{
    assert.equal(t.split(n).length,2,'0487 today-result layer: hunk '+i+' is not present exactly once — '+file);
    return t.replace(n,()=>o);
  },text);
};
/* Kenny 12/17: work/school result screens on branch work-school-result-1217 (on top of today-result-1217).
   fixtures/0492-work-school-source-reverse.json = {file:[[new,old],…]} one pair per -U0 hunk against e8f18ef7.
   Strict: first hunk's new text absent = already the older source (pass through) · otherwise every hunk must match exactly once or it throws. Runs first (newest layer). */
const wsPairs=JSON.parse(readFileSync(new URL('./fixtures/0492-work-school-source-reverse.json',import.meta.url),'utf8'));
export const beforeWorkSchoolSource=(file,text)=>{
  const pairs=wsPairs[file];
  if(!pairs)return text;
  text=text.replaceAll('\r\n','\n');
  if(!text.includes(pairs[0][0]))return text;
  return pairs.reduce((t,[n,o],i)=>{
    assert.equal(t.split(n).length,2,'0492 work-school layer: hunk '+i+' is not present exactly once — '+file);
    return t.replace(n,()=>o);
  },text);
};
/* Kenny 12/17: 1:1 and group result screens on branch pair-group-result-1217 (on top of work-school-result-1217).
   fixtures/0493-pair-group-source-reverse.json = same shape as 0492 one, -U0 hunks against cfe03b6b. Strict, runs before the 0492 layer. */
const pgPairs=JSON.parse(readFileSync(new URL('./fixtures/0493-pair-group-source-reverse.json',import.meta.url),'utf8'));
export const beforePairGroupSource=(file,text)=>{
  const pairs=pgPairs[file];
  if(!pairs)return text;
  text=text.replaceAll('\r\n','\n');
  if(!text.includes(pairs[0][0]))return text;
  return pairs.reduce((t,[n,o],i)=>{
    assert.equal(t.split(n).length,2,'0493 pair-group layer: hunk '+i+' is not present exactly once — '+file);
    return t.replace(n,()=>o);
  },text);
};
export function beforeV2ArtSource(file,source) {
  source=beforeTodayTalk(file,source,{ifCurrent:true});
  source=beforeViNightIfCurrent(file,source);
  source=beforeMeetCalendarSource(file,source);
  source=beforeWorkSchoolSource(file,beforePairGroupSource(file,source));
  const row=v2ArtRows.find(row=>row.file===file);
  if(!row)return source;
  const normalized=beforeBack1217(file,beforeCategory4Kr(file,beforeResult1217(file,source.replaceAll('\r\n','\n'))));
  if(normalized===row.before)return normalized;
  assert.equal(artHash(normalized),row.afterSha256,'0487 approved source — 계산·시드·전송 보존 / 계산·시드·전송·저장 보존: '+file);
  return row.before;
}
