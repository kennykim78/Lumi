// Night 12/18: vi discovery/report filled, vi wording fixes, tomorrow box for vi. Older locks see the old bytes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeViChipCaption } from './0505-vi-chip-caption.mjs';

export const nightHash = s => createHash('sha256').update(s).digest('hex');
/** {files: {path: {before, afterSha256, leaves?}}, versions: [[old, new], …]} */
export const night = JSON.parse(readFileSync(new URL('./fixtures/0504-vi-night.json', import.meta.url), 'utf8'));
export const VERSIONS = 'content/vi/_versions.json';

export function beforeViNight(file, source) {
  source = beforeViChipCaption(file, source, { ifCurrent: true });
  if (file === VERSIONS && typeof source === 'string') {
    for (const [old, next] of night.versions) {
      if (source.includes(old)) continue;
      assert.equal(source.split(next).length, 2, '0504 registered vi pack version');
      source = source.replace(next, () => old);
    }
    return source;
  }
  const row = night.files[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    const copy = structuredClone(source);
    for (const [path, old, next] of row.leaves ?? []) {
      const parent = path.slice(0, -1).reduce((o, k) => o?.[k], copy);
      if (parent && parent[path.at(-1)] === next) parent[path.at(-1)] = old;
    }
    return copy;
  }
  const text = source.replaceAll('\r\n', '\n');
  if (text === row.before) return text;
  assert.equal(nightHash(text), row.afterSha256, '0504 registered file: ' + file);
  return row.before;
}

/** For chains with their own strict checks: anything but the registered bytes passes through. */
export function beforeViNightIfCurrent(file, source) {
  source = beforeViChipCaption(file, source, { ifCurrent: true });
  const row = night.files[file];
  return row && nightHash(source.replaceAll('\r\n', '\n')) === row.afterSha256 ? row.before : source;
}
