import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bandCore,bandCoreHash,beforeBandCore,beforeBandCoreSource} from './0544-band-core.mjs';

const source=()=>readFileSync(new URL('../../'+bandCore.file,import.meta.url),'utf8');

test('0544 restores the exact old bytes and matches the object form',()=>{
 const now=source(),back=beforeBandCoreSource(bandCore.file,now);
 assert.equal(bandCoreHash(now),bandCore.afterSha256);
 assert.equal(bandCoreHash(back),bandCore.beforeSha256);
 assert.deepEqual(beforeBandCore(bandCore.file,JSON.parse(now)),JSON.parse(back));
 assert.deepEqual(beforeBandCore(bandCore.file,JSON.parse(back)),JSON.parse(back),'already reversed passes');
});

test('0544 rejects a partial change and leaves other files alone',()=>{
 const [next,old]=bandCore.reverse[0];
 const partial=JSON.parse(source().replace(next,()=>old));
 assert.throws(()=>beforeBandCore(bandCore.file,partial),/0544 registered lines/);
 const other={line:next};
 assert.equal(beforeBandCore('i18n/ko.json',other),other);
});
