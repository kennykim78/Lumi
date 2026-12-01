// W6 시작 해시와 현재 파일을 비교한다. git/네트워크/파일 쓰기 없음.
// 실행: node tools/measure/0451-w6-integrity.mjs <시작 해시 JSON>
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {buildW6} from './0451-w6-copy.mjs';
import {beforeW8Copy} from './0451-w8-copy.mjs';
export function integrity(start){
 const root=fileURLToPath(new URL('../../',import.meta.url)),now={},crlf=[];
 for(const dir of ['web','tools','docs','content','i18n','engine','.Lumi_doc','_comp-import','api']){
  const walk=p=>{for(const e of readdirSync(resolve(root,p),{withFileTypes:true})){const path=p+'/'+e.name;if(e.isDirectory())walk(path);else now[path]=createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex');}};walk(dir);
 }
 const changed=Object.keys(now).filter(p=>now[p]!==start[p]),deleted=Object.keys(start).filter(p=>!Object.hasOwn(now,p));
 const protectedChanges=[...changed,...deleted].filter(p=>['engine/','api/','.Lumi_doc/','_comp-import/'].some(prefix=>p.startsWith(prefix)));
 for(const path of changed.filter(p=>/\.(?:js|mjs|json|md)$/.test(p)))if(readFileSync(resolve(root,path),'utf8').includes('\r'))crlf.push(path);
 assert.deepEqual(protectedChanges,[],'W6 보호 경로');assert.deepEqual(deleted,[],'W6 삭제');assert.deepEqual(crlf,[],'W6 LF');
 const generated=buildW6().map(f=>{assert.equal(JSON.stringify(beforeW8Copy(f.path,JSON.parse(readFileSync(resolve(root,f.path),'utf8'))),null,2)+'\n',f.body,f.path);return f.path;});
 return {changed,deleted,protectedChanges,crlf,generated};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 assert.ok(process.argv[2],'시작 해시 파일 필요');console.log(JSON.stringify(integrity(JSON.parse(readFileSync(process.argv[2],'utf8'))),null,2));
}
