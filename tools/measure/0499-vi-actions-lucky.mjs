import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
/** The vi actions and lucky packs were empty until 0499. Locks older than that see the original bytes. */
export const viPacks = [
  { path: 'content/vi/actions.json', before: '[]\n',
    afterSha256: '32159e0cdcf8506115f1e06610906ff2a823b7ed42d55182ac39ca32aeec672b' },
  { path: 'content/vi/lucky.json', before: '{\n  "colors": [],\n  "numbers": [],\n  "menus": []\n}\n',
    afterSha256: '0ee9c9fc51210317a37302b2cc64e4108756b0e794bfff8d59987c6156820221' },
];
export const viPackVersions = {
  path: 'content/vi/_versions.json',
  pairs: [['"actions": 1,', '"actions": 2,'], ['"lucky": 1,', '"lucky": 2,']],
};

export function beforeViPacks(file, source) {
  const pack = viPacks.find(p => p.path === file);
  if (pack) {
    if (source === pack.before) return source;
    assert.equal(hash(source), pack.afterSha256, '0499 registered vi pack: ' + file);
    return pack.before;
  }
  if (file === viPackVersions.path) {
    for (const [before, after] of viPackVersions.pairs) {
      if (source.includes(before)) continue;
      assert.equal(source.split(after).length, 2, '0499 registered vi pack version');
      source = source.replace(after, () => before);
    }
  }
  return source;
}
