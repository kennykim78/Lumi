import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
/** The vi fortune pack was `[]` until 0498. Locks older than that see the original bytes. */
export const viFortune = {
  path: 'content/vi/fortune.json',
  before: '[]\n',
  afterSha256: '779446a23c0679098c7d02c4e13a8de5352dc08e62c72c7eb6be1012d13545ef',
  version: { path: 'content/vi/_versions.json', before: '"fortune": 1,', after: '"fortune": 2,' },
};

export function beforeViFortune(file, source) {
  if (file === viFortune.path) {
    if (source === viFortune.before) return source;
    assert.equal(hash(source), viFortune.afterSha256, '0498 registered vi fortune pack');
    return viFortune.before;
  }
  if (file === viFortune.version.path) {
    const { before, after } = viFortune.version;
    if (source.includes(before)) return source;
    assert.equal(source.split(after).length, 2, '0498 registered vi fortune version');
    return source.replace(after, () => before);
  }
  return source;
}
