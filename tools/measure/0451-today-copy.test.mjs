import { beforeW4Versions } from './0451-w4-copy.mjs';
import { afterW3Copy } from './0451-w3-copy-expectations.mjs';
import { beforeCoupleCopy } from './0451-couple-copy-expectations.mjs';
import test from 'node:test';
import { beforeLanes1224c } from './0563-lanes-1224b.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdirSync, mkdtempSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { changes } from './0451-today-copy-expectations.mjs';
import { ROOT, leaves, audit, readDocuments, loadBaseline, sentences, complete } from '../copy-plain.mjs';
import { keyAmendRows, applyKeyAmend } from './0295-pack-amend.mjs';
import { splitKeyAmendAddr } from './0253-pack-seat.mjs';
import { todayShareSentence } from '../../web/v2Share.js';
import { stepFourTexts, summaryText } from '../../web/screens/v2-today-steps.js';
import { FINAL_BY_AGREE_BAND } from '../../web/v2StepKeys.js';
import { MAJORS } from '../../engine/tarot2/ontology.js';
import { themeFor } from '../../engine/tarot2/spread.js';
const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const json = (p) => JSON.parse(read(p));
const before = json('tools/measure/fixtures/0451-today-before.json');
const hash = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
const step = json('content/ko/_v2/step.json');

// 계속 쓰는 문서 셋은 원본 보호 대상이 아니다: 감독의 질문·결정 장부(KENNY) · 감독의 현재 상태 장부(STATE · 판정마다 고친다) · 매트릭스(생성물 · tools/comp-coverage-matrix.test.mjs 가 지킨다).
const LIVING_DOCS = new Set(['supervisor/KENNY.md', 'supervisor/STATE.md','lumi-comp-coverage-matrix.md'].map((p) => '.Lumi_doc/' + p));

// 0451(21번) 이후 도착하는 새 판정서(.Lumi_doc/supervisor/ 바로 아래 NNNN-order|report-*.md, 번호 ≥ 0451)는 원본이 아니라 새로 쌓이는 장부다.
// 이미 보호하는(0450 이하) 판정서를 고치거나 지우면 지금처럼 빨강이다. 해시를 갱신하는 방식은 도착마다 다시 빨개져 택하지 않는다.
// A local file excluded in .git/info/exclude: it exists only on this machine, so it is not part of the protected originals.
const RECORDED_DOCS = new Set(['.Lumi_doc/design.md', '.Lumi_doc/lumi-comp-extraction-incidents.md']);
const LOCAL_ONLY = new Set(['.Lumi_doc/yeona-plan-integrated.html']);
const isNewVerdict = (path) => {
  const m = /^\.Lumi_doc\/supervisor\/(\d{4})-(order|report)-[^/]+\.md$/.exec(path);
  return !!m && Number(m[1]) >= 451;
};

function protectedHash(dir, root = ROOT) {
  const rows = [];
  const walk = (p) => {
    for (const entry of readdirSync(join(root, p), { withFileTypes: true })) {
      const path = p + '/' + entry.name;
      // 이 위치의 하위 디렉터리만 */ 무시 대상이다. README·.gitignore와 다른 원본은 유지한다.
      if (p === '.Lumi_doc/design-handoff' && entry.isDirectory()) continue;
      if (LIVING_DOCS.has(path) || LOCAL_ONLY.has(path)) continue;
      if (isNewVerdict(path)) continue;
      if (entry.isSymbolicLink()) throw new Error('보호 범위의 심볼릭 링크: ' + path);
      if (entry.isDirectory()) walk(path);
      else {
        const bytes = readFileSync(join(root, path));
        // 12/24 Kenny: two documents' recorded additions are undone by their exact registered blocks (0563, 0566); any other edit still shows.
        rows.push([path, createHash('sha256').update(RECORDED_DOCS.has(path) ? beforeLanes1224c(path, bytes.toString('utf8')) : bytes).digest('hex')]);
      }
    }
  };
  walk(dir);
  return hash(rows.sort(([a], [b]) => a.localeCompare(b, 'en')));
}

test('W1 범위: step 65 + 타로 44 + i18n 5; 나머지 키·값·배열 차례 불변', () => {
  assert.equal(changes.length, 114);
  for (const [file, count] of [['content/ko/_v2/step.json',65],['content/ko/_v2/tarot.json',44],['i18n/ko.json',5]]) {
    const rows = changes.filter(r=>r.file===file);
    assert.equal(rows.length,count);
    const now = leaves(beforeCoupleCopy(file, json(file)));
    assert.equal(hash(now.map(r=>[r.key,r.type])),before.schema[file],file);
    const changed = new Map(rows.map(r=>[file==='i18n/ko.json'?'/v2steps/'+r.key.slice(8):'/'+r.key,r]));
    assert.equal(hash(now.filter(r=>!changed.has(r.key))),before.untouched[file],`${file} 범위 밖 값`);
    for(const r of now.filter(r=>changed.has(r.key)))assert.equal(r.value,changed.get(r.key).after,r.key);
  }
  const picked = MAJORS.flatMap(card=>['up','rev'].map(o=>`tarot.${card.id}.${o}.${themeFor(card,'today').axis}`));
  assert.deepEqual(changes.filter(r=>r.file.endsWith('/tarot.json')).map(r=>r.key).sort(),picked.sort());
});

test('W1 결론 14셀: 같은 비교 범위, 중립/미정 분기, 보장 표현 0', () => {
  let count=0;
  for (const [agree,bands] of Object.entries(FINAL_BY_AGREE_BAND)) for (const [band,key] of Object.entries(bands)) {
    const copy=stepFourTexts(step,{today:{favor:band==='null'?null:{band}},final:{agree}});
    assert.equal(copy.final,step[key]);
    assert.match(copy.final,/오늘 운과 (?:이 두 카드|둘째, 셋째 카드)의 궁합만/,key);
    assert.equal(sentences(copy.final).length,5);
    assert.ok(!/모두 좋아|그대로 믿|무엇을 고르든|잘 풀려/.test(copy.final+copy.interp),key);
    assert.match(copy.interp,/불이나 물 같은 분류/);
    if(band==='neutral'||band==='null')assert.match(copy.final,/정하지 않아요|알 수 없어요/);
    else if(agree==='open')assert.match(copy.final,/좋지도 나쁘지도 않아요/);
    count++;
  }
  assert.equal(count,14);
});

test('W1 소유권: 독립 전후표 == 정정 원본 == 디스크; 잘못된 현재 키/옛 값은 차단', () => {
  const rows=keyAmendRows(['0451-today']);
  const expected=changes.filter(r=>r.file!=='i18n/ko.json');
  assert.deepEqual(rows.map(r=>[r.key,r.was,r.text]),expected.map(r=>[r.key,r.before,r.after]));
  assert.deepEqual(splitKeyAmendAddr(rows).kept,rows);
  assert.throws(()=>splitKeyAmendAddr([{key:'step.missing.1',order:'0451-today'}]),/현재 키 공간/);
  for(const r of rows) {
    assert.equal(json(expected.find(x=>x.key===r.key).file)[r.key],afterW3Copy(r.key,r.text));
    assert.throws(()=>applyKeyAmend({[r.key]:'다른 옛 문장입니다.'},[r]),/지금/);
  }
});

test('W1 strict: 재작성 전 셀과 유지한 자리 라벨 3셀을 정확히 검사하며 회귀 검출', () => {
  const b=loadBaseline(), docs=readDocuments();
  const current=audit(docs,b);
  assert.equal(current.ok,true);
  for(const r of changes) {
    const key=r.file==='i18n/ko.json'?'/v2steps/'+r.key.slice(8):'/'+r.key;
    assert.ok(b.strict.some(s=>s.file===r.file&&s.keyPrefix===key&&s.exact===true),key);
    assert.ok(!b.violations.some(v=>v.file===r.file&&v.key===key));
  }
  for (const seat of [1, 2, 3]) {
    const key = '/step.position-cardName.' + seat;
    assert.ok(b.strict.some((s) => s.file === 'content/ko/_v2/step.json' && s.keyPrefix === key && s.exact === true), key);
  }
  docs.find(d=>d.file==='content/ko/_v2/step.json').value['step.final.2']='운·카드 → 모두 좋은 날';
  const bad=audit(docs,b);
  assert.ok(bad.regressions.some(r=>r.key==='/step.final.2'&&r.rule==='ending'));
  assert.ok(bad.regressions.some(r=>r.key==='/step.final.2'&&r.rule==='dot'));
});

test('W1 공유: 첫 완결문만 사용; 화면 원문에 존재; 긴 문장/자리표시 차단', () => {
  for(const [key,text] of Object.entries(step).filter(([k])=>k.startsWith('step.final.'))) {
    const short=todayShareSentence(text);
    assert.ok(text.startsWith(short+' '),key); assert.ok(complete(short),key);
    assert.ok([...short].length<=32,key); assert.equal(sentences(short).length,1);
  }
  for(const bad of ['', '완결문 없음', '{name}에게 물어봐요.', '가'.repeat(46)+'요.'])assert.throws(()=>todayShareSentence(bad));
  assert.equal(summaryText(['제목','확인해요.']), '제목\n확인해요.');
});

test('W1 보호: 엔진과 .Lumi_doc 원본 파일 해시 불변', () => {
  for(const [dir,expected] of Object.entries(before.protected)) {
    assert.equal(protectedHash(dir),expected,dir);
  }
});

test('W1 보호: 버전 키 차례 유지', () => {
  const old=before.versions,now=beforeW4Versions(json('content/ko/_versions.json'));
  assert.deepEqual(Object.keys(now),Object.keys(old));
  for(const k of Object.keys(old))assert.equal(now[k],old[k]+(k==='tarot'?3:0),k);
});

test('W9 보호 범위: 무시된 handoff 추가는 통과, 원본 추가·변조·삭제는 검출', () => {
  const base = join(ROOT, '_workspace/0451-copy');
  mkdirSync(base, { recursive: true });
  const root = mkdtempSync(join(base, 'w9-protected-'));
  const originals = ['.Lumi_doc/source.md', '.Lumi_doc/design-handoff/README.md', '.Lumi_doc/design-handoff/.gitignore', '.Lumi_doc/spec-v2/design-handoff/source.md'];
  for (const file of originals) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), 'original\n');
  }
  const beforeHash = protectedHash('.Lumi_doc', root);
  mkdirSync(join(root, '.Lumi_doc/design-handoff/screen/nested'), { recursive: true });
  writeFileSync(join(root, '.Lumi_doc/design-handoff/screen/nested/comp.html'), 'artifact\n');
  assert.equal(protectedHash('.Lumi_doc', root), beforeHash);
  for (const file of originals) {
    writeFileSync(join(root, file), 'changed\n');
    assert.notEqual(protectedHash('.Lumi_doc', root), beforeHash, file);
    writeFileSync(join(root, file), 'original\n');
    const absent = join(root, 'removed-original');
    renameSync(join(root, file), absent);
    assert.notEqual(protectedHash('.Lumi_doc', root), beforeHash, file);
    renameSync(absent, join(root, file));
  }
  writeFileSync(join(root, '.Lumi_doc/design-handoff/new-source.md'), 'new original\n');
  assert.notEqual(protectedHash('.Lumi_doc', root), beforeHash);
});
