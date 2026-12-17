import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEntryFixesSource } from './0497-entry-fixes.mjs';

export const datePagingRows = JSON.parse(readFileSync(new URL('./fixtures/0496-date-paging-copy.json', import.meta.url), 'utf8'));
const wiring = JSON.parse(readFileSync(new URL('./fixtures/0496-date-paging-wiring.json', import.meta.url), 'utf8'));

export function beforeDatePaging(file, value) {
  if (!datePagingRows[file] || value.datePaging === undefined) return value;
  assert.deepEqual(value.datePaging, datePagingRows[file], '0496 registered copy: ' + file);
  const copy = structuredClone(value);
  delete copy.datePaging;
  return copy;
}

export function beforeDatePagingSource(file, source) {
  source = beforeEntryFixesSource(file, source);
  const pairs = wiring[file];
  if (!pairs) return source;
  source = source.replaceAll('\r\n', '\n');
  if (!pairs.some(([next]) => source.includes(next))) {
    assert.ok(!source.includes('v2DatePaging'), '0496 registered wiring: ' + file);
    return source;
  }
  for (const [next, before] of pairs) {
    assert.equal(source.split(next).length, 2, '0496 registered wiring: ' + file);
    source = source.replace(next, () => before);
  }
  return source;
}
