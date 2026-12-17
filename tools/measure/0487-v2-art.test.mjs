import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {v2ArtRows,beforeV2ArtSource} from './0487-v2-art.mjs';
test('0487 exact source reversal, idempotence and mutation rejection for every changed source',()=>{
  assert.ok(v2ArtRows.length>=15);
  for(const row of v2ArtRows){
    const source=beforeViNight(row.file,readFileSync(new URL('../../'+row.file,import.meta.url),'utf8'));
    assert.equal(beforeV2ArtSource(row.file,source),row.before,row.file);
    assert.equal(beforeV2ArtSource(row.file,row.before),row.before,row.file);
    assert.throws(()=>beforeV2ArtSource(row.file,source+'\n// mutation'),/0487 approved source/,row.file);
  }
});
