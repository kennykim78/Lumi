import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beforeLegalAge} from './0545-legal-age.mjs';
import {dayRotation,beforeDayRotation,beforeDayRotationSource} from './0543-day-rotation.mjs';
const json=()=>JSON.parse(readFileSync(new URL('../../'+dayRotation.file,import.meta.url),'utf8'));

test('0543 undoes only the registered pack version bump',()=>{
 const v=dayRotation.version,now=JSON.parse(readFileSync(new URL('../../'+v.file,import.meta.url),'utf8'));
 assert.equal(now[v.key],v.after);
 assert.deepEqual(beforeDayRotation(v.file,now),{...beforeLegalAge(v.file,now),[v.key]:v.before}); // 0545 is reversed first
 const raw='{\n  "scenario": '+v.after+',\n  "delta": 4\n}\n';
 assert.equal(beforeDayRotationSource(v.file,raw),raw.replace(String(v.after),String(v.before)));
 assert.equal(beforeDayRotationSource('i18n/ko.json',raw),raw);
 const other={...now,[v.key]:v.after+1};
 assert.deepEqual(beforeDayRotation(v.file,other),beforeLegalAge(v.file,other),'unregistered number is left for older layers to reject');
});

test('0543 reverses only the registered lines and rejects any other edit',()=>{
 const now=json(),back=beforeDayRotation(dayRotation.file,now);
 assert.deepEqual(now,json(),'input is not mutated');
 assert.equal(dayRotation.appended.length,12);
 for(const a of dayRotation.appended)assert.equal(a.items.length,3,a.path);
 assert.equal(back.work.schoolLine,undefined);
 assert.deepEqual(beforeDayRotation(dayRotation.file,back),back,'already reversed passes');
 const edited=json();edited.work.mentFocus.focus.at(-1).copy+=' x';
 assert.throws(()=>beforeDayRotation(dayRotation.file,edited),/0543 appended/);
 const extra=json();extra.work.workDoFocus.present.push('x');
 assert.throws(()=>beforeDayRotation(dayRotation.file,extra),/0543 appended/);
 const school=json();school.work.schoolLine.good[0]+=' x';
 assert.throws(()=>beforeDayRotation(dayRotation.file,school),/0543 added/);
});
