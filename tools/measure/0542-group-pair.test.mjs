// Source reversal and rollout boundaries only; no browser/layout measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupPairRows, groupPairHash, beforeGroupPair } from './0542-group-pair.mjs';
import { beforeNewHome } from './0546-new-home.mjs';
const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('0542 restores registered LF source exactly and rejects unrelated edits', () => {
  for (const [file, row] of Object.entries(groupPairRows)) {
    const source = beforeNewHome(file, read(file)), old = beforeGroupPair(file, source); // newer layers are reversed first
    assert.ok(!source.includes('\r'), file);
    assert.equal(groupPairHash(old), row.beforeSha256, file);
    assert.equal(beforeGroupPair(file, old), old);
    assert.equal(beforeGroupPair(file, source, { ifCurrent: true }), old);
    assert.equal(beforeGroupPair(file, 'unrelated', { ifCurrent: true }), 'unrelated');
    assert.throws(() => beforeGroupPair(file, source + ' '), /0542 registered/);
    assert.throws(() => beforeGroupPair(file, source.replace(row.reverse[0][0], 'unregistered')), /0542 registered/);
  }
  assert.equal(beforeGroupPair('engine/seed.js', 'untouched'), 'untouched');
});

test('0542 turns the pair game on in kr only and adds Korean pair copy only', () => {
  assert.equal(JSON.parse(read('locale/kr/config.json')).features.v2GroupPair, false); // Kenny rejected this game 12/22
  assert.notEqual(JSON.parse(read('locale/vn/config.json')).features.v2GroupPair, true);
  const file = 'content/ko/_talk/group-talk.json', current = JSON.parse(read(file)), old = JSON.parse(beforeGroupPair(file, read(file)));
  for (const [key, value] of Object.entries(old)) assert.equal(current[key], value, key);
  assert.ok(Object.keys(current).filter(key => !Object.hasOwn(old, key)).every(key => key.startsWith('pair.') || /^q\.(praise|habit|odd|same)\.\d\./.test(key))); // q.*: later group questions (web/groupTalk.test.js)
  const pairKeys = pack => Object.keys(pack).filter(key => key.startsWith('pair.')).sort();
  assert.deepEqual(pairKeys(JSON.parse(read('content/vi/_talk/group-talk.json'))), pairKeys(current));
  assert.match(read('web/flags.js'), /v2GroupPair: false/);
  assert.doesNotMatch(read('web/groupPair.js'), /Math\.random|Date\.now|localStorage|sessionStorage|fetch\(/);
});
