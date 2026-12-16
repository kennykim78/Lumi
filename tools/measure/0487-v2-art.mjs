// Approved v2Art source layer. Exact current digest required; existing older locks stay unchanged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const v2ArtRows=JSON.parse(readFileSync(new URL('./fixtures/0487-v2-art-source.json',import.meta.url),'utf8'));
export const artHash=source=>createHash('sha256').update(source.replaceAll('\r\n','\n')).digest('hex');
export function beforeV2ArtSource(file,source) {
  const row=v2ArtRows.find(row=>row.file===file);
  if(!row)return source;
  const normalized=source.replaceAll('\r\n','\n');
  if(normalized===row.before)return normalized;
  assert.equal(artHash(normalized),row.afterSha256,'0487 approved source — 계산·시드·전송 보존 / 계산·시드·전송·저장 보존: '+file);
  return row.before;
}
