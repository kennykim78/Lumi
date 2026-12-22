// Day-rotation pack growth (work/school focus lines, school headline). Test-only exact reversal; older ledgers stay unchanged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

export const dayRotation = JSON.parse(readFileSync(new URL('./fixtures/0543-day-rotation.json', import.meta.url), 'utf8'));

export function beforeDayRotation(file, value) {
  if (file !== dayRotation.file) return value;
  const at = (root, path) => path.split('.').reduce((o, k) => o?.[k], root);
  const present = dayRotation.added.filter(a => value?.[a.parent]?.[a.key] !== undefined);
  const grown = dayRotation.appended.filter(a => at(value, a.path)?.length !== a.beforeLength);
  // Already reversed by an earlier step: pass through. A partial state is rejected.
  if (!present.length && !grown.length) return value;
  const copy = structuredClone(value);
  for (const a of dayRotation.added) {
    assert.deepEqual(copy[a.parent]?.[a.key], a.value, '0543 added block: ' + a.key);
    delete copy[a.parent][a.key];
  }
  for (const a of dayRotation.appended) {
    const list = at(copy, a.path);
    assert.deepEqual(list?.slice(a.beforeLength), a.items, '0543 appended lines: ' + a.path);
    list.length = a.beforeLength;
  }
  return copy;
}
