import {beforeV2ArtSource} from './0487-v2-art.mjs';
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
 /* 12/16 design_1213 시안 3-a — 홈 인사 아래 「오늘 내 운」 한 줄(이 시안이 더한 app.js 세 조각) */
 ["        // RC42 시안: 인사 아래 「오늘 내 운」 한 줄(누르는 자리 아님).\n        todayLine: homeTodayLine(),\n",''],
 [`/** RC42 시안 — 홈 「오늘 내 운」 한 줄의 밴드. 입력은 오늘 면(renderV2TodayStepsRoute)과 같다. 생일이 없거나 못 읽으면 null(줄 없음). */
function homeTodayLine() {
  try {
    const birth = getSelfBirth();
    if (!birth) return null;
    const rawHour = getSelfBirthHour();
    const hour = typeof rawHour === 'number' ? rawHour : undefined;
    return todayLineBand(v2PersonOf({ birth, hour, cal: getSelfBirthCal() }), todayStr());
  } catch {
    return null;
  }
}

`,''],
 ["import { todayLineBand } from './homeTodayLine.js';\n",''],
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
 'public/assets/v2-report.css':[['.v2-report__date { white-space: nowrap; }\n',''],
  [`
/* 240px: four pillars in two columns; ten-god table gives its row names their own line so values are not broken letter by letter. */
@media (max-width: 279px) {
  .v2-report__section { padding-inline: var(--space-sm); }
  .v2-report__pillars { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .v2-report__pillar { height: auto; min-height: 64px; padding: var(--space-xs); text-align: center; }
  .v2-report__natal-grid { column-gap: var(--space-xs); grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .v2-report__natal-grid[data-cols="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .v2-report__natal-rowname { grid-column: 1 / -1; }
  .v2-report__natal-rowname:empty { display: none; }
  .v2-report__ten-god, .v2-report__stage { font-size: var(--v2-text-micro-size); }
}
`,'']],
};
/* 12/16 design_1213 시안 4 — 긴 이름 모임은 역할 카드 1열(boardView.js · base.css). W14 잠금 행이 없는 파일이라 행 검사 앞에서 되돌린다. */
const AFTER_1213={
 'web/boardView.js':[
  ["grid.className = hasLongName(board, labels) ? 'board-roles board-roles--single' : 'board-roles';","grid.className = 'board-roles';"],
  [`/* 시안(design-1213) — 2열 칸은 320 폭에서 한글 7자 남짓이라, 긴 이름이 하나라도 있으면 1열로 편다.
 *   한글 · 한자 = 5, 영문 · 숫자 = 3 으로 어림해 30 이상(한글 6자 · 영문 10자)이면 긴 이름. 정수로 세는 것은 0.6 을
 *   10번 더하면 6 에 못 미치기 때문. 이름 리졸버가 없으면 2열 그대로. */
const LONG_NAME_WEIGHT = 30;
function hasLongName(board, labels) {
  const nameOf = (labels.seating || labels.topChemi || labels.ranking || {}).nameOf;
  const ids = (board && board.seatingPlan) || [];
  if (typeof nameOf !== 'function') return false;
  return ids.some((id) => [...String(nameOf(id) || '')].reduce((sum, ch) => sum + (ch.charCodeAt(0) < 128 ? 3 : 5), 0) >= LONG_NAME_WEIGHT);
}

`,''],
 ],
 'public/assets/base.css':[
  ["/* 긴 이름이 있는 모임 — 낱말 중간에서 끊기지 않게 1열(boardView.js hasLongName). */\n.board-roles--single { grid-template-columns: minmax(0, 1fr); }\n",''],
 ],
};
export function beforeW14Source(file,source){
 source=beforeV2ArtSource(file,source);
 if(AFTER_1213[file]){source=source.replaceAll('\r\n','\n');for(const [after,previous]of AFTER_1213[file]){assert.equal(source.split(after).length,2,'1213 뒤 변경 조각: '+file);source=source.replace(after,()=>previous);}}
 const row=json('tools/measure/fixtures/0451-w14-source-lock.json').find(r=>r.file===file);if(!row)return source;
 source=source.replaceAll('\r\n','\n');
 for(const [after,previous]of DATE_WRAP[file]??[]){assert.equal(source.split(after).length,2,'리포트 날짜 조각: '+file);source=source.replace(after,()=>previous);}
 source=beforeCopy112Source(file,beforeCopy113oSource(file,source)); // 11-3o(0480)·11-2(0463) 소스 변경을 새 것부터 되돌린 뒤 기존 W14 잠금에 연결한다
 for(const [after,previous]of AFTER_W14[file]??[]){assert.equal(source.split(after).length,2,'W14 뒤 변경 조각: '+file);source=source.replace(after,()=>previous);}
 for(const [after,previous]of row.reverse){assert.equal(source.split(after).length,2,'W14 소스 조각: '+file);source=source.replace(after,()=>previous);}
 assert.equal(createHash('sha256').update(source).digest('hex'),row.beforeSha256,'W14 계산·시드·전송 보존(저장 동작 포함): '+file);
 return source;
}
