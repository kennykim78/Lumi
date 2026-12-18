import test from 'node:test';
import {beforeMeetupName} from './0481-meetupname-copy.mjs';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {copy112Rows,copy112Version,copy112Overlaps,afterCopy112,beforeCopy112,beforeCopy112Source,COPY112_SOURCE,getAt112} from './0463-copy112-copy.mjs';
import {copy11Rows} from './0462-copy11-copy.mjs';
import {beforeCopy113b} from './0464-copy113b-copy.mjs';
import {beforeCopy113m} from './0478-copy113m-copy.mjs';
import {beforeCopy21} from './0456-copy21-copy.mjs';
import {resolveParticles} from '../../locale/ko/particles.js';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
// 0481(「케미」→「모임 궁합」·「궁합」)이 사슬 머리라 먼저 되돌려, 이 층과 그 아래 층이 만든 상태를 본다.
const rawJson=p=>JSON.parse(read(p));
const json=p=>beforeMeetupName(p,rawJson(p));
const SC='content/ko/scenario.json',I18N='i18n/ko.json',VER='content/ko/_versions.json',APP='web/app.js';
const holders=s=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]);
const plain=json('tools/copy-plain.baseline.json');
const LEX=plain.lexicon.map(e=>new RegExp(e.pattern,'u'));
const FILES={[SC]:()=>json(SC),[I18N]:()=>json(I18N)};

// app.js 의 sentencePersonName 을 소스에서 잘라 그대로 실행한다(복사본이 아니라 제품 본문). ko/vi 는 인자로 바꾼다.
function loadSentencePersonName(lang){
 const src=read(APP),i=src.indexOf('function sentencePersonName(');
 assert.ok(i>=0,'sentencePersonName 이 소스에 있다');
 const j=src.indexOf('\n}\n',i)+3;
 const ko=json(I18N);
 const t=k=>k.split('.').reduce((a,x)=>a?.[x],ko);
 return new Function('getLanguage','t',src.slice(i,j)+'\nreturn sentencePersonName;')(()=>lang,t);
}
const fill=(text,name)=>resolveParticles(String(text).replace(/\{(?:A|NAME)\}/g,name||''));

test('11-2 M1: 행 9칸(조건 5칸 line + copy 1 + i18n 3) · 현재 값 == after · 버전 18 · 새 키 before=null',()=>{
 assert.equal(copy112Rows.length,9);
 const seen=new Set();
 for(const r of copy112Rows){
  assert.ok(FILES[r.file],r.file);
  const k=r.file+'#'+r.key;assert.ok(!seen.has(k),'키 중복: '+k);seen.add(k);
  assert.equal(getAt112(FILES[r.file](),r.key),r.after,r.key);
  assert.notEqual(r.before,r.after,r.key);
 }
 assert.equal(copy112Rows.filter(r=>r.before===null).map(r=>r.key).join(),'people.sentenceSubject');
 assert.equal(beforeCopy113b(VER,beforeCopy113m(VER,json(VER)))[copy112Version.key],18,'11-3b(19)를 되돌린 값이 11-2 의 18');
 assert.deepEqual([copy112Version.before,copy112Version.after],[17,18]);
});

test('11-2 M2: mentWhen 배열 길이·차례·when·salt(키 모양) 불변 · 등록 밖 칸은 바이트 그대로',()=>{
 const sc=json(SC),back=beforeCopy112(SC,sc);
 assert.equal(sc.friend.mentWhen.length,5);
 assert.equal(sc.friend.mentWhen.length,back.friend.mentWhen.length);
 sc.friend.mentWhen.forEach((c,i)=>{assert.deepEqual(c.when,back.friend.mentWhen[i].when,'when '+i);assert.deepEqual(Object.keys(c),Object.keys(back.friend.mentWhen[i]),'키 '+i);});
 const flat=(o,p='')=>Object.entries(o).flatMap(([k,v])=>v&&typeof v==='object'?flat(v,p+k+'.'):[[p+k,v]]);
 const mine=new Set(copy112Rows.filter(r=>r.file===SC).map(r=>r.key.replace(/\[(\d+)\]/g,'.$1')));
 const a=Object.fromEntries(flat(sc)),b=Object.fromEntries(flat(back));
 assert.deepEqual(Object.keys(a),Object.keys(b));
 for(const k of Object.keys(a))if(!mine.has(k))assert.equal(a[k],b[k],'범위 밖 보존: '+k);
 const ko=json(I18N),kb=beforeCopy112(I18N,ko);
 const fa=Object.fromEntries(flat(ko)),fb=Object.fromEntries(flat(kb));
 const gone=Object.keys(fa).filter(k=>!(k in fb));
 assert.deepEqual(gone,['people.sentenceSubject'],'새 키 하나만 사라진다');
 for(const k of Object.keys(fb))if(!copy112Rows.some(r=>r.file===I18N&&r.key===k))assert.equal(fa[k],fb[k],'i18n 범위 밖 보존: '+k);
 assert.equal(ko.curious.flowHeader,kb.curious.flowHeader,'flowHeader 는 이번 범위 밖(손대지 않음)');
});

test('11-2 M3: 조건 5칸 — 「{A}와/과」 한 번 · 조사 표식은 그것 하나 · 따옴표 안 글자 == copy · 해요체 · 어휘 0 · 「니다」 0',()=>{
 const sc=json(SC);
 sc.friend.mentWhen.forEach((c,i)=>{
  assert.deepEqual(holders(c.line),['{A}'],'자리표시 '+i);
  assert.equal(c.line.split('{A}와/과').length,2,'「{A}와/과」 1회 '+i);
  assert.ok(c.line.startsWith('오늘 궁합으로 보면 {A}와/과'),i);
  assert.ok(c.line.includes('"'+c.copy+'"'),'따옴표 안 글자 == copy: '+i);
  assert.ok(!c.line.includes('·'),i);
  for(const re of LEX)assert.ok(!re.test(c.line),i+' 어휘 '+re.source.slice(0,20));
  for(const s of c.line.split(/(?<=[.!?])\s+/).filter(Boolean)){
   assert.ok([...s].length<=45,i+' '+[...s].length+'자: '+s);
   assert.ok(!/니다\.?$/.test(s),i+' 「니다」: '+s);
  }
 });
});

test('11-2 M4: 문장 주어 — 빈 값·공백·받침 있음/없음·실제 「이름 없음」·vi 폴백',()=>{
 const f=loadSentencePersonName('ko');
 for(const v of ['','   ','\t\n',null,undefined])assert.equal(f(v),'이 사람',JSON.stringify(v));
 assert.equal(f(' 민수 '),'민수');
 assert.equal(f('지훈'),'지훈');
 assert.equal(f('이름 없음'),'이름 없음','실제로 그렇게 지은 닉네임은 바꾸지 않는다(표시명 문자열 비교 금지)');
 const vi=loadSentencePersonName('vi');
 assert.equal(vi('An'),'An');
 assert.equal(vi(''),json(I18N).people.anonymous,'vi 는 기존 폴백');
 // 조사: 받침 없음 → 와 · 받침 있음 → 과 · 「이 사람」 → 과(람 받침)
 const line=json(SC).friend.mentWhen[0].line;
 assert.ok(fill(line,f('민수')).includes('민수와 잘'));
 assert.ok(fill(line,f('지훈')).includes('지훈과 잘'));
 assert.ok(fill(line,f('')).includes('이 사람과 잘'));
 assert.ok(fill(line,f('이름 없음')).includes('이름 없음과 잘'));
 assert.ok(!fill(line,f('')).includes('이름 없음'),'빈 닉네임이면 관리용 표시명이 문장에 안 나온다');
});

test('11-2 M5: 조사 표식 잔존 0 — 기본 ment 8칸 + 조건 5칸(line·copy) × 이름 4종',()=>{
 const sc=json(SC),f=loadSentencePersonName('ko');
 const cells=[...sc.friend.ment,...sc.friend.mentWhen];
 assert.equal(cells.length,13);
 let n=0;
 for(const c of cells)for(const text of [c.line,c.copy])for(const name of ['',' ','민수','지훈']){
  const out=fill(text,f(name));n+=1;
  assert.ok(!/\{[^{}]*\}/.test(out),'자리표시 잔존: '+out);
  assert.ok(!/은\/는|이\/가|을\/를|와\/과|\(이\)랑|\(으\)로|아\/야/.test(out),'조사 표식 잔존: '+out);
 }
 assert.equal(n,13*2*4);
 const basePack=sc.friend.ment.filter(c=>/\{A\}\(이\)랑|\{A\}와\/과는/.test(c.line)).length;
 assert.ok(basePack>=1,'기본 풀에 이름 뒤 조사 쌍 칸이 있다(이 사람이랑 확인 대상)');
 for(const c of sc.friend.ment)if(/\{A\}\(이\)랑/.test(c.line))assert.ok(fill(c.line,f('')).includes('이 사람이랑'),c.line);
});

test('11-2 M6: 미매치 폴백 — 조건이 안 맞으면 기본 풀(ment)에서 고르고 길이·결정론 그대로',async()=>{
 const {pickActionMentCell}=await import('../../web/actionMent.js');
 const {hashSeed}=await import('../../engine/seed.js');
 const sc=json(SC);
 const seed=hashSeed('ment:friend:a|b:2026-12-11');
 const none=pickActionMentCell('friend',sc,seed,{zodiac:'none',element:'none',star:'none'});
 assert.ok(sc.friend.ment.includes(none),'미매치 → base 셀(참조 동일)');
 const again=pickActionMentCell('friend',sc,seed,{zodiac:'none',element:'none',star:'none'});
 assert.equal(none,again);
 const hit=pickActionMentCell('friend',sc,seed,{zodiac:'samhap'});
 assert.equal(hit,sc.friend.mentWhen[0]);
});

test('11-2 M7: beforeCopy112 — 되돌림 · 이미 before 도 받는다 · 낯선 값은 터진다 · 새 키 삭제 · 버전 18→17 · 19 는 터진다',()=>{
 const sc=json(SC),back=beforeCopy112(SC,sc);
 for(const r of copy112Rows.filter(r=>r.file===SC))assert.equal(getAt112(back,r.key),r.before,r.key);
 assert.deepEqual(beforeCopy112(SC,back),back);
 const bad=structuredClone(sc);bad.friend.mentWhen[2].line+=' 오류';
 assert.throws(()=>beforeCopy112(SC,bad),/11-2 현재 문구/);
 const ko=json(I18N),kb=beforeCopy112(I18N,ko);
 assert.equal(kb.people.sentenceSubject,undefined);
 assert.ok(!('sentenceSubject' in kb.people));
 assert.equal(kb.curious.headerName,'{name}의 오늘');
 assert.deepEqual(beforeCopy112(I18N,kb),kb,'이미 before 여도 받는다(삭제된 새 키 포함)');
 const bad2=structuredClone(ko);bad2.curious.saveNudge+=' 오류';
 assert.throws(()=>beforeCopy112(I18N,bad2),/11-2 현재 문구/);
 const v=beforeCopy113b(VER,beforeCopy113m(VER,json(VER))),vb=beforeCopy112(VER,v); // 11-3b 를 먼저 되돌린 18
 assert.equal(vb[copy112Version.key],17);
 assert.deepEqual({...vb,[copy112Version.key]:18},v,'버전 한 칸만 다르다');
 assert.throws(()=>beforeCopy112(VER,{...v,[copy112Version.key]:19}),/11-2 현재 버전/);
 const other={a:1};assert.deepEqual(beforeCopy112('content/ko/fortune.json',other),other);
 assert.notEqual(beforeCopy112('content/ko/fortune.json',other),other);
});

test('11-2 M8: afterCopy112 — before → after · after → after · 낯선 값은 터진다 · 등록 밖은 통과',()=>{
 for(const r of copy112Rows){
  assert.equal(afterCopy112(r.file,r.key,r.before),r.after);
  assert.equal(afterCopy112(r.file,r.key,r.after),r.after);
  assert.throws(()=>afterCopy112(r.file,r.key,'다른 글'),/before 도 after 도 아니다/,r.key);
 }
 assert.equal(afterCopy112(SC,'no.such.key','다른 글'),'다른 글');
});

test('11-2 M9: 사슬 18→17→16 — beforeCopy21 의 머리가 11-2 → 11-1 순으로 이어진다',()=>{
 const sc=beforeCopy21(SC,json(SC));
 for(const r of copy112Rows.filter(r=>r.file===SC))assert.equal(getAt112(sc,r.key),r.before,r.key);
 for(const r of copy11Rows)assert.equal(getAt112(sc,r.key),r.before,r.key);
 const v=beforeCopy21(VER,json(VER));
 assert.equal(v.scenario,16,'버전 18→17→16');
 const ko=beforeCopy21(I18N,json(I18N));
 assert.ok(!('sentenceSubject' in ko.people));
 assert.equal(ko.curious.headerName,'{name}의 오늘');
 // 11-2 를 건너뛰면 11-1 은 18 을 거부한다(이음이 필요했던 이유)
 return import('./0462-copy11-copy.mjs').then(m=>assert.throws(()=>m.beforeCopy11(VER,json(VER)),/11번 현재 버전/));
});

test('11-2 M10: 소스 — 7조각 각 1번 · 되돌리면 옛 호출 · 끼어든 조각은 터진다 · 대체어는 저장 경로에 없다',()=>{
 const src=read(APP);
 assert.equal(COPY112_SOURCE[APP].length,7);
 const back=beforeCopy112Source(APP,src);
 assert.ok(!back.includes('sentencePersonName'),'되돌린 소스에는 새 함수가 없다');
 assert.equal(src.split('sentencePersonName(').length-1,9,'정의 1 + 호출 8 (작업 54·58: 친구 결과의 리포트·초대 버튼)');
 assert.throws(()=>beforeCopy112Source(APP,src+'\n'+COPY112_SOURCE[APP][1][0]),/11-2 소스 조각/);
 assert.throws(()=>beforeCopy112Source(APP,src.replace('sentencePersonName(raw.nickname)','sentencePersonName(raw.other)')),/11-2 소스 조각/);
 assert.equal(beforeCopy112Source('web/other.js','x'),'x');
 // 저장·ID·캐시키 줄에는 대체어가 들어가지 않는다
 for(const line of src.split('\n')){
  if(/people\.sentenceSubject/.test(line))assert.ok(/sentencePersonName|sentenceSubject'\)\s*;?\s*$|\|\| t\('people\.sentenceSubject'\)/.test(line),line);
  if(/sentencePersonName\(/.test(line)&&!/function sentencePersonName/.test(line))assert.ok(!/memo\(|hashSeed\(|localStorage|savePerson|id:|cacheKey/.test(line)||/actionMentSection/.test(line),'저장·시드 줄: '+line.trim());
 }
});

test('11-2 M11: 키 겹침 — 앞 장부(0451·0455·0456·0462)의 행 키와 겹침 0 · overlaps 와 같다',()=>{
 const dir=new URL('./fixtures/',import.meta.url);
 const mine=new Set(copy112Rows.map(r=>r.file+'#'+r.key));
 const hit=[];
 const walk=(x,out)=>{if(Array.isArray(x))x.forEach(y=>walk(y,out));else if(x&&typeof x==='object'){if(typeof x.key==='string'&&typeof x.file==='string')out.push(x.file+'#'+x.key);for(const v of Object.values(x))walk(v,out);}};
 for(const f of readdirSync(dir))if(/^(0451|0455|0456|0462).*\.json$/.test(f)){
  const out=[];walk(JSON.parse(readFileSync(new URL(f,dir),'utf8')),out);
  for(const k of out)if(mine.has(k))hit.push(f+' '+k);
 }
 assert.deepEqual(hit,copy112Overlaps);
 assert.deepEqual(copy112Overlaps,[]);
});
