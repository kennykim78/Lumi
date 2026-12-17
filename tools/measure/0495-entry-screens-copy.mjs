import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeDatePaging, beforeDatePagingSource } from './0496-date-paging-copy.mjs';
import { beforeEntryFixes, beforeEntryFixesSource } from './0497-entry-fixes.mjs';

export const entryScreenRows = JSON.parse(readFileSync(new URL('./fixtures/0495-entry-screens-copy.json', import.meta.url), 'utf8'));
const wiring = JSON.parse(readFileSync(new URL('./fixtures/0495-entry-screens-wiring.json', import.meta.url), 'utf8'));

/** Only the registered new leaves are removed; existing entry copy stays unchanged. */
export function beforeEntryScreens(file, value) {
  value = beforeEntryFixes(file, value);
  value = beforeDatePaging(file, value);
  const rows = entryScreenRows[file];
  if (!rows) return value;
  const copy = structuredClone(value);
  for (const [group, keys] of Object.entries(rows)) {
    for (const [key, text] of Object.entries(keys)) {
      if (copy.entry?.[group]?.[key] === undefined) continue;
      assert.equal(copy.entry[group][key], text, '0495 registered copy: ' + file);
      delete copy.entry[group][key];
    }
    if (copy.entry?.[group] && !Object.keys(copy.entry[group]).length) delete copy.entry[group];
  }
  return copy;
}

/** Exact wiring reversal, before the 0494 layer. Never replace a prior digest. */
export function beforeEntryScreensSource(file, source) {
  source = beforeEntryFixesSource(file, source);
  source = beforeDatePagingSource(file, source);
  const pairs = wiring[file];
  if (!pairs) return source;
  source = source.replaceAll('\r\n', '\n');
  if (!source.includes('v2EntryScreens') && !pairs.some(([next]) => source.includes(next))) return source;
  for (const [next, before] of pairs) {
    assert.equal(source.split(next).length, 2, '0495 registered wiring: ' + file);
    source = source.replace(next, () => before);
  }
  return source;
}
