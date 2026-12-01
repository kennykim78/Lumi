// W3의 독립 전후표. 이전 값이 다르면 새 값으로 조용히 치환하지 않는다.
import {afterW12Copy} from './0451-w12-copy.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeW4Copy } from './0451-w4-copy.mjs';
export const w3Rows = JSON.parse(readFileSync(new URL('./fixtures/0451-w3-copy.json', import.meta.url), 'utf8'));
export function afterW3Copy(key, oldText) {
  const row = w3Rows.find(r => r.key === key);
  if (!row) return afterW12Copy(key,oldText);
  assert.equal(oldText, row.before, `W3 이전 글자 사슬이 끊겼다: ${key}`);
  return afterW12Copy(key,row.after);
}
export function beforeW3Copy(file, value) {
  const copy = beforeW4Copy(file, value);
  for (const r of w3Rows.filter(r => r.file === file)) {
    const path = file === 'i18n/ko.json' ? r.key.split('.') : [r.key];
    const last = path.pop(), parent = path.reduce((o, k) => o[k], copy);
    assert.equal(parent[last], r.after, `W3 현재 문구 불일치: ${r.key}`);
    if (r.before === null) delete parent[last];
    else parent[last] = r.before;
  }
  return copy;
}
