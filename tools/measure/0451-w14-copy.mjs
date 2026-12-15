// W14 안내 수정과 문구를 검증하고 W13 완료 상태로 되돌리는 시험 전용 사슬.
import {beforeRC41Copy} from './0455-rc41-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {beforeCopy112Source} from './0463-copy112-copy.mjs';
import {beforeCopy113oSource} from './0480-copy113o-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {strictKeys} from '../_strict-keys.mjs';
const json=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
export const w14Rows=json('tools/measure/fixtures/0451-w14-copy.json');
export const w14Reductions=json('tools/measure/fixtures/0451-w14-baseline-reductions.json');
const before=json('tools/measure/fixtures/0451-w14-before.json');
export function beforeW14Copy(file,value){
 const copy=beforeRC41Copy(file,beforeCopy21(file,value));
 if(!['i18n/ko.json','i18n/vi.json'].includes(file))return copy;
 for(const r of w14Rows){
  const p=r.key.split('.'),k=p.pop(),parent=p.reduce((o,k)=>o?.[k],copy),vi=file==='i18n/vi.json';
  assert.equal(parent?.[k]??null,vi?r.viAfter:r.after,'W14 현재 문구: '+r.key);
  const old=vi?r.viBefore:r.before;
  if(old===null)delete parent[k];else parent[k]=old;
 }
 // 새 키만 담던 묶음은 지운다(W13 완료 상태에는 없었다).
 for(const group of ['report.groupHelpMore','v2steps.reportHelp']){
  const p=group.split('.'),k=p.pop(),parent=p.reduce((o,k)=>o?.[k],copy);
  if(parent?.[k]&&!Object.keys(parent[k]).length)delete parent[k];
 }
 return copy;
}
export function buildW14(input=before,approved=json('docs/copy-w14-1201-approved.json')){
 const approvedFiles=strictKeys(approved,['i18n/ko.json'],'W14 승인 파일');
 assert.deepEqual(Object.entries(approvedFiles['i18n/ko.json']),w14Rows.map(r=>[r.key,r.after]),'W14 확정 원본');
 const out=structuredClone(input);
 for(const r of w14Rows)for(const file of ['i18n/ko.json','i18n/vi.json']){
  const p=r.key.split('.'),k=p.pop(),parent=p.reduce((o,k)=>o[k]??={},out[file]),vi=file==='i18n/vi.json',old=vi?r.viBefore:r.before,after=vi?r.viAfter:r.after;
  assert.equal(parent[k]??null,old,'W14 이전 값');
  if(old!==null)assert.deepEqual([...old.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]),[...after.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]),'W14 자리표시자');
  parent[k]=after;
 }
 return Object.entries(out).map(([path,value])=>({path,body:JSON.stringify(value,null,2)+'\n'}));
}
/* W14 뒤의 동작 변경(흐름 QA 3회차 #3·#9 · `2896006`) 되돌림 — [지금 조각, 앞 조각]. 조각마다 정확히 1번이 아니면 던진다. */
const AFTER_W14={'web/app.js':[
 /* 12/15 design_1215 첫 조각(플래그 v2Category4) — 홈 네 칸 · 회사 서랍 */
 ["  // 플래그 v2Category4 — 아래 네 칸을 네 분류(오늘의 운 · 회사와 학교 · 한 사람 · 모임)로. 꺼지면 앞 판 그대로.\n  const fourCategories = flag('v2Category4') === true;\n  const categoryTiles = fourCategories\n    ? ['bored', 'work', 'date', 'party']\n    : SITUATIONS.filter((s) => s.situation !== 'party').map((s) => s.situation);\n","  const categoryTiles = SITUATIONS.filter((s) => s.situation !== 'party').map((s) => s.situation);\n"],
 ["        categoryTiles,\n        fourCategories,\n","        categoryTiles,\n"],
 ["          // 「한 사람 궁합」은 친구·연인을 미리 정하지 않는다 — 궁합 문을 면 없이 연다.\n          if (fourCategories && situation === 'date' && flag(COUPLE_DOOR_FLAG) === true) {\n            trackSituationSelect(situation);\n            _situation = null;\n            location.hash = coupleDoorHash();\n            return;\n          }\n",''],
 ["      const mountWork = (drawers) => mountWorkEntry(formHost, { ...entryCtx, drawers }, {\n","      mountWorkEntry(formHost, entryCtx, {\n"],
 ["      // 플래그 v2Category4 — 서랍 속 문장은 결과 화면이 고르는 것과 같은 함수·같은 날짜로 뽑는다.\n      if (flag('v2Category4') === true) {\n        loadScenarioPack(getLanguage()).then((scenarioPack) => {\n          const person = { birth: getSelfBirth() };\n          const date = todayStr();\n          mountWork(['present', 'collab', 'decide', 'focus'].map((key) => {\n            const picked = pickWorkFocusContent(person, date, scenarioPack, workFocusKey([key]));\n            return { key, doText: picked.workDo, avoidText: picked.workAvoid };\n          }));\n        }, () => mountWork(null));\n      } else {\n        mountWork(null);\n      }\n",''],
 ["import { showIntro, introSeen } from './screens/intro.js';\n",''],
 ["  if (flag('introCards') && !introSeen()) await showIntro(root); // 첫 소개 3장(한 번만 · 건너뛰기) — 생일·나이 순서는 뒤 그대로\n",''],
 ["    cancel.addEventListener('click', () => {\n      onSettingsRowTap(moduleEl, rowKey);\n      if (row) row.focus({ preventScroll: true });\n    });\n","    cancel.addEventListener('click', () => onSettingsRowTap(moduleEl, rowKey));\n"],
 ["  if (!birth) return renderBirthGate();\n  const date = todayStr();\n  _todayRendered = { hash: location.hash, date };\n","  if (!birth) return renderBirthGate();\n"],
 ["getSelfBirthCal() }), date));\n","getSelfBirthCal() }), todayStr()));\n"],
 ["let _homeRenderedDate = null;\nlet _todayRendered = null;\n","let _homeRenderedDate = null;\n"],
 ["    if (document.visibilityState !== 'visible') return;\n    const renderedDate = hashPath() === '/' ? _homeRenderedDate\n      : (_todayRendered && _todayRendered.hash === location.hash ? _todayRendered.date : null);\n    if (!renderedDate || renderedDate === todayStr()) return;\n","    if (document.visibilityState !== 'visible' || hashPath() !== '/') return;\n    if (!_homeRenderedDate || _homeRenderedDate === todayStr()) return;\n"],
 ["  _todayRendered = null;\n  root.replaceChildren(render());\n","  root.replaceChildren(render());\n"],
]};
/* 리포트 날짜 줄바꿈 수정(12/13) 되돌림 — [지금 조각, 앞 조각]. 가장 새 것이라 먼저 되돌린다. */
const DATE_WRAP={
 'web/screens/v2-report-sections.js':[
  [`/* 날짜(YYYY-MM-DD)는 좁은 화면에서 하이픈 자리에서 갈린다 — 날짜만 한 덩어리로 묶는다(글자는 그대로). */
function keepDates(p) {
  const parts = p.textContent.split(/([0-9]{4}-[0-9]{2}-[0-9]{2})/);
  if (parts.length === 1) return p;
  p.textContent = '';
  parts.forEach((part, i) => {
    if (i % 2 === 0) { p.append(part); return; }
    const date = document.createElement('span');
    date.className = 'v2-report__date';
    date.textContent = part;
    p.append(date);
  });
  return p;
}

`,''],
  ["keepDates(line('t-body v2-report__line', l.text))","line('t-body v2-report__line', l.text)"],
 ],
 'public/assets/v2-report.css':[['.v2-report__date { white-space: nowrap; }\n','']],
};
export function beforeW14Source(file,source){
 const row=json('tools/measure/fixtures/0451-w14-source-lock.json').find(r=>r.file===file);if(!row)return source;
 source=source.replaceAll('\r\n','\n');
 for(const [after,previous]of DATE_WRAP[file]??[]){assert.equal(source.split(after).length,2,'리포트 날짜 조각: '+file);source=source.replace(after,()=>previous);}
 source=beforeCopy112Source(file,beforeCopy113oSource(file,source)); // 11-3o(0480)·11-2(0463) 소스 변경을 새 것부터 되돌린 뒤 기존 W14 잠금에 연결한다
 for(const [after,previous]of AFTER_W14[file]??[]){assert.equal(source.split(after).length,2,'W14 뒤 변경 조각: '+file);source=source.replace(after,()=>previous);}
 for(const [after,previous]of row.reverse){assert.equal(source.split(after).length,2,'W14 소스 조각: '+file);source=source.replace(after,()=>previous);}
 assert.equal(createHash('sha256').update(source).digest('hex'),row.beforeSha256,'W14 계산·시드·전송 보존(저장 동작 포함): '+file);
 return source;
}
