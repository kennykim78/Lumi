// Approved v2Art source layer. Exact current digest required; existing older locks stay unchanged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const v2ArtRows=JSON.parse(readFileSync(new URL('./fixtures/0487-v2-art-source.json',import.meta.url),'utf8'));
export const artHash=source=>createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex');
/* Kenny 12/16: 한국 v2Category4 켜기 — 그 한 줄만 되돌린 뒤 승인 해시와 견준다. */
const beforeCategory4Kr=(file,text)=>file==='locale/kr/config.json'?text.replace('"v2Category4": true','"v2Category4": false'):text;
/* Kenny 12/17: one back button on every screen. Revert only that block before the digest check. */
const beforeBack1217=(file,text)=>file==='web/screens/v2-today-steps.js'
  ?text.replace(/ {2}\/\* Same back button[\s\S]*?root\.appendChild\(headRow\);\n/,'  root.appendChild(head);\n'):text;
export function beforeV2ArtSource(file,source) {
  const row=v2ArtRows.find(row=>row.file===file);
  if(!row)return source;
  const normalized=beforeBack1217(file,beforeCategory4Kr(file,source.replaceAll('\r\n','\n')));
  if(normalized===row.before)return normalized;
  assert.equal(artHash(normalized),row.afterSha256,'0487 approved source — 계산·시드·전송 보존 / 계산·시드·전송·저장 보존: '+file);
  return row.before;
}
