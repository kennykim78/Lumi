// Day-rotation pack growth (work/school focus lines, school headline). Test-only exact reversal; older ledgers stay unchanged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {beforeBandCore, beforeBandCoreSource} from './0544-band-core.mjs';
import {beforeLegalAge, beforeLegalAgeSource} from './0545-legal-age.mjs';

export const dayRotation = JSON.parse(readFileSync(new URL('./fixtures/0543-day-rotation.json', import.meta.url), 'utf8'));

export function beforeDayRotation(file, value) {
  value = beforeLegalAge(file, value); // 0545(newest layer) is reversed first.
  value = beforeBandCore(file, value); // 0544
  const v = dayRotation.version;
  // Only the registered bump is undone; any other number goes on to the strict older layers.
  if (file === v.file) return value?.[v.key] === v.after ? {...value, [v.key]: v.before} : value;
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

// Raw-bytes form for the byte locks: only the registered number changes, line endings stay.
export function beforeDayRotationSource(file, source) {
  source = beforeLegalAgeSource(file, source); // 0545
  source = beforeBandCoreSource(file, source); // 0544
  const v = dayRotation.version;
  return file === v.file ? source.replace(`"${v.key}": ${v.after},`, `"${v.key}": ${v.before},`) : source;
}
