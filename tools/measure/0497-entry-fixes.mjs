import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeViChipCaption } from './0505-vi-chip-caption.mjs';
import { beforeTodayTalk } from './0539-today-talk.mjs';

const json = name => JSON.parse(readFileSync(new URL('./fixtures/' + name, import.meta.url), 'utf8'));
export const entryFixRows = json('0497-entry-fixes-copy.json');
const wiring = json('0497-entry-fixes-wiring.json');

/** Only the two new today leaves are removed, before the 0495 copy layer. */
export function beforeEntryFixes(file, value) {
  value = beforeViChipCaption(file, beforeTodayTalk(file, value, { ifCurrent: true }));
  const rows = entryFixRows[file];
  if (!rows) return value;
  const copy = structuredClone(value);
  for (const [key, text] of Object.entries(rows)) {
    if (copy.entry?.today?.[key] === undefined) continue;
    assert.equal(copy.entry.today[key], text, '0497 registered copy: ' + file);
    delete copy.entry.today[key];
  }
  return copy;
}

/** Exact wiring reversal, before the 0495 layer. Never replace a prior digest. */
export function beforeEntryFixesSource(file, source) {
  source = beforeTodayTalk(file, source, { ifCurrent: true });
  const row = wiring[file];
  if (!row) return source;
  source = source.replaceAll('\r\n', '\n');
  if (!source.includes(row.marker)) return source;
  for (const [next, before] of row.pairs) {
    assert.equal(source.split(next).length, 2, '0497 registered wiring: ' + file);
    source = source.replace(next, () => before);
  }
  assert.ok(!source.includes(row.marker), '0497 unregistered wiring: ' + file);
  return source;
}
