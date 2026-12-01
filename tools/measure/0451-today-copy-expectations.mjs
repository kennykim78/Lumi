// 시험 전용: 기존 컴프/발주의 글자도 검증하면서 W1 전후표로 소유권을 잇는다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
export const changes = JSON.parse(readFileSync(new URL('./fixtures/0451-today-copy.json', import.meta.url), 'utf8'));
export function afterTodayCopy(key, oldText) {
  const r = changes.find((r) => r.key === key);
  if (!r) return oldText;
  assert.equal(r.before, oldText, `W1 이전 글자 사슬이 끊겼다: ${key}`);
  assert.notEqual(r.after, r.before, `W1에 실제 변경이 없다: ${key}`);
  return r.after;
}
