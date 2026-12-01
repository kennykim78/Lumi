// 독립 전후표를 통해 이전 발주/컴프와 현재 문구를 잇는다. 옛 값이 다르면 반드시 실패한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterW3Copy, beforeW3Copy } from './0451-w3-copy-expectations.mjs';
export const coupleRows = JSON.parse(readFileSync(new URL('./fixtures/0451-couple-copy.json', import.meta.url), 'utf8'));
export function afterCoupleCopy(key, oldText) {
  const r = coupleRows.find(r => r.key === key && !r.protectedW1);
  if (!r) return afterW3Copy(key, oldText);
  assert.equal(r.before, oldText, `W2 이전 글자 사슬이 끊겼다: ${key}`);
  return afterW3Copy(key, r.after);
}

// 이전 회차의 범위 밖 잠금은 W2의 독립 전후표를 검증한 뒤 이전 상태와 대조한다.
export function beforeCoupleCopy(file, value) {
  const copy = beforeW3Copy(file, value);
  for (const r of coupleRows.filter(r => r.file === file && !r.protectedW1)) {
    const path = file === 'i18n/ko.json' ? r.key.split('.') : [r.key];
    const last = path.pop();
    const parent = path.reduce((o, k) => o[k], copy);
    assert.equal(parent[last], r.after, `W2 현재 문구 불일치: ${r.key}`);
    if (r.before === null) delete parent[last];
    else parent[last] = r.before;
  }
  return copy;
}
