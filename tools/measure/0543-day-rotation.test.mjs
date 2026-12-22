import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dayRotation,beforeDayRotation} from './0543-day-rotation.mjs';
const json=()=>JSON.parse(readFileSync(new URL('../../'+dayRotation.file,import.meta.url),'utf8'));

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
